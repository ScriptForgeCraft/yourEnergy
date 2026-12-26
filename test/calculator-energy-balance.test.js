import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateArmeniaNetMeteringSettlement } from '../src/domain/solar-analysis.js';
import { consumptionBreakdown } from '../src/ui/calculator/energy-balance.js';

test('later surplus cannot erase energy bought at the start of the settlement year', () => {
  const demand = Array(12).fill(0);
  demand[4] = 1000;
  const settlement = calculateArmeniaNetMeteringSettlement({
    monthlyConsumptionKwh: demand,
    monthlyGenerationKwh: Array(12).fill(100)
  });
  const { coveredKwh, remainingKwh } = consumptionBreakdown({
    energyBalance: { annualConsumptionKwh: 1000, ...settlement }
  });
  assert.equal(coveredKwh, 100);
  assert.equal(remainingKwh, 900);
  assert.equal(remainingKwh, settlement.gridPurchaseKwh);
  assert.equal(coveredKwh + settlement.surplusEnergyKwh, 1200);
});
test('unknown settlement does not imply zero purchases and floating errors cannot make them negative', () => {
  assert.deepEqual(consumptionBreakdown({ energyBalance: { annualConsumptionKwh: 10 } }), {
    coveredKwh: null,
    remainingKwh: null
  });
  assert.equal(
    consumptionBreakdown({
      energyBalance: { annualConsumptionKwh: 10, offsetEnergyKwh: 10.00000000001 }
    }).remainingKwh,
    0
  );
});
