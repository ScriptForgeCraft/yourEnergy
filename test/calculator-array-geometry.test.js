import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultCalculatorSystem } from '../src/data/equipment/calculator/defaults.js';
import { calculatePreliminaryRoofCapacity } from '../src/domain/roof-capacity.js';
import { arrayGeometry, camera, panelRows } from '../src/ui/calculator/array-geometry.js';

const system = { ...getDefaultCalculatorSystem(), panelCount: 6 };
const roof = { mountingMode: 'roof-parallel', areaSqm: 65, tiltDegrees: 30, azimuthDegrees: 180 };
const raised = {
  ...roof,
  mountingMode: 'elevated',
  tiltDegrees: 0,
  arrayTiltDegrees: 25,
  arrayAzimuthDegrees: 155
};
const closeTo = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' should equal ' + b);

test('3D uses the actual catalogue dimensions, system count and slope without modifying inputs', () => {
  const model = arrayGeometry({ system: Object.freeze(system), roof: Object.freeze(roof) });
  assert.equal(model.watts, 650);
  closeTo(model.w * model.l, 2.701188);
  closeTo(model.thickness, 0.03);
  closeTo(model.deckWidth * model.deckDepth, 65);
  closeTo(model.z, model.deckDepth / 2);
  assert.equal(model.azimuth, 180);
  assert.equal(
    panelRows(model).reduce((sum, row) => sum + row.units, 0),
    6
  );
});

test('3D keeps the flat base, panel bearing and row spacing separate for raised modules', () => {
  const model = arrayGeometry({ system, roof: raised });
  assert.equal(model.azimuth, 155);
  assert.equal(model.tilt, 25);
  assert.ok(model.pitch > model.l);
  assert.equal(model.z, 0);
  closeTo(panelRows(model)[0].angle, (25 * Math.PI) / 180);
  const pending = { ...raised, arrayAzimuthDegrees: null };
  assert.equal(arrayGeometry({ system, roof: pending }), null);
  assert.equal(arrayGeometry({ system, roof: pending, preview: true }).azimuth, null);
});

test('3D withholds unsupported geometry and estimates without a known module', () => {
  for (const change of [
    { areaSqm: 0 },
    { areaSqm: 1 },
    { azimuthDegrees: 360 },
    { tiltDegrees: NaN },
    { ...raised, tiltDegrees: 5 },
    { ...raised, arrayTiltDegrees: null }
  ]) {
    assert.equal(arrayGeometry({ system, roof: { ...roof, ...change } }), null);
  }
  for (const change of [
    { panelCount: 0 },
    { panelCount: 1.1 },
    { panelWatts: 500 },
    { equipment: { panelId: 'unknown' } }
  ]) {
    assert.equal(arrayGeometry({ system: { ...system, ...change }, roof }), null);
  }
});

test('regional 3D shows only the panels and large arrays stay bounded', () => {
  const model = arrayGeometry({ system: { ...system, panelCount: 2_507_123 }, regional: true });
  assert.equal(model.azimuth, null);
  assert.equal(model.regional, true);
  assert.ok(model.grouped);
  const rows = panelRows(model);
  assert.ok(rows.length <= 40);
  assert.equal(
    rows.reduce((sum, row) => sum + row.units, 0),
    2_507_123
  );
});

test('recommended capacity fits the schematic roof across mounting modes and incomplete rows', () => {
  for (const base of [
    roof,
    raised,
    { ...raised, arrayTiltDegrees: 0 },
    { ...raised, arrayTiltDegrees: 65 }
  ]) {
    for (const areaSqm of [
      3, 5, 6, 12, 15, 27, 30, 49, 52, 65, 89, 106, 118, 137, 203, 700, 1000, 10000, 10000000
    ]) {
      const { maximumPanelCount } = calculatePreliminaryRoofCapacity({
        ...base,
        roofAreaSqm: areaSqm,
        usableAreaRatio: 0.7,
        panelWatts: system.panelWatts,
        panelAreaSqm: system.panelAreaSqm
      });
      if (!maximumPanelCount) continue;
      const model = arrayGeometry({
        system: { ...system, panelCount: maximumPanelCount },
        roof: { ...base, areaSqm }
      });
      assert.ok(model);
      assert.ok(model.span <= model.deckWidth + 1e-7);
      assert.ok(model.footprint <= model.deckDepth + 1e-7);
      const rows = panelRows(model);
      assert.equal(
        rows.reduce((sum, row) => sum + row.units, 0),
        maximumPanelCount
      );
      for (const row of rows)
        assert.ok(row.y + row.panelLength * Math.cos(row.angle) <= model.depth / 2 + 1e-7);
    }
  }
});

test('orthographic projection preserves distances and keeps north up in the overhead view', () => {
  for (const heading of [0, 31, 180, 285]) {
    for (const elevation of [9, 33, 90])
      closeTo(Math.hypot(...camera(heading, elevation)([2, 3, 6])), 7);
  }
  const [x, y] = camera(0, 90)([0, 1, 0]);
  closeTo(x, 0);
  closeTo(y, -1);
});
