import assert from 'node:assert/strict';
import test from 'node:test';

import { onRequest as analysisOnRequest } from '../functions/api/analysis.js';
import { onRequest as potentialOnRequest } from '../functions/api/potential.js';
import { PVGIS_CACHE_TTL_SECONDS, createPvgisCache } from '../functions/_lib/pvgis-cache.js';
import { isWithinArmeniaServiceArea } from '../functions/_lib/service-area.js';
import { calculateRoofPlaneArea } from '../src/domain/index.js';
import { isSimplePolygon } from '../src/services/property-map.js';

const endpoint = 'https://site.example/api';

const postJson = (path, body) =>
  new Request(`${endpoint}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });

const createMemoryKv = () => {
  const records = new Map();
  const writes = [];
  return {
    records,
    writes,
    async get(key) {
      return records.get(key) ?? null;
    },
    async put(key, value, options) {
      writes.push({ key, value, options });
      records.set(key, value);
    }
  };
};

const pvgisEnv = (overrides = {}) => ({
  PVGIS_ENDPOINT: 'https://pvgis.example/api',
  PVGIS_CACHE: createMemoryKv(),
  PVGIS_CACHE_SALT: 'test-cache-salt',
  ...overrides
});

const pvgisGeneration = () => ({
  outputs: {
    totals: { fixed: { E_y: 1500 } },
    monthly: { fixed: Array.from({ length: 12 }, () => ({ E_m: 125 })) }
  }
});

test('a roof outline must be a non-self-crossing polygon before it becomes an area', () => {
  assert.equal(
    isSimplePolygon([
      { lat: 40.18, lng: 44.51 },
      { lat: 40.181, lng: 44.511 },
      { lat: 40.18, lng: 44.511 },
      { lat: 40.181, lng: 44.51 }
    ]),
    false
  );
  assert.equal(
    isSimplePolygon([
      { lat: 40.18, lng: 44.51 },
      { lat: 40.181, lng: 44.51 },
      { lat: 40.181, lng: 44.511 },
      { lat: 40.18, lng: 44.511 }
    ]),
    true
  );
});

const p0Payload = Object.freeze({
  property: {
    address: 'Private address that must not enter the PVGIS cache',
    latitude: 40.18,
    longitude: 44.51,
    confirmed: true,
    source: 'manual'
  },
  consumption: { averageMonthlyKwh: 1000 },
  roof: {
    areaMethod: 'map-projected',
    mountingMode: 'roof-parallel',
    projectedAreaSqm: 70,
    polygonComplete: true,
    tiltDegrees: 30,
    azimuthDegrees: 180
  },
  system: { capacityKwp: 1, lossPercent: 14 }
});

test('a map outline is converted to preliminary roof-plane area, while steep roofs require measurement', () => {
  const planeArea = calculateRoofPlaneArea({
    areaMethod: 'map-projected',
    projectedAreaSqm: 100,
    tiltDegrees: 30
  });

  assert.ok(Math.abs(planeArea - 115.4700538) < 0.0001);
  assert.equal(
    calculateRoofPlaneArea({
      areaMethod: 'measured-plane',
      planeAreaSqm: 101,
      tiltDegrees: 88
    }),
    101
  );
  assert.equal(
    calculateRoofPlaneArea({
      areaMethod: 'map-projected',
      projectedAreaSqm: 100,
      tiltDegrees: 75
    }),
    null
  );
});

test('the Armenia service guard rejects foreign points before calling PVGIS', async () => {
  assert.equal(isWithinArmeniaServiceArea({ latitude: 40.18, longitude: 44.51 }), true);
  assert.equal(isWithinArmeniaServiceArea({ latitude: 41.715, longitude: 44.827 }), false);

  let providerCalls = 0;
  const response = await potentialOnRequest({
    request: postJson('/potential', {
      property: { latitude: 41.715, longitude: 44.827, confirmed: true }
    }),
    env: pvgisEnv(),
    fetch: async () => {
      providerCalls += 1;
      return new Response(JSON.stringify(pvgisGeneration()));
    }
  });
  const body = await response.json();

  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'OUTSIDE_SERVICE_AREA');
  assert.equal(providerCalls, 0);
});

test('a missing KV cache binding returns an honest disabled-service state', async () => {
  let providerCalls = 0;
  const response = await potentialOnRequest({
    request: postJson('/potential', {
      property: { latitude: 40.18, longitude: 44.51, confirmed: true }
    }),
    env: { PVGIS_ENDPOINT: 'https://pvgis.example/api' },
    fetch: async () => {
      providerCalls += 1;
      return new Response(JSON.stringify(pvgisGeneration()));
    }
  });
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.error.code, 'PVGIS_CACHE_NOT_CONFIGURED');
  assert.equal(providerCalls, 0);
});

test('the PVGIS cache uses a salted key, stores no private request data and expires after seven days', async () => {
  const namespace = createMemoryKv();
  let now = new Date('2026-09-01T12:00:00.000Z');
  const cache = createPvgisCache(
    { PVGIS_CACHE: namespace, PVGIS_CACHE_SALT: 'test-cache-salt' },
    { now: () => now }
  );
  const input = {
    property: { latitude: 40.18, longitude: 44.51 },
    system: { capacityKwp: 1, lossPercent: 14 },
    roof: {
      pvgisAspectDegrees: 0,
      tiltDegrees: 30,
      pvgisMountingPlace: 'building',
      polygon: [
        [40.1, 44.5],
        [40.2, 44.6]
      ]
    },
    address: 'Private address that must not enter the PVGIS cache',
    consumption: { annualKwh: 12_000 }
  };

  await cache.write({
    mode: 'manual-roof-plane',
    input,
    value: { generation: { annualKwh: 1500, monthlyKwh: Array(12).fill(125) } }
  });

  assert.equal(namespace.writes.length, 1);
  assert.doesNotMatch(namespace.writes[0].key, /40\.18|44\.51/u);
  assert.doesNotMatch(namespace.writes[0].value, /Private address|12000|polygon/u);
  assert.equal(namespace.writes[0].options.expirationTtl, PVGIS_CACHE_TTL_SECONDS);
  assert.equal((await cache.read({ mode: 'manual-roof-plane', input })).hit, true);
  const freeStandingInput = {
    ...input,
    roof: { ...input.roof, pvgisMountingPlace: 'free' }
  };
  assert.equal(
    (await cache.read({ mode: 'manual-roof-plane', input: freeStandingInput })).hit,
    false
  );

  now = new Date(now.getTime() + (PVGIS_CACHE_TTL_SECONDS + 1) * 1000);
  assert.equal((await cache.read({ mode: 'manual-roof-plane', input })).hit, false);
});

test('a repeated potential request uses the normalized seven-day cache rather than calling PVGIS again', async () => {
  const env = pvgisEnv();
  let providerCalls = 0;
  const fetchImpl = async () => {
    providerCalls += 1;
    return new Response(
      JSON.stringify({
        ...pvgisGeneration(),
        inputs: { mounting_system: { fixed: { slope: { value: 31 }, azimuth: { value: -10 } } } }
      }),
      { headers: { 'content-type': 'application/json' } }
    );
  };
  const input = { property: { latitude: 40.18, longitude: 44.51, confirmed: true } };
  const first = await potentialOnRequest({
    request: postJson('/potential', input),
    env,
    fetch: fetchImpl
  });
  const second = await potentialOnRequest({
    request: postJson('/potential', input),
    env,
    fetch: fetchImpl
  });
  const firstBody = await first.json();
  const secondBody = await second.json();

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(providerCalls, 1);
  assert.equal(firstBody.data.potential.cache.state, 'miss');
  assert.equal(secondBody.data.potential.cache.state, 'hit');
});

test('an elevated system uses a free-standing PVGIS calculation and retains the optimum as a benchmark', async () => {
  const requestedUrls = [];
  const response = await analysisOnRequest({
    request: postJson('/analysis', {
      ...p0Payload,
      roof: { ...p0Payload.roof, mountingMode: 'elevated' }
    }),
    env: pvgisEnv(),
    fetch: async (url) => {
      const requestedUrl = new URL(url);
      requestedUrls.push(requestedUrl);
      const optimum = requestedUrl.searchParams.get('optimalangles') === '1';
      return new Response(
        JSON.stringify({
          outputs: {
            totals: { fixed: { E_y: optimum ? 1600 : 1500 } },
            monthly: {
              fixed: Array.from({ length: 12 }, () => ({ E_m: optimum ? 133.333 : 125 }))
            }
          },
          inputs: { mounting_system: { fixed: { slope: { value: 31 }, azimuth: { value: -10 } } } }
        }),
        { headers: { 'content-type': 'application/json' } }
      );
    }
  });
  const body = await response.json();
  const analysis = body.data.analysis;

  assert.equal(response.status, 200);
  assert.equal(requestedUrls.length, 2);
  const generationUrl = requestedUrls.find((url) => url.searchParams.get('optimalangles') !== '1');
  const optimumUrl = requestedUrls.find((url) => url.searchParams.get('optimalangles') === '1');
  assert.equal(generationUrl?.searchParams.get('mountingplace'), 'free');
  assert.equal(generationUrl?.searchParams.get('angle'), '30');
  assert.equal(generationUrl?.searchParams.get('aspect'), '-10');
  assert.equal(optimumUrl?.searchParams.get('mountingplace'), 'free');
  assert.equal(analysis.scope, 'manual-roof-plane');
  assert.equal(analysis.dataCompleteness.level, 'preliminary');
  assert.equal(analysis.roof.tiltDegrees, 30);
  assert.equal(analysis.roof.orientationDegrees, 180);
  assert.equal(analysis.roof.roofTiltDegrees, 30);
  assert.equal(analysis.roof.arrayTiltDegrees, 30);
  assert.equal(analysis.roof.arrayAzimuthDegrees, 170);
  assert.equal(analysis.production.annualYieldKwhPerKwp, 1500);
  assert.equal(analysis.mountingRecommendation.mountingMode, 'elevated');
  assert.equal(analysis.mountingRecommendation.arrayTiltDegrees, 30);
  assert.equal(analysis.mountingRecommendation.arrayAzimuthDegrees, 170);
  assert.equal(analysis.mountingRecommendation.pvgisOptimumTiltDegrees, 31);
  assert.equal(
    analysis.mountingRecommendation.basis,
    'catalog-practical-inclination-from-pvgis-optimum'
  );
  assert.equal(analysis.mountingHardwareRecommendation.status, 'matched');
  assert.deepEqual(analysis.mountingHardwareRecommendation.availableInclinationDeg, [20, 30]);
  assert.equal(analysis.mountingHardwareRecommendation.practicalInclinationDeg, 30);
  assert.ok(analysis.limitations.includes('PVGIS_FREE_STANDING_BENCHMARK_FOR_ELEVATED_MOUNT'));
  assert.ok(analysis.limitations.includes('ELEVATED_ON_SLOPED_ROOF_REQUIRES_ENGINEERING_LAYOUT'));
  assert.equal(analysis.selectedScenario, null);
  assert.deepEqual(analysis.scenarios, []);
  assert.equal(analysis.commercialEstimate, null);
});

test('PVGIS angle follows roof geometry only for roof-parallel and array geometry for elevated', async () => {
  const requestAngle = async (roof) => {
    const requested = [];
    const response = await analysisOnRequest({
      request: postJson('/analysis', { ...p0Payload, roof }),
      env: pvgisEnv(),
      fetch: async (url) => {
        const parsed = new URL(url);
        requested.push(parsed);
        const optimum = parsed.searchParams.get('optimalangles') === '1';
        return new Response(
          JSON.stringify({
            ...pvgisGeneration(),
            inputs: {
              mounting_system: { fixed: { slope: { value: 31 }, azimuth: { value: 0 } } }
            },
            ...(optimum ? { outputs: pvgisGeneration().outputs } : {})
          }),
          { headers: { 'content-type': 'application/json' } }
        );
      }
    });
    assert.equal(response.status, 200);
    return requested.find((url) => url.searchParams.get('optimalangles') !== '1');
  };

  const roofParallel = await requestAngle({ ...p0Payload.roof, tiltDegrees: 25 });
  assert.equal(roofParallel.searchParams.get('angle'), '25');

  const elevatedFlat = await requestAngle({
    ...p0Payload.roof,
    mountingMode: 'elevated',
    tiltDegrees: 0,
    arrayTiltDegrees: 20,
    arrayAzimuthDegrees: 180
  });
  assert.equal(elevatedFlat.searchParams.get('angle'), '20');

  const elevatedSloped = await requestAngle({
    ...p0Payload.roof,
    mountingMode: 'elevated',
    tiltDegrees: 5,
    arrayTiltDegrees: 30,
    arrayAzimuthDegrees: 180
  });
  assert.equal(elevatedSloped.searchParams.get('angle'), '30');
});

test('a steep map-area roof is rejected before PVGIS is contacted', async () => {
  let providerCalls = 0;
  const response = await analysisOnRequest({
    request: postJson('/analysis', {
      ...p0Payload,
      roof: { ...p0Payload.roof, tiltDegrees: 75 }
    }),
    env: pvgisEnv(),
    fetch: async () => {
      providerCalls += 1;
      return new Response(JSON.stringify(pvgisGeneration()));
    }
  });
  const body = await response.json();

  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'ROOF_AREA_REQUIRES_MEASURED_PLANE');
  assert.equal(providerCalls, 0);
});

test('a measured roof-face area works without a map polygon and remains preliminary', async () => {
  const response = await analysisOnRequest({
    request: postJson('/analysis', {
      ...p0Payload,
      roof: {
        areaMethod: 'measured-plane',
        mountingMode: 'roof-parallel',
        planeAreaSqm: 84,
        polygonComplete: false,
        tiltDegrees: 78,
        azimuthDegrees: 180
      }
    }),
    env: pvgisEnv(),
    fetch: async () =>
      new Response(JSON.stringify(pvgisGeneration()), {
        headers: { 'content-type': 'application/json' }
      })
  });
  const body = await response.json();
  const analysis = body.data.analysis;

  assert.equal(response.status, 200);
  assert.equal(analysis.roof.areaMethod, 'measured-plane');
  assert.equal(analysis.roof.projectedAreaSqm, null);
  assert.equal(analysis.roof.planeAreaSqm, 84);
  assert.equal(analysis.roof.areaSqm, 84);
  assert.equal(analysis.roof.polygonComplete, false);
  assert.equal(analysis.dataCompleteness.level, 'preliminary');
  assert.ok(analysis.assumptions.includes('USER_MEASURED_ROOF_PLANE_AREA'));
});

test('a roof that cannot fit one module cannot produce a zero-system offer', async () => {
  const response = await analysisOnRequest({
    request: postJson('/analysis', {
      ...p0Payload,
      roof: { ...p0Payload.roof, areaMethod: 'measured-plane', planeAreaSqm: 1 }
    }),
    env: pvgisEnv(),
    fetch: async () => Response.json(pvgisGeneration())
  });
  assert.equal(response.status, 422);
  assert.equal((await response.json()).error.code, 'ROOF_NO_PANEL_FITS');
});
