// PVOUT_csi, kWh/kWp, at the 11 representative points in armenia.js.
// World Bank / ESMAP / Solargis, Global Solar Atlas, CC BY 4.0.
// Layer 2.2.68 (2026-04-01, through 2025), extracted and rounded to 0.001.
// This modeled yield includes losses. Do not apply the PVGIS loss parameter.
const observations = {
  aragatsotn: {
    annual: 1544.388,
    monthly: [
      95.294, 110.034, 124.775, 131.58, 143.406, 157.56, 163.091, 163.711, 152.76, 129.022, 104.49,
      68.665
    ]
  },
  ararat: {
    annual: 1608.376,
    monthly: [
      91.512, 112.492, 134.819, 135.33, 152.83, 163.38, 169.88, 168.299, 158.1, 129.766, 109.23,
      82.739
    ]
  },
  armavir: {
    annual: 1594.463,
    monthly: [
      85.963, 108.593, 132.649, 134.13, 152.861, 164.13, 171.151, 169.074, 158.67, 129.363, 108.24,
      79.639
    ]
  },
  gegharkunik: {
    annual: 1570.98,
    monthly: [
      103.447, 111.785, 126.17, 131.34, 143.902, 153.06, 162.657, 162.998, 152.1, 129.673, 107.73,
      86.118
    ]
  },
  kotayk: {
    annual: 1573.758,
    monthly: [
      74.71, 95.994, 124.496, 131.58, 152.954, 166.11, 173.042, 173.352, 163.2, 132.587, 107.52,
      78.213
    ]
  },
  lori: {
    annual: 1334.443,
    monthly: [
      85.684, 93.451, 114.111, 114.03, 125.767, 131.79, 126.573, 131.998, 123.96, 113.026, 95.22,
      78.833
    ]
  },
  shirak: {
    annual: 1563.142,
    monthly: [
      75.175, 92.095, 127.72, 129.78, 148.676, 165.09, 175.367, 174.22, 161.04, 132.587, 107.55,
      73.842
    ]
  },
  syunik: {
    annual: 1420.334,
    monthly: [
      93.744, 100.259, 114.08, 119.28, 132.122, 144.3, 146.506, 148.521, 126.96, 112.406, 95.79,
      86.366
    ]
  },
  tavush: {
    annual: 1273.151,
    monthly: [
      87.73, 93.818, 106.547, 106.02, 119.443, 128.67, 126.573, 129.487, 110.52, 100.533, 86.31,
      77.5
    ]
  },
  'vayots-dzor': {
    annual: 1539.722,
    monthly: [
      86.025, 101.446, 120.528, 124.35, 143.251, 160.32, 165.044, 165.819, 156.3, 129.704, 106.8,
      80.135
    ]
  },
  yerevan: {
    annual: 1595.518,
    monthly: [
      86.862, 106.333, 129.425, 133.89, 153.636, 164.91, 171.74, 170.159, 159.87, 130.417, 108.42,
      79.856
    ]
  }
};

export const getRegionalAtlasProduction = (region) => {
  const record = observations[region.id];
  if (!record) return null;
  const { latitude, longitude } = region.coordinates;
  return {
    annualYieldKwhPerKwp: record.annual,
    monthlyYieldFactors: [...record.monthly],
    source: {
      kind: 'registry',
      status: 'estimated',
      provider: 'Global Solar Atlas',
      reference:
        'https://globalsolaratlas.info/map?c=' +
        latitude +
        ',' +
        longitude +
        ',10&s=' +
        latitude +
        ',' +
        longitude,
      verifiedAt: '2026-12-26'
    }
  };
};
