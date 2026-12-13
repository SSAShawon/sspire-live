export const BRAND_PALETTE = {
  warmOrange: '#FFAD66',
  gamingCyan: '#39D7E8',
  deepCharcoal: '#111722',
  graphite: '#242B38',
  subtleViolet: '#A99BFF',
  warmWhite: '#F4F6FA',
  mutedSlate: '#9AA5B8',
} as const;

export const BUILDING_DIMENSIONS = {
  width: 36.0, // X: -18 to +18
  depth: 25.0, // Z: -13 to +12
  plazaDepth: 5.0, // Z: +12 to +17
  exteriorHeight: 5.0,
  interiorClearHeight: 4.2,
  cutawayWallHeight: 2.65,
  exteriorWallThickness: 0.28,
  interiorWallThickness: 0.18,
  doorHeight: 2.35,
} as const;

export type ViewMode = 'cutaway' | 'exterior' | 'floorplan' | 'walkthrough';

export type ZoneId =
  | 'entrance'
  | 'reception'
  | 'waiting'
  | 'room01'
  | 'room02'
  | 'room03'
  | 'room04'
  | 'room05'
  | 'dining'
  | 'kitchen'
  | 'gym'
  | 'storage'
  | 'restrooms'
  | 'office'
  | 'hallways';

export type CameraPresetId =
  | 'overview'
  | 'exterior'
  | 'floorplan'
  | 'reception'
  | 'waiting'
  | 'room01'
  | 'room02'
  | 'room03'
  | 'room04'
  | 'room05'
  | 'dining'
  | 'kitchen'
  | 'gym'
  | 'backofhouse';

export interface Bounds2D {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

export interface ZoneEquipment {
  gamingPcs?: number;
  ps5?: number;
  xbox?: number;
  racingSims?: number;
  vrSetups?: number;
  diningSeats?: number;
  loungeSeats?: number;
  workstations?: number;
  treadmills?: number;
  exerciseBikes?: number;
  strengthMachines?: number;
}

export interface ZoneSpec {
  id: ZoneId;
  code: string;
  name: string;
  shortName: string;
  category: 'arrival' | 'gaming' | 'hospitality' | 'fitness' | 'operations' | 'circulation';
  bounds: Bounds2D;
  floorMaterial:
    | 'porcelain'
    | 'gaming-carpet'
    | 'vip-carpet'
    | 'console-carpet'
    | 'racing-rubber'
    | 'vr-pad'
    | 'dining-terrazzo'
    | 'kitchen-tile'
    | 'gym-rubber'
    | 'utility-epoxy';
  accentColor: string;
  description: string;
  finishNotes: string;
  equipment: ZoneEquipment;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  labelPosition: [number, number, number];
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  zoneId?: ZoneId;
  viewModeHint?: ViewMode;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const ZONES: ZoneSpec[] = [
  {
    id: 'entrance',
    code: '00',
    name: 'Main Entrance & Arrival Plaza',
    shortName: 'Entrance',
    category: 'arrival',
    bounds: { xMin: -4.5, xMax: 4.5, zMin: 11.8, zMax: 16.5 },
    floorMaterial: 'porcelain',
    accentColor: BRAND_PALETTE.warmOrange,
    description:
      'Cantilevered illuminated canopy, basalt arrival paving, double architectural glass sliding vestibule, and monument SSPIRE signage.',
    finishNotes: 'Flamed dark granite pavers, anodized charcoal mullions, recessed warm soffit linear LEDs.',
    equipment: {},
    cameraPosition: [0, 4.2, 24.5],
    cameraTarget: [0, 2.2, 11.5],
    labelPosition: [0, 0.3, 13.8],
  },
  {
    id: 'reception',
    code: '0A',
    name: 'Grand Reception & Check-In',
    shortName: 'Reception',
    category: 'arrival',
    bounds: { xMin: -4.0, xMax: 5.6, zMin: 3.8, zMax: 11.8 },
    floorMaterial: 'porcelain',
    accentColor: BRAND_PALETTE.warmOrange,
    description:
      'Signature architectural centerpiece featuring a sculpted dark basalt & walnut desk, dual check-in booking terminals, and backlit SSPIRE timber-slat feature wall.',
    finishNotes: 'Bookmatched Nero Marquina stone, vertical smoked oak slats, warm 3000K cove + cyan desk reveal.',
    equipment: { workstations: 2 },
    cameraPosition: [2.8, 2.75, 11.4],
    cameraTarget: [0.6, 1.45, 5.2],
    labelPosition: [0.8, 0.3, 8.0],
  },
  {
    id: 'waiting',
    code: '0B',
    name: 'Waiting Lounge & Social Hub',
    shortName: 'Waiting Lounge',
    category: 'arrival',
    bounds: { xMin: -17.6, xMax: -4.0, zMin: 3.8, zMax: 11.8 },
    floorMaterial: 'porcelain',
    accentColor: BRAND_PALETTE.subtleViolet,
    description:
      'Welcoming front lounge visible through the glass curtain wall, with modular velvet sofas, charging coffee tables, live esports broadcast wall, and acoustic greenery.',
    finishNotes: 'Charcoal bouclé upholstery, brushed brass tables with wireless charging pucks, timber acoustic baffles.',
    equipment: { loungeSeats: 10 },
    cameraPosition: [-6.4, 3.2, 11.4],
    cameraTarget: [-14.2, 1.35, 7.6],
    labelPosition: [-10.8, 0.3, 7.8],
  },
  {
    id: 'room01',
    code: '01',
    name: 'Room 01 — Main PC Gaming Arena',
    shortName: '01 · Main Arena',
    category: 'gaming',
    bounds: { xMin: -17.6, xMax: -7.2, zMin: -12.6, zMax: 0.8 },
    floorMaterial: 'gaming-carpet',
    accentColor: BRAND_PALETTE.gamingCyan,
    description:
      'Ten identical esports-grade PC stations arranged in two disciplined five-seat rows (1.8m pitch, 2.4m central aisle) supporting solo, 5-stack, or full 10-player arena bookings.',
    finishNotes: 'Hexagonal acoustic wall absorbers, suspended linear LED baffles, anti-static woven dark carpet tiles.',
    equipment: { gamingPcs: 10 },
    cameraPosition: [-12.4, 5.2, 3.6],
    cameraTarget: [-12.4, 1.0, -6.2],
    labelPosition: [-12.4, 0.3, -6.0],
  },
  {
    id: 'room02',
    code: '02',
    name: 'Room 02 — Private PC Gaming Room',
    shortName: '02 · Private PC',
    category: 'gaming',
    bounds: { xMin: -7.2, xMax: -1.6, zMin: -12.6, zMax: 0.8 },
    floorMaterial: 'vip-carpet',
    accentColor: BRAND_PALETTE.subtleViolet,
    description:
      'Acoustic-isolated five-player VIP bootcamp suite with 5 PC stations identical in hardware to Room 01, plus an analyst sofa lounge and private gear alcove.',
    finishNotes: 'Acoustic double-glazed entry, dark fluted timber walls, subtle violet & cyan dimmable cove lighting.',
    equipment: { gamingPcs: 5, loungeSeats: 3 },
    cameraPosition: [-2.4, 4.6, 2.4],
    cameraTarget: [-4.6, 1.0, -6.8],
    labelPosition: [-4.4, 0.3, -6.5],
  },
  {
    id: 'room03',
    code: '03',
    name: 'Room 03 — Console Gaming Lounge',
    shortName: '03 · Console',
    category: 'gaming',
    bounds: { xMin: 1.4, xMax: 11.0, zMin: -12.6, zMax: -5.0 },
    floorMaterial: 'console-carpet',
    accentColor: BRAND_PALETTE.gamingCyan,
    description:
      'Five social console pods divided into 3 PlayStation 5 stations (north cyan pods) and 2 Xbox Series X stations (south amber-obsidian pods) with 65" 4K OLEDs and plush sofas.',
    finishNotes: 'Plush acoustic carpet, ribbed felt pod dividers, floating media credenzas, 2.3m calibrated viewing distance.',
    equipment: { ps5: 3, xbox: 2, loungeSeats: 15 },
    cameraPosition: [10.6, 4.6, -8.8],
    cameraTarget: [3.6, 1.1, -8.8],
    labelPosition: [6.2, 0.3, -8.8],
  },
  {
    id: 'room04',
    code: '04',
    name: 'Room 04 — Racing Simulator Experience',
    shortName: '04 · Racing Sim',
    category: 'gaming',
    bounds: { xMin: 1.4, xMax: 6.2, zMin: -5.0, zMax: 0.8 },
    floorMaterial: 'racing-rubber',
    accentColor: BRAND_PALETTE.warmOrange,
    description:
      'Two motorsport-grade aluminum-profile racing cockpits with bucket seats, direct-drive wheels, pedals, sequential shifters, triple-curved displays, and dedicated PC rigs.',
    finishNotes: 'High-grip vulcanized rubberized flooring, motorsport pit-lane wall graphics, amber/cyan rim spots.',
    equipment: { racingSims: 2 },
    cameraPosition: [3.8, 3.8, 0.4],
    cameraTarget: [3.8, 0.9, -2.8],
    labelPosition: [3.8, 0.3, -2.1],
  },
  {
    id: 'room05',
    code: '05',
    name: 'Room 05 — Virtual Reality Experience',
    shortName: '05 · VR Room',
    category: 'gaming',
    bounds: { xMin: 6.2, xMax: 11.0, zMin: -5.0, zMax: 0.8 },
    floorMaterial: 'vr-pad',
    accentColor: BRAND_PALETTE.subtleViolet,
    description:
      'Dedicated 1-setup free-roam VR studio featuring a 4.0m × 4.2m unobstructed soft-impact safety play pad, flush equipment locker, HMD stand, and wall spectator TV.',
    finishNotes: 'Shock-absorbing interlocking EVA/rubber safety floor, flush acoustic wall panels, recessed perimeter LED ring.',
    equipment: { vrSetups: 1 },
    cameraPosition: [8.6, 3.8, 0.45],
    cameraTarget: [8.6, 1.0, -2.6],
    labelPosition: [8.6, 0.3, -2.1],
  },
  {
    id: 'dining',
    code: '0C',
    name: 'SSPIRE Eats — Dining & Lounge',
    shortName: 'SSPIRE Eats',
    category: 'hospitality',
    bounds: { xMin: 5.6, xMax: 17.6, zMin: 3.8, zMax: 11.8 },
    floorMaterial: 'dining-terrazzo',
    accentColor: BRAND_PALETTE.warmOrange,
    description:
      'Acoustic-buffered cafe restaurant with modern four-seat tables, banquette lounge seating, suspended warm pendant fixtures, and street-front glazing.',
    finishNotes: 'Dark honed terrazzo tiles, walnut dining tops, brass pendant shades, acoustic planter screens.',
    equipment: { diningSeats: 24 },
    cameraPosition: [7.4, 3.6, 11.4],
    cameraTarget: [14.2, 1.15, 4.6],
    labelPosition: [11.6, 0.3, 7.8],
  },
  {
    id: 'kitchen',
    code: '0D',
    name: 'Compact Prep Kitchen & Service Counter',
    shortName: 'Kitchen & Counter',
    category: 'hospitality',
    bounds: { xMin: 12.6, xMax: 17.6, zMin: 0.5, zMax: 3.8 },
    floorMaterial: 'kitchen-tile',
    accentColor: BRAND_PALETTE.warmOrange,
    description:
      'Streamlined ordering counter with digital menu boards and barista vitrine, backed by an efficient compact commercial galley kitchen.',
    finishNotes: 'Non-slip commercial quarry tile, brushed stainless prep line, illuminated SSPIRE Eats fascia.',
    equipment: { workstations: 2 },
    cameraPosition: [10.4, 5.4, 6.2],
    cameraTarget: [15.0, 1.0, 2.0],
    labelPosition: [15.1, 0.3, 2.1],
  },
  {
    id: 'gym',
    code: '0J',
    name: 'SSPIRE Fit — Mini Gym',
    shortName: 'SSPIRE Fit',
    category: 'fitness',
    bounds: { xMin: 12.6, xMax: 17.6, zMin: -2.4, zMax: 0.5 },
    floorMaterial: 'gym-rubber',
    accentColor: BRAND_PALETTE.gamingCyan,
    description:
      'Compact recovery and conditioning studio featuring 2 treadmills, 1 exercise bike, dumbbell rack, adjustable bench, cable strength rig, and wall mirrors.',
    finishNotes: 'Shock-absorbing speckled EPDM rubber flooring, architectural full-wall mirrors, HVAC linear diffuser.',
    equipment: { treadmills: 2, exerciseBikes: 1, strengthMachines: 1 },
    cameraPosition: [11.6, 5.5, -2.5],
    cameraTarget: [15.3, 0.9, -0.5],
    labelPosition: [15.1, 0.3, -0.95],
  },
  {
    id: 'storage',
    code: '0E',
    name: 'Storage, Server & Utility Area',
    shortName: 'Storage & Utility',
    category: 'operations',
    bounds: { xMin: 12.6, xMax: 17.6, zMin: -5.8, zMax: -2.4 },
    floorMaterial: 'utility-epoxy',
    accentColor: BRAND_PALETTE.mutedSlate,
    description:
      'Back-of-house network server rack, electrical distribution, spare hardware storage, and dry pantry shelving.',
    finishNotes: 'Sealed charcoal epoxy floor, steel industrial racking, ventilated acoustic door.',
    equipment: {},
    cameraPosition: [10.0, 6.2, -3.0],
    cameraTarget: [15.1, 0.8, -4.1],
    labelPosition: [15.1, 0.3, -4.1],
  },
  {
    id: 'office',
    code: '0F',
    name: 'Staff & Admin Office',
    shortName: 'Staff Office',
    category: 'operations',
    bounds: { xMin: 12.6, xMax: 17.6, zMin: -9.2, zMax: -5.8 },
    floorMaterial: 'utility-epoxy',
    accentColor: BRAND_PALETTE.mutedSlate,
    description:
      'Facility management & operations room with dual-screen admin workstation, facility monitoring wall, and staff lockers.',
    finishNotes: 'Graphite acoustic flooring, custom laminate workdesk, warm task lighting.',
    equipment: { workstations: 1 },
    cameraPosition: [10.0, 6.2, -6.5],
    cameraTarget: [15.1, 0.8, -7.5],
    labelPosition: [15.1, 0.3, -7.5],
  },
  {
    id: 'restrooms',
    code: '0G',
    name: 'Guest Restrooms',
    shortName: 'Restrooms',
    category: 'operations',
    bounds: { xMin: 12.6, xMax: 17.6, zMin: -12.6, zMax: -9.2 },
    floorMaterial: 'porcelain',
    accentColor: BRAND_PALETTE.warmOrange,
    description:
      'Three private floor-to-ceiling stalls (including accessible suite), floating stone vanity basin counter, and backlit architectural mirrors.',
    finishNotes: 'Large-format charcoal porcelain, brushed gunmetal fixtures, warm backlit mirror coves.',
    equipment: {},
    cameraPosition: [10.0, 6.2, -9.8],
    cameraTarget: [15.1, 0.8, -10.9],
    labelPosition: [15.1, 0.3, -10.9],
  },
  {
    id: 'hallways',
    code: '0H',
    name: 'Internal Circulation Hallways',
    shortName: 'Circulation Spine',
    category: 'circulation',
    bounds: { xMin: -1.6, xMax: 1.4, zMin: -12.6, zMax: 3.8 },
    floorMaterial: 'porcelain',
    accentColor: BRAND_PALETTE.gamingCyan,
    description:
      '3.0m-wide East-West arrival concourse and North-South gaming gallery linking reception, dining, all five gaming suites, and service corridor.',
    finishNotes: 'Continuous honed porcelain tile with inlaid cyan/warm-amber directional floor strips & portal plaques.',
    equipment: {},
    cameraPosition: [0, 4.8, 5.2],
    cameraTarget: [0, 1.1, -6.0],
    labelPosition: [0, 0.3, 2.3],
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Isometric Cutaway',
    shortLabel: 'Cutaway',
    viewModeHint: 'cutaway',
    position: [26.5, 23.0, 27.5],
    target: [0, 0.8, -0.5],
    fov: 38,
  },
  {
    id: 'exterior',
    label: 'Exterior Facade',
    shortLabel: 'Exterior',
    viewModeHint: 'exterior',
    zoneId: 'entrance',
    position: [13.5, 6.2, 28.5],
    target: [0, 2.4, 9.5],
    fov: 40,
  },
  {
    id: 'floorplan',
    label: 'Top-Down Floor Plan',
    shortLabel: 'Floor Plan',
    viewModeHint: 'floorplan',
    position: [0.0, 56.0, 0.01],
    target: [0.0, 0.0, 0.0],
    fov: 28,
  },
  {
    id: 'reception',
    label: 'Grand Reception',
    shortLabel: 'Reception',
    viewModeHint: 'cutaway',
    zoneId: 'reception',
    position: [2.8, 2.75, 11.4],
    target: [0.6, 1.45, 5.2],
    fov: 44,
  },
  {
    id: 'waiting',
    label: 'Waiting Lounge',
    shortLabel: 'Lounge',
    viewModeHint: 'cutaway',
    zoneId: 'waiting',
    position: [-6.4, 3.2, 11.4],
    target: [-14.2, 1.35, 7.6],
    fov: 44,
  },
  {
    id: 'room01',
    label: '01 · Main PC Arena (10)',
    shortLabel: '01 · Arena',
    viewModeHint: 'cutaway',
    zoneId: 'room01',
    position: [-12.4, 5.6, 3.8],
    target: [-12.4, 0.9, -6.2],
    fov: 44,
  },
  {
    id: 'room02',
    label: '02 · Private PC Room (5)',
    shortLabel: '02 · Private',
    viewModeHint: 'cutaway',
    zoneId: 'room02',
    position: [-2.0, 4.9, 2.6],
    target: [-4.7, 0.9, -6.8],
    fov: 43,
  },
  {
    id: 'room03',
    label: '03 · Console Lounge (5)',
    shortLabel: '03 · Console',
    viewModeHint: 'cutaway',
    zoneId: 'room03',
    position: [10.6, 4.6, -8.8],
    target: [3.6, 1.1, -8.8],
    fov: 46,
  },
  {
    id: 'room04',
    label: '04 · Racing Simulators (2)',
    shortLabel: '04 · Racing',
    viewModeHint: 'cutaway',
    zoneId: 'room04',
    position: [3.8, 3.8, 0.4],
    target: [3.8, 0.9, -2.8],
    fov: 45,
  },
  {
    id: 'room05',
    label: '05 · VR Experience (1)',
    shortLabel: '05 · VR',
    viewModeHint: 'cutaway',
    zoneId: 'room05',
    position: [8.6, 3.8, 0.45],
    target: [8.6, 1.0, -2.6],
    fov: 44,
  },
  {
    id: 'dining',
    label: 'SSPIRE Eats Dining',
    shortLabel: 'SSPIRE Eats',
    viewModeHint: 'cutaway',
    zoneId: 'dining',
    position: [7.4, 3.6, 11.4],
    target: [14.2, 1.15, 4.6],
    fov: 45,
  },
  {
    id: 'kitchen',
    label: 'Compact Kitchen & Counter',
    shortLabel: 'Counter',
    viewModeHint: 'cutaway',
    zoneId: 'kitchen',
    position: [10.4, 5.4, 6.2],
    target: [15.0, 1.0, 2.0],
    fov: 43,
  },
  {
    id: 'gym',
    label: 'SSPIRE Fit Mini Gym',
    shortLabel: 'SSPIRE Fit',
    viewModeHint: 'cutaway',
    zoneId: 'gym',
    position: [11.6, 5.5, -2.5],
    target: [15.3, 0.9, -0.5],
    fov: 45,
  },
  {
    id: 'backofhouse',
    label: 'Restrooms, Office & Utility',
    shortLabel: 'Operations',
    viewModeHint: 'cutaway',
    zoneId: 'office',
    position: [7.8, 8.2, -5.5],
    target: [15.1, 0.8, -7.6],
    fov: 42,
  },
];

export interface StationPlacement {
  x: number;
  z: number;
  rotationY: number;
  label: string;
}

export interface ConsolePodPlacement extends StationPlacement {
  type: 'ps5' | 'xbox';
}

/**
 * Room 01: Exactly 10 Gaming PCs in 2 organized rows of 5 facing inward toward central aisle.
 */
export function getRoom01PCPlacements(): StationPlacement[] {
  const zRows = [-10.0, -8.1, -6.2, -4.3, -2.4];
  const stations: StationPlacement[] = [];
  // West row (stations 1-5) facing East (+X -> rotationY = Math.PI / 2)
  zRows.forEach((z, idx) => {
    stations.push({
      x: -16.1,
      z,
      rotationY: Math.PI / 2,
      label: `PC-01-${idx + 1}`,
    });
  });
  // East row (stations 6-10) facing West (-X -> rotationY = -Math.PI / 2)
  zRows.forEach((z, idx) => {
    stations.push({
      x: -8.7,
      z,
      rotationY: -Math.PI / 2,
      label: `PC-01-${idx + 6}`,
    });
  });
  return stations;
}

/**
 * Room 02: Exactly 5 Gaming PCs (identical hardware to Room 01) in a private 5-player bootcamp row.
 */
export function getRoom02PCPlacements(): StationPlacement[] {
  const zRows = [-10.6, -8.75, -6.9, -5.05, -3.2];
  return zRows.map((z, idx) => ({
    x: -5.85,
    z,
    rotationY: Math.PI / 2,
    label: `PC-02-${idx + 1}`,
  }));
}

/**
 * Room 03: Exactly 3 PlayStation 5 stations (North wall) + 2 Xbox stations (South partition).
 */
export function getRoom03ConsolePlacements(): ConsolePodPlacement[] {
  const ps5Xs = [3.1, 6.2, 9.3];
  const ps5Stations: ConsolePodPlacement[] = ps5Xs.map((x, idx) => ({
    x,
    z: -11.3,
    rotationY: 0, // TV on North wall (-Z), player sits South facing North (front of pod faces +Z)
    type: 'ps5',
    label: `PS5-${idx + 1}`,
  }));

  const xboxXs = [4.0, 8.4];
  const xboxStations: ConsolePodPlacement[] = xboxXs.map((x, idx) => ({
    x,
    z: -6.3,
    rotationY: Math.PI, // TV on South partition (+Z), player sits North facing South
    type: 'xbox',
    label: `XBOX-${idx + 1}`,
  }));

  return [...ps5Stations, ...xboxStations];
}

/**
 * Room 04: Exactly 2 Racing Simulator cockpits side-by-side facing North wall.
 */
export function getRoom04RacingPlacements(): StationPlacement[] {
  return [
    { x: 2.75, z: -2.4, rotationY: 0, label: 'SIM-01' },
    { x: 4.85, z: -2.4, rotationY: 0, label: 'SIM-02' },
  ];
}

/**
 * Room 05: Exactly 1 VR Experience setup with open central movement arena.
 */
export function getRoom05VRPlacement(): StationPlacement {
  return { x: 8.6, z: -2.1, rotationY: 0, label: 'VR-01' };
}

export function getZoneAreaSqM(zone: ZoneSpec): number {
  const w = zone.bounds.xMax - zone.bounds.xMin;
  const d = zone.bounds.zMax - zone.bounds.zMin;
  return Math.round(w * d * 10) / 10;
}

export function getZoneDimensionsLabel(zone: ZoneSpec): string {
  const w = (zone.bounds.xMax - zone.bounds.xMin).toFixed(1);
  const d = (zone.bounds.zMax - zone.bounds.zMin).toFixed(1);
  return `${w}m × ${d}m`;
}

export interface EquipmentSummary {
  room01Pcs: number;
  room02Pcs: number;
  totalPcs: number;
  ps5: number;
  xbox: number;
  racingSims: number;
  vrSetups: number;
}

export function getTotalEquipmentSummary(): EquipmentSummary {
  const room01Pcs = getRoom01PCPlacements().length;
  const room02Pcs = getRoom02PCPlacements().length;
  const consoles = getRoom03ConsolePlacements();
  const ps5 = consoles.filter((c) => c.type === 'ps5').length;
  const xbox = consoles.filter((c) => c.type === 'xbox').length;
  const racingSims = getRoom04RacingPlacements().length;
  const vrSetups = 1;
  return {
    room01Pcs,
    room02Pcs,
    totalPcs: room01Pcs + room02Pcs,
    ps5,
    xbox,
    racingSims,
    vrSetups,
  };
}

export function boundsOverlap(a: Bounds2D, b: Bounds2D, tolerance = 0.001): boolean {
  const xOverlap = a.xMin < b.xMax - tolerance && a.xMax > b.xMin + tolerance;
  const zOverlap = a.zMin < b.zMax - tolerance && a.zMax > b.zMin + tolerance;
  return xOverlap && zOverlap;
}

export function validateArchitecture(): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const summary = getTotalEquipmentSummary();

  if (summary.room01Pcs !== 10) errors.push(`Room 01 PC count expected 10, got ${summary.room01Pcs}`);
  if (summary.room02Pcs !== 5) errors.push(`Room 02 PC count expected 5, got ${summary.room02Pcs}`);
  if (summary.totalPcs !== 15) errors.push(`Total PC count expected 15, got ${summary.totalPcs}`);
  if (summary.ps5 !== 3) errors.push(`Room 03 PS5 count expected 3, got ${summary.ps5}`);
  if (summary.xbox !== 2) errors.push(`Room 03 Xbox count expected 2, got ${summary.xbox}`);
  if (summary.racingSims !== 2) errors.push(`Room 04 Racing Sims expected 2, got ${summary.racingSims}`);
  if (summary.vrSetups !== 1) errors.push(`Room 05 VR Setups expected 1, got ${summary.vrSetups}`);

  // Verify non-overlap among all enclosed interior rooms
  const enclosedZones = ZONES.filter((z) => z.id !== 'entrance' && z.id !== 'hallways');
  for (let i = 0; i < enclosedZones.length; i++) {
    const za = enclosedZones[i];
    // Must stay inside building shell (-18..18, -13..12)
    if (za.bounds.xMin < -18 || za.bounds.xMax > 18 || za.bounds.zMin < -13 || za.bounds.zMax > 12) {
      errors.push(`Zone ${za.id} exceeds building footprint`);
    }
    for (let j = i + 1; j < enclosedZones.length; j++) {
      const zb = enclosedZones[j];
      if (boundsOverlap(za.bounds, zb.bounds)) {
        errors.push(`Zones ${za.id} and ${zb.id} overlap`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
