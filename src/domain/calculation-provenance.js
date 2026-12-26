import {
  cleanString,
  deepFreeze,
  toNonNegativeNumberOrNull,
  toPositiveNumberOrNull
} from './numbers.js';
import { calculatePreliminaryRoofCapacity } from './roof-capacity.js';

export const CALCULATION_BASIS_SOURCE_TYPE = Object.freeze({
  USER_INPUT: 'user-input',
  REGIONAL_REFERENCE: 'regional-reference',
  PVGIS_RESULT: 'pvgis-result',
  CATALOG_TECHNICAL_VALUE: 'catalog-technical-value',
  CALCULATOR_ASSUMPTION: 'calculator-assumption',
  REGISTRY_VALUE: 'registry-value',
  PRELIMINARY_RECOMMENDATION: 'preliminary-recommendation',
  UNAVAILABLE: 'unavailable'
});

const sourceReference = (source) => ({
  kind: cleanString(source?.kind) ?? 'unavailable',
  status: cleanString(source?.status) ?? 'unavailable',
  provider: cleanString(source?.provider),
  reference: cleanString(source?.reference),
  verifiedAt: cleanString(source?.verifiedAt)
});

const catalogReference = (productId) => ({
  kind: 'catalog',
  status: 'confirmed',
  provider: 'equipment-catalog',
  reference: productId,
  verifiedAt: null
});

const catalogProduct = (recommendation) => {
  const productId = cleanString(recommendation?.productId);
  return productId
    ? {
        productId,
        brand: cleanString(recommendation?.brand),
        productName: cleanString(recommendation?.productName),
        model: cleanString(recommendation?.model),
        source: catalogReference(productId)
      }
    : null;
};

const pvgisConfiguration = (value) => {
  const systemLossPercent = toNonNegativeNumberOrNull(value?.systemLossPercent);
  const mountingPlace = cleanString(value?.mountingPlace);
  const arrayTiltDegrees = toNonNegativeNumberOrNull(value?.arrayTiltDegrees);
  const arrayAzimuthDegrees = toNonNegativeNumberOrNull(value?.arrayAzimuthDegrees);
  return systemLossPercent === null &&
    mountingPlace === null &&
    arrayTiltDegrees === null &&
    arrayAzimuthDegrees === null
    ? null
    : { systemLossPercent, mountingPlace, arrayTiltDegrees, arrayAzimuthDegrees };
};

/**
 * Produces a presentation-safe provenance summary from the exact values that
 * entered a completed calculation. It refers to catalog records by stable ID
 * and deliberately does not copy catalog specifications into configuration.
 */
export const buildCalculationBasis = ({
  scope,
  property,
  consumption,
  roof,
  production,
  equipment,
  equipmentRecommendation,
  financial,
  calculationConfig,
  regionalReference
} = {}) => {
  const regional = cleanString(scope) === 'regional-preliminary';
  const panelId = cleanString(equipment?.panelId);
  const panelWatts = toPositiveNumberOrNull(equipment?.panelWatts);
  const panelAreaSqm = toPositiveNumberOrNull(equipment?.panelAreaSqm);
  const inverter = catalogProduct(equipmentRecommendation?.inverter);
  const storage = catalogProduct(equipmentRecommendation?.storage);
  const mounting = catalogProduct(equipmentRecommendation?.mounting);
  const tariff = financial?.tariff ?? {};
  const surplus = financial?.surplusCompensation ?? {};
  const config = pvgisConfiguration(calculationConfig);
  const coordinates = property?.coordinates ?? null;
  const roofCapacity = calculatePreliminaryRoofCapacity({
    roofAreaSqm: roof?.areaSqm,
    projectedRoofAreaSqm: roof?.projectedAreaSqm,
    areaMethod: roof?.areaMethod,
    mountingMode: roof?.mountingMode,
    roofTiltDegrees: roof?.roofTiltDegrees ?? roof?.tiltDegrees,
    arrayTiltDegrees: roof?.arrayTiltDegrees,
    usableAreaRatio: roof?.usableAreaRatio,
    panelAreaSqm,
    panelWatts
  });

  return deepFreeze({
    coordinates:
      coordinates && Number.isFinite(coordinates.lat) && Number.isFinite(coordinates.lng)
        ? {
            sourceType: regional
              ? CALCULATION_BASIS_SOURCE_TYPE.REGIONAL_REFERENCE
              : CALCULATION_BASIS_SOURCE_TYPE.USER_INPUT,
            latitude: coordinates.lat,
            longitude: coordinates.lng,
            regionId: regional ? cleanString(regionalReference?.regionId) : null,
            source: sourceReference(property?.source)
          }
        : null,
    consumption:
      toPositiveNumberOrNull(consumption?.annualKwh) === null
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.USER_INPUT,
            annualKwh: toPositiveNumberOrNull(consumption.annualKwh),
            source: sourceReference(consumption?.source)
          },
    solarYield:
      toPositiveNumberOrNull(production?.annualYieldKwhPerKwp) === null
        ? null
        : {
            sourceType:
              production?.source?.provider === 'PVGIS'
                ? CALCULATION_BASIS_SOURCE_TYPE.PVGIS_RESULT
                : production?.source?.provider === 'Global Solar Atlas'
                  ? CALCULATION_BASIS_SOURCE_TYPE.REGIONAL_REFERENCE
                  : CALCULATION_BASIS_SOURCE_TYPE.UNAVAILABLE,
            annualYieldKwhPerKwp: toPositiveNumberOrNull(production?.annualYieldKwhPerKwp),
            source: sourceReference(production?.source),
            configuration: config
          },
    roof:
      roof?.areaSqm === null || roof?.areaSqm === undefined
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.USER_INPUT,
            areaSqm: toPositiveNumberOrNull(roof.areaSqm),
            areaMethod: cleanString(roof.areaMethod),
            roofTiltDegrees: toNonNegativeNumberOrNull(roof.roofTiltDegrees ?? roof.tiltDegrees),
            roofAzimuthDegrees: toNonNegativeNumberOrNull(
              roof.roofAzimuthDegrees ?? roof.orientationDegrees
            ),
            arrayTiltDegrees: toNonNegativeNumberOrNull(roof.arrayTiltDegrees),
            arrayAzimuthDegrees: toNonNegativeNumberOrNull(roof.arrayAzimuthDegrees),
            mountingMode: cleanString(roof.mountingMode),
            source: sourceReference(roof.source)
          },
    elevatedRowDensity:
      roofCapacity?.mountingMode !== 'elevated'
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.CALCULATOR_ASSUMPTION,
            layoutType: roofCapacity.layoutType,
            layoutGcr: roofCapacity.layoutGcr,
            limitProfileAngleDegrees: roofCapacity.limitProfileAngleDegrees,
            preliminaryModuleAreaSqm: roofCapacity.preliminaryModuleAreaSqm
          },
    usableRoofRatio:
      roof?.mountingMode === 'elevated' || toPositiveNumberOrNull(roof?.usableAreaRatio) === null
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.CALCULATOR_ASSUMPTION,
            ratio: toPositiveNumberOrNull(roof.usableAreaRatio)
          },
    solarModule:
      !panelId || panelWatts === null || panelAreaSqm === null
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.CATALOG_TECHNICAL_VALUE,
            productId: panelId,
            brand: cleanString(equipment?.panelBrand),
            model: cleanString(equipment?.panelModel),
            panelWatts,
            panelAreaSqm,
            source: catalogReference(panelId)
          },
    inverter:
      inverter === null
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.PRELIMINARY_RECOMMENDATION,
            ...inverter,
            selectedAcPowerKw: toPositiveNumberOrNull(
              equipmentRecommendation?.inverter?.selectedAcPowerKw
            )
          },
    storage:
      storage === null
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.PRELIMINARY_RECOMMENDATION,
            ...storage,
            selectedUsableCapacityKwh: toPositiveNumberOrNull(
              equipmentRecommendation?.storage?.selectedUsableCapacityKwh
            )
          },
    mounting:
      mounting === null
        ? null
        : {
            sourceType: CALCULATION_BASIS_SOURCE_TYPE.PRELIMINARY_RECOMMENDATION,
            ...mounting,
            practicalInclinationDeg: toNonNegativeNumberOrNull(
              equipmentRecommendation?.mounting?.practicalInclinationDeg
            )
          },
    tariff: {
      sourceType:
        tariff.tariffSource === 'actual-day-night'
          ? CALCULATION_BASIS_SOURCE_TYPE.USER_INPUT
          : tariff.kind === 'automatic-standard-residential'
            ? CALCULATION_BASIS_SOURCE_TYPE.REGISTRY_VALUE
            : tariff.kind === 'user' || tariff.kind === 'bill-derived'
              ? CALCULATION_BASIS_SOURCE_TYPE.USER_INPUT
              : CALCULATION_BASIS_SOURCE_TYPE.UNAVAILABLE,
      tariffId: cleanString(tariff.tariffId),
      revision: cleanString(tariff.revision),
      customerType: cleanString(tariff.customerType),
      period: cleanString(tariff.period),
      tariffSource: cleanString(tariff.tariffSource),
      billAmd: toPositiveNumberOrNull(tariff.billAmd),
      billedKwh: toPositiveNumberOrNull(tariff.billedKwh),
      rateAmdPerKwh: toPositiveNumberOrNull(tariff.rateAmdPerKwh),
      effectiveRateAmdPerKwh: toPositiveNumberOrNull(tariff.effectiveRateAmdPerKwh),
      minRateAmdPerKwh: toPositiveNumberOrNull(tariff.minRateAmdPerKwh),
      maxRateAmdPerKwh: toPositiveNumberOrNull(tariff.maxRateAmdPerKwh),
      dayRateAmdPerKwh: toPositiveNumberOrNull(tariff.dayRateAmdPerKwh),
      nightRateAmdPerKwh: toPositiveNumberOrNull(tariff.nightRateAmdPerKwh),
      bracketMinMonthlyKwh: toNonNegativeNumberOrNull(tariff.bracketMinMonthlyKwh),
      bracketMinMonthlyKwhInclusive: tariff.bracketMinMonthlyKwhInclusive !== false,
      bracketMaxMonthlyKwh: toNonNegativeNumberOrNull(tariff.bracketMaxMonthlyKwh),
      accuracy: cleanString(tariff.accuracy),
      monthlyTariffs: Array.isArray(tariff.monthlyTariffs)
        ? tariff.monthlyTariffs.map((month) => ({
            monthIndex: toNonNegativeNumberOrNull(month.monthIndex),
            monthlyKwh: toNonNegativeNumberOrNull(month.monthlyKwh),
            tariffId: cleanString(month.tariffId),
            minRateAmdPerKwh: toPositiveNumberOrNull(month.minRateAmdPerKwh),
            maxRateAmdPerKwh: toPositiveNumberOrNull(month.maxRateAmdPerKwh)
          }))
        : null,
      source: sourceReference(tariff.source)
    },
    surplusCompensation: {
      sourceType:
        surplus.kind === 'registry'
          ? CALCULATION_BASIS_SOURCE_TYPE.REGISTRY_VALUE
          : CALCULATION_BASIS_SOURCE_TYPE.UNAVAILABLE,
      id: cleanString(surplus.id),
      revision: cleanString(surplus.revision),
      rateAmdPerKwh: toNonNegativeNumberOrNull(surplus.rateAmdPerKwh),
      source: sourceReference(surplus.source)
    }
  });
};
