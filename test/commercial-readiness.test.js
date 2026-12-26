import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCalculatorInputNumber,
  isCalculatorInputInRange
} from '../src/domain/calculator-inputs.js';
import {
  suggestStandardTariff,
  createAutomaticStandardResidentialTariff
} from '../src/domain/tariffs.js';
import { validPhone } from '../src/domain/phone.js';
import {
  normalizeConsumption,
  buildSolarAnalysis,
  buildCommercialEstimate,
  YOURENERGY_OWNER_MANAGED_PRICEBOOK
} from '../src/domain/index.js';
import { getDefaultCalculatorSystem } from '../src/data/equipment/calculator/defaults.js';
import { ARMENIA_REGIONAL_BENCHMARKS } from '../src/data/regions/armenia.js';
import { getRegionalAtlasProduction } from '../src/data/regions/solar-atlas.js';
import { calculateArmeniaNetMeteringSettlement } from '../src/domain/solar-analysis.js';

test('rejects invalid groups, sparse profiles, non-finite numbers and unknown field names', () => {
  const field = 'annualConsumptionKwh';
  for (const raw of [
    '',
    '1 23',
    '10 0',
    '1\n000',
    '-1',
    0,
    null,
    undefined,
    NaN,
    Infinity,
    100000001,
    '1e4'
  ]) {
    assert.equal(getCalculatorInputNumber(raw, field), null, String(raw));
  }
  for (const raw of ['2', true, NaN, Infinity, undefined])
    assert.equal(isCalculatorInputInRange(raw, field), false);
  for (const unknown of ['constructor', '__proto__', 'unexpected'])
    assert.equal(getCalculatorInputNumber('4', unknown), null);
  assert.equal(getCalculatorInputNumber('100 000 000', field), 100000000);
  assert.equal(getCalculatorInputNumber('25\u202f500,50', field), 25500.5);
  const sparse = Array(12);
  sparse[0] = 300;
  assert.equal(normalizeConsumption({ monthlyKwh: sparse }).available, false);
  assert.equal(
    calculateArmeniaNetMeteringSettlement({
      monthlyConsumptionKwh: sparse,
      monthlyGenerationKwh: Array(12).fill(1)
    }),
    null
  );
});
test('contact formatting cannot replace digits', () => {
  for (const phone of ['-----1', '++37412345678', '( )000', '1234567890123456'])
    assert.equal(validPhone(phone), false);
  assert.ok(validPhone('+374 (91) 123-456'));
});
test('price is monotone as panels are added and has no owner-imposed expiry', () => {
  let previous = 0;
  for (let count = 1; count <= 230; count++) {
    const result = buildCommercialEstimate({
      capacityKwp: count * 0.65,
      priceBook: YOURENERGY_OWNER_MANAGED_PRICEBOOK,
      at: '2031-01-01'
    });
    assert.equal(result.available, true);
    assert.ok(result.rangeAmd.p25 <= result.primaryAmd && result.rangeAmd.p75 >= result.primaryAmd);
    assert.ok(result.primaryAmd > previous);
    previous = result.primaryAmd;
  }
  assert.equal(
    buildCommercialEstimate({
      capacityKwp: Number.MAX_VALUE,
      priceBook: YOURENERGY_OWNER_MANAGED_PRICEBOOK,
      at: '2031-01-01'
    }).available,
    false
  );
});
test('all regional yields preserve seasonal variation and exact panel multiples', () => {
  assert.equal(ARMENIA_REGIONAL_BENCHMARKS.length, 11);
  for (const region of ARMENIA_REGIONAL_BENCHMARKS) {
    const production = getRegionalAtlasProduction(region);
    const factors = production.monthlyYieldFactors;
    assert.equal(factors.length, 12);
    assert.ok(factors[6] > factors[0]);
    assert.ok(Math.abs(factors.reduce((a, b) => a + b, 0) - production.annualYieldKwhPerKwp) < 0.1);
    for (const count of [1, 7, 16, 24, 47]) {
      const annualKwh = count * 0.65 * production.annualYieldKwhPerKwp;
      const calc = (extra) =>
        buildSolarAnalysis({
          consumption: { annualKwh: annualKwh + extra },
          production,
          system: getDefaultCalculatorSystem(),
          effectiveDate: '2026-12-26',
          priceBook: YOURENERGY_OWNER_MANAGED_PRICEBOOK
        }).selectedScenario;
      const exact = calc(0);
      assert.equal(exact.system.panelCount, count, region.id);
      assert.equal(calc(0.01).system.panelCount, count + 1);
      assert.ok(
        Math.abs(exact.generation.monthlyKwh.reduce((a, b) => a + b, 0) - annualKwh) < 1e-6
      );
    }
  }
});

test('the open-ended household tariff remains usable across a calendar rollover', () => {
  for (const [kwh, day, night] of [
    [200, 46.48, 36.48],
    [201, 48.48, 38.48],
    [400, 48.48, 38.48],
    [401, 53.48, 43.48]
  ]) {
    const tariff = suggestStandardTariff(kwh, undefined, '2027-01-01');
    assert.deepEqual([tariff.dayRate, tariff.nightRate], [day, night]);
  }
});

test('simple payback combines price and savings extremes without surplus revenue', () => {
  const scenario = buildSolarAnalysis({
    consumption: { averageMonthlyKwh: 400 },
    tariffSelection: createAutomaticStandardResidentialTariff(400),
    production: getRegionalAtlasProduction(
      ARMENIA_REGIONAL_BENCHMARKS.find((r) => r.id === 'yerevan')
    ),
    system: getDefaultCalculatorSystem(),
    effectiveDate: '2026-12-26',
    priceBook: YOURENERGY_OWNER_MANAGED_PRICEBOOK
  }).selectedScenario;
  const { annualSavingsRangeAmd, paybackRangeYears } = scenario.financial;
  assert.equal(scenario.system.panelCount, 5);
  assert.equal(paybackRangeYears.min, 590000 / annualSavingsRangeAmd.max);
  assert.equal(paybackRangeYears.max, 670000 / annualSavingsRangeAmd.min);
});

test('malformed commercial deadlines cannot turn into an unlimited date', () => {
  for (const field of ['validUntil', 'reviewBy']) {
    const priceBook = { ...YOURENERGY_OWNER_MANAGED_PRICEBOOK, [field]: '2026-02-30' };
    assert.equal(
      buildCommercialEstimate({ capacityKwp: 3.9, priceBook, at: '2026-12-26' }).available,
      false
    );
  }
});
