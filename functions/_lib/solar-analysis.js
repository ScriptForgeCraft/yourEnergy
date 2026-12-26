import {
  ARMENIA_GRID_CO2_FACTOR,
  EPA_URBAN_TREE_CO2_EQUIVALENCY,
  PRELIMINARY_ELEVATED_LIMIT_PROFILE_ANGLE_DEGREES,
  PRELIMINARY_USABLE_ROOF_RATIO,
  PriceBookRepository,
  buildSolarAnalysis
} from '../../src/domain/index.js';
import { getCalculatorInputNumber } from '../../src/domain/calculator-inputs.js';
import {
  getCalculatorSystemForPanel,
  getDefaultCalculatorSystem
} from '../../src/data/equipment/calculator/defaults.js';
import { ApiError } from './http.js';
import { resolveFinancialCalculation } from './financial-rate.js';

const cleanString = (value, maximum = 220) =>
  typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim().slice(0, maximum) || null : null;

// The browser may choose a stable catalogue ID, but never supplies technical
// panel values. Missing selection retains the configured default; a supplied
// unknown or malformed ID is rejected rather than silently changing hardware.
const calculatorSystemForBody = (body) => {
  const rawPanelId = body?.equipment?.panelId;
  if (rawPanelId === undefined || rawPanelId === null || rawPanelId === '') {
    return getDefaultCalculatorSystem();
  }
  const panelId = cleanString(rawPanelId, 160);
  const system = panelId ? getCalculatorSystemForPanel(panelId) : null;
  if (!system) throw new ApiError('INVALID_INPUT');
  return system;
};

const priceBookRepository = new PriceBookRepository();

// Conservative, server-owned assumptions make a manually outlined roof part
// of the preliminary capacity constraint without presenting it as a layout.
const MAX_PROJECTED_AREA_TILT_DEGREES = 75;

const positiveRoofArea = (value) => getCalculatorInputNumber(value, 'roofAreaSqm');

const validAreaMethod = (value) =>
  value === 'map-projected' || value === 'measured-plane' ? value : null;

const validMountingMode = (value) =>
  value === 'roof-parallel' || value === 'elevated' ? value : null;

const roofAreaFromBody = (body, validatedInput) => {
  const method = validAreaMethod(body?.roof?.areaMethod);
  const mountingMode = validMountingMode(body?.roof?.mountingMode);
  const projectedAreaSqm = positiveRoofArea(body?.roof?.projectedAreaSqm ?? body?.roof?.areaSqm);
  const measuredPlaneAreaSqm = positiveRoofArea(body?.roof?.planeAreaSqm);
  if (!method || !mountingMode) throw new ApiError('INVALID_INPUT');

  if (method === 'measured-plane') {
    if (measuredPlaneAreaSqm === null) throw new ApiError('INVALID_INPUT');
    return {
      method,
      mountingMode,
      projectedAreaSqm: null,
      planeAreaSqm: measuredPlaneAreaSqm
    };
  }

  if (projectedAreaSqm === null) throw new ApiError('INVALID_INPUT');
  if (validatedInput.roof.tiltDegrees >= MAX_PROJECTED_AREA_TILT_DEGREES) {
    throw new ApiError('ROOF_AREA_REQUIRES_MEASURED_PLANE');
  }
  const cosine = Math.cos((validatedInput.roof.tiltDegrees * Math.PI) / 180);
  if (!Number.isFinite(cosine) || cosine <= 0)
    throw new ApiError('ROOF_AREA_REQUIRES_MEASURED_PLANE');
  return {
    method,
    mountingMode,
    projectedAreaSqm,
    planeAreaSqm: projectedAreaSqm / cosine
  };
};

const confirmedProperty = (body, validatedInput) => ({
  address: cleanString(body?.property?.address),
  coordinates: {
    lat: validatedInput.property.latitude,
    lng: validatedInput.property.longitude
  },
  // Confirmation is a user assertion, not a claim that the provider verified ownership.
  confirmed: body?.property?.confirmed === true,
  source: {
    kind: body?.property?.source === 'provider' ? 'provider' : 'manual',
    status: body?.property?.confirmed === true ? 'confirmed' : 'provided',
    provider: cleanString(body?.property?.provider, 100),
    reference: null,
    verifiedAt: cleanString(body?.property?.verifiedAt, 40)
  }
});

const confirmedRoof = (body, validatedInput, validatedArea = null, recommendedMounting = null) => {
  const area = validatedArea ?? roofAreaFromBody(body, validatedInput);
  const arrayTiltDegrees =
    area.mountingMode === 'roof-parallel'
      ? validatedInput.roof.tiltDegrees
      : (recommendedMounting?.arrayTiltDegrees ?? validatedInput.array?.tiltDegrees ?? null);
  const arrayAzimuthDegrees =
    area.mountingMode === 'roof-parallel'
      ? validatedInput.roof.azimuthDegrees
      : (recommendedMounting?.arrayAzimuthDegrees ?? validatedInput.array?.azimuthDegrees ?? null);
  return {
    areaSqm: area.planeAreaSqm,
    areaMethod: area.method,
    projectedAreaSqm: area.projectedAreaSqm,
    planeAreaSqm: area.planeAreaSqm,
    mountingMode: area.mountingMode,
    usableAreaRatio: PRELIMINARY_USABLE_ROOF_RATIO,
    roofAzimuthDegrees:
      validatedInput.roof.roofAzimuthDegrees ?? validatedInput.roof.azimuthDegrees,
    roofTiltDegrees: validatedInput.roof.roofTiltDegrees ?? validatedInput.roof.tiltDegrees,
    arrayAzimuthDegrees,
    arrayTiltDegrees,
    orientationDegrees: validatedInput.roof.azimuthDegrees,
    tiltDegrees: validatedInput.roof.tiltDegrees,
    polygonComplete: body?.roof?.polygonComplete === true,
    source: {
      kind: 'manual',
      status: body?.roof?.polygonComplete === true ? 'confirmed' : 'provided',
      provider: null,
      reference: null,
      verifiedAt: null
    }
  };
};

/**
 * The browser guides this sequence, but the public endpoint must enforce it
 * too. This prevents a caller from obtaining what looks like a property-level
 * result before explicitly confirming a point and outlining a usable roof.
 */
export const validateP0AnalysisWorkflow = (body, validatedInput) => {
  const { consumption, tariffSelection } = resolveFinancialCalculation(body);
  const calculatorSystem = calculatorSystemForBody(body);
  const hasConfirmedProperty =
    body?.property?.confirmed === true &&
    (cleanString(body?.property?.address)?.length >= 5 || body?.property?.source === 'manual');
  const hasCompleteRoof =
    body?.roof?.polygonComplete === true ||
    validAreaMethod(body?.roof?.areaMethod) === 'measured-plane';

  if (
    !hasConfirmedProperty ||
    !hasCompleteRoof ||
    !consumption.available ||
    !tariffSelection.available
  ) {
    throw new ApiError('INVALID_INPUT');
  }

  return {
    consumption,
    tariffSelection,
    calculatorSystem,
    roofArea: roofAreaFromBody(body, validatedInput)
  };
};

/**
 * Joins a real PVGIS response with browser-confirmed inputs. A visitor may
 * supply a tariff copied from a bill; the server chooses any temporary
 * commercial price book itself and never accepts client-provided capex.
 */
export const buildP0SolarAnalysis = ({
  body,
  validatedInput,
  providerAnalysis,
  consumption = null,
  tariffSelection,
  roofArea,
  calculatorSystem,
  calculationConfig,
  effectiveDate = new Date()
}) => {
  const priceBook = priceBookRepository.getActive({
    region: 'AM',
    systemType: 'residential-grid-tied',
    at: effectiveDate
  });

  const analysis = buildSolarAnalysis({
    property: confirmedProperty(body, validatedInput),
    // Retain the already validated bill estimate so a discontinuity fallback
    // cannot be re-divided into a different bracket downstream.
    consumption: consumption ?? body?.consumption,
    roof: confirmedRoof(body, validatedInput, roofArea, providerAnalysis.recommendedMounting),
    production: {
      // P0 requests exactly 1 kWp, so PVGIS annual generation is a specific yield.
      annualYieldKwhPerKwp: providerAnalysis.generation.annualKwh,
      monthlyYieldFactors: providerAnalysis.generation.monthlyKwh,
      source: {
        kind: 'provider',
        status: 'confirmed',
        provider: 'PVGIS',
        reference: null,
        verifiedAt: providerAnalysis.sourceLedger?.[0]?.retrievedAt ?? new Date().toISOString()
      }
    },
    // The server resolves the automatic standard residential reference rate
    // from consumption. A visitor may override only with one effective rate.
    tariffSelection,
    system: calculatorSystem ?? calculatorSystemForBody(body),
    storageRequired: body?.storageRequired === true,
    // The browser never controls capex. A dated server-side price book is the
    // only provisional commercial source used in this P1 route.
    investment: {},
    priceBook,
    gridEmissionFactor: ARMENIA_GRID_CO2_FACTOR,
    treeEquivalency: EPA_URBAN_TREE_CO2_EQUIVALENCY,
    effectiveDate,
    scope: 'manual-roof-plane',
    dataCompleteness: 'preliminary',
    cache: providerAnalysis.cache ?? null,
    calculationConfig,
    providerRetrievedAt:
      providerAnalysis.providerRetrievedAt ??
      providerAnalysis.sourceLedger?.[0]?.retrievedAt ??
      null,
    mountingRecommendation: providerAnalysis.recommendedMounting ?? null,
    limitations: [
      'MANUAL_PROPERTY_POINT',
      'MANUAL_ROOF_PLANE',
      'LOCAL_OBSTACLES_SETBACKS_AND_ACCESS_NOT_SURVEYED',
      'STRUCTURAL_CAPACITY_WIND_SNOW_BALLAST_AND_ATTACHMENT_NOT_CONFIRMED',
      ...(body?.roof?.mountingMode === 'elevated'
        ? ['PVGIS_FREE_STANDING_BENCHMARK_FOR_ELEVATED_MOUNT']
        : ['ROOF_PARALLEL_MOUNT_REQUIRES_ENGINEER_CONFIRMATION'])
    ],
    assumptions: [
      'PVGIS_SYSTEM_LOSS_14_PERCENT',
      body?.roof?.mountingMode === 'elevated'
        ? 'PRELIMINARY_ELEVATED_SINGLE_DIRECTION_ROW_DENSITY'
        : `PRELIMINARY_ROOF_USABLE_AREA_${Math.round(PRELIMINARY_USABLE_ROOF_RATIO * 100)}_PERCENT`,
      ...(body?.roof?.mountingMode === 'elevated'
        ? [
            `PRELIMINARY_ELEVATED_LIMIT_PROFILE_ANGLE_${PRELIMINARY_ELEVATED_LIMIT_PROFILE_ANGLE_DEGREES}_DEGREES`,
            'PRELIMINARY_ROW_DENSITY_NOT_FINAL_PANEL_LAYOUT'
          ]
        : []),
      'PRELIMINARY_PANEL_FROM_EQUIPMENT_CATALOG',
      ...(body?.roof?.areaMethod === 'map-projected'
        ? ['MAP_PROJECTED_AREA_CONVERTED_TO_ROOF_PLANE']
        : ['USER_MEASURED_ROOF_PLANE_AREA'])
    ]
  });
  if (analysis.selectedScenario?.system?.maximumPanelCount === 0) {
    throw new ApiError('ROOF_NO_PANEL_FITS');
  }
  return analysis;
};
