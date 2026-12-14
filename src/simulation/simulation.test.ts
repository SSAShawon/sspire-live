import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SSPIRE_EATS_MENU,
  buildInteractables,
  findNearestInteractable,
  getDoorSpecs,
  getLightZoneSpecs,
} from './catalog';
import {
  adjustGymIntensity,
  createGymSession,
  createRacingState,
  createVrGameState,
  scoreVrHit,
  stepGymSession,
  stepRacingState,
  stepVrGameState,
  triggerGymRep,
} from './minigames';
import { buildWalkthroughColliders, collidesAt, resolvePlayerMovement } from '../architecture/walkthrough';

test('SSPIRE Eats menu contains all 13 required items with valid pricing', () => {
  const requiredNames = [
    'Classic Chicken Burger',
    'Cheese Burger',
    'Personal Pizza',
    'French Fries',
    'Chicken Sandwich',
    'Nachos',
    'Chicken Salad',
    'Grilled Chicken Meal',
    'Hot Coffee',
    'Cold Coffee',
    'Fresh Juice',
    'Milkshake',
    'Soft Drinks',
  ];
  assert.equal(SSPIRE_EATS_MENU.length, 13);
  const names = new Set(SSPIRE_EATS_MENU.map((i) => i.name));
  for (const name of requiredNames) {
    assert.ok(names.has(name), `Missing menu item: ${name}`);
  }
  for (const item of SSPIRE_EATS_MENU) {
    assert.ok(item.price > 0);
  }
});

test('interactables registry covers every gaming station, gym machine, table, door, and light switch', () => {
  const items = buildInteractables();
  const byKind = (kind: string) => items.filter((i) => i.kind === kind);

  assert.equal(byKind('pc').length, 15);
  assert.equal(byKind('ps5').length, 3);
  assert.equal(byKind('xbox').length, 2);
  assert.equal(byKind('racing').length, 2);
  assert.equal(byKind('vr').length, 1);
  assert.equal(byKind('gym-treadmill').length, 2);
  assert.equal(byKind('gym-bike').length, 1);
  assert.equal(byKind('gym-dumbbells').length, 1);
  assert.equal(byKind('gym-bench').length, 1);
  assert.equal(byKind('gym-strength').length, 1);
  assert.equal(byKind('food-counter').length, 1);
  assert.equal(byKind('dining-table').length, 6);
  assert.equal(byKind('door').length, getDoorSpecs().length);
  assert.equal(byKind('light-switch').length, getLightZoneSpecs().length);
  assert.equal(byKind('reception').length, 1);
  assert.equal(byKind('sofa').length, 4);

  // Proximity lookup picks PC-01-1 when standing in Room 01 west aisle facing West
  const hit = findNearestInteractable(-14.6, -10.0, Math.PI / 2, items);
  assert.ok(hit, 'Expected nearby PC interactable');
  assert.equal(hit.item.id, 'PC-01-1');

  const ids = new Set(items.map((i) => i.id));
  for (const quickId of [
    'PC-01-1',
    'PC-02-1',
    'PS5-1',
    'XBOX-1',
    'SIM-01',
    'VR-01',
    'gym-treadmill-1',
    'gym-bike-1',
    'gym-dumbbells-1',
    'gym-strength-1',
    'sspire-eats-counter',
    'dining-table-1',
    'reception-checkin',
  ]) {
    assert.ok(ids.has(quickId), `Expected quick-launch ID ${quickId} in interactables`);
  }
});

test('closed doors block walkthrough movement while open doors permit entry', () => {
  const openColliders = buildWalkthroughColliders();
  const closedColliders = buildWalkthroughColliders(new Set(['door-room01']));

  // Try walking straight North through Room 01 doorway at X = -9.07, Z = 1.4 -> 0.2
  const passOpen = resolvePlayerMovement(-9.07, 1.4, 0, -1.2, openColliders);
  assert.ok(passOpen.z < 0.3, `Expected free walk through open door, got z=${passOpen.z}`);

  const blockedClosed = resolvePlayerMovement(-9.07, 1.4, 0, -1.2, closedColliders);
  assert.ok(blockedClosed.z > 0.88, `Expected closed door to block entry, got z=${blockedClosed.z}`);
  assert.equal(collidesAt(-9.07, 0.8, closedColliders), true);
});

test('racing simulator physics respond to W/S/A/D/Space controls and advance laps', () => {
  let sim = createRacingState();
  const initialZ = sim.z;

  // Accelerate forward (heading 0 = -Z)
  for (let i = 0; i < 30; i++) {
    sim = stepRacingState(
      sim,
      { throttle: true, brake: false, steerLeft: false, steerRight: false, handbrake: false },
      0.04
    );
  }
  assert.ok(sim.speed > 15, `Expected positive forward speed, got ${sim.speed}`);
  assert.ok(sim.z < initialZ - 10, `Expected forward travel along -Z, got z=${sim.z}`);
  assert.ok(sim.gear >= 2);

  // Steer left changes heading positively
  const beforeSteer = sim.heading;
  for (let i = 0; i < 12; i++) {
    sim = stepRacingState(
      sim,
      { throttle: true, brake: false, steerLeft: true, steerRight: false, handbrake: false },
      0.04
    );
  }
  assert.ok(sim.heading > beforeSteer + 0.15);

  // Handbrake decelerates quickly
  const preBrake = sim.speed;
  for (let i = 0; i < 15; i++) {
    sim = stepRacingState(
      sim,
      { throttle: false, brake: true, steerLeft: false, steerRight: false, handbrake: true },
      0.04
    );
  }
  assert.ok(sim.speed < preBrake * 0.4);
});

test('gym workout sessions track cardio distance/calories and strength reps', () => {
  let treadmill = createGymSession('treadmill', 'Treadmill 01');
  treadmill = adjustGymIntensity(treadmill, 1);
  assert.ok(treadmill.speedKmh > 7.2);
  for (let i = 0; i < 20; i++) {
    treadmill = stepGymSession(treadmill, 0.2);
  }
  assert.ok(treadmill.distanceMeters > 5);
  assert.ok(treadmill.calories > 0.5);

  let curls = createGymSession('dumbbells', 'Dumbbell Rack');
  curls = triggerGymRep(curls);
  for (let i = 0; i < 10; i++) {
    curls = stepGymSession(curls, 0.12);
  }
  assert.equal(curls.reps, 1);
  assert.ok(curls.calories > 0);
});

test('VR arena target scoring increments score and combo and counts down time', () => {
  let vr = createVrGameState();
  assert.equal(vr.targets.length, 8);
  vr = scoreVrHit(vr, 1);
  vr = scoreVrHit(vr, 2);
  assert.equal(vr.hits, 2);
  assert.equal(vr.combo, 2);
  assert.equal(vr.score, 225);

  for (let i = 0; i < 5; i++) {
    vr = stepVrGameState(vr, 0.1);
  }
  assert.ok(Math.abs(vr.timeRemaining - 44.5) < 1e-6);
});
