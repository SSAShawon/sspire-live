import {
  BUILDING_DIMENSIONS,
  ZoneId,
  getRoom01PCPlacements,
  getRoom02PCPlacements,
  getRoom03ConsolePlacements,
  getRoom04RacingPlacements,
  getRoom05VRPlacement,
} from '../architecture/blueprint';

export type FoodCategory = 'mains' | 'sides' | 'drinks';

export type FoodVisualKind =
  | 'burger'
  | 'cheeseburger'
  | 'pizza'
  | 'fries'
  | 'sandwich'
  | 'nachos'
  | 'salad'
  | 'meal'
  | 'hot-coffee'
  | 'cold-coffee'
  | 'juice'
  | 'milkshake'
  | 'soda';

export interface FoodMenuItem {
  id: string;
  name: string;
  category: FoodCategory;
  price: number;
  caloriesLabel: string;
  description: string;
  visualKind: FoodVisualKind;
  accentColor: string;
}

export const SSPIRE_EATS_MENU: FoodMenuItem[] = [
  {
    id: 'classic-chicken-burger',
    name: 'Classic Chicken Burger',
    category: 'mains',
    price: 11.5,
    caloriesLabel: '540 kcal',
    description: 'Crispy seasoned chicken fillet, brioche bun, crisp lettuce, and signature house aioli.',
    visualKind: 'burger',
    accentColor: '#FFAD66',
  },
  {
    id: 'cheese-burger',
    name: 'Cheese Burger',
    category: 'mains',
    price: 12.0,
    caloriesLabel: '590 kcal',
    description: 'Seared beef patty, double aged cheddar, toasted brioche, pickles, and charred onion glaze.',
    visualKind: 'cheeseburger',
    accentColor: '#FFAD66',
  },
  {
    id: 'personal-pizza',
    name: 'Personal Pizza',
    category: 'mains',
    price: 13.5,
    caloriesLabel: '680 kcal',
    description: 'Stone-baked sourdough crust topped with San Marzano tomato sauce, mozzarella, and basil.',
    visualKind: 'pizza',
    accentColor: '#FFAD66',
  },
  {
    id: 'french-fries',
    name: 'French Fries',
    category: 'sides',
    price: 5.5,
    caloriesLabel: '340 kcal',
    description: 'Double-fried golden shoestring fries dusted with smoked sea salt and rosemary.',
    visualKind: 'fries',
    accentColor: '#F59E0B',
  },
  {
    id: 'chicken-sandwich',
    name: 'Chicken Sandwich',
    category: 'mains',
    price: 10.5,
    caloriesLabel: '480 kcal',
    description: 'Toasted sourdough club stacked with herb-roasted chicken breast, greens, and Dijon mayo.',
    visualKind: 'sandwich',
    accentColor: '#FFAD66',
  },
  {
    id: 'nachos',
    name: 'Nachos',
    category: 'sides',
    price: 8.5,
    caloriesLabel: '460 kcal',
    description: 'Crisp blue and yellow corn tortilla chips layered with warm cheese sauce, salsa, and jalapeños.',
    visualKind: 'nachos',
    accentColor: '#F59E0B',
  },
  {
    id: 'chicken-salad',
    name: 'Chicken Salad',
    category: 'mains',
    price: 11.0,
    caloriesLabel: '390 kcal',
    description: 'Char-grilled chicken strips over baby greens, cherry tomatoes, avocado, and citrus vinaigrette.',
    visualKind: 'salad',
    accentColor: '#34D399',
  },
  {
    id: 'grilled-chicken-meal',
    name: 'Grilled Chicken Meal',
    category: 'mains',
    price: 15.5,
    caloriesLabel: '620 kcal',
    description: 'Flame-grilled herb chicken platter served with garlic herbed rice and charred greens.',
    visualKind: 'meal',
    accentColor: '#FFAD66',
  },
  {
    id: 'hot-coffee',
    name: 'Hot Coffee',
    category: 'drinks',
    price: 4.5,
    caloriesLabel: '25 kcal',
    description: 'Double-origin espresso pulled hot with velvety steamed microfoam.',
    visualKind: 'hot-coffee',
    accentColor: '#D97706',
  },
  {
    id: 'cold-coffee',
    name: 'Cold Coffee',
    category: 'drinks',
    price: 5.5,
    caloriesLabel: '140 kcal',
    description: '18-hour chilled dark roast served over crystal ice with cream.',
    visualKind: 'cold-coffee',
    accentColor: '#39D7E8',
  },
  {
    id: 'fresh-juice',
    name: 'Fresh Juice',
    category: 'drinks',
    price: 6.0,
    caloriesLabel: '130 kcal',
    description: 'Cold-pressed Valencia orange, mango, and ginger vitality blend.',
    visualKind: 'juice',
    accentColor: '#FFAD66',
  },
  {
    id: 'milkshake',
    name: 'Milkshake',
    category: 'drinks',
    price: 6.5,
    caloriesLabel: '360 kcal',
    description: 'Hand-spun Madagascar vanilla bean & Belgian cocoa cream shake.',
    visualKind: 'milkshake',
    accentColor: '#A99BFF',
  },
  {
    id: 'soft-drinks',
    name: 'Soft Drinks',
    category: 'drinks',
    price: 3.5,
    caloriesLabel: '140 kcal',
    description: 'Chilled sparkling cola, citrus fizz, or craft tonic served with ice.',
    visualKind: 'soda',
    accentColor: '#39D7E8',
  },
];

export type InteractableKind =
  | 'pc'
  | 'ps5'
  | 'xbox'
  | 'racing'
  | 'vr'
  | 'gym-treadmill'
  | 'gym-bike'
  | 'gym-dumbbells'
  | 'gym-bench'
  | 'gym-strength'
  | 'food-counter'
  | 'dining-table'
  | 'door'
  | 'light-switch'
  | 'sofa'
  | 'reception';

export interface InteractableSpec {
  id: string;
  kind: InteractableKind;
  zoneId: ZoneId;
  label: string;
  prompt: string;
  /** World coordinates where the object/trigger sits */
  x: number;
  y: number;
  z: number;
  /** Recommended interaction radius */
  radius: number;
  /** Optional seated/activity camera & position target */
  activityPose?: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
  };
  /** Optional world coordinates for dining food placement */
  surfacePos?: {
    x: number;
    y: number;
    z: number;
  };
  /** Optional key used for doors or room lights */
  targetKey?: string;
}

export interface DoorSpec {
  id: string;
  label: string;
  zoneId: ZoneId;
  /** Pivot hinge world coordinates */
  hingeX: number;
  hingeZ: number;
  /** Door leaf width in meters */
  width: number;
  /** Angle when closed (radians) */
  closedAngle: number;
  /** Angle when swung open (radians) */
  openAngle: number;
  /** Orientation for closed collision AABB */
  axis: 'x' | 'z';
  centerX: number;
  centerZ: number;
}

export interface LightZoneSpec {
  id: string;
  label: string;
  zoneId: ZoneId;
  switchX: number;
  switchZ: number;
  switchRy: number;
  lightX: number;
  lightZ: number;
  color: number;
  defaultIntensity: number;
  distance: number;
}

/**
 * Converts local object offset (lx, lz) rotated by rotationY around Y at world (px, pz).
 */
export function localToWorld(
  px: number,
  pz: number,
  rotationY: number,
  lx: number,
  lz: number
): [number, number] {
  const c = Math.cos(rotationY);
  const s = Math.sin(rotationY);
  return [px + lx * c + lz * s, pz - lx * s + lz * c];
}

function doorwayCenter(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  doorOffsetT: number,
  doorWidth: number
): {
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  width: number;
  axis: 'x' | 'z';
  closedAngle: number;
} {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const halfT = doorWidth / 2 / len;
  const dStart = Math.max(0.03, doorOffsetT - halfT);
  const dEnd = Math.min(0.97, doorOffsetT + halfT);
  const actualW = (dEnd - dStart) * len;
  const sx = x1 + dx * dStart;
  const sz = z1 + dz * dStart;
  const ex = x1 + dx * dEnd;
  const ez = z1 + dz * dEnd;
  const cx = (sx + ex) / 2;
  const cz = (sz + ez) / 2;
  const closedAngle = -Math.atan2(ez - sz, ex - sx);
  const axis: 'x' | 'z' = Math.abs(dx) >= Math.abs(dz) ? 'x' : 'z';
  return { cx, cz, hx: sx, hz: sz, width: actualW, axis, closedAngle };
}

export function getDoorSpecs(): DoorSpec[] {
  const defs: Array<{
    id: string;
    label: string;
    zoneId: ZoneId;
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    t: number;
    w: number;
    swing: number;
  }> = [
    {
      id: 'door-room01',
      label: 'Room 01 Main Arena Door',
      zoneId: 'room01',
      x1: -17.6,
      z1: 0.8,
      x2: -7.2,
      z2: 0.8,
      t: 0.82,
      w: 2.0,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-room02',
      label: 'Room 02 Private PC Door',
      zoneId: 'room02',
      x1: -1.6,
      z1: -12.6,
      x2: -1.6,
      z2: 0.8,
      t: 0.84,
      w: 1.5,
      swing: -Math.PI * 0.48,
    },
    {
      id: 'door-room03',
      label: 'Room 03 Console Lounge Door',
      zoneId: 'room03',
      x1: 1.4,
      z1: -12.6,
      x2: 1.4,
      z2: -5.0,
      t: 0.5,
      w: 1.6,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-room04',
      label: 'Room 04 Racing Sim Door',
      zoneId: 'room04',
      x1: 1.4,
      z1: -5.0,
      x2: 1.4,
      z2: 0.8,
      t: 0.66,
      w: 1.4,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-room05',
      label: 'Room 05 VR Studio Door',
      zoneId: 'room05',
      x1: 6.2,
      z1: 0.8,
      x2: 11.0,
      z2: 0.8,
      t: 0.32,
      w: 1.5,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-gym',
      label: 'SSPIRE Fit Gym Door',
      zoneId: 'gym',
      x1: 12.6,
      z1: -2.4,
      x2: 12.6,
      z2: 0.5,
      t: 0.72,
      w: 1.05,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-kitchen',
      label: 'Kitchen Staff Door',
      zoneId: 'kitchen',
      x1: 12.6,
      z1: 0.5,
      x2: 12.6,
      z2: 2.05,
      t: 0.52,
      w: 0.92,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-storage',
      label: 'Storage & Server Door',
      zoneId: 'storage',
      x1: 12.6,
      z1: -5.8,
      x2: 12.6,
      z2: -2.4,
      t: 0.5,
      w: 1.1,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-office',
      label: 'Staff Office Door',
      zoneId: 'office',
      x1: 12.6,
      z1: -9.2,
      x2: 12.6,
      z2: -5.8,
      t: 0.5,
      w: 1.0,
      swing: Math.PI * 0.48,
    },
    {
      id: 'door-restrooms',
      label: 'Restrooms Door',
      zoneId: 'restrooms',
      x1: 12.6,
      z1: -12.6,
      x2: 12.6,
      z2: -9.2,
      t: 0.5,
      w: 1.1,
      swing: Math.PI * 0.48,
    },
  ];

  return defs.map((d) => {
    const geom = doorwayCenter(d.x1, d.z1, d.x2, d.z2, d.t, d.w);
    return {
      id: d.id,
      label: d.label,
      zoneId: d.zoneId,
      hingeX: geom.hx,
      hingeZ: geom.hz,
      width: Math.max(0.75, geom.width - 0.04),
      closedAngle: geom.closedAngle,
      openAngle: geom.closedAngle + d.swing,
      axis: geom.axis,
      centerX: geom.cx,
      centerZ: geom.cz,
    };
  });
}

export function getLightZoneSpecs(): LightZoneSpec[] {
  return [
    {
      id: 'light-reception',
      label: 'Reception & Lounge Lighting',
      zoneId: 'reception',
      switchX: -2.55,
      switchZ: 4.18,
      switchRy: 0,
      lightX: 0.8,
      lightZ: 7.6,
      color: 0xffad66,
      defaultIntensity: 1.8,
      distance: 14,
    },
    {
      id: 'light-room01',
      label: 'Room 01 Main Arena Lighting',
      zoneId: 'room01',
      switchX: -7.5,
      switchZ: 0.67,
      switchRy: Math.PI,
      lightX: -12.4,
      lightZ: -6.0,
      color: 0x39d7e8,
      defaultIntensity: 1.7,
      distance: 15,
    },
    {
      id: 'light-room02',
      label: 'Room 02 Private PC Lighting',
      zoneId: 'room02',
      switchX: -1.73,
      switchZ: -2.35,
      switchRy: -Math.PI / 2,
      lightX: -4.4,
      lightZ: -6.8,
      color: 0xa99bff,
      defaultIntensity: 1.45,
      distance: 12,
    },
    {
      id: 'light-room03',
      label: 'Room 03 Console Lounge Lighting',
      zoneId: 'room03',
      switchX: 1.53,
      switchZ: -7.6,
      switchRy: Math.PI / 2,
      lightX: 6.2,
      lightZ: -8.8,
      color: 0x39d7e8,
      defaultIntensity: 1.4,
      distance: 13,
    },
    {
      id: 'light-room05',
      label: 'Room 05 VR & Racing Lighting',
      zoneId: 'room05',
      switchX: 6.55,
      switchZ: 0.67,
      switchRy: Math.PI,
      lightX: 8.6,
      lightZ: -2.1,
      color: 0xa99bff,
      defaultIntensity: 1.4,
      distance: 10,
    },
    {
      id: 'light-dining',
      label: 'SSPIRE Eats Dining Lighting',
      zoneId: 'dining',
      switchX: 5.72,
      switchZ: 4.9,
      switchRy: Math.PI / 2,
      lightX: 11.6,
      lightZ: 7.2,
      color: 0xffad66,
      defaultIntensity: 1.6,
      distance: 13,
    },
  ];
}

export function buildInteractables(): InteractableSpec[] {
  const items: InteractableSpec[] = [];

  // 1. All 15 Gaming PCs (10 in Room 01 + 5 in Room 02)
  const allPcs = [
    ...getRoom01PCPlacements().map((st) => ({ ...st, zoneId: 'room01' as ZoneId })),
    ...getRoom02PCPlacements().map((st) => ({ ...st, zoneId: 'room02' as ZoneId })),
  ];
  for (const st of allPcs) {
    // Chair is at local (-0.16, +0.58), monitors at (-0.18, -0.19)
    const [seatX, seatZ] = localToWorld(st.x, st.z, st.rotationY, -0.16, 0.56);
    const [monX, monZ] = localToWorld(st.x, st.z, st.rotationY, -0.18, -0.19);
    items.push({
      id: st.label,
      kind: 'pc',
      zoneId: st.zoneId,
      label: `${st.label} Gaming Rig`,
      prompt: `Use PC (${st.label})`,
      x: monX,
      y: 1.08,
      z: monZ,
      radius: 2.35,
      activityPose: {
        x: seatX,
        y: 1.18,
        z: seatZ,
        yaw: st.rotationY,
        pitch: -0.08,
      },
    });
  }

  // 2. Room 03 Console Pods (3 PS5 + 2 Xbox)
  for (const pod of getRoom03ConsolePlacements()) {
    const [sofaX, sofaZ] = localToWorld(pod.x, pod.z, pod.rotationY, 0, 1.45);
    const [tvX, tvZ] = localToWorld(pod.x, pod.z, pod.rotationY, 0, -0.68);
    const isPs5 = pod.type === 'ps5';
    items.push({
      id: pod.label,
      kind: pod.type,
      zoneId: 'room03',
      label: isPs5 ? `PlayStation 5 (${pod.label})` : `Xbox Series X (${pod.label})`,
      prompt: isPs5 ? `Play PS5 (${pod.label})` : `Play Xbox (${pod.label})`,
      x: (sofaX + tvX) / 2,
      y: 0.95,
      z: (sofaZ + tvZ) / 2,
      radius: 2.55,
      activityPose: {
        x: sofaX,
        y: 1.18,
        z: sofaZ,
        yaw: pod.rotationY,
        pitch: 0.05,
      },
    });
  }

  // 3. Room 04 Racing Simulators (2x)
  for (const sim of getRoom04RacingPlacements()) {
    const [seatX, seatZ] = localToWorld(sim.x, sim.z, sim.rotationY, 0, 0.44);
    items.push({
      id: sim.label,
      kind: 'racing',
      zoneId: 'room04',
      label: `Racing Cockpit (${sim.label})`,
      prompt: `Drive Racing Sim (${sim.label})`,
      x: sim.x,
      y: 0.95,
      z: sim.z,
      radius: 2.35,
      activityPose: {
        x: seatX,
        y: 1.05,
        z: seatZ,
        yaw: sim.rotationY,
        pitch: -0.05,
      },
    });
  }

  // 4. Room 05 VR Experience Setup (1x)
  const vr = getRoom05VRPlacement();
  items.push({
    id: vr.label,
    kind: 'vr',
    zoneId: 'room05',
    label: 'Free-Roam VR Studio',
    prompt: 'Wear VR Headset',
    x: vr.x + 0.85,
    y: 1.25,
    z: vr.z,
    radius: 2.8,
    activityPose: {
      x: vr.x,
      y: 1.65,
      z: vr.z + 0.2,
      yaw: 0,
      pitch: 0,
    },
  });

  // 5. SSPIRE Fit Mini Gym (group centered at 15.1, 0.03, -0.95)
  const gx = 15.1;
  const gz = -0.95;
  items.push(
    {
      id: 'gym-treadmill-1',
      kind: 'gym-treadmill',
      zoneId: 'gym',
      label: 'Treadmill 01',
      prompt: 'Run on Treadmill 01',
      x: gx + 0.92,
      y: 1.0,
      z: gz - 0.5,
      radius: 1.85,
      activityPose: {
        x: gx + 0.92,
        y: 1.72,
        z: gz - 0.35,
        yaw: 0,
        pitch: -0.08,
      },
    },
    {
      id: 'gym-treadmill-2',
      kind: 'gym-treadmill',
      zoneId: 'gym',
      label: 'Treadmill 02',
      prompt: 'Run on Treadmill 02',
      x: gx + 1.9,
      y: 1.0,
      z: gz - 0.5,
      radius: 1.85,
      activityPose: {
        x: gx + 1.9,
        y: 1.72,
        z: gz - 0.35,
        yaw: 0,
        pitch: -0.08,
      },
    },
    {
      id: 'gym-bike-1',
      kind: 'gym-bike',
      zoneId: 'gym',
      label: 'Exercise Bike',
      prompt: 'Cycle on Exercise Bike',
      x: gx + 1.62,
      y: 0.95,
      z: gz + 1.06,
      radius: 1.8,
      activityPose: {
        x: gx + 1.8,
        y: 1.44,
        z: gz + 1.06,
        yaw: Math.PI / 2,
        pitch: -0.1,
      },
    },
    {
      id: 'gym-dumbbells-1',
      kind: 'gym-dumbbells',
      zoneId: 'gym',
      label: 'Dumbbell Rack',
      prompt: 'Pick Up Dumbbells',
      x: gx - 0.45,
      y: 0.85,
      z: gz - 1.12,
      radius: 1.85,
      activityPose: {
        x: gx - 0.45,
        y: 1.62,
        z: gz - 0.45,
        yaw: Math.PI,
        pitch: -0.08,
      },
    },
    {
      id: 'gym-bench-1',
      kind: 'gym-bench',
      zoneId: 'gym',
      label: 'Adjustable Workout Bench',
      prompt: 'Workout on Bench',
      x: gx - 0.45,
      y: 0.6,
      z: gz + 0.14,
      radius: 1.7,
      activityPose: {
        x: gx - 0.45,
        y: 1.24,
        z: gz + 0.38,
        yaw: 0,
        pitch: 0.12,
      },
    },
    {
      id: 'gym-strength-1',
      kind: 'gym-strength',
      zoneId: 'gym',
      label: 'Cable Strength Rig',
      prompt: 'Use Strength Machine',
      x: gx - 1.78,
      y: 1.2,
      z: gz - 0.78,
      radius: 1.85,
      activityPose: {
        x: gx - 1.78,
        y: 1.56,
        z: gz - 0.15,
        yaw: 0,
        pitch: 0.04,
      },
    }
  );

  // 6. SSPIRE Eats Service Counter & 6 Dining Tables
  items.push({
    id: 'sspire-eats-counter',
    kind: 'food-counter',
    zoneId: 'dining',
    label: 'SSPIRE Eats Counter',
    prompt: 'Order Food at SSPIRE Eats',
    x: 14.9,
    y: 1.1,
    z: 3.35,
    radius: 2.35,
  });

  const tableCoords: Array<[number, number]> = [
    [8.2, 6.2],
    [11.4, 6.2],
    [14.8, 6.2],
    [8.2, 9.4],
    [11.4, 9.4],
    [14.8, 9.4],
  ];
  tableCoords.forEach(([tx, tz], idx) => {
    items.push({
      id: `dining-table-${idx + 1}`,
      kind: 'dining-table',
      zoneId: 'dining',
      label: `Dining Table 0${idx + 1}`,
      prompt: `Sit at Dining Table 0${idx + 1}`,
      x: tx,
      y: 0.78,
      z: tz,
      radius: 2.1,
      activityPose: {
        x: tx - 0.36,
        y: 1.2,
        z: tz + 0.62,
        yaw: 0,
        pitch: -0.26,
      },
      surfacePos: {
        x: tx,
        y: 0.79,
        z: tz + 0.14,
      },
    });
  });

  // 7. Reception Check-In & Lounge Sofas
  items.push({
    id: 'reception-checkin',
    kind: 'reception',
    zoneId: 'reception',
    label: 'Grand Reception Desk',
    prompt: 'Check In at Reception',
    x: 0.8,
    y: 1.05,
    z: 8.0,
    radius: 3.15,
  });

  const sofas: Array<{
    id: string;
    zoneId: ZoneId;
    label: string;
    x: number;
    z: number;
    yaw: number;
  }> = [
    {
      id: 'sofa-waiting-west',
      zoneId: 'waiting',
      label: 'Waiting Lounge Sofa',
      x: -14.6,
      z: 8.6,
      yaw: -Math.PI / 2,
    },
    {
      id: 'sofa-waiting-north',
      zoneId: 'waiting',
      label: 'Waiting Lounge Sofa',
      x: -10.8,
      z: 5.2,
      yaw: Math.PI,
    },
    {
      id: 'sofa-waiting-south',
      zoneId: 'waiting',
      label: 'Waiting Lounge Sofa',
      x: -10.8,
      z: 10.2,
      yaw: 0,
    },
    {
      id: 'sofa-room02-vip',
      zoneId: 'room02',
      label: 'VIP Coach Lounge Sofa',
      x: -2.55,
      z: -7.0,
      yaw: Math.PI / 2,
    },
  ];
  for (const s of sofas) {
    items.push({
      id: s.id,
      kind: 'sofa',
      zoneId: s.zoneId,
      label: s.label,
      prompt: `Sit on ${s.label}`,
      x: s.x,
      y: 0.55,
      z: s.z,
      radius: 1.95,
      activityPose: {
        x: s.x,
        y: 1.15,
        z: s.z,
        yaw: s.yaw,
        pitch: 0.02,
      },
    });
  }

  // 8. Interactive Hinged Doors
  for (const d of getDoorSpecs()) {
    items.push({
      id: d.id,
      kind: 'door',
      zoneId: d.zoneId,
      label: d.label,
      prompt: `Toggle ${d.label}`,
      x: d.centerX,
      y: BUILDING_DIMENSIONS.doorHeight * 0.5,
      z: d.centerZ,
      radius: 2.0,
      targetKey: d.id,
    });
  }

  // 9. Interactive Room Light Switches
  for (const ls of getLightZoneSpecs()) {
    items.push({
      id: ls.id,
      kind: 'light-switch',
      zoneId: ls.zoneId,
      label: ls.label,
      prompt: `Toggle ${ls.label}`,
      x: ls.switchX,
      y: 1.25,
      z: ls.switchZ,
      radius: 1.85,
      targetKey: ls.id,
    });
  }

  return items;
}

/**
 * Selects the closest interactable within reach, slightly preferring targets in front of the camera.
 */
export function findNearestInteractable(
  px: number,
  pz: number,
  yaw: number,
  interactables: readonly InteractableSpec[],
  options?: {
    hasCarriedFood?: boolean;
    doorOpenMap?: Record<string, boolean>;
    lightOnMap?: Record<string, boolean>;
  }
): { item: InteractableSpec; promptText: string; distance: number } | null {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);

  let best: { item: InteractableSpec; score: number; dist: number } | null = null;

  for (const item of interactables) {
    const dx = item.x - px;
    const dz = item.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > item.radius) continue;

    // Dot product with forward vector (-1..1) so looking at an object gives strong priority
    const invD = dist > 0.01 ? 1 / dist : 0;
    const dot = dist > 0.05 ? (dx * fx + dz * fz) * invD : 1;
    // Allow close ambient proximity (< 1.15m) even when turned slightly away, otherwise prefer front hemisphere
    if (dist > 1.15 && dot < 0.05) continue;

    // Slight priority boost for primary stations over light switches/doors unless directly looking at switch
    const kindBonus =
      item.kind === 'light-switch' || item.kind === 'door' ? (dot > 0.72 ? -0.15 : 0.45) : 0;
    const score = dist - dot * 0.55 + kindBonus;
    if (!best || score < best.score) {
      best = { item, score, dist };
    }
  }

  if (!best) return null;

  const { item, dist } = best;
  let promptText = item.prompt;
  if (item.kind === 'dining-table') {
    promptText = options?.hasCarriedFood
      ? `Sit & Eat at ${item.label}`
      : `Sit at ${item.label}`;
  } else if (item.kind === 'door' && item.targetKey) {
    const isOpen = options?.doorOpenMap?.[item.targetKey] ?? true;
    promptText = isOpen ? `Close ${item.label}` : `Open ${item.label}`;
  } else if (item.kind === 'light-switch' && item.targetKey) {
    const isOn = options?.lightOnMap?.[item.targetKey] ?? true;
    promptText = isOn ? `Turn Off ${item.label}` : `Turn On ${item.label}`;
  }

  return { item, promptText, distance: dist };
}
