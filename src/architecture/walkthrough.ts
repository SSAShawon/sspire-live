import { BUILDING_DIMENSIONS, ZONES, ZoneId } from './blueprint';

export interface AABB2D {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  label?: string;
}

export interface WalkthroughSpawn {
  zoneId: ZoneId;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  /** Yaw in radians (0 = looking North -Z, +PI/2 = looking West -X, -PI/2 = looking East +X) */
  yaw: number;
}

export const WALKTHROUGH_CONFIG = {
  eyeHeight: 1.65,
  playerRadius: 0.24,
  walkSpeed: 3.3,
  sprintSpeed: 5.8,
  jumpVelocity: 4.1,
  gravity: 12.0,
  maxJumpHeight: 1.1,
  worldBounds: {
    xMin: -17.65,
    xMax: 17.65,
    zMin: -12.65,
    zMax: 16.4,
  },
} as const;

export const WALKTHROUGH_SPAWNS: WalkthroughSpawn[] = [
  {
    zoneId: 'entrance',
    label: '00 · Main Entrance Plaza',
    shortLabel: 'Entrance',
    x: 0,
    z: 14.1,
    yaw: 0,
  },
  {
    zoneId: 'reception',
    label: '0A · Grand Reception',
    shortLabel: 'Reception',
    x: 0.8,
    z: 9.8,
    yaw: 0,
  },
  {
    zoneId: 'waiting',
    label: '0B · Waiting Lounge',
    shortLabel: 'Waiting Lounge',
    x: -7.2,
    z: 7.8,
    yaw: Math.PI / 2,
  },
  {
    zoneId: 'room01',
    label: '01 · Main PC Gaming Arena',
    shortLabel: '01 · Main Arena',
    x: -12.4,
    z: -1.4,
    yaw: 0,
  },
  {
    zoneId: 'room02',
    label: '02 · Private PC Room',
    shortLabel: '02 · Private PC',
    x: -4.0,
    z: -1.6,
    yaw: 0,
  },
  {
    zoneId: 'room03',
    label: '03 · Console Gaming Lounge',
    shortLabel: '03 · Console',
    x: 3.4,
    z: -8.8,
    yaw: -Math.PI / 2,
  },
  {
    zoneId: 'room04',
    label: '04 · Racing Simulator',
    shortLabel: '04 · Racing Sim',
    x: 3.8,
    z: -0.2,
    yaw: 0,
  },
  {
    zoneId: 'room05',
    label: '05 · VR Gaming Room',
    shortLabel: '05 · VR Room',
    x: 8.6,
    z: -1.2,
    yaw: 0,
  },
  {
    zoneId: 'dining',
    label: '0C · SSPIRE Eats Dining',
    shortLabel: 'SSPIRE Eats',
    x: 9.8,
    z: 7.8,
    yaw: -Math.PI / 2,
  },
  {
    zoneId: 'kitchen',
    label: '0D · Kitchen & Counter',
    shortLabel: 'Kitchen',
    x: 14.8,
    z: 1.62,
    yaw: 0,
  },
  {
    zoneId: 'gym',
    label: '0J · SSPIRE Fit Mini Gym',
    shortLabel: 'SSPIRE Fit',
    x: 13.7,
    z: -0.35,
    yaw: -Math.PI * 0.42,
  },
  {
    zoneId: 'storage',
    label: '0E · Storage & Utility',
    shortLabel: 'Storage',
    x: 15.1,
    z: -4.1,
    yaw: -Math.PI / 2,
  },
  {
    zoneId: 'office',
    label: '0F · Staff Office',
    shortLabel: 'Staff Office',
    x: 13.8,
    z: -7.4,
    yaw: -Math.PI / 2,
  },
  {
    zoneId: 'restrooms',
    label: '0G · Restrooms',
    shortLabel: 'Restrooms',
    x: 15.1,
    z: -10.5,
    yaw: 0,
  },
];

function addWallBox(
  list: AABB2D[],
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness: number,
  label: string
) {
  const half = thickness / 2;
  list.push({
    xMin: Math.min(x1, x2) - half,
    xMax: Math.max(x1, x2) + half,
    zMin: Math.min(z1, z2) - half,
    zMax: Math.max(z1, z2) + half,
    label,
  });
}

function addPartitionWithDoor(
  list: AABB2D[],
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness: number,
  doorOffsetT: number,
  doorWidth: number,
  label: string
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const totalLen = Math.hypot(dx, dz);
  const doorHalfT = doorWidth / 2 / totalLen;
  const dStart = Math.max(0.03, doorOffsetT - doorHalfT);
  const dEnd = Math.min(0.97, doorOffsetT + doorHalfT);
  const ptAt = (t: number): [number, number] => [x1 + dx * t, z1 + dz * t];

  if (dStart > 0.005) {
    const [sx, sz] = ptAt(0);
    const [ex, ez] = ptAt(dStart);
    addWallBox(list, sx, sz, ex, ez, thickness, `${label}-a`);
  }
  if (dEnd < 0.995) {
    const [sx, sz] = ptAt(dEnd);
    const [ex, ez] = ptAt(1);
    addWallBox(list, sx, sz, ex, ez, thickness, `${label}-b`);
  }
}

/**
 * Generates exact 2D obstacle & wall bounding boxes matching building.ts and furniture.ts.
 */
export function buildWalkthroughColliders(
  closedDoorIds?: ReadonlySet<string>
): AABB2D[] {
  const boxes: AABB2D[] = [];
  const extT = BUILDING_DIMENSIONS.exteriorWallThickness;
  const intT = BUILDING_DIMENSIONS.interiorWallThickness;

  // 1. Exterior Perimeter Walls & Curtain Walls (open portal X: -2.2..+2.2 at Z = 12)
  addWallBox(boxes, -18, -13, 18, -13, extT, 'ext-north');
  addWallBox(boxes, -18, -13, -18, 12, extT, 'ext-west');
  addWallBox(boxes, 18, -13, 18, 12, extT, 'ext-east');
  addWallBox(boxes, -18, 12, -2.2, 12, extT, 'ext-south-west');
  addWallBox(boxes, 2.2, 12, 18, 12, extT, 'ext-south-east');

  // 2. Interior Room Partitions & Doorways (exact match to building.ts)
  // Room 01
  addWallBox(boxes, -7.2, -12.6, -7.2, 0.8, intT, 'r01-east');
  addPartitionWithDoor(boxes, -17.6, 0.8, -7.2, 0.8, intT, 0.82, 2.0, 'r01-south');

  // Room 02
  addPartitionWithDoor(boxes, -1.6, -12.6, -1.6, 0.8, intT, 0.84, 1.5, 'r02-east');
  addWallBox(boxes, -7.2, 0.8, -1.6, 0.8, intT, 'r02-south');

  // Room 03
  addPartitionWithDoor(boxes, 1.4, -12.6, 1.4, -5.0, intT, 0.5, 1.6, 'r03-west');
  addWallBox(boxes, 1.4, -5.0, 11.0, -5.0, intT, 'r03-south');
  addWallBox(boxes, 11.0, -12.6, 11.0, -5.0, intT, 'r03-east');

  // Room 04
  addPartitionWithDoor(boxes, 1.4, -5.0, 1.4, 0.8, intT, 0.66, 1.4, 'r04-west');
  addWallBox(boxes, 6.2, -5.0, 6.2, 0.8, intT, 'r04-east-divider');
  addWallBox(boxes, 1.4, 0.8, 6.2, 0.8, 0.08, 'r04-south-glass');

  // Room 05
  addWallBox(boxes, 11.0, -5.0, 11.0, 0.8, intT, 'r05-east');
  addPartitionWithDoor(boxes, 6.2, 0.8, 11.0, 0.8, intT, 0.32, 1.5, 'r05-south');

  // Back-of-House East Wing (Restrooms, Office, Storage, SSPIRE Fit, Kitchen)
  addPartitionWithDoor(boxes, 12.6, -12.6, 12.6, -9.2, intT, 0.5, 1.1, 'restrooms-west');
  addWallBox(boxes, 12.6, -9.2, 17.6, -9.2, intT, 'restrooms-south');

  addPartitionWithDoor(boxes, 12.6, -9.2, 12.6, -5.8, intT, 0.5, 1.0, 'office-west');
  addWallBox(boxes, 12.6, -5.8, 17.6, -5.8, intT, 'office-south');

  addPartitionWithDoor(boxes, 12.6, -5.8, 12.6, -2.4, intT, 0.5, 1.1, 'storage-west');
  addWallBox(boxes, 12.6, -2.4, 17.6, -2.4, intT, 'storage-south');

  addPartitionWithDoor(boxes, 12.6, -2.4, 12.6, 0.5, intT, 0.72, 1.05, 'gym-west');
  addWallBox(boxes, 12.6, 0.5, 17.6, 0.5, intT, 'gym-south');

  addPartitionWithDoor(boxes, 12.6, 0.5, 12.6, 2.05, intT, 0.52, 0.92, 'kitchen-west');
  addPartitionWithDoor(boxes, 12.6, 2.05, 17.6, 2.05, intT, 0.88, 0.9, 'kitchen-passthrough');

  // Closed door colliders (when a user closes an interior room door via E)
  if (closedDoorIds && closedDoorIds.size > 0) {
    const doorRects: Record<string, [number, number, number, number]> = {
      'door-room01': [-10.05, 0.72, -8.09, 0.88],
      'door-room02': [-1.68, -2.09, -1.52, -0.6],
      'door-room03': [1.32, -9.6, 1.48, -8.0],
      'door-room04': [1.32, -1.87, 1.48, -0.47],
      'door-room05': [6.98, 0.72, 8.48, 0.88],
      'door-gym': [12.52, -0.84, 12.68, 0.21],
      'door-kitchen': [12.52, 0.85, 12.68, 1.76],
      'door-storage': [12.52, -4.65, 12.68, -3.55],
      'door-office': [12.52, -8.0, 12.68, -7.0],
      'door-restrooms': [12.52, -11.45, 12.68, -10.35],
    };
    for (const id of closedDoorIds) {
      const r = doorRects[id];
      if (r) {
        boxes.push({ xMin: r[0], zMin: r[1], xMax: r[2], zMax: r[3], label: id });
      }
    }
  }

  // Dining / Reception Acoustic Glass Screen
  addWallBox(boxes, 5.6, 4.4, 5.6, 8.8, 0.08, 'dining-glass-buffer');

  // 3. Furniture & Equipment Colliders
  // Grand Reception Desk + Feature Wall
  boxes.push({ xMin: -1.65, xMax: 4.0, zMin: 7.56, zMax: 8.44, label: 'reception-desk' });
  boxes.push({ xMin: -2.6, xMax: 4.2, zMin: 3.96, zMax: 4.14, label: 'reception-feature-wall' });

  // Waiting Lounge Sofas & Coffee Table
  boxes.push({ xMin: -15.03, xMax: -14.17, zMin: 7.0, zMax: 10.2, label: 'lounge-sofa-west' });
  boxes.push({ xMin: -12.4, xMax: -9.2, zMin: 4.77, zMax: 5.63, label: 'lounge-sofa-north' });
  boxes.push({ xMin: -12.2, xMax: -9.4, zMin: 9.77, zMax: 10.63, label: 'lounge-sofa-south' });
  boxes.push({ xMin: -11.42, xMax: -10.18, zMin: 7.18, zMax: 8.42, label: 'lounge-coffee-table' });

  // Room 01 — 10 PCs (two continuous rows of 5)
  boxes.push({ xMin: -16.5, xMax: -15.27, zMin: -10.8, zMax: -1.6, label: 'r01-west-row' });
  boxes.push({ xMin: -9.53, xMax: -8.3, zMin: -10.8, zMax: -1.6, label: 'r01-east-row' });

  // Room 02 — 5 PCs + VIP coach sofa
  boxes.push({ xMin: -6.25, xMax: -5.02, zMin: -11.4, zMax: -2.4, label: 'r02-pc-row' });
  boxes.push({ xMin: -2.98, xMax: -2.12, zMin: -8.3, zMax: -5.7, label: 'r02-vip-sofa' });

  // Room 03 — 3 PS5 + 2 Xbox Pods
  for (const x of [3.1, 6.2, 9.3]) {
    boxes.push({ xMin: x - 1.2, xMax: x + 1.2, zMin: -12.12, zMax: -11.55, label: 'ps5-credenza' });
    boxes.push({ xMin: x - 1.08, xMax: x + 1.52, zMin: -10.3, zMax: -9.42, label: 'ps5-sofa' });
  }
  for (const x of [4.0, 8.4]) {
    boxes.push({ xMin: x - 1.2, xMax: x + 1.2, zMin: -6.05, zMax: -5.48, label: 'xbox-credenza' });
    boxes.push({ xMin: x - 1.52, xMax: x + 1.08, zMin: -8.18, zMax: -7.3, label: 'xbox-sofa' });
  }

  // Room 04 — 2 Racing Simulators
  for (const x of [2.75, 4.85]) {
    boxes.push({ xMin: x - 0.72, xMax: x + 0.72, zMin: -3.55, zMax: -1.25, label: 'racing-sim' });
  }

  // Room 05 — VR Equipment Cabinet (play pad center remains open)
  boxes.push({ xMin: 10.38, xMax: 10.88, zMin: -3.08, zMax: -1.72, label: 'vr-cabinet' });

  // SSPIRE Eats — 6 Dining Table Sets
  for (const tx of [8.2, 11.4, 14.8]) {
    for (const tz of [6.2, 9.4]) {
      boxes.push({ xMin: tx - 0.78, xMax: tx + 0.78, zMin: tz - 0.84, zMax: tz + 0.84, label: 'dining-set' });
    }
  }

  // Compact Prep Kitchen & Service Counter
  boxes.push({ xMin: 12.5, xMax: 17.3, zMin: 2.9, zMax: 3.7, label: 'service-counter' });
  boxes.push({ xMin: 12.88, xMax: 17.52, zMin: 0.59, zMax: 1.24, label: 'kitchen-prep-line' });

  // SSPIRE Fit Mini Gym Equipment
  boxes.push({ xMin: 12.77, xMax: 13.87, zMin: -2.19, zMax: -1.27, label: 'gym-cable-rig' });
  boxes.push({ xMin: 14.07, xMax: 15.23, zMin: -2.26, zMax: -1.88, label: 'gym-dumbbell-rack' });
  boxes.push({ xMin: 14.44, xMax: 14.86, zMin: -1.31, zMax: -0.31, label: 'gym-bench' });
  boxes.push({ xMin: 15.64, xMax: 16.4, zMin: -2.23, zMax: -0.67, label: 'gym-treadmill-1' });
  boxes.push({ xMin: 16.62, xMax: 17.38, zMin: -2.23, zMax: -0.67, label: 'gym-treadmill-2' });
  boxes.push({ xMin: 16.28, xMax: 17.16, zMin: -0.13, zMax: 0.35, label: 'gym-bike' });

  // Back-of-House Fixtures (Storage, Office, Restrooms)
  boxes.push({ xMin: 13.18, xMax: 14.02, zMin: -5.48, zMax: -4.52, label: 'storage-server' });
  boxes.push({ xMin: 14.5, xMax: 16.9, zMin: -5.48, zMax: -4.92, label: 'storage-shelf-n' });
  boxes.push({ xMin: 14.5, xMax: 16.9, zMin: -3.28, zMax: -2.72, label: 'storage-shelf-s' });

  boxes.push({ xMin: 14.55, xMax: 16.45, zMin: -8.61, zMax: -7.79, label: 'office-desk' });
  boxes.push({ xMin: 15.6, xMax: 17.4, zMin: -6.49, zMax: -6.01, label: 'office-credenza' });

  boxes.push({ xMin: 14.3, xMax: 17.4, zMin: -12.5, zMax: -11.1, label: 'restroom-stalls' });
  boxes.push({ xMin: 13.8, xMax: 17.2, zMin: -9.94, zMax: -9.36, label: 'restroom-vanity' });

  // Architectural Planters
  const planterCoords: Array<[number, number]> = [
    [-3.6, 13.4],
    [3.6, 13.4],
    [-4.6, 10.6],
    [5.8, 10.6],
    [5.8, 4.6],
    [-16.4, 4.6],
  ];
  for (const [px, pz] of planterCoords) {
    boxes.push({ xMin: px - 0.38, xMax: px + 0.38, zMin: pz - 0.38, zMax: pz + 0.38, label: 'planter' });
  }

  return boxes;
}

export function circleIntersectsAABB(
  x: number,
  z: number,
  radius: number,
  box: AABB2D
): boolean {
  const closestX = Math.max(box.xMin, Math.min(x, box.xMax));
  const closestZ = Math.max(box.zMin, Math.min(z, box.zMax));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

export function collidesAt(
  x: number,
  z: number,
  colliders: readonly AABB2D[],
  radius = WALKTHROUGH_CONFIG.playerRadius
): boolean {
  const b = WALKTHROUGH_CONFIG.worldBounds;
  if (x - radius < b.xMin || x + radius > b.xMax || z - radius < b.zMin || z + radius > b.zMax) {
    return true;
  }
  for (let i = 0; i < colliders.length; i++) {
    if (circleIntersectsAABB(x, z, radius, colliders[i])) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves 2D circle-vs-AABB collisions with multi-pass smooth wall sliding.
 */
export function resolvePlayerMovement(
  startX: number,
  startZ: number,
  deltaX: number,
  deltaZ: number,
  colliders: readonly AABB2D[],
  radius = WALKTHROUGH_CONFIG.playerRadius
): { x: number; z: number } {
  // Sub-step large moves so fast sprints never tunnel through thin 0.08m glass walls
  const dist = Math.hypot(deltaX, deltaZ);
  const maxStep = radius * 0.45;
  const steps = Math.max(1, Math.ceil(dist / maxStep));
  const stepX = deltaX / steps;
  const stepZ = deltaZ / steps;

  let x = startX;
  let z = startZ;
  const bounds = WALKTHROUGH_CONFIG.worldBounds;

  for (let s = 0; s < steps; s++) {
    x += stepX;
    z += stepZ;

    // 3 relaxation passes per substep for crisp corner resolution
    for (let iter = 0; iter < 3; iter++) {
      // World perimeter clamp
      x = Math.max(bounds.xMin + radius, Math.min(bounds.xMax - radius, x));
      z = Math.max(bounds.zMin + radius, Math.min(bounds.zMax - radius, z));

      for (let i = 0; i < colliders.length; i++) {
        const box = colliders[i];
        const closestX = Math.max(box.xMin, Math.min(x, box.xMax));
        const closestZ = Math.max(box.zMin, Math.min(z, box.zMax));
        const dx = x - closestX;
        const dz = z - closestZ;
        const dSq = dx * dx + dz * dz;

        if (dSq < radius * radius) {
          if (dSq > 1e-8) {
            const d = Math.sqrt(dSq);
            const overlap = radius - d;
            x += (dx / d) * overlap;
            z += (dz / d) * overlap;
          } else {
            // Center inside AABB: push out along nearest face
            const pushLeft = Math.abs(x - box.xMin);
            const pushRight = Math.abs(box.xMax - x);
            const pushTop = Math.abs(z - box.zMin);
            const pushBottom = Math.abs(box.zMax - z);
            const minPush = Math.min(pushLeft, pushRight, pushTop, pushBottom);
            if (minPush === pushLeft) x = box.xMin - radius;
            else if (minPush === pushRight) x = box.xMax + radius;
            else if (minPush === pushTop) z = box.zMin - radius;
            else z = box.zMax + radius;
          }
        }
      }
    }
  }

  return { x, z };
}

/**
 * Determines which architectural zone the player is currently standing inside.
 */
export function getZoneAtPosition(x: number, z: number): ZoneId {
  // Check specific enclosed zones first; fall back to hallways / entrance
  for (const zone of ZONES) {
    if (zone.id === 'hallways' || zone.id === 'entrance') continue;
    const b = zone.bounds;
    if (x >= b.xMin && x <= b.xMax && z >= b.zMin && z <= b.zMax) {
      return zone.id;
    }
  }
  if (z >= 11.8) return 'entrance';
  return 'hallways';
}
