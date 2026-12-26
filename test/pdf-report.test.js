import assert from 'node:assert/strict';
import test from 'node:test';

import wizardCopy from '../src/content/calculator-wizard.js';
import { createCalculatorPdfReportHtml } from '../src/ui/calculator/pdf-report.js';

const months = [
  'Հնվ',
  'Փտր',
  'Մրտ',
  'Ապր',
  'Մյս',
  'Հնս',
  'Հլս',
  'Օգս',
  'Սեպ',
  'Հոկ',
  'Նոյ',
  'Դեկ'
].map((short) => ({ short }));

const createOptions = () => ({
  analysis: {
    property: { coordinates: { lat: 40.1813, lng: 44.51388 } },
    consumption: { annualKwh: 6454, mode: 'bill' },
    roof: {
      areaSqm: 118.9,
      usableAreaRatio: 0.7,
      orientationDegrees: 180,
      tiltDegrees: 30,
      mountingMode: 'parallel'
    },
    production: { annualYieldKwhPerKwp: 1411 },
    environmental: { avoidedCo2Tons: 1.01 },
    equipmentRecommendation: {
      solarModule: { panelBrand: 'LONGi', panelModel: 'LR7-72HVDF', watts: 650 },
      inverter: { brand: 'SolaX', productName: 'X1-HYB-LV', selectedAcPowerKw: 4 }
    },
    selectedScenario: {
      limitations: [],
      system: { capacityKwp: 3.9, panelCount: 6, panelWatts: 650, panelAreaSqm: 2.77 },
      generation: {
        annualKwh: 5504,
        monthlyKwh: [295, 360, 428, 472, 536, 574, 605, 598, 553, 448, 366, 268]
      },
      energyBalance: { annualConsumptionKwh: 6454, annualGenerationKwh: 5504 },
      coveragePercent: 85,
      financial: {
        annualSavingsAmd: 255811,
        paybackYears: 3,
        grossSavings25YearsAmd: 6395276
      },
      commercialEstimate: {
        available: true,
        primaryAmd: 760000,
        rangeAmd: { p25: 710000, p75: 810000 }
      }
    }
  },
  passport: { id: 'passport-20260925100140877-1', createdAt: '2026-09-25T10:01:00.000Z' },
  state: {
    addressNote: 'Home <private>',
    storageRequired: true,
    consumption: { annualKwh: 6454, mode: 'bill' },
    financialRate: {
      mode: 'custom-effective',
      sourceType: 'user-provided-effective-rate',
      effectiveRateAmdPerKwh: 46.48
    },
    sitePotential: {
      annualYieldKwhPerKwp: 1481,
      monthlyYieldKwhPerKwp: [81, 99, 116, 126, 141, 150, 160, 160, 150, 123, 101, 74],
      orientation: { azimuthDegrees: 182, tiltDegrees: 35 }
    }
  },
  wizard: wizardCopy.hy,
  product: { passport: { months } },
  locale: 'hy-AM'
});

test('PDF report renders the approved four-page A4 structure', () => {
  const html = createCalculatorPdfReportHtml(createOptions());

  assert.ok(html);
  assert.equal((html.match(/class="pdf-page pdf-page--/gu) ?? []).length, 4);
  assert.match(html, /@page \{ size: A4; margin: 0; \}/u);
  assert.match(html, /3,9 kWp/u);
  assert.match(html, /5\s?504 kWh/u);
  assert.match(html, /1\s?481 kWh\/kWp\/տարի/u);
  assert.match(html, /30 մոդուլ/u);
  assert.match(html, /19,5 kWp/u);
  assert.match(html, /data-monthly-chart="production"/u);
  assert.match(html, /data-monthly-chart="pvgis"/u);
  assert.equal((html.match(/data-monthly-bar=/gu) ?? []).length, 24);
  assert.doesNotMatch(html, /<polyline/iu);
  assert.doesNotMatch(html, /<script/iu);
  assert.doesNotMatch(html, /about:blank/iu);
});

test('Armenian PDF localizes internal input values and roof-specific yield', () => {
  const html = createCalculatorPdfReportHtml(createOptions());

  assert.match(html, /Միջին հաշիվ/u);
  assert.doesNotMatch(html, />bill</u);
  assert.match(html, /Տանիքի գնահատված տեսակարար արտադրություն/u);
  assert.doesNotMatch(html, /Տանիքի գնահատված yield/iu);
  assert.doesNotMatch(html, /CAPEX_REQUIRED/u);
  assert.doesNotMatch(html, /SURPLUS_COMPENSATION_NOT_CONFIGURED/u);
  assert.doesNotMatch(html, /VERIFIED_HISTORICAL_GRID_FACTOR_2022/u);
});

test('PDF reports roof usability separately from elevated row-density GCR for every locale', () => {
  const locales = [
    ['hy-AM', wizardCopy.hy],
    ['ru-RU', wizardCopy.ru],
    ['en-US', wizardCopy.en]
  ];

  for (const [locale, wizard] of locales) {
    const roofParallel = createOptions();
    roofParallel.locale = locale;
    roofParallel.wizard = wizard;
    roofParallel.analysis.roof = {
      ...roofParallel.analysis.roof,
      mountingMode: 'roof-parallel'
    };
    const roofParallelHtml = createCalculatorPdfReportHtml(roofParallel);

    assert.match(roofParallelHtml, /70%/u, `${locale}: roof-parallel ratio`);

    const elevated = createOptions();
    elevated.locale = locale;
    elevated.wizard = wizard;
    elevated.analysis.roof = {
      ...elevated.analysis.roof,
      tiltDegrees: 0,
      roofTiltDegrees: 0,
      arrayTiltDegrees: 30,
      arrayAzimuthDegrees: 180,
      areaMethod: 'measured-plane',
      mountingMode: 'elevated'
    };
    const elevatedHtml = createCalculatorPdfReportHtml(elevated);

    assert.match(elevatedHtml, /45%|44%/u, `${locale}: elevated GCR`);
    assert.doesNotMatch(elevatedHtml, /70%/u, `${locale}: elevated must not claim 70%`);
  }
});

test('PDF uses the completed analysis for PVGIS and automatic-tariff provenance', () => {
  const options = createOptions();
  options.state.sitePotential = null;
  options.analysis.production = {
    ...options.analysis.production,
    source: { provider: 'PVGIS' }
  };
  options.analysis.financial = {
    tariff: { kind: 'automatic-standard-residential', rateAmdPerKwh: 46.48 }
  };
  options.wizard = {
    ...options.wizard,
    pdfReport: {
      ...options.wizard.pdfReport,
      sourceConfirmed: 'verified-source',
      sourceUserProvided: 'visitor-rate',
      sourceUnavailable: 'missing-source'
    }
  };

  const html = createCalculatorPdfReportHtml(options);

  assert.match(html, /verified-source/u);
  assert.doesNotMatch(html, /visitor-rate/u);
});

test('PDF preserves bill-derived provenance and formats its effective rate', () => {
  const options = createOptions();
  options.analysis.financial = {
    tariff: {
      kind: 'bill-derived',
      sourceType: 'bill-derived-effective-rate',
      billAmd: 11_111,
      billedKwh: 111,
      effectiveRateAmdPerKwh: 11_111 / 111,
      rateAmdPerKwh: 11_111 / 111
    }
  };
  options.wizard = {
    ...options.wizard,
    pdfReport: {
      ...options.wizard.pdfReport,
      sourceBillDerived: 'bill-derived-source'
    }
  };

  const html = createCalculatorPdfReportHtml(options);

  assert.match(html, /bill-derived-source/u);
  assert.match(html, /100,1 AMD\/kWh/u);
  assert.doesNotMatch(html, /100[,.]09909909909909/u);
});

test('PDF renders automatic standard savings and payback as ranges', () => {
  const options = createOptions();
  options.analysis.financial = {
    tariff: {
      kind: 'automatic-standard-residential',
      tariffId: 'standard-over-400',
      bracketMinMonthlyKwh: 400,
      bracketMaxMonthlyKwh: null,
      minRateAmdPerKwh: 43.48,
      maxRateAmdPerKwh: 53.48,
      source: { provider: 'Electric Networks of Armenia / PSRC' }
    }
  };
  options.analysis.selectedScenario.financial = {
    annualSavingsAmd: null,
    annualSavingsRangeAmd: { min: 168_000, max: 205_000 },
    paybackYears: null,
    paybackRangeYears: { min: 6.1, max: 7.4 },
    grossSavings25YearsAmd: null,
    grossSavings25YearsRangeAmd: { min: 4_200_000, max: 5_125_000 }
  };

  const html = createCalculatorPdfReportHtml(options);

  assert.match(html, /168\s000–205\s000 AMD/u);
  assert.match(html, /6,1–7,4/u);
  assert.match(html, /43,48–53,48 AMD\/kWh/u);
  assert.match(html, /ENA \/ PSRC/u);
  assert.doesNotMatch(html, />205\s000 AMD</u);
});

test('PDF report escapes localized copy before rendering HTML', () => {
  const options = createOptions();
  options.wizard = {
    ...options.wizard,
    pdfReport: {
      ...options.wizard.pdfReport,
      title: '<b>Unsafe title</b>',
      subtitle: 'A & B'
    }
  };

  const html = createCalculatorPdfReportHtml(options);

  assert.match(html, /&lt;b&gt;Unsafe title&lt;\/b&gt;/u);
  assert.match(html, /A &amp; B/u);
  assert.doesNotMatch(html, /<b>Unsafe title<\/b>/u);
});

test('report keeps precision, the actual grid purchase and the panel rating once', () => {
  const options = createOptions();
  const scenario = options.analysis.selectedScenario;
  scenario.system.capacityKwp = 3.25;
  scenario.system.panelCount = 5;
  scenario.energyBalance = { annualConsumptionKwh: 1000, offsetEnergyKwh: 100 };
  scenario.generation.annualKwh = 1200;
  scenario.coveragePercent = 10;
  options.analysis.equipmentRecommendation.solarModule.panelModel = 'LR7-72HVDF · 650 W';
  const html = createCalculatorPdfReportHtml(options);
  assert.equal((html.match(/3,25 kWp/gu) ?? []).length, 2);
  assert.equal((html.match(/900 kWh/gu) ?? []).length, 2);
  assert.doesNotMatch(html, /650 W · 650 W/u);
});

test('missing benchmark or unpriced storage never generates fictional zero values', () => {
  for (const locale of ['hy', 'ru', 'en']) {
    const options = createOptions();
    options.wizard = wizardCopy[locale];
    options.state.sitePotential = null;
    options.analysis.selectedScenario.financial.storagePriceUnavailable = true;
    const html = createCalculatorPdfReportHtml(options);
    assert.equal((html.match(/data-monthly-bar=/gu) ?? []).length, 12);
    assert.doesNotMatch(
      html,
      /data-monthly-chart="pvgis"|≈ —|— AMD|—°|0 kWh\/kWp\/year<\/strong>/u
    );
  }
});

test('storage reports label the solar subtotal and its payback separately', () => {
  const options = createOptions();
  options.wizard = wizardCopy.en;
  options.locale = 'en-US';
  Object.assign(options.analysis.selectedScenario.financial, {
    storagePriceUnavailable: true,
    solarOnlyAnnualSavingsAmd: 120000,
    solarOnlyPaybackYears: 6.3,
    solarOnlyGrossSavings25YearsAmd: 3000000
  });
  const html = createCalculatorPdfReportHtml(options);
  assert.ok(html.includes(wizardCopy.en.solarOnlyBudget));
  assert.ok(html.includes(wizardCopy.en.solarOnlyPayback));
  assert.match(html, /120,000 AMD/u);
  assert.match(html, /6\.3 years/u);
  assert.doesNotMatch(html, /6,395,276 AMD/u);
});

test('Russian PDF matches the screen for decimal precision, grouping and the custom rate', () => {
  const options = createOptions();
  options.wizard = wizardCopy.ru;
  options.locale = 'ru-RU';
  options.analysis.financial = {
    tariff: { sourceType: 'user-provided-effective-rate', effectiveRateAmdPerKwh: 45.875 }
  };
  const html = createCalculatorPdfReportHtml(options);
  assert.match(html, /3,9 kWp/u);
  assert.match(html, /5\s504 kWh/u);
  assert.match(html, /45,875 AMD\/kWh/u);
  assert.match(html, /40\.1813, 44\.51388/u);
});

test('an obsolete saved estimate for elevated rows on a sloped base cannot be printed', () => {
  const options = createOptions();
  options.analysis.roof = {
    ...options.analysis.roof,
    roofTiltDegrees: 30,
    mountingMode: 'elevated'
  };
  assert.equal(createCalculatorPdfReportHtml(options), null);
});
