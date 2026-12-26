import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';

import { onRequest as quickOnRequest } from '../functions/api/quick-analysis.js';
import {
  ARMENIA_REGIONAL_BENCHMARKS,
  ARMENIA_TARIFF_DATASET,
  ANALYSIS_SCHEMA_VERSION,
  YOURENERGY_OWNER_MANAGED_PRICEBOOK,
  buildRegionalQuickAnalysis,
  buildSolarAnalysis,
  createUserTariffSelection,
  getArmeniaRegionalBenchmark
} from '../src/domain/index.js';
import { getDefaultCalculatorSystem } from '../src/data/equipment/calculator/defaults.js';
import { getSolarPanels } from '../src/data/equipment/calculator/catalog.js';
import { calculatorModes } from '../src/content/calculator-modes.js';
import { createCalculatorSession } from '../src/ui/calculator-session.js';
import { formatConsumerCommercialRange } from '../src/ui/commercial-range.js';
import { createQuickAnalysisIdentity } from '../src/ui/quick-analysis-identity.js';
import {
  buildQuickResultMetrics,
  buildQuickLeadContext,
  shouldClearRefinementForRegion,
  validateQuickLeadForm
} from '../src/ui/quick-calculator.js';

const endpoint = 'https://site.example/api/quick-analysis';
const root = resolve(import.meta.dirname, '..');
const post = (body) =>
  new Request(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
const memoryKv = () => {
  const records = new Map();
  return {
    async get(key) {
      return records.get(key) ?? null;
    },
    async put(key, value) {
      records.set(key, value);
    }
  };
};
const pvgisEnv = {
  PVGIS_CACHE: memoryKv(),
  PVGIS_CACHE_SALT: 'quick-test-salt',
  PVGIS_ENDPOINT: 'https://pvgis.example/api'
};
const pvgisResponse = () =>
  new Response(
    JSON.stringify({
      inputs: { mounting_system: { fixed: { slope: { value: 31 }, azimuth: { value: 0 } } } },
      outputs: {
        totals: { fixed: { E_y: 1500 } },
        monthly: { fixed: Array.from({ length: 12 }, () => ({ E_m: 125 })) }
      }
    }),
    { headers: { 'content-type': 'application/json' } }
  );

test('Quick renders simple payback only when the system price is available', () => {
  const scenario = { financial: { paybackRangeYears: { min: 2.36, max: 3.32 } } };
  const commercialEstimate = {
    available: true,
    rangeAmd: { p25: 710000, p50: 760000, p75: 810000 }
  };
  const payback = (estimate) =>
    buildQuickResultMetrics({
      scenario,
      commercialEstimate: estimate,
      copy: calculatorModes.ru.quick,
      locale: 'ru-RU'
    }).metrics.find((m) => m.id === 'simple-payback');
  assert.equal(payback(commercialEstimate).value, '≈ 2,4–3,3 г.');
  assert.equal(payback({ available: false }), undefined);
});

test('Quick result presents only homeowner metrics and gates savings on a financial value', () => {
  const scenario = {
    system: { panelCount: 11, capacityKwp: 7.15 },
    generation: { annualKwh: 10_374 },
    coveragePercent: 100,
    financial: { annualSavingsAmd: 502_946, retailOffsetValueAmd: 502_946 }
  };
  const commercialEstimate = {
    available: true,
    rangeAmd: { p25: 2_000_000, p50: 2_100_000, p75: 2_200_000 }
  };

  for (const [language, locale] of [
    ['hy', 'hy-AM'],
    ['ru', 'ru-RU'],
    ['en', 'en-US']
  ]) {
    const copy = calculatorModes[language].quick;
    const summary = buildQuickResultMetrics({ scenario, commercialEstimate, copy, locale });

    assert.deepEqual(
      summary.metrics.map(({ id }) => id),
      [
        'panel-count',
        'recommended-power',
        'expected-production',
        'consumption-coverage',
        'estimated-annual-savings',
        'estimated-system-cost'
      ]
    );
    assert.deepEqual(
      summary.metrics.map(({ label }) => label),
      [copy.panels, copy.capacity, copy.generation, copy.coverage, copy.savings, copy.systemCost]
    );
    assert.equal(summary.savingsAvailable, true);
    assert.equal(summary.systemCostAvailable, true);
  }

  assert.deepEqual(
    buildQuickResultMetrics({
      scenario,
      commercialEstimate,
      copy: calculatorModes.en.quick,
      locale: 'en-US'
    }).metrics.map(({ value }) => value),
    [
      '11',
      '7.15 kWp',
      '10,374 kWh/year',
      '≈ 100%',
      '≈ 502,946 AMD/year',
      '2,000,000 ֏ – 2,200,000 ֏'
    ]
  );

  const withoutFinancialValue = buildQuickResultMetrics({
    scenario: {
      ...scenario,
      financial: { annualSavingsAmd: null, retailOffsetValueAmd: null }
    },
    commercialEstimate,
    copy: calculatorModes.en.quick,
    locale: 'en-US'
  });
  assert.equal(withoutFinancialValue.savingsAvailable, false);
  assert.equal(withoutFinancialValue.systemCostAvailable, true);
  assert.deepEqual(
    withoutFinancialValue.metrics.map(({ id }) => id),
    [
      'panel-count',
      'recommended-power',
      'expected-production',
      'consumption-coverage',
      'estimated-system-cost'
    ]
  );
});

test('Quick excludes equipment, environmental and provenance blocks while Professional keeps equipment', async () => {
  const [quick, professional] = await Promise.all([
    readFile(resolve(root, 'src/ui/quick-calculator.js'), 'utf8'),
    readFile(resolve(root, 'src/ui/calculator/results-view.js'), 'utf8')
  ]);

  for (const forbidden of [
    'quickEquipmentRecommendation',
    'quickCalculationBasis',
    'equipmentRecommendation',
    'calculationBasis',
    'avoidedCo2Tons',
    'treeEquivalent',
    'solarModule',
    'inverter'
  ]) {
    assert.equal(quick.includes(forbidden), false, `Quick result exposes ${forbidden}`);
  }
  assert.match(professional, /analysis\.equipmentRecommendation/u);
  assert.match(professional, /equipmentRecommendationCards/u);
});

test('regional configuration has exactly eleven labelled Armenia benchmarks and never represents a property', () => {
  assert.equal(ARMENIA_REGIONAL_BENCHMARKS.length, 11);
  const yerevan = getArmeniaRegionalBenchmark('yerevan');
  assert.deepEqual(yerevan.coordinates, { latitude: 40.1792, longitude: 44.4991 });
  assert.match(yerevan.rationale, /not a property location/iu);
});

test('regional quick analysis delegates unchanged sizing, budget and finance formulas to the shared engine', () => {
  const region = getArmeniaRegionalBenchmark('yerevan');
  const input = {
    consumption: { averageMonthlyKwh: 1000 },
    tariffSelection: createUserTariffSelection({ rateAmdPerKwh: 45 }),
    production: {
      annualYieldKwhPerKwp: 1500,
      monthlyYieldFactors: Array(12).fill(125),
      source: { kind: 'provider', status: 'confirmed' }
    },
    priceBook: YOURENERGY_OWNER_MANAGED_PRICEBOOK,
    effectiveDate: '2026-08-31'
  };
  const quick = buildRegionalQuickAnalysis({ region, ...input });
  const direct = buildSolarAnalysis({
    ...input,
    property: {
      address: 'Regional benchmark: yerevan',
      coordinates: { lat: 40.1792, lng: 44.4991 },
      confirmed: false,
      source: region.source
    },
    roof: {},
    system: getDefaultCalculatorSystem(),
    scope: 'regional-preliminary',
    limitations: [
      'REGIONAL_REFERENCE_POINT_NOT_PROPERTY_LOCATION',
      'ROOF_AREA_ORIENTATION_TILT_AND_SHADING_NOT_INCLUDED',
      'FINAL_SYSTEM_REQUIRES_PROPERTY_REFINEMENT'
    ],
    assumptions: ['REGIONAL_PVGIS_BENCHMARK']
  });
  assert.equal(quick.scope, 'regional-preliminary');
  assert.equal(quick.property.confirmed, false);
  assert.deepEqual(quick.selectedScenario, direct.selectedScenario);
  assert.equal(quick.dataCompleteness.level, 'preliminary');
});

test('quick endpoint accepts a bill without tariff UI and resolves the automatic standard tariff', async () => {
  let fetchCalls = 0;
  const billOnly = await quickOnRequest({
    request: post({ regionId: 'yerevan', consumption: { averageMonthlyBillAmd: 30000 } }),
    env: pvgisEnv,
    fetch: async () => {
      fetchCalls += 1;
      return pvgisResponse();
    }
  });
  const billBody = await billOnly.json();
  assert.equal(billOnly.status, 200);
  assert.equal(fetchCalls, 1);
  assert.equal(billBody.data.analysis.consumption.kind, 'estimated-from-monthly-bill');
  assert.equal(billBody.data.analysis.financial.tariff.kind, 'automatic-standard-residential');

  const usage = await quickOnRequest({
    request: post({ regionId: 'yerevan', consumption: { averageMonthlyKwh: 1000 } }),
    env: pvgisEnv,
    fetch: async () => {
      fetchCalls += 1;
      return pvgisResponse();
    }
  });
  const body = await usage.json();
  assert.equal(usage.status, 200);
  assert.equal(body.data.analysis.scope, 'regional-preliminary');
  assert.equal(body.data.analysis.financial.tariff.kind, 'automatic-standard-residential');
  assert.equal(body.data.analysis.financial.tariff.tariffId, 'standard-over-400');
  assert.equal(body.data.analysis.selectedScenario.financial.annualSavingsAmd, null);
  assert.ok(body.data.analysis.selectedScenario.financial.annualSavingsRangeAmd.min > 0);

  const unavailable = await quickOnRequest({
    request: post({ regionId: 'ararat', consumption: { averageMonthlyKwh: 1000 } }),
    env: {
      PVGIS_CACHE: memoryKv(),
      PVGIS_CACHE_SALT: 'failure-salt',
      PVGIS_ENDPOINT: 'https://pvgis.example/api'
    },
    fetch: async () => {
      throw new TypeError('offline');
    }
  });
  const unavailableBody = await unavailable.json();
  assert.equal(unavailable.status, 200);
  const fallback = unavailableBody.data.analysis;
  assert.equal(fallback.production.source.provider, 'Global Solar Atlas');
  assert.equal(fallback.production.annualYieldKwhPerKwp, 1608.376);
  assert.ok(fallback.assumptions.includes('REGIONAL_SOLAR_ATLAS_BENCHMARK'));
  assert.equal(fallback.property.confirmed, false);
  assert.equal(fallback.selectedScenario.generation.monthlyKwh.length, 12);
});

test('Quick server ignores browser-supplied official registry descriptors and cannot be spoofed', async () => {
  const response = await quickOnRequest({
    request: post({
      regionId: 'yerevan',
      consumption: { averageMonthlyBillAmd: 30_000 },
      tariff: { tariffId: 'standard-201-to-400', period: 'night', rateAmdPerKwh: null }
    }),
    env: { ...pvgisEnv, PVGIS_CACHE: memoryKv() },
    fetch: async () => pvgisResponse()
  });
  const body = await response.json();
  const tariff = body.data.analysis.financial.tariff;

  assert.equal(response.status, 200);
  assert.equal(tariff.kind, 'automatic-standard-residential');
  assert.equal(tariff.tariffId, 'standard-over-400');
  assert.equal(tariff.period, 'day-night-range');
  assert.equal(tariff.customerType, 'standard');
  assert.equal(tariff.revision, ARMENIA_TARIFF_DATASET.revision);
  assert.equal(tariff.rateAmdPerKwh, null);
  assert.equal(tariff.minRateAmdPerKwh, 43.48);
  assert.equal(tariff.maxRateAmdPerKwh, 53.48);
  assert.equal(body.data.analysis.consumption.kind, 'estimated-from-monthly-bill');
});

test('Quick bill plus actual kWh uses kWh for sizing and bill divided by kWh for finance', async () => {
  const analyze = async (payload) => {
    const response = await quickOnRequest({
      request: post({ regionId: 'yerevan', ...payload }),
      env: { ...pvgisEnv, PVGIS_CACHE: memoryKv() },
      fetch: async () => pvgisResponse()
    });
    assert.equal(response.status, 200);
    return (await response.json()).data.analysis;
  };
  const standard = await analyze({ consumption: { averageMonthlyKwh: 310 } });
  const observed = await analyze({
    consumption: { averageMonthlyBillAmd: 15_000, billedKwh: 310 },
    financialRate: {
      sourceType: 'bill-derived-effective-rate',
      effectiveRateAmdPerKwh: 1
    }
  });

  assert.equal(observed.consumption.averageMonthlyKwh, 310);
  assert.equal(observed.consumption.averageMonthlyBillAmd, 15_000);
  assert.equal(observed.financial.tariff.kind, 'bill-derived');
  assert.equal(observed.financial.tariff.sourceType, 'bill-derived-effective-rate');
  assert.equal(observed.financial.tariff.effectiveRateAmdPerKwh, 15_000 / 310);
  assert.equal(
    observed.selectedScenario.system.capacityKwp,
    standard.selectedScenario.system.capacityKwp
  );
  assert.equal(typeof observed.selectedScenario.financial.retailOffsetValueAmd, 'number');
  assert.equal(standard.selectedScenario.financial.retailOffsetValueAmd, null);
  assert.equal(typeof standard.selectedScenario.financial.retailOffsetValueRangeAmd?.min, 'number');
});

test('quick endpoint reports missing cache and unsafe provider configuration without a fallback result', async () => {
  const cacheMissing = await quickOnRequest({
    request: post({ regionId: 'yerevan', consumption: { averageMonthlyKwh: 850 } }),
    env: {}
  });
  const cacheMissingBody = await cacheMissing.json();
  assert.equal(cacheMissing.status, 503);
  assert.equal(cacheMissingBody.error.code, 'PVGIS_CACHE_NOT_CONFIGURED');
  assert.equal(cacheMissingBody.data, undefined);

  const providerInvalid = await quickOnRequest({
    request: post({ regionId: 'yerevan', consumption: { averageMonthlyKwh: 850 } }),
    env: {
      PVGIS_CACHE: memoryKv(),
      PVGIS_CACHE_SALT: 'provider-config-test',
      PVGIS_ENDPOINT: 'http://unsafe.example/pvgis'
    }
  });
  const providerInvalidBody = await providerInvalid.json();
  assert.equal(providerInvalid.status, 503);
  assert.equal(providerInvalidBody.error.code, 'PVGIS_NOT_CONFIGURED');
  assert.equal(providerInvalidBody.data, undefined);
});

test('one temporary session carries quick values to refinement and professional routes without a File object', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  const session = createCalculatorSession({ storage });
  session.write({
    regionId: 'kotayk',
    consumption: { mode: 'usage', averageMonthlyKwh: 850 },
    financialRate: {
      mode: 'custom-effective',
      sourceType: 'user-provided-effective-rate',
      effectiveRateAmdPerKwh: 45
    },
    property: { coordinates: { lat: 40.27, lng: 44.63 }, confirmed: true },
    roof: { points: [{ lat: 40.27, lng: 44.63 }], complete: false },
    selectedBillFile: { name: 'private.pdf' }
  });
  const restored = session.read();
  assert.equal(restored.regionId, 'kotayk');
  assert.equal(restored.consumption.averageMonthlyKwh, 850);
  assert.deepEqual(restored.property.coordinates, { lat: 40.27, lng: 44.63 });
  assert.equal('selectedBillFile' in restored, false);
  session.write({ currentStep: 3 });
  assert.equal(session.read().currentStep, 3);
  session.clear();
  assert.equal(session.read().currentStep, 0);
  assert.equal(session.read().professionalAnalysis, null);
});

test('a detailed roof result preserves its compatible quick result for a simple comparison', () => {
  const values = new Map();
  const session = createCalculatorSession({
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
  });
  const quickState = {
    regionId: 'yerevan',
    consumption: { mode: 'usage', averageMonthlyKwh: 850 },
    financialRate: {
      mode: 'custom-effective',
      sourceType: 'user-provided-effective-rate',
      effectiveRateAmdPerKwh: 45
    }
  };
  session.write({
    ...quickState,
    quickAnalysis: {
      scope: 'regional-preliminary',
      schemaVersion: ANALYSIS_SCHEMA_VERSION,
      selectedScenario: { id: 'quick' }
    },
    quickAnalysisStatus: 'complete',
    quickAnalysisIdentity: createQuickAnalysisIdentity({
      regionId: quickState.regionId,
      consumption: quickState.consumption,
      financialRate: quickState.financialRate
    })
  });
  session.write({
    professionalAnalysis: { scope: 'manual-roof-plane', selectedScenario: { id: 'refined' } },
    professionalAnalysisIdentity: 'refined-inputs'
  });
  const restored = session.read();
  assert.equal(restored.quickAnalysis.selectedScenario.id, 'quick');
  assert.equal(restored.professionalAnalysis.selectedScenario.id, 'refined');
});

test('selecting a calculation panel invalidates cached sizing results but keeps visitor inputs', () => {
  const values = new Map();
  const session = createCalculatorSession({
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
  });
  const defaultSystem = getDefaultCalculatorSystem();
  const selectedPanel = getSolarPanels()[1];
  const quickState = {
    regionId: 'yerevan',
    consumption: { mode: 'usage', averageMonthlyKwh: 850 },
    financialRate: {
      mode: 'custom-effective',
      sourceType: 'user-provided-effective-rate',
      effectiveRateAmdPerKwh: 45
    }
  };
  session.write({
    ...quickState,
    roof: { areaSqm: 100, complete: true },
    selectedPanelId: defaultSystem.equipment.panelId,
    quickAnalysis: {
      scope: 'regional-preliminary',
      schemaVersion: ANALYSIS_SCHEMA_VERSION,
      selectedScenario: { system: defaultSystem }
    },
    quickAnalysisStatus: 'complete',
    quickAnalysisIdentity: createQuickAnalysisIdentity({
      regionId: quickState.regionId,
      consumption: quickState.consumption,
      financialRate: quickState.financialRate
    }),
    professionalAnalysis: { scope: 'manual-roof-plane', equipment: defaultSystem.equipment },
    professionalAnalysisStatus: 'complete',
    professionalAnalysisIdentity: 'prior-panel',
    professionalSolarPassport: { analysis: { equipment: defaultSystem.equipment } }
  });

  session.selectPanel(selectedPanel.id);
  const restored = session.read();

  assert.equal(restored.selectedPanelId, selectedPanel.id);
  assert.equal(restored.consumption.averageMonthlyKwh, 850);
  assert.equal(restored.roof.areaSqm, 100);
  assert.equal(restored.quickAnalysis.scope, 'regional-preliminary');
  assert.equal(restored.professionalAnalysis, null);
  assert.equal(restored.professionalAnalysisStatus, 'idle');
  assert.equal(restored.professionalSolarPassport, null);
});

test('changing the regional starting point never carries an old roof into the new estimate', () => {
  assert.equal(shouldClearRefinementForRegion('yerevan', 'yerevan'), false);
  assert.equal(shouldClearRefinementForRegion('yerevan', 'syunik'), true);
  assert.equal(shouldClearRefinementForRegion(null, 'yerevan'), false);
});

test('Quick lead validation and context include only the permitted result summary', () => {
  assert.equal(validateQuickLeadForm({ name: 'A', phone: '+374 91 095950' }).valid, false);
  assert.equal(validateQuickLeadForm({ name: 'Arman', phone: 'not-a-phone' }).field, 'phone');
  assert.deepEqual(
    validateQuickLeadForm({
      name: ' Arman  Petrosyan ',
      phone: '+374 91 095950',
      message: ' Please call '
    }),
    {
      valid: true,
      field: null,
      values: { name: 'Arman Petrosyan', phone: '+374 91 095950', message: 'Please call' }
    }
  );

  const context = buildQuickLeadContext({
    locale: 'ru-RU',
    state: {
      regionId: 'yerevan',
      consumption: { mode: 'usage', averageMonthlyKwh: 850 },
      property: { address: 'Must not leave the browser', coordinates: { lat: 40.18, lng: 44.51 } },
      roof: { points: [{ lat: 40.18, lng: 44.51 }] },
      financialRate: {
        mode: 'custom-effective',
        sourceType: 'user-provided-effective-rate',
        effectiveRateAmdPerKwh: 45
      }
    },
    analysis: {
      scope: 'regional-preliminary',
      regionalBenchmark: { id: 'yerevan' },
      consumption: { annualKwh: 10_200 },
      production: { source: { provider: 'PVGIS' } },
      commercialEstimate: {
        available: true,
        rangeAmd: { p25: 2_000_000, p50: 2_100_000, p75: 2_200_000 }
      },
      selectedScenario: {
        id: 'balanced',
        system: { capacityKwp: 6.96 },
        generation: { annualKwh: 10_440 }
      }
    }
  });

  assert.deepEqual(context, {
    locale: 'ru-RU',
    region: 'yerevan',
    consumption: {
      mode: 'usage',
      averageMonthlyBillAmd: null,
      averageMonthlyKwh: 850,
      annualKwh: 10_200
    },
    selectedScenario: 'balanced',
    capacityKwp: 6.96,
    annualGenerationKwh: 10_440,
    budgetRangeAmd: { p25: 2_000_000, p50: 2_100_000, p75: 2_200_000 },
    source: 'PVGIS',
    scope: 'regional-preliminary'
  });
  assert.equal('property' in context, false);
  assert.equal('roof' in context, false);
  assert.equal('effectiveRateOverride' in context, false);
});

test('Quick lead form has accessible loading, success, error and double-submit safeguards', async () => {
  const [template, controller] = await Promise.all([
    readFile(resolve(root, 'src/templates/calculator-quick.hbs'), 'utf8'),
    readFile(resolve(root, 'src/ui/quick-calculator.js'), 'utf8')
  ]);
  for (const marker of [
    'data-quick-lead-open',
    'data-quick-lead-dialog',
    'data-quick-lead-form',
    'data-quick-lead-status',
    'data-quick-lead-success',
    'data-quick-lead-content',
    'data-quick-lead-dismiss',
    "aria-live='polite'"
  ]) {
    assert.ok(template.includes(marker), `missing lead form marker: ${marker}`);
  }
  assert.match(controller, /if \(leadRequest \|\| leadComplete\) return;/u);
  assert.match(controller, /leadForm\.setAttribute\('aria-busy', 'true'\)/u);
  assert.match(controller, /leadSuccess\.hidden = false/u);
  assert.match(controller, /leadContent\.hidden = true/u);
  assert.match(controller, /leadDismiss\.hidden = true/u);
  assert.match(controller, /leadSuccess\.focus\(\)/u);
  assert.match(controller, /setLeadStatus\(copy\.lead\?\.unavailable, true\)/u);
});

test('consumer budget presentation uses only a preliminary range while the price book keeps percentiles', () => {
  const range = formatConsumerCommercialRange(
    { available: true, rangeAmd: { p25: 3_900_000, p50: 4_100_000, p75: 4_400_000 } },
    'en-US'
  );
  assert.equal(range, '3,900,000 ֏ – 4,400,000 ֏');
  assert.doesNotMatch(range, /P(?:25|50|75)/u);
  assert.equal(
    formatConsumerCommercialRange(
      {
        available: false,
        reason: 'PRICEBOOK_EXPIRED',
        rangeAmd: { p25: 3_900_000, p50: 4_100_000, p75: 4_400_000 }
      },
      'en-US'
    ),
    null
  );
});
