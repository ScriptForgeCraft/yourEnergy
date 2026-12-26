import { getSolarPanelCalculationProfile } from '../../data/equipment/calculator/defaults.js';
import {
  calculateElevatedSingleDirectionRowGcr,
  needsEngineeredLayout
} from '../../domain/roof-capacity.js';

const rad = Math.PI / 180;
export const angle = (degrees) => ((degrees % 360) + 360) % 360;
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Coordinates are in metres. The front eave faces the array azimuth. The
// rectangular roof is illustrative: its shape is never used for sizing.
export function arrayGeometry({ system, roof, regional = false, preview = false }) {
  const count = system?.panelCount;
  const profile = getSolarPanelCalculationProfile(system?.equipment?.panelId);
  if (
    !profile?.dimensionsMm ||
    profile.watts !== system?.panelWatts ||
    !Number.isSafeInteger(count) ||
    count < 1 ||
    needsEngineeredLayout(roof)
  )
    return null;
  const elevated = roof?.mountingMode === 'elevated';
  const tilt = regional
    ? 0
    : elevated
      ? roof.arrayTiltDegrees
      : (roof?.roofTiltDegrees ?? roof?.tiltDegrees);
  const azimuth = regional
    ? null
    : elevated
      ? roof?.arrayAzimuthDegrees
      : (roof?.roofAzimuthDegrees ?? roof?.azimuthDegrees);
  if (
    !Number.isFinite(tilt) ||
    tilt < 0 ||
    tilt > 90 ||
    (!regional &&
      ((!(elevated && preview && azimuth === null) &&
        (!Number.isFinite(azimuth) || azimuth < 0 || azimuth >= 360)) ||
        !Number.isFinite(roof?.areaSqm) ||
        roof.areaSqm <= 0))
  )
    return null;
  const { length, width, thickness } = profile.dimensionsMm;
  const w = width / 1000,
    l = length / 1000;
  if (![w, l, thickness].every((value) => Number.isFinite(value) && value > 0)) return null;
  const slope = (elevated ? 0 : tilt) * rad;
  const pitch = elevated
    ? l / calculateElevatedSingleDirectionRowGcr({ arrayTiltDegrees: tilt })
    : l;
  const rowDepth = elevated ? l * Math.cos(tilt * rad) : l;
  // Try compact row arrangements, including a partial last row. Large farms
  // are represented as bounded groups of modules instead of millions of faces.
  const ideal = Math.sqrt((count * pitch * 1.85) / w);
  // Keep the layout search bounded for exceptional regional estimates.
  const step = Math.max(1, Math.ceil(ideal / 512));
  let best = null;
  for (
    let c = Math.max(1, Math.floor(ideal * 0.45));
    c <= Math.min(count, Math.ceil(ideal * 1.75));
    c += step
  ) {
    const r = Math.ceil(count / c);
    const depth = (r - 1) * pitch + rowDepth;
    if (!regional && w * c * depth > roof.areaSqm + 1e-6) continue;
    const score =
      Math.abs(Math.log((w * c) / Math.max(depth, w) / 1.9)) + ((r * c - count) / count) * 3;
    if (!best || score < best.score) best = { columns: c, rows: r, score };
  }
  const { columns, rows } = best ?? { columns: count, rows: 1 };
  const span = columns * w;
  const footprint = (rows - 1) * pitch + rowDepth;
  if (!regional && span * footprint > roof.areaSqm + 1e-6) return null;
  const area = regional ? span * footprint * 1.13 : roof.areaSqm;
  const desiredWidth = Math.sqrt(area * clamp(span / Math.max(footprint, w), 1.35, 2.3));
  const deckWidth = clamp(desiredWidth, span, Math.max(span, area / Math.max(footprint, 0.1)));
  const deckDepth = area / deckWidth;
  const z = deckDepth * Math.sin(slope);
  const depth = deckDepth * Math.cos(slope);
  return {
    count,
    watts: profile.watts,
    w,
    l,
    thickness: thickness / 1000,
    columns,
    rows,
    span,
    pitch,
    footprint,
    deckWidth,
    deckDepth,
    depth,
    z,
    slope,
    tilt,
    azimuth,
    elevated,
    regional,
    grouped: count > 160
  };
}

export function camera(heading, elevation) {
  const a = heading * rad,
    b = elevation * rad;
  const sa = Math.sin(a),
    ca = Math.cos(a),
    sb = Math.sin(b),
    cb = Math.cos(b);
  // Positive camera depth points toward the viewer.
  return ([x, y, z]) => [
    x * ca + y * sa,
    (x * sa - y * ca) * sb - z * cb,
    (x * sa - y * ca) * cb + z * sb
  ];
}

export function panelRows(model) {
  const { rows, columns, count, grouped, pitch, footprint, l, w, elevated, tilt, slope } = model;
  const batches = [];
  const stride = grouped ? Math.ceil(rows / 40) : 1;
  for (let row = 0; row < rows; row += stride) {
    const end = Math.min(rows, row + stride);
    const units = Math.min(columns * (end - row), count - row * columns);
    const n = Math.min(columns, units);
    const start = row * pitch - footprint / 2;
    batches.push({
      units,
      n,
      y: start * Math.cos(slope),
      z: start * Math.sin(slope),
      panelWidth: grouped ? n * w : w,
      panelLength:
        grouped && end - row > 1
          ? (end - row - 1) * pitch + (elevated ? l * Math.cos(tilt * rad) : l)
          : l,
      angle: grouped && end - row > 1 ? slope : elevated ? (tilt * Math.PI) / 180 : slope
    });
  }
  return batches;
}
