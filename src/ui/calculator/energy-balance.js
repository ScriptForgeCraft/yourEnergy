// Excess earned later in the settlement year cannot offset earlier purchases.
export const consumptionBreakdown = (scenario) => {
  const { annualConsumptionKwh, offsetEnergyKwh } = scenario?.energyBalance ?? {};
  if (
    ![annualConsumptionKwh, offsetEnergyKwh].every((value) => Number.isFinite(value) && value >= 0)
  ) {
    return { coveredKwh: null, remainingKwh: null };
  }
  const coveredKwh = Math.min(annualConsumptionKwh, offsetEnergyKwh);
  return { coveredKwh, remainingKwh: annualConsumptionKwh - coveredKwh };
};
