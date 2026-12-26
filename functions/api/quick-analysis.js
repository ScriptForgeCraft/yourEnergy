import { getRegionalAtlasProduction } from '../../src/data/regions/solar-atlas.js';
import {
  ARMENIA_GRID_CO2_FACTOR,
  EPA_URBAN_TREE_CO2_EQUIVALENCY,
  PriceBookRepository,
  buildRegionalQuickAnalysis,
  getArmeniaRegionalBenchmark
} from '../../src/domain/index.js';
import { ApiError, handlePost, readJsonBody } from '../_lib/http.js';
import { resolveFinancialCalculation } from '../_lib/financial-rate.js';
import { createPvgisAdapter } from '../_lib/pvgis.js';

const priceBookRepository = new PriceBookRepository();
const P0_PVGIS_QUERY = Object.freeze({ capacityKwp: 1, lossPercent: 14 });

const validateQuickInput = (body) => {
  const regionId = typeof body?.regionId === 'string' ? body.regionId.trim() : '';
  const region = getArmeniaRegionalBenchmark(regionId);
  if (!region) throw new ApiError('INVALID_INPUT');

  const { consumption, tariffSelection } = resolveFinancialCalculation(body);

  return { region, tariffSelection, consumption };
};

/**
 * A regional starting point for the homeowner flow.  PVGIS is queried only
 * through the same server-side protected adapter as property-level analysis.
 * The configured coordinate is reported as a regional reference, never as a
 * geocoded or confirmed property.
 */
export const quickAnalyze = async ({ request, env, fetchImpl }) => {
  const body = await readJsonBody(request);
  const { region, tariffSelection, consumption } = validateQuickInput(body);
  const adapter = createPvgisAdapter(env, { fetchImpl });
  let production;
  let calculationConfig = null;
  try {
    const providerPotential = await adapter.potential(
      {
        property: {
          latitude: region.coordinates.latitude,
          longitude: region.coordinates.longitude,
          confirmed: true
        },
        system: P0_PVGIS_QUERY
      },
      { signal: request.signal }
    );
    const retrievedAt = providerPotential.providerRetrievedAt ?? new Date().toISOString();

    production = {
      annualYieldKwhPerKwp: providerPotential.optimum.generation.annualKwh,
      monthlyYieldFactors: providerPotential.optimum.generation.monthlyKwh,
      source: {
        kind: 'provider',
        status: 'confirmed',
        provider: 'PVGIS',
        reference: null,
        verifiedAt: retrievedAt
      }
    };
    calculationConfig = { systemLossPercent: P0_PVGIS_QUERY.lossPercent, mountingPlace: 'free' };
  } catch (error) {
    // Only a regional estimate can use a regional reference. Never hide
    // invalid input, cancellation, configuration or cache binding errors.
    if (
      request.signal.aborted ||
      !['PVGIS_RESPONSE_INVALID', 'PVGIS_TIMEOUT', 'PVGIS_UNAVAILABLE'].includes(error.code)
    )
      throw error;
    production = getRegionalAtlasProduction(region);
    if (!production) throw error;
  }
  const priceBook = priceBookRepository.getActive({
    region: 'AM',
    systemType: 'residential-grid-tied',
    at: new Date()
  });

  return {
    analysis: buildRegionalQuickAnalysis({
      region,
      consumption,
      tariffSelection,
      production,
      priceBook,
      gridEmissionFactor: ARMENIA_GRID_CO2_FACTOR,
      treeEquivalency: EPA_URBAN_TREE_CO2_EQUIVALENCY,
      calculationConfig,
      effectiveDate: new Date()
    })
  };
};

export const onRequest = (context) => handlePost(context, quickAnalyze);

export const __private__ = Object.freeze({ validateQuickInput });
