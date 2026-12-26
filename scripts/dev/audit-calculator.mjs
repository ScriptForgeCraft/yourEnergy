import { onRequest as quickAnalysis } from '../../functions/api/quick-analysis.js';
// Run against the local production preview. Real API handlers, deterministic solar data,
// no external requests or lead submissions. See docs/readiness-2026-12-26.md.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { onRequest as analysis } from '../../functions/api/analysis.js';
import { onRequest as potential } from '../../functions/api/potential.js';

const playwright = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'
);
const engine = process.argv[2] ?? 'chromium';
const origin = new URL(process.env.AUDIT_ORIGIN || 'http://127.0.0.1:4527').origin;
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname))
  throw new Error('Use a local preview');
const output = 'reports/browser/calculator';
await mkdir(output, { recursive: true });
const solar = () =>
  Response.json({
    inputs: { mounting_system: { fixed: { slope: { value: 33 }, azimuth: { value: 0 } } } },
    outputs: {
      totals: { fixed: { E_y: 1500 } },
      monthly: { fixed: Array.from({ length: 12 }, () => ({ E_m: 125 })) }
    }
  });
const cases = [
  { locale: 'ru', width: 390, mode: 'bill', tariff: 'bill-derived' },
  {
    locale: 'en',
    width: 320,
    mode: 'usage',
    tariff: 'actual-day-night',
    elevated: true,
    storage: true
  },
  { locale: 'hy', width: 1440, mode: 'monthly', tariff: 'standard', elevated: true },
  { locale: 'ru', width: 1280, mode: 'usage', tariff: 'custom-effective', map: true }
];
async function checkModel(page, parent, expected, interact = false) {
  const host = page.locator(parent + ' solar-array-view').first();
  await host.waitFor();
  const control = (id) => host.locator('.solar-view__' + id);
  const scene = control('scene');
  await scene.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const state = () => host.evaluate((el) => el.view);
  const snapshot = await host.evaluate(async (el) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const canvas = el.querySelector('canvas');
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let filled = 0;
    for (let i = 3; i < pixels.length; i += 64) if (pixels[i] > 220) filled++;
    return {
      count: el.model.count,
      label: canvas.getAttribute('aria-label'),
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      filled,
      spill: document.documentElement.scrollWidth - innerWidth
    };
  });
  assert.equal(snapshot.count, expected);
  assert.ok(snapshot.label.includes('650') && !snapshot.label.includes('undefined'));
  assert.ok(
    snapshot.width > 170 &&
      snapshot.height >= 160 &&
      snapshot.height < 800 &&
      snapshot.filled > 100 &&
      snapshot.spill <= 1,
    JSON.stringify(snapshot)
  );
  if (!interact) return;

  const initial = await state();
  await control('right').hover();
  await control('right').click();
  assert.equal((await state()).heading, initial.heading + 30);
  await control('left').click();
  assert.deepEqual(await state(), initial);
  await scene.press('ArrowUp');
  assert.ok((await state()).elevation > initial.elevation);
  const rect = await scene.boundingBox();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2 + 50, rect.y + rect.height / 2 + 14, { steps: 5 });
  await page.mouse.up();
  assert.notEqual((await state()).heading, initial.heading);
  await control('top').click();
  assert.equal((await state()).elevation, 90);
  await control('reset').click();
  assert.deepEqual(await state(), initial);
  await control('full').click();
  await host.locator('dialog[open]').waitFor();
  assert.ok(
    await control('close').evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })
  );
  await control('zoom').press('ArrowRight');
  assert.ok((await state()).zoom > 1);
  await page.keyboard.press('Escape');
  await control('full').waitFor();
  assert.deepEqual(await state(), initial);
  assert.ok(await control('full').evaluate((el) => el === document.activeElement));
}

async function checkReport(page, id, scenario) {
  // Replace the operating system's modal print dialog only. The production print
  // action must still open the report, load the document and invoke print.
  await page.evaluate(() => {
    const open = window.open.bind(window);
    window.open = (...args) => {
      const report = open(...args);
      report.print = () => {
        report.document.documentElement.dataset.printRequested = 'yes';
      };
      return report;
    };
  });
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.locator('[data-download-pdf]').first().click()
  ]);
  await popup.locator('html[data-print-requested]').waitFor({ state: 'attached', timeout: 5000 });
  await popup.emulateMedia({ media: 'print' });
  assert.equal(await popup.locator('.pdf-page').count(), 4);
  const text = await popup.locator('body').innerText();
  assert.match(text, /YOURENERGY/iu);
  const language = id.split('-')[0];
  assert.ok(text.includes(scenario.system.capacityKwp.toLocaleString(language) + ' kWp'));
  if (id === 'ru-custom-effective') assert.match(text, /45,875 AMD\/kWh/u);
  if (id === 'ru-bill-derived') assert.match(text, /4\s875 kWh/u);
  assert.doesNotMatch(text, /NaN|undefined|Infinity|—%|≈ —|— AMD|—°/u);
  const overlaps = await popup.evaluate(() => {
    const issues = [];
    for (const page of document.querySelectorAll('.pdf-page')) {
      const rect = page.getBoundingClientRect();
      const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
      const boxes = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const box of range.getClientRects()) {
          if (!box.width) continue;
          if (
            box.left < rect.left - 1 ||
            box.top < rect.top - 1 ||
            box.right > rect.right + 1 ||
            box.bottom > rect.bottom + 1
          )
            issues.push(['overflow', node.textContent]);
          for (const [other, previous] of boxes) {
            if (previous === node) continue;
            const w = Math.min(box.right, other.right) - Math.max(box.left, other.left);
            const h = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);
            if (w > 3 && h > 3)
              issues.push([page.dataset.pdfPage, previous.textContent, node.textContent]);
          }
          boxes.push([box, node]);
        }
      }
    }
    return issues;
  });
  if (engine === 'chromium')
    await popup.pdf({
      path: output + '/' + id + '.pdf',
      printBackground: true,
      preferCSSPageSize: true
    });
  assert.deepEqual(overlaps, []);
  await popup.close();
}

async function exercise(page, config) {
  const { locale, width, mode, tariff, elevated, storage, map } = config;
  const id = locale + '-' + tariff;
  const errors = [];
  const requests = [];
  let completed;
  let regional;
  let hold = false;
  let release;
  let fail = false;
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    const handler =
      url.pathname === '/api/analysis'
        ? analysis
        : url.pathname === '/api/potential'
          ? potential
          : url.pathname === '/api/quick-analysis'
            ? quickAnalysis
            : null;
    if (!handler) return route.abort();
    if (handler === analysis) {
      requests.push(request.postDataJSON());
      if (hold)
        await new Promise((resolve) => {
          release = resolve;
        });
      if (fail)
        return route.fulfill({ status: 503, json: { error: { code: 'PVGIS_UNAVAILABLE' } } });
    }
    const response = await handler({
      request: new Request(url, {
        method: 'POST',
        body: request.postData(),
        headers: { 'content-type': 'application/json' }
      }),
      env: {
        PVGIS_CACHE: { get: async () => null, put: async () => {} },
        PVGIS_CACHE_SALT: 'local-qa'
      },
      fetch: async () =>
        handler === quickAnalysis ? new Response('Unavailable', { status: 503 }) : solar()
    });
    const json = await response.json();
    if (!response.ok) errors.push(json.error);
    if (handler === quickAnalysis) regional = json.data?.analysis;
    if (handler === analysis) completed = json.data?.analysis;
    if (
      handler === quickAnalysis &&
      json.data?.analysis?.production?.source?.provider !== 'Global Solar Atlas'
    )
      errors.push('regional fallback');
    await route.fulfill({ status: response.status, json });
  });
  const locate = (selector) => page.locator(selector).first();
  const click = (selector) => locate(selector).click();
  const fill = (selector, value) => locate(selector).fill(value);
  const next = '[data-consumption-continue]';
  const run = '[data-run-analysis]';
  const step = async (index) => {
    await locate('[data-wizard-step="' + index + '"]:visible').waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
      false
    );
  };
  const checkTop = async (selector) => {
    const element = locate(selector);
    await element.waitFor();
    await element.evaluate(async (node) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.allSettled(node.getAnimations().map((animation) => animation.finished));
    });
    assert.ok(
      await element.evaluate((node) => {
        const r = node.getBoundingClientRect();
        return (
          r.left >= 0 &&
          r.right <= innerWidth + 1 &&
          r.top >= 0 &&
          r.bottom <= innerHeight + 1 &&
          node.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        );
      }),
      selector + ' obscured'
    );
  };
  await page.goto(origin + (locale === 'hy' ? '/' : '/' + locale + '/') + 'calculator/?mode=pro', {
    waitUntil: 'domcontentloaded'
  });
  await step(0);
  if (map) {
    await page.evaluate(() => {
      Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
        value: (callback) => {
          window.delayedLocation = callback;
        }
      });
    });
    await click('[data-use-current-location]');
  }
  await click('.professional-panel--coordinates summary');
  await fill('[data-location-latitude]', '41.715');
  await fill('[data-location-longitude]', '44.827');
  await click('[data-use-map-coordinates]');
  assert.ok(await locate('[data-wizard-status]').textContent());
  await fill('[data-location-latitude]', '40.18');
  await fill('[data-location-longitude]', '44.51');
  await click('[data-use-map-coordinates]');
  await click('[data-location-continue]');
  await step(1);
  if (map)
    await page.evaluate(() =>
      window.delayedLocation({ coords: { latitude: 40.21, longitude: 44.55 } })
    );
  await click('label:has(input[name="consumption-mode"][value="' + mode + '"])');
  if (mode === 'bill') {
    await fill('[data-consumption-bill]', '-1');
    assert.ok(await locate(next).isDisabled());
    assert.ok(await locate('[data-consumption-issue]').isVisible());
    await fill('[data-consumption-bill]', '20000');
    await click('[data-consumption-billed-kwh-toggle]');
    await fill('[data-consumption-billed-kwh]', '400');
    assert.ok(await locate('input[value="bill-derived"]').isChecked());
  } else if (mode === 'monthly') {
    const months = page.locator('[data-consumption-month]');
    for (let month = 0; month < 12; month++) {
      assert.ok(await locate(next).isDisabled());
      await months.nth(month).fill('0');
    }
    assert.ok(await locate(next).isDisabled());
    await months.nth(4).fill('4800');
    await click('[data-consumption-unit="amd"]');
    assert.equal(
      await locate('[data-consumption-unit="amd"]').getAttribute('aria-pressed'),
      'true'
    );
  } else {
    await fill('[data-consumption-usage]', '400');
    await click('label:has(input[name="professional-tariff-mode"][value="' + tariff + '"])');
    if (tariff === 'actual-day-night') {
      await fill('[data-actual-day-kwh]', '300');
      await fill('[data-actual-night-kwh]', '50');
      assert.ok(await locate(next).isDisabled());
      await fill('[data-actual-night-kwh]', '100');
    } else {
      await fill('[data-consumption-effective-rate]', '45,875');
      await page.keyboard.press('Tab');
    }
  }
  await click(next);
  await step(2);
  if (map) {
    const host = locate('[data-roof-map-host] .leaflet-container');
    await host.waitFor();
    await host.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await click('.professional-roof-map__layers [data-map-layer="map"]');
    await locate(
      '.professional-roof-map__layers [data-map-layer="map"][aria-pressed="true"]'
    ).waitFor();
    await click('.professional-roof-map__analysis summary');
    await click('.professional-roof-map__tools summary');
    assert.equal(await page.locator('.professional-roof-map__analysis[open]').count(), 0);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.professional-roof-map__tools[open]').count(), 0);
    const rect = await host.boundingBox();
    for (const [dx, dy] of [
      [-50, -40],
      [50, -40],
      [50, 40],
      [-50, 40]
    ]) {
      await host.click({ position: { x: rect.width / 2 + dx, y: rect.height / 2 + dy } });
    }
  } else {
    await click('label:has([data-roof-area-method][value=measured-plane])');
    await fill('[data-roof-plane-area]', '1');
  }
  await page.selectOption('#roof-orientation', map ? 'custom' : '180');
  if (map) await fill('[data-roof-orientation-custom-input]', '179.5');
  await fill('[data-roof-tilt]', elevated ? '0' : '30');
  if (!map) {
    await click(run);
    await locate('.professional-roof-notice.is-error').waitFor();
    assert.equal(requests.length, 0);
    await fill('[data-roof-plane-area]', '65');
  }
  if (elevated) {
    await page.selectOption('[data-roof-mounting-mode]', 'elevated');
    await fill('[data-roof-tilt]', '30');
    await click(run);
    assert.equal(await locate('[data-roof-mounting-mode]').getAttribute('aria-invalid'), 'true');
    assert.ok((await locate('[data-roof-mounting-mode-help]').innerText()).length > 35);
    assert.equal(requests.length, 0);
    assert.ok(
      await locate('[data-roof-mounting-mode]').evaluate((el) => document.activeElement === el)
    );
    await fill('[data-roof-tilt]', '0');
    assert.equal(await locate('[data-roof-tilt]').inputValue(), '0');
    for (const [field, bad, valid] of [
      ['[data-array-tilt]', '91', '25'],
      ['[data-array-azimuth]', '360', '155']
    ]) {
      await fill(field, bad);
      await click(run);
      assert.equal(await locate(field).getAttribute('aria-invalid'), 'true');
      assert.ok(await locate(field).evaluate((el) => document.activeElement === el));
      assert.equal(requests.length, 0);
      await fill(field, storage ? valid : '');
    }
  }
  for (const toggle of await page.locator('[data-roof-info-toggle]:visible').all()) {
    await toggle.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await toggle.click();
    await checkTop('[data-roof-info-popover]:visible');
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  }
  const areaCopy = await locate('[data-roof-capacity-assumption]').innerText();
  if (elevated) assert.match(areaCopy, /GCR/u);
  else {
    assert.match(areaCopy, /70%/u);
    assert.doesNotMatch(areaCopy, /GCR/u);
  }
  const limit = await locate('[data-roof-capacity-panels]').innerText();
  await checkModel(page, '.professional-roof-capacity', Number(limit.replace(/\D/gu, '')));
  if (storage) await click('.professional-storage-request');
  if (mode === 'bill') {
    for (const back of [false, true]) {
      hold = true;
      const intercepted = page.waitForRequest('**/api/analysis');
      await click(run);
      await intercepted;
      if (back) {
        await click('[data-wizard-back="1"]');
        await step(1);
        await click(next);
      } else await fill('[data-roof-plane-area]', '66');
      await step(2);
      assert.ok(await locate(run).isEnabled());
      hold = false;
      release();
    }
    fail = true;
    await click(run);
    await locate('[data-analysis-error]').waitFor();
    assert.ok(await locate('[data-analysis-error] a').isVisible());
    const errorBounds = await locate('[data-analysis-error]').boundingBox();
    const buttonBounds = await locate(run).boundingBox();
    assert.ok(
      Math.abs(buttonBounds.y - errorBounds.y - errorBounds.height) < 150,
      'retry should be beside error'
    );
    assert.ok(await locate(run).isEnabled());
    fail = false;
  }
  await click(run);
  await step(3);
  assert.deepEqual(errors, []);
  const payload = requests.at(-1);
  assert.equal(payload.property.latitude, 40.18);
  const scenario = completed.selectedScenario;
  assert.equal(scenario.energyBalance.annualConsumptionKwh, 4800);
  assert.equal(
    payload.financialRate.sourceType,
    tariff === 'standard'
      ? 'automatic-standard-residential'
      : tariff === 'bill-derived'
        ? 'bill-derived-effective-rate'
        : tariff === 'custom-effective'
          ? 'user-provided-effective-rate'
          : tariff
  );
  if (map) {
    assert.ok(payload.roof.projectedAreaSqm > 0);
    assert.equal(payload.roof.azimuthDegrees, 179.5);
    assert.equal(payload.financialRate.effectiveRateAmdPerKwh, 45.875);
  }
  assert.ok(scenario.system.panelCount > 0);
  assert.ok(Math.abs(scenario.system.capacityKwp * 1500 - scenario.generation.annualKwh) < 0.0001);
  if (storage) assert.ok(scenario.financial.storagePriceUnavailable);
  if (mode === 'monthly') {
    assert.ok(scenario.energyBalance.surplusEnergyKwh > 0);
    const grid = 4800 - scenario.energyBalance.offsetEnergyKwh;
    assert.ok(grid > 0);
    const shown = await locate('.pro-result-energy__breakdown').innerText();
    assert.ok(shown.replace(/[^0-9]/gu, '').includes(String(Math.round(grid))));
  }
  await click('[data-open-passport]');
  await locate('[data-passport-dialog][open]').waitFor();
  assert.doesNotMatch(await locate('[data-passport-dialog-content]').innerText(), /undefined|NaN/u);
  await page.keyboard.press('Escape');
  await click('[data-professional-lead-open]');
  await locate('[data-professional-lead-dialog][open]').waitFor();
  await page.keyboard.press('Escape');
  await checkModel(page, '.pro-result-hero', scenario.system.panelCount, true);
  await checkReport(page, id, scenario);
  const count = requests.length;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await step(3);
  assert.equal(requests.length, count);
  await click('[data-wizard-back="2"]:visible');
  await step(2);
  await click('[data-wizard-back="1"]');
  await step(1);
  await click('[data-wizard-back="0"]');
  await step(0);
  await click('[data-location-continue]');
  await step(1);
  assert.ok(await locate(next).isEnabled());
  if (elevated) {
    await click('[data-calculator-mode="quick"]');
    await page.selectOption('[data-quick-region]', 'yerevan');
    assert.equal(await locate('[data-quick-usage]').inputValue(), '400');
    await click('[data-quick-submit]');
    await locate('[data-result-state="complete"]').waitFor();
    await checkModel(
      page,
      '[data-quick-result-actions]',
      regional.selectedScenario.system.panelCount
    );
    await click('[data-calculator-mode="professional"]');
    await step(1);
    if (mode === 'monthly') {
      assert.equal(await page.locator('[data-consumption-month]').nth(4).inputValue(), '4800');
      assert.equal(await page.locator('[data-consumption-month]').nth(5).inputValue(), '0');
    } else {
      assert.equal(await locate('[data-actual-day-kwh]').inputValue(), '300');
      assert.equal(await locate('[data-actual-night-kwh]').inputValue(), '100');
    }
  }
  assert.deepEqual(errors, []);
  process.stdout.write(`${engine} ${id} ${width} passed\n`);
}

async function checkEarlyInput(browser) {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.setDefaultTimeout(6000);
  let resume;
  try {
    let ready;
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || url.pathname.startsWith('/api/')) return route.abort();
      if (/\/assets\/quick-calculator-[^/]+\.js$/u.test(url.pathname)) await ready;
      return route.continue();
    });
    for (const bill of ['25000', '31000']) {
      ready = new Promise((resolve) => {
        resume = resolve;
      });
      const pending = page.waitForRequest((request) =>
        request.url().includes('/assets/quick-calculator-')
      );
      await page.goto(origin + '/ru/calculator/', { waitUntil: 'domcontentloaded' });
      await pending;
      await page.selectOption('[data-quick-region]', 'yerevan');
      const field = page.locator('[data-quick-bill]');
      await field.fill(bill);
      resume();
      await page.locator('[data-quick-submit]:enabled').waitFor();
      assert.equal(await field.inputValue(), bill);
      assert.equal(await page.inputValue('[data-quick-region]'), 'yerevan');
      assert.ok(await field.evaluate((el) => el === document.activeElement));
      await page.selectOption('[data-quick-region]', 'armavir');
    }
    process.stdout.write(engine + ' early input and saved session passed\n');
  } finally {
    resume?.();
    await page.close();
  }
}

const browser = await playwright[engine].launch(
  process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : engine === 'chromium'
      ? { channel: 'chrome' }
      : {}
);
let failures = 0;
try {
  await checkEarlyInput(browser);
  for (const config of cases) {
    const page = await browser.newPage({
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
      viewport: { width: config.width, height: 870 }
    });
    page.setDefaultTimeout(5500);
    try {
      await exercise(page, config);
    } catch (error) {
      failures++;
      console.error(config.locale, config.tariff, error);
      await page.screenshot({ path: output + '/' + engine + '-' + config.tariff + '-failure.png' });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
assert.equal(failures, 0);
