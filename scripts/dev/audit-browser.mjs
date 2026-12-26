import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createPageRegistry } from '../../src/config/routes.js';

// Optional test runtime. Use an existing Playwright installation and browsers.
const playwright = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'
);
const origin = process.env.AUDIT_ORIGIN || 'http://127.0.0.1:4527';
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname))
  throw new Error('Use a local production preview.');
const engine = process.argv[2] ?? 'chromium';
const type = {
  chromium: playwright.chromium,
  firefox: playwright.firefox,
  webkit: playwright.webkit
}[engine];
if (!type) throw new Error('Expected chromium, firefox or webkit');
const browser = await type.launch(
  process.env.BROWSER_EXECUTABLE
    ? { executablePath: process.env.BROWSER_EXECUTABLE }
    : engine === 'chromium'
      ? { channel: 'chrome' }
      : {}
);
const widths = [390, 320, 375, 430, 768, 1024, 1280, 1440, 1920, 2560];
const reportDir = 'reports/browser';
await mkdir(reportDir, { recursive: true });
const registry = await createPageRegistry();
registry.push(
  ...registry
    .filter((p) => p.kind === 'calculator')
    .map((p) => ({ ...p, path: p.path + '?mode=pro', kind: 'pro-mode' }))
);
const queue = process.argv.includes('--sample')
  ? registry.filter(
      (p) =>
        p.locale === 'ru' &&
        (!p.slug || p.slug === 'longi-hi-mo-x10-guardian-lr7-72hvdf') &&
        p.kind !== 'blog-article'
    )
  : registry.slice();
const total = queue.length;
const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
const checks = [],
  errors = [],
  images = new Map();
async function worker() {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (error) => errors.push([page.url(), error.message]));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push([page.url(), msg.text().slice(0, 155)]);
  });
  page.on('response', (r) => {
    if (r.url().startsWith(origin) && r.status() >= 400)
      errors.push([page.url(), r.status(), r.url()]);
  });
  while (queue.length) {
    const item = queue.shift();
    const { path, kind } = item;
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      const res = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
      if (![200, 304].includes(res.status())) throw Error('status ' + res.status());
      if (kind === 'calculator-pro' || kind === 'calculator-refine')
        await page.waitForURL('**/*?mode=pro');
      if (['pro-mode', 'calculator-pro', 'calculator-refine'].includes(kind))
        await page.waitForSelector('[data-professional-calculator]', { state: 'attached' });
      await page.waitForLoadState('load');
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      for (const width of widths) {
        if (width !== 390)
          await page.setViewportSize({
            width,
            height: width <= 430 ? 844 : width === 768 ? 1024 : width < 1440 ? 768 : 1000
          });
        if (engine === 'firefox') await page.waitForTimeout(85);
        const info = await page.evaluate(async () => {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const vw = document.documentElement.clientWidth;
          const issues = [];
          const els = [
            ...document.querySelectorAll(
              'h1,h2,h3,main p, .wordmark, main a,main summary,main button,main input,main select,main label, img, [data-project-card]'
            )
          ];
          const bad = [];
          for (const e of els) {
            const b = e.getBoundingClientRect();
            // A closed details element can still return bounds for its hidden children in Firefox.
            if (e.closest('details:not([open])') && !e.closest('summary')) continue;
            if (
              e.matches('.leaflet-tile') &&
              e.closest('.leaflet-container') &&
              getComputedStyle(e.closest('.leaflet-container')).overflowX === 'hidden'
            )
              continue;
            if (
              !b.width ||
              !b.height ||
              b.width < 4 ||
              b.height < 4 ||
              getComputedStyle(e).visibility === 'hidden'
            )
              continue;
            if (
              b.left < -2 ||
              b.right > vw + 2 ||
              (e.tagName === 'H1' && e.scrollWidth > e.clientWidth + 2)
            ) {
              if (
                !e.closest(
                  '[aria-hidden="true"],dialog,.swiper,.faq-categories,.blog-categories,.blog-filters,.portfolio-projects__rail,[data-process-story]'
                ) &&
                ![
                  ...(function* (n) {
                    while (n.parentElement) {
                      yield (n = n.parentElement);
                    }
                  })(e)
                ].some((p) => ['auto', 'scroll'].includes(getComputedStyle(p).overflowX))
              )
                bad.push(
                  (e.className || e.tagName) + ' ' + Math.round(b.left) + ':' + Math.round(b.right)
                );
            }
          }
          if (document.documentElement.scrollWidth > vw + 2) issues.push('x scroll');
          if (
            document.querySelectorAll('h1').length !== 1 ||
            !document.querySelector('h1')?.getBoundingClientRect().width
          )
            issues.push('H1');
          if (document.querySelector('.wordmark span')?.getBoundingClientRect().height > 37)
            issues.push('logo');
          // Catch empty symbols in the published sprite and clipped mode names.
          for (const icon of document.querySelectorAll(
            '.footer-contact svg, .calculator-mode-switch svg'
          )) {
            if (!icon.getBoundingClientRect().width) continue;
            if (!icon.getBBox().width)
              issues.push('missing icon ' + icon.querySelector('use')?.getAttribute('href'));
          }
          for (const link of document.querySelectorAll('.calculator-mode-switch a')) {
            if (link.scrollWidth > link.clientWidth + 1 || link.clientHeight > 64)
              issues.push('mode label ' + link.textContent.trim());
          }
          const stepLabels = [...document.querySelectorAll('.wizard-progress strong')]
            .map((e) => e.getBoundingClientRect())
            .filter((r) => r.width);
          if (
            stepLabels.some(
              (r, i) =>
                i > 0 && r.left < stepLabels[i - 1].right + 4 && r.top < stepLabels[i - 1].bottom
            )
          )
            issues.push('step label spacing');
          const feature = document.querySelector('[data-hero-time-image]');
          if (
            feature &&
            feature.complete &&
            feature.naturalWidth &&
            !feature.currentSrc.includes('-1600.') &&
            feature.clientHeight >
              (1.05 * Number(feature.currentSrc.match(/-(\d+)\./)?.[1]) * feature.naturalHeight) /
                feature.naturalWidth
          )
            issues.push('hero resolution');
          const imgs = [...document.images]
            .filter((i) => i.currentSrc && i.complete && i.getBoundingClientRect().width)
            .map((i) => [i.currentSrc, i.naturalWidth, i.naturalHeight]);
          return {
            issues,
            bad: [...new Set(bad)].slice(0, 6),
            imgs,
            lang: document.documentElement.lang
          };
        });
        for (const [src, w, h] of info.imgs) {
          images.set(src, [w, h]);
          if (!w) info.issues.push('broken ' + src);
        }
        if (info.lang !== item.locale) info.issues.push('locale');
        checks.push({ path, kind, width, issues: info.issues, bad: info.bad });
      }
    } catch (e) {
      errors.push([path, e.message.slice(0, 235)]);
    }
  }
}
try {
  await Promise.all(Array.from({ length: engine === 'chromium' ? 4 : 2 }, worker));
} finally {
  await browser.close();
}
const failed = checks.filter((item) => item.issues.length || item.bad.length);
await writeFile(
  reportDir + '/' + engine + '.json',
  JSON.stringify({ checks, errors, images: [...images] })
);
process.stdout.write(
  JSON.stringify({
    engine,
    cases: checks.length,
    expected: total * widths.length,
    failed: failed.length,
    errors: errors.length
  }) + '\n'
);
if (errors.length || failed.length || checks.length !== total * widths.length) process.exitCode = 1;
