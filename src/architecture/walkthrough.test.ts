import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WALKTHROUGH_CONFIG,
  WALKTHROUGH_SPAWNS,
  buildWalkthroughColliders,
  collidesAt,
  getZoneAtPosition,
  resolvePlayerMovement,
} from './walkthrough';

test('every walkthrough room spawn is collision-free and inside its designated zone', () => {
  const colliders = buildWalkthroughColliders();
  for (const spawn of WALKTHROUGH_SPAWNS) {
    assert.equal(
      collidesAt(spawn.x, spawn.z, colliders),
      false,
      `Spawn ${spawn.zoneId} at (${spawn.x}, ${spawn.z}) collides with obstacle/wall`
    );
    assert.equal(
      getZoneAtPosition(spawn.x, spawn.z),
      spawn.zoneId,
      `Spawn ${spawn.zoneId} resolved to wrong zone ${getZoneAtPosition(spawn.x, spawn.z)}`
    );
  }
});

test('walls and gaming equipment block movement while sliding smoothly', () => {
  const colliders = buildWalkthroughColliders();

  // Attempt to walk straight through South glass curtain wall at X = -8, Z = 12.6 -> 11.4
  const wallHit = resolvePlayerMovement(-8.0, 12.6, 0, -1.2, colliders);
  assert.ok(wallHit.z >= 12.14 + WALKTHROUGH_CONFIG.playerRadius - 0.01, `Passed through curtain wall: z=${wallHit.z}`);

  // Attempt to walk through Room 01 PC station row at X = -14.8 -> -16.2, Z = -6.2
  const deskHit = resolvePlayerMovement(-14.8, -6.2, -1.4, 0, colliders);
  assert.ok(deskHit.x >= -15.27 + WALKTHROUGH_CONFIG.playerRadius - 0.01, `Passed through Room 01 PC desk: x=${deskHit.x}`);

  // Diagonal move against reception wall slides laterally along X instead of freezing
  const slide = resolvePlayerMovement(0.8, 4.6, 0.8, -0.8, colliders);
  assert.ok(slide.x > 1.2, `Expected lateral wall slide along reception feature wall, got x=${slide.x}`);
});

test('all accessible rooms are reachable on foot from Main Entrance via doorways', () => {
  const colliders = buildWalkthroughColliders();
  const step = 0.25;
  const b = WALKTHROUGH_CONFIG.worldBounds;
  const cols = Math.floor((b.xMax - b.xMin) / step) + 1;
  const rows = Math.floor((b.zMax - b.zMin) / step) + 1;

  const toCell = (x: number, z: number): [number, number] => [
    Math.round((x - b.xMin) / step),
    Math.round((z - b.zMin) / step),
  ];
  const fromCell = (ix: number, iz: number): [number, number] => [
    b.xMin + ix * step,
    b.zMin + iz * step,
  ];

  const visited = new Uint8Array(cols * rows);
  const start = WALKTHROUGH_SPAWNS[0];
  const [sx, sz] = toCell(start.x, start.z);
  const queue: number[] = [sz * cols + sx];
  visited[sz * cols + sx] = 1;

  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % cols;
    const cz = Math.floor(cur / cols);

    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
      const idx = nz * cols + nx;
      if (visited[idx]) continue;
      const [wx, wz] = fromCell(nx, nz);
      if (!collidesAt(wx, wz, colliders)) {
        visited[idx] = 1;
        queue.push(idx);
      }
    }
  }

  for (const spawn of WALKTHROUGH_SPAWNS) {
    const [tx, tz] = toCell(spawn.x, spawn.z);
    // Check 3x3 neighborhood around spawn cell to account for 0.25m grid alignment
    let reached = false;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const idx = (tz + oz) * cols + (tx + ox);
        if (idx >= 0 && idx < visited.length && visited[idx] === 1) {
          reached = true;
        }
      }
    }
    assert.equal(reached, true, `Zone ${spawn.zoneId} is unreachable from Main Entrance via doorways`);
  }
});
