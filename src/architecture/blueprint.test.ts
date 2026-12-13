import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZONES,
  CAMERA_PRESETS,
  getRoom01PCPlacements,
  getRoom02PCPlacements,
  getRoom03ConsolePlacements,
  getRoom04RacingPlacements,
  getRoom05VRPlacement,
  getTotalEquipmentSummary,
  validateArchitecture,
  getZoneAreaSqM,
} from './blueprint';

test('exact equipment counts preserve SSPIRE architectural requirements', () => {
  const summary = getTotalEquipmentSummary();
  assert.equal(summary.room01Pcs, 10);
  assert.equal(summary.room02Pcs, 5);
  assert.equal(summary.totalPcs, 15);
  assert.equal(summary.ps5, 3);
  assert.equal(summary.xbox, 2);
  assert.equal(summary.racingSims, 2);
  assert.equal(summary.vrSetups, 1);

  assert.equal(getRoom01PCPlacements().length, 10);
  assert.equal(getRoom02PCPlacements().length, 5);
  assert.equal(getRoom03ConsolePlacements().length, 5);
  assert.equal(getRoom04RacingPlacements().length, 2);
  assert.ok(getRoom05VRPlacement().label === 'VR-01');
});

test('all 15 functional zones exist with positive area and zero interior overlaps', () => {
  assert.equal(ZONES.length, 15);
  for (const zone of ZONES) {
    assert.ok(getZoneAreaSqM(zone) > 0, `Zone ${zone.id} must have positive area`);
  }
  const validation = validateArchitecture();
  assert.equal(validation.valid, true, validation.errors.join('; '));

  const kitchen = ZONES.find((z) => z.id === 'kitchen')!;
  const gym = ZONES.find((z) => z.id === 'gym')!;
  const dining = ZONES.find((z) => z.id === 'dining')!;
  assert.equal(getZoneAreaSqM(kitchen), 16.5);
  assert.equal(getZoneAreaSqM(gym), 14.5);
  assert.equal(getZoneAreaSqM(dining), 96);
  assert.equal(gym.equipment.treadmills, 2);
  assert.equal(gym.equipment.exerciseBikes, 1);
  assert.equal(gym.equipment.strengthMachines, 1);
});

test('gaming stations sit comfortably inside their assigned room boundaries', () => {
  const r1 = ZONES.find((z) => z.id === 'room01')!;
  for (const st of getRoom01PCPlacements()) {
    assert.ok(st.x > r1.bounds.xMin + 0.8 && st.x < r1.bounds.xMax - 0.8);
    assert.ok(st.z > r1.bounds.zMin + 0.8 && st.z < r1.bounds.zMax - 0.8);
  }

  const r2 = ZONES.find((z) => z.id === 'room02')!;
  for (const st of getRoom02PCPlacements()) {
    assert.ok(st.x > r2.bounds.xMin + 0.8 && st.x < r2.bounds.xMax - 0.8);
    assert.ok(st.z > r2.bounds.zMin + 0.8 && st.z < r2.bounds.zMax - 0.8);
  }

  const r3 = ZONES.find((z) => z.id === 'room03')!;
  for (const st of getRoom03ConsolePlacements()) {
    assert.ok(st.x > r3.bounds.xMin + 0.8 && st.x < r3.bounds.xMax - 0.8);
    assert.ok(st.z > r3.bounds.zMin + 0.8 && st.z < r3.bounds.zMax - 0.8);
  }

  const r4 = ZONES.find((z) => z.id === 'room04')!;
  for (const st of getRoom04RacingPlacements()) {
    assert.ok(st.x > r4.bounds.xMin + 0.7 && st.x < r4.bounds.xMax - 0.7);
    assert.ok(st.z > r4.bounds.zMin + 1.0 && st.z < r4.bounds.zMax - 1.0);
  }
});

test('camera presets reference valid zones when zoneId is supplied', () => {
  const zoneIds = new Set(ZONES.map((z) => z.id));
  for (const preset of CAMERA_PRESETS) {
    if (preset.zoneId) {
      assert.ok(zoneIds.has(preset.zoneId), `Unknown zoneId: ${preset.zoneId}`);
    }
  }
});
