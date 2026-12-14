import * as THREE from 'three';
import {
  BUILDING_DIMENSIONS,
  ZONES,
  ZoneId,
  ZoneSpec,
  getRoom01PCPlacements,
  getRoom02PCPlacements,
  getRoom03ConsolePlacements,
  getRoom04RacingPlacements,
  getRoom05VRPlacement,
} from '../architecture/blueprint';
import { getDoorSpecs, getLightZoneSpecs } from '../simulation/catalog';
import { SspireMaterials } from './materials';
import {
  createCoffeeTable,
  createConsolePod,
  createDiningTableSet,
  createGamingPCStation,
  createGrandReceptionAssembly,
  createLoungeSofa,
  createOfficeAndUtilityFixtures,
  createPlanter,
  createRacingSimulator,
  createServiceCounterAndKitchen,
  createSspireFitGym,
  createVRRoomSetup,
} from './furniture';

export interface DoorRig {
  id: string;
  pivot: THREE.Group;
  closedAngle: number;
  openAngle: number;
  currentAngle: number;
  isOpen: boolean;
}

export interface LightSwitchRig {
  id: string;
  ledMesh: THREE.Mesh;
}

export interface BuiltArchitecture {
  root: THREE.Group;
  exteriorShellGroup: THREE.Group;
  ceilingGroup: THREE.Group;
  interiorsGroup: THREE.Group;
  zoneHitboxes: THREE.Mesh[];
  zoneHighlightMesh: THREE.Mesh;
  doorRigs: DoorRig[];
  switchRigs: LightSwitchRig[];
  simWheels: THREE.Object3D[];
  gymBelts: THREE.Object3D[];
  gymBikeFlywheel: THREE.Object3D | null;
  gymCableBar: THREE.Object3D | null;
  gymCableStacks: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Helper to create a wall segment resting at y = 0 with given thickness and height.
 */
function wallSegment(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness: number,
  height: number,
  mat: THREE.Material,
  yOffset = 0
): THREE.Mesh {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, thickness), mat);
  mesh.position.set((x1 + x2) / 2, yOffset + height / 2, (z1 + z2) / 2);
  mesh.rotation.y = -Math.atan2(dz, dx);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Helper to create a wall with framed doorway opening(s) and optional glazed window span.
 */
function buildPartitionWithDoor(
  parent: THREE.Group,
  upperParent: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness: number,
  cutH: number,
  fullH: number,
  doorOffsetT: number, // 0..1 along segment
  doorWidth: number,
  wallMat: THREE.Material,
  glassMat?: THREE.Material,
  windowSpan?: [number, number] // optional [tStart, tEnd] for acoustic glass window
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const totalLen = Math.hypot(dx, dz);
  const doorHalfT = doorWidth / 2 / totalLen;
  const dStart = Math.max(0.03, doorOffsetT - doorHalfT);
  const dEnd = Math.min(0.97, doorOffsetT + doorHalfT);

  const ptAt = (t: number): [number, number] => [x1 + dx * t, z1 + dz * t];

  const spans: Array<{ t0: number; t1: number; kind: 'solid' | 'glass' | 'door' }> = [];
  let cursor = 0;

  // Sort features (door + optional window)
  const features: Array<{ t0: number; t1: number; kind: 'door' | 'glass' }> = [
    { t0: dStart, t1: dEnd, kind: 'door' },
  ];
  if (windowSpan) {
    features.push({ t0: windowSpan[0], t1: windowSpan[1], kind: 'glass' });
  }
  features.sort((a, b) => a.t0 - b.t0);

  for (const f of features) {
    if (f.t0 > cursor + 0.005) {
      spans.push({ t0: cursor, t1: f.t0, kind: 'solid' });
    }
    spans.push(f);
    cursor = Math.max(cursor, f.t1);
  }
  if (cursor < 0.995) {
    spans.push({ t0: cursor, t1: 1, kind: 'solid' });
  }

  const doorH = BUILDING_DIMENSIONS.doorHeight;

  for (const s of spans) {
    const [sx1, sz1] = ptAt(s.t0);
    const [sx2, sz2] = ptAt(s.t1);
    if (s.kind === 'solid') {
      parent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, cutH, wallMat, 0));
      upperParent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, fullH - cutH, wallMat, cutH));
    } else if (s.kind === 'door') {
      // Lintel above door frame in cutaway + upper wall
      if (cutH > doorH) {
        parent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, cutH - doorH, wallMat, doorH));
      }
      upperParent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, fullH - cutH, wallMat, cutH));
    } else if (s.kind === 'glass' && glassMat) {
      // Low wainscot sill (0.45m) + glass window up to cutH + upper solid bulkhead
      parent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, 0.45, wallMat, 0));
      parent.add(wallSegment(sx1, sz1, sx2, sz2, 0.04, cutH - 0.5, glassMat, 0.45));
      parent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, 0.08, wallMat, cutH - 0.08));
      upperParent.add(wallSegment(sx1, sz1, sx2, sz2, thickness, fullH - cutH, wallMat, cutH));
    }
  }
}

function getFloorMaterial(zone: ZoneSpec, mats: SspireMaterials): THREE.Material {
  switch (zone.floorMaterial) {
    case 'gaming-carpet':
      return mats.gamingCarpet;
    case 'vip-carpet':
      return mats.vipCarpet;
    case 'console-carpet':
      return mats.consoleCarpet;
    case 'dining-terrazzo':
      return mats.terrazzoFloor;
    case 'racing-rubber':
      return mats.racingFloor;
    case 'gym-rubber':
      return mats.gymFloor;
    case 'vr-pad':
      return mats.vrFloor;
    case 'kitchen-tile':
    case 'utility-epoxy':
      return mats.utilityFloor;
    case 'porcelain':
    default:
      return mats.porcelainFloor;
  }
}

export function buildSspireArchitecture(mats: SspireMaterials): BuiltArchitecture {
  const root = new THREE.Group();
  const cutawayWallsGroup = new THREE.Group();
  const exteriorShellGroup = new THREE.Group();
  const ceilingGroup = new THREE.Group();
  const interiorsGroup = new THREE.Group();

  root.add(cutawayWallsGroup);
  root.add(exteriorShellGroup);
  root.add(ceilingGroup);
  root.add(interiorsGroup);

  const cutH = BUILDING_DIMENSIONS.cutawayWallHeight;
  const fullH = BUILDING_DIMENSIONS.interiorClearHeight;
  const extH = BUILDING_DIMENSIONS.exteriorHeight;
  const extT = BUILDING_DIMENSIONS.exteriorWallThickness;
  const intT = BUILDING_DIMENSIONS.interiorWallThickness;

  // ---------------------------------------------------------------------------
  // 1. SITE PLINTH, FOUNDATION SLAB & ARRIVAL PLAZA
  // ---------------------------------------------------------------------------
  const siteGround = new THREE.Mesh(
    new THREE.BoxGeometry(64, 0.3, 50),
    mats.concreteSlab
  );
  siteGround.position.set(0, -0.35, 1.5);
  siteGround.receiveShadow = true;
  root.add(siteGround);

  // Main building structural foundation slab (36m x 25m, X: -18..18, Z: -13..12)
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(BUILDING_DIMENSIONS.width, 0.2, BUILDING_DIMENSIONS.depth),
    mats.concreteSlab
  );
  foundation.position.set(0, -0.1, -0.5);
  foundation.receiveShadow = true;
  root.add(foundation);

  // South paved arrival plaza (Z: 12..17)
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(38, 0.16, 5.4),
    mats.exteriorPlaza
  );
  plaza.position.set(0, -0.08, 14.5);
  plaza.receiveShadow = true;
  root.add(plaza);

  // Plaza architectural warm LED guide strips leading to Main Entrance
  for (const sx of [-2.4, 2.4]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 4.6), mats.ledOrange);
    strip.position.set(sx, 0.01, 14.4);
    root.add(strip);
  }

  // ---------------------------------------------------------------------------
  // 2. INDIVIDUAL ZONE FLOOR FINISHES + INTERACTIVE HITBOXES
  // ---------------------------------------------------------------------------
  const zoneHitboxes: THREE.Mesh[] = [];
  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

  // Continuous base porcelain floor across interior footprint at y = 0.01
  const baseFloor = new THREE.Mesh(
    new THREE.BoxGeometry(35.6, 0.02, 24.6),
    mats.porcelainFloor
  );
  baseFloor.position.set(0, 0.008, -0.5);
  baseFloor.receiveShadow = true;
  root.add(baseFloor);

  for (const zone of ZONES) {
    const w = zone.bounds.xMax - zone.bounds.xMin;
    const d = zone.bounds.zMax - zone.bounds.zMin;
    const cx = (zone.bounds.xMin + zone.bounds.xMax) / 2;
    const cz = (zone.bounds.zMin + zone.bounds.zMax) / 2;

    if (zone.id !== 'entrance' && zone.id !== 'hallways') {
      const floorFinish = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.06, 0.02, d - 0.06),
        getFloorMaterial(zone, mats)
      );
      floorFinish.position.set(cx, 0.02, cz);
      floorFinish.receiveShadow = true;
      root.add(floorFinish);
    }

    // Invisible click-pick hitbox per zone
    const hb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, d), hitboxMat);
    hb.position.set(cx, 0.14, cz);
    hb.userData.zoneId = zone.id as ZoneId;
    root.add(hb);
    zoneHitboxes.push(hb);
  }

  // Inlaid circulation floor guide lines (East-West Concourse + N-S Gaming Gallery)
  const ewGuide = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.01, 0.08), mats.ledCyan);
  ewGuide.position.set(-2.5, 0.025, 2.3);
  root.add(ewGuide);
  const nsGuide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 13.0), mats.ledCyan);
  nsGuide.position.set(-0.1, 0.025, -4.4);
  root.add(nsGuide);

  // Active zone floor highlight frame (updated dynamically on selection)
  const zoneHighlightMat = new THREE.MeshBasicMaterial({
    color: 0x39d7e8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const zoneHighlightMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 1), zoneHighlightMat);
  zoneHighlightMesh.visible = false;
  zoneHighlightMesh.position.y = 0.038;
  root.add(zoneHighlightMesh);

  // ---------------------------------------------------------------------------
  // 3. EXTERIOR ENVELOPE, GLASS CURTAIN WALL & CANTILEVERED ENTRANCE CANOPY
  // ---------------------------------------------------------------------------
  // North, West, East solid perimeter architectural walls
  cutawayWallsGroup.add(wallSegment(-18, -13, 18, -13, extT, cutH, mats.exteriorFacadeDark));
  exteriorShellGroup.add(wallSegment(-18, -13, 18, -13, extT, extH - cutH, mats.exteriorFacadeDark, cutH));

  cutawayWallsGroup.add(wallSegment(-18, -13, -18, 12, extT, cutH, mats.exteriorFacadeDark));
  exteriorShellGroup.add(wallSegment(-18, -13, -18, 12, extT, extH - cutH, mats.exteriorFacadeDark, cutH));

  cutawayWallsGroup.add(wallSegment(18, -13, 18, 12, extT, cutH, mats.exteriorFacadeDark));
  exteriorShellGroup.add(wallSegment(18, -13, 18, 12, extT, extH - cutH, mats.exteriorFacadeDark, cutH));

  // South Street-Frontage (Z = +12): Large glass curtain wall with dark steel mullions & center double entrance doors
  // West wing curtain wall (-18..-2.2)
  cutawayWallsGroup.add(wallSegment(-18, 12, -16.8, 12, extT, cutH, mats.exteriorFacadeDark));
  exteriorShellGroup.add(wallSegment(-18, 12, -16.8, 12, extT, extH - cutH, mats.exteriorFacadeDark, cutH));
  cutawayWallsGroup.add(wallSegment(-16.8, 12, -2.2, 12, 0.06, cutH - 0.1, mats.glassPartition));
  exteriorShellGroup.add(wallSegment(-16.8, 12, -2.2, 12, 0.06, fullH - cutH, mats.glassPartition, cutH));

  // East wing curtain wall (+2.2..+18)
  cutawayWallsGroup.add(wallSegment(2.2, 12, 16.8, 12, 0.06, cutH - 0.1, mats.glassPartition));
  exteriorShellGroup.add(wallSegment(2.2, 12, 16.8, 12, 0.06, fullH - cutH, mats.glassPartition, cutH));
  cutawayWallsGroup.add(wallSegment(16.8, 12, 18, 12, extT, cutH, mats.exteriorFacadeDark));
  exteriorShellGroup.add(wallSegment(16.8, 12, 18, 12, extT, extH - cutH, mats.exteriorFacadeDark, cutH));

  // Curtain wall mullions along Z = 12
  for (let mx = -16.8; mx <= 16.8; mx += 2.4) {
    if (Math.abs(mx) < 2.1) continue;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, cutH, 0.14), mats.exteriorMetalTrim);
    mullion.position.set(mx, cutH / 2, 12);
    cutawayWallsGroup.add(mullion);
    const upperMullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, fullH - cutH, 0.14), mats.exteriorMetalTrim);
    upperMullion.position.set(mx, cutH + (fullH - cutH) / 2, 12);
    exteriorShellGroup.add(upperMullion);
  }
  // Entrance Portal Frame (-2.2..+2.2)
  for (const dx of [-2.2, 2.2]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, cutH, 0.22), mats.exteriorMetalTrim);
    frame.position.set(dx, cutH / 2, 12);
    cutawayWallsGroup.add(frame);
  }
  // Upper fascia band across entire South frontage + Illuminated SSPIRE Exterior Sign (visible in Exterior view)
  exteriorShellGroup.add(wallSegment(-18, 12, 18, 12, 0.34, extH - fullH + 0.3, mats.exteriorFacadeDark, fullH - 0.2));
  const extCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.24, 3.1), mats.exteriorFacadeDark);
  extCanopy.position.set(0, 3.42, 13.45);
  extCanopy.castShadow = true;
  exteriorShellGroup.add(extCanopy);
  const canopyGlow = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.04, 0.08), mats.ledOrange);
  canopyGlow.position.set(0, 3.28, 14.95);
  exteriorShellGroup.add(canopyGlow);
  // Large Exterior SSPIRE Fascia Sign mounted prominently on front edge above canopy
  const extSignMount = new THREE.Mesh(new THREE.BoxGeometry(7.1, 1.48, 0.16), mats.exteriorMetalTrim);
  extSignMount.position.set(0, 4.28, 14.9);
  exteriorShellGroup.add(extSignMount);
  const extSign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.32, 0.04), mats.signExterior);
  extSign.position.set(0, 4.28, 14.99);
  exteriorShellGroup.add(extSign);
  // Ground-level subtle entrance threshold portal markers (always visible in cutaway too)
  for (const px of [-2.3, 2.3]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.26, cutH, 0.26), mats.exteriorMetalTrim);
    pillar.position.set(px, cutH / 2, 12.1);
    cutawayWallsGroup.add(pillar);
  }

  // Exterior Roof Slab + Architectural Skylight Parapet
  const roof = new THREE.Mesh(new THREE.BoxGeometry(36.6, 0.32, 25.6), mats.roofShell);
  roof.position.set(0, extH - 0.16, -0.5);
  roof.castShadow = true;
  roof.receiveShadow = true;
  exteriorShellGroup.add(roof);
  // Accent facade vertical louvers on West & East front wings
  for (let lx = -16.8; lx <= -6.0; lx += 1.2) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, extH - 0.3, 0.32), mats.exteriorMetalTrim);
    fin.position.set(lx, extH / 2, 12.2);
    exteriorShellGroup.add(fin);
  }
  for (let lx = 6.0; lx <= 16.8; lx += 1.2) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, extH - 0.3, 0.32), mats.exteriorMetalTrim);
    fin.position.set(lx, extH / 2, 12.2);
    exteriorShellGroup.add(fin);
  }

  // ---------------------------------------------------------------------------
  // 4. INTERIOR PARTITIONS, FRAMED DOORWAYS & GLAZED ACOUSTIC WALLS
  // ---------------------------------------------------------------------------
  // A) Room 01 (Main PC Arena) East wall at X = -7.2 (Z: -12.6..0.8) & South glazed wall at Z = +0.8 (X: -17.6..-7.2)
  cutawayWallsGroup.add(wallSegment(-7.2, -12.6, -7.2, 0.8, intT, cutH, mats.acousticWall));
  exteriorShellGroup.add(wallSegment(-7.2, -12.6, -7.2, 0.8, intT, fullH - cutH, mats.acousticWall, cutH));
  buildPartitionWithDoor(
    cutawayWallsGroup,
    exteriorShellGroup,
    -17.6,
    0.8,
    -7.2,
    0.8,
    intT,
    cutH,
    fullH,
    0.82,
    2.0,
    mats.acousticWall,
    mats.glassPartition,
    [0.14, 0.65]
  );

  // B) Room 02 (Private PC Suite) East wall at X = -1.6 (Z: -12.6..0.8) & South glazed wall at Z = +0.8 (X: -7.2..-1.6)
  buildPartitionWithDoor(
    cutawayWallsGroup,
    exteriorShellGroup,
    -1.6,
    -12.6,
    -1.6,
    0.8,
    intT,
    cutH,
    fullH,
    0.84,
    1.5,
    mats.acousticWall,
    mats.glassPartition,
    [0.2, 0.65]
  );
  cutawayWallsGroup.add(wallSegment(-7.2, 0.8, -1.6, 0.8, intT, cutH, mats.acousticWall));
  exteriorShellGroup.add(wallSegment(-7.2, 0.8, -1.6, 0.8, intT, fullH - cutH, mats.acousticWall, cutH));

  // C) Room 03 (Console Lounge) West wall at X = +1.4 (Z: -12.6..-5.0), South wall at Z = -5.0 (X: +1.4..+11.0), East wall at X = +11.0
  buildPartitionWithDoor(
    cutawayWallsGroup,
    exteriorShellGroup,
    1.4,
    -12.6,
    1.4,
    -5.0,
    intT,
    cutH,
    fullH,
    0.5,
    1.6,
    mats.acousticWall,
    mats.glassPartition,
    [0.12, 0.34]
  );
  cutawayWallsGroup.add(wallSegment(1.4, -5.0, 11.0, -5.0, intT, cutH, mats.acousticWall));
  exteriorShellGroup.add(wallSegment(1.4, -5.0, 11.0, -5.0, intT, fullH - cutH, mats.acousticWall, cutH));
  cutawayWallsGroup.add(wallSegment(11.0, -12.6, 11.0, -5.0, intT, cutH, mats.interiorWall));
  exteriorShellGroup.add(wallSegment(11.0, -12.6, 11.0, -5.0, intT, fullH - cutH, mats.interiorWall, cutH));

  // D) Room 04 (Racing Sim) West wall X = +1.4, Divider X = +6.2, South glazed wall Z = +0.8
  buildPartitionWithDoor(
    cutawayWallsGroup,
    exteriorShellGroup,
    1.4,
    -5.0,
    1.4,
    0.8,
    intT,
    cutH,
    fullH,
    0.66,
    1.4,
    mats.acousticWall,
    mats.glassPartition,
    [0.14, 0.45]
  );
  cutawayWallsGroup.add(wallSegment(6.2, -5.0, 6.2, 0.8, intT, cutH, mats.acousticWall));
  exteriorShellGroup.add(wallSegment(6.2, -5.0, 6.2, 0.8, intT, fullH - cutH, mats.acousticWall, cutH));
  cutawayWallsGroup.add(wallSegment(1.4, 0.8, 6.2, 0.8, 0.06, cutH - 0.1, mats.glassPartition));
  exteriorShellGroup.add(wallSegment(1.4, 0.8, 6.2, 0.8, 0.06, fullH - cutH, mats.glassPartition, cutH));

  // E) Room 05 (VR Experience) East wall X = +11.0, South wall Z = +0.8 with framed doorway
  cutawayWallsGroup.add(wallSegment(11.0, -5.0, 11.0, 0.8, intT, cutH, mats.acousticWall));
  exteriorShellGroup.add(wallSegment(11.0, -5.0, 11.0, 0.8, intT, fullH - cutH, mats.acousticWall, cutH));
  buildPartitionWithDoor(
    cutawayWallsGroup,
    exteriorShellGroup,
    6.2,
    0.8,
    11.0,
    0.8,
    intT,
    cutH,
    fullH,
    0.32,
    1.5,
    mats.acousticWall,
    mats.glassPartition,
    [0.58, 0.92]
  );

  // F) Back-of-House East Wing (X = +12.6 wall with doors to Restrooms, Office, Storage, Kitchen)
  // Restrooms (Z: -12.6..-9.2)
  buildPartitionWithDoor(cutawayWallsGroup, exteriorShellGroup, 12.6, -12.6, 12.6, -9.2, intT, cutH, fullH, 0.5, 1.1, mats.interiorWall);
  cutawayWallsGroup.add(wallSegment(12.6, -9.2, 17.6, -9.2, intT, cutH, mats.interiorWall));
  exteriorShellGroup.add(wallSegment(12.6, -9.2, 17.6, -9.2, intT, fullH - cutH, mats.interiorWall, cutH));

  // Staff Office (Z: -9.2..-5.8)
  buildPartitionWithDoor(cutawayWallsGroup, exteriorShellGroup, 12.6, -9.2, 12.6, -5.8, intT, cutH, fullH, 0.5, 1.0, mats.interiorWall);
  cutawayWallsGroup.add(wallSegment(12.6, -5.8, 17.6, -5.8, intT, cutH, mats.interiorWall));
  exteriorShellGroup.add(wallSegment(12.6, -5.8, 17.6, -5.8, intT, fullH - cutH, mats.interiorWall, cutH));

  // Storage & Utility (Z: -5.8..-2.4)
  buildPartitionWithDoor(cutawayWallsGroup, exteriorShellGroup, 12.6, -5.8, 12.6, -2.4, intT, cutH, fullH, 0.5, 1.1, mats.interiorWall);
  cutawayWallsGroup.add(wallSegment(12.6, -2.4, 17.6, -2.4, intT, cutH, mats.interiorWall));
  exteriorShellGroup.add(wallSegment(12.6, -2.4, 17.6, -2.4, intT, fullH - cutH, mats.interiorWall, cutH));

  // SSPIRE Fit Mini Gym (Z: -2.4..+0.5) West wall with entry door + South divider wall at Z = +0.5
  buildPartitionWithDoor(cutawayWallsGroup, exteriorShellGroup, 12.6, -2.4, 12.6, 0.5, intT, cutH, fullH, 0.72, 1.05, mats.interiorWall);
  cutawayWallsGroup.add(wallSegment(12.6, 0.5, 17.6, 0.5, intT, cutH, mats.interiorWall));
  exteriorShellGroup.add(wallSegment(12.6, 0.5, 17.6, 0.5, intT, fullH - cutH, mats.interiorWall, cutH));

  // Compact Prep Kitchen West wall (X = +12.6, Z: +0.5..+2.05) with staff door + front pass-through wall at Z = +2.05
  buildPartitionWithDoor(cutawayWallsGroup, exteriorShellGroup, 12.6, 0.5, 12.6, 2.05, intT, cutH, fullH, 0.52, 0.92, mats.interiorWall);
  buildPartitionWithDoor(cutawayWallsGroup, exteriorShellGroup, 12.6, 2.05, 17.6, 2.05, intT, cutH, fullH, 0.88, 0.9, mats.interiorWall);

  // G) Acoustic Glass Buffer Screen separating Dining (SSPIRE Eats) from Reception/Concourse at X = +5.6 (Z: +4.2..+9.5)
  cutawayWallsGroup.add(wallSegment(5.6, 4.4, 5.6, 8.8, 0.08, 2.2, mats.glassPartition));

  // ---------------------------------------------------------------------------
  // 5. ROOM IDENTIFICATION PLAQUES (01 - 05, FIT)
  // ---------------------------------------------------------------------------
  const signPlacements: Array<{ key: string; x: number; z: number; ry: number }> = [
    { key: '01', x: -10.8, z: 0.92, ry: 0 },
    { key: '02', x: -1.48, z: -0.6, ry: Math.PI / 2 },
    { key: '03', x: 1.28, z: -7.2, ry: -Math.PI / 2 },
    { key: '04', x: 1.28, z: -0.4, ry: -Math.PI / 2 },
    { key: '05', x: 9.2, z: 0.92, ry: 0 },
    { key: 'FIT', x: 12.48, z: -1.72, ry: -Math.PI / 2 },
  ];
  for (const sp of signPlacements) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.36, 0.04),
      mats.roomSignMats[sp.key]
    );
    sign.position.set(sp.x, 1.95, sp.z);
    sign.rotation.y = sp.ry;
    cutawayWallsGroup.add(sign);
  }

  // ---------------------------------------------------------------------------
  // 6. SUSPENDED CEILING ARCHITECTURE & LINEAR LED COVES (Toggleable)
  // ---------------------------------------------------------------------------
  // Acoustic ceiling baffles over Gaming Rooms 01 & 02
  for (let bz = -11.4; bz <= -0.8; bz += 1.6) {
    const baffle1 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 0.08), mats.ceilingBaffle);
    baffle1.position.set(-12.4, fullH - 0.35, bz);
    ceilingGroup.add(baffle1);

    if (bz <= -2.0) {
      const baffle2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 0.08), mats.ceilingBaffle);
      baffle2.position.set(-4.4, fullH - 0.35, bz);
      ceilingGroup.add(baffle2);
    }
  }
  // Linear cyan LED coves in Room 01 & Room 02
  for (const lx of [-14.8, -10.0]) {
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 11.0), mats.ledCyan);
    ledStrip.position.set(lx, fullH - 0.2, -6.0);
    ceilingGroup.add(ledStrip);
  }
  const r2Led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 9.2), mats.ledViolet);
  r2Led.position.set(-4.4, fullH - 0.2, -6.8);
  ceilingGroup.add(r2Led);

  // Suspended Warm Architectural Coffer Canopy over Reception
  const recCanopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 4.6), mats.walnutSlat);
  recCanopy.position.set(0.8, fullH - 0.32, 7.6);
  ceilingGroup.add(recCanopy);
  const recCove = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.04, 4.4), mats.ledOrange);
  recCove.position.set(0.8, fullH - 0.22, 7.6);
  ceilingGroup.add(recCove);

  // Designer Pendant Fixtures over SSPIRE Eats Dining Tables
  const diningTablePositions: Array<[number, number]> = [
    [8.2, 6.2],
    [11.4, 6.2],
    [14.8, 6.2],
    [8.2, 9.4],
    [11.4, 9.4],
    [14.8, 9.4],
  ];
  for (const [tx, tz] of diningTablePositions) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.5, 6), mats.darkSteel);
    cord.position.set(tx, fullH - 0.85, tz);
    ceilingGroup.add(cord);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 16), mats.exteriorFacadeDark);
    shade.position.set(tx, fullH - 1.62, tz);
    ceilingGroup.add(shade);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16), mats.ledOrange);
    bulb.position.set(tx, fullH - 1.68, tz);
    ceilingGroup.add(bulb);
  }

  // SSPIRE Fit Ceiling Linear LED Panel & HVAC Supply Diffuser
  const gymLedFixture = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.14), mats.ledWarmWhite);
  gymLedFixture.position.set(15.1, fullH - 0.18, -0.95);
  ceilingGroup.add(gymLedFixture);
  const gymDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.45), mats.brushedMetal);
  gymDiffuser.position.set(15.6, fullH - 0.12, -1.8);
  ceilingGroup.add(gymDiffuser);

  // ---------------------------------------------------------------------------
  // 7. PLACE ALL FURNITURE & EXACT EQUIPMENT COUNTS
  // ---------------------------------------------------------------------------
  // A) Grand Reception Centerpiece (x = +0.8, z = +7.6)
  const reception = createGrandReceptionAssembly(mats);
  reception.position.set(0.8, 0.03, 7.6);
  interiorsGroup.add(reception);

  // B) Waiting Lounge & Social Hub (x = -17.6..-4.0, z = +3.8..+11.8)
  const sofaWest = createLoungeSofa(mats, 3.2, mats.ledViolet);
  sofaWest.position.set(-14.6, 0.03, 8.6);
  sofaWest.rotation.y = Math.PI / 2;
  interiorsGroup.add(sofaWest);

  const sofaNorth = createLoungeSofa(mats, 3.2, mats.ledViolet);
  sofaNorth.position.set(-10.8, 0.03, 5.2);
  sofaNorth.rotation.y = Math.PI;
  interiorsGroup.add(sofaNorth);

  const sofaSouth = createLoungeSofa(mats, 2.8, mats.ledOrange);
  sofaSouth.position.set(-10.8, 0.03, 10.2);
  sofaSouth.rotation.y = 0;
  interiorsGroup.add(sofaSouth);

  const coffee1 = createCoffeeTable(mats);
  coffee1.position.set(-10.8, 0.03, 7.8);
  interiorsGroup.add(coffee1);

  // Large Waiting Lounge Esports Broadcast Display Wall (West wall at x = -17.75, z = 7.6)
  const broadcastFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 3.8), mats.matteBlackPlastic);
  broadcastFrame.position.set(-17.72, 1.55, 7.6);
  interiorsGroup.add(broadcastFrame);
  const broadcastScreen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.72, 3.64), mats.screenBroadcast);
  broadcastScreen.position.set(-17.67, 1.55, 7.6);
  interiorsGroup.add(broadcastScreen);

  // C) Room 01 — Main PC Gaming Arena (EXACTLY 10 PCs)
  for (const st of getRoom01PCPlacements()) {
    const pc = createGamingPCStation(mats, mats.ledCyan);
    pc.position.set(st.x, 0.03, st.z);
    pc.rotation.y = st.rotationY;
    interiorsGroup.add(pc);
  }

  // D) Room 02 — Private PC Gaming Suite (EXACTLY 5 PCs identical hardware + VIP analyst bench)
  for (const st of getRoom02PCPlacements()) {
    const pc = createGamingPCStation(mats, mats.ledCyan);
    pc.position.set(st.x, 0.03, st.z);
    pc.rotation.y = st.rotationY;
    interiorsGroup.add(pc);
  }
  const vipCoachSofa = createLoungeSofa(mats, 2.6, mats.ledViolet);
  vipCoachSofa.position.set(-2.55, 0.03, -7.0);
  vipCoachSofa.rotation.y = -Math.PI / 2;
  interiorsGroup.add(vipCoachSofa);

  // E) Room 03 — Console Gaming Lounge (EXACTLY 3 PS5 + 2 Xbox)
  for (const podCfg of getRoom03ConsolePlacements()) {
    const pod = createConsolePod(mats, podCfg.type);
    pod.position.set(podCfg.x, 0.03, podCfg.z);
    pod.rotation.y = podCfg.rotationY;
    interiorsGroup.add(pod);
  }

  // F) Racing Simulators (EXACTLY 2 Racing Simulators)
  const simWheels: THREE.Object3D[] = [];
  for (const simCfg of getRoom04RacingPlacements()) {
    const sim = createRacingSimulator(mats);
    sim.position.set(simCfg.x, 0.03, simCfg.z);
    sim.rotation.y = simCfg.rotationY;
    interiorsGroup.add(sim);
    const wheelObj = sim.getObjectByName('sim-wheel');
    if (wheelObj) simWheels.push(wheelObj);
  }

  // G) Room 05 — VR Experience Room (EXACTLY 1 VR Setup)
  const vrCfg = getRoom05VRPlacement();
  const vrSetup = createVRRoomSetup(mats);
  vrSetup.position.set(vrCfg.x, 0.03, vrCfg.z);
  interiorsGroup.add(vrSetup);

  // H) SSPIRE Eats — Dining Tables (6 sets = 24 seats)
  for (const [tx, tz] of diningTablePositions) {
    const tableSet = createDiningTableSet(mats);
    tableSet.position.set(tx, 0.03, tz);
    interiorsGroup.add(tableSet);
  }

  // I) Compact Food Prep & Service Counter (x = +15.1, z = +2.15)
  const kitchen = createServiceCounterAndKitchen(mats);
  kitchen.position.set(15.1, 0.03, 2.15);
  interiorsGroup.add(kitchen);

  // I2) SSPIRE Fit Mini Gym (x = +15.1, z = -0.95)
  const gym = createSspireFitGym(mats);
  gym.position.set(15.1, 0.03, -0.95);
  interiorsGroup.add(gym);
  const gymBelts: THREE.Object3D[] = [];
  const belt1 = gym.getObjectByName('gym-treadmill-belt-1');
  const belt2 = gym.getObjectByName('gym-treadmill-belt-2');
  if (belt1) gymBelts.push(belt1);
  if (belt2) gymBelts.push(belt2);
  const gymBikeFlywheel = gym.getObjectByName('gym-bike-flywheel') ?? null;
  const gymCableBar = gym.getObjectByName('gym-cable-bar') ?? null;
  const gymCableStacks: THREE.Object3D[] = [];
  gym.traverse((obj) => {
    if (obj.name === 'gym-cable-stack') gymCableStacks.push(obj);
  });

  // J) Back-of-House: Storage, Staff Office, Restrooms
  const storageFix = createOfficeAndUtilityFixtures(mats, 'storage');
  storageFix.position.set(15.1, 0.03, -4.1);
  interiorsGroup.add(storageFix);

  const officeFix = createOfficeAndUtilityFixtures(mats, 'office');
  officeFix.position.set(15.1, 0.03, -7.5);
  interiorsGroup.add(officeFix);

  const restroomFix = createOfficeAndUtilityFixtures(mats, 'restrooms');
  restroomFix.position.set(15.1, 0.03, -10.9);
  interiorsGroup.add(restroomFix);

  // K) Architectural Planters (Plaza, Lounge, Dining Divider, Reception)
  const planterCoords: Array<[number, number]> = [
    [-3.6, 13.4],
    [3.6, 13.4],
    [-4.6, 10.6],
    [5.8, 10.6],
    [5.8, 4.6],
    [-16.4, 4.6],
  ];
  for (const [px, pz] of planterCoords) {
    const planter = createPlanter(mats);
    planter.position.set(px, 0.03, pz);
    interiorsGroup.add(planter);
  }

  // L) Interactive Hinged Architectural Doors (open by default so corridors flow freely, press E to close/open)
  const doorRigs: DoorRig[] = [];
  const doorH = BUILDING_DIMENSIONS.doorHeight;
  for (const d of getDoorSpecs()) {
    const pivot = new THREE.Group();
    pivot.position.set(d.hingeX, 0.03, d.hingeZ);
    pivot.rotation.y = d.openAngle;

    // Steel door stile frame + frosted acoustic glass leaf + vertical brushed handle
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(d.width, 0.08, 0.06), mats.exteriorMetalTrim);
    frameTop.position.set(d.width / 2, doorH - 0.06, 0);
    pivot.add(frameTop);

    const frameBottom = new THREE.Mesh(new THREE.BoxGeometry(d.width, 0.14, 0.06), mats.exteriorMetalTrim);
    frameBottom.position.set(d.width / 2, 0.07, 0);
    pivot.add(frameBottom);

    const stileHinge = new THREE.Mesh(new THREE.BoxGeometry(0.07, doorH - 0.04, 0.06), mats.exteriorMetalTrim);
    stileHinge.position.set(0.035, doorH / 2, 0);
    pivot.add(stileHinge);

    const stileLatch = new THREE.Mesh(new THREE.BoxGeometry(0.07, doorH - 0.04, 0.06), mats.exteriorMetalTrim);
    stileLatch.position.set(d.width - 0.035, doorH / 2, 0);
    pivot.add(stileLatch);

    const glassLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.4, d.width - 0.14), doorH - 0.24, 0.025),
      mats.glassPartition
    );
    glassLeaf.position.set(d.width / 2, doorH / 2, 0);
    pivot.add(glassLeaf);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.09), mats.stainlessSteel);
    handle.position.set(d.width - 0.14, 1.05, 0);
    pivot.add(handle);

    cutawayWallsGroup.add(pivot);
    doorRigs.push({
      id: d.id,
      pivot,
      closedAngle: d.closedAngle,
      openAngle: d.openAngle,
      currentAngle: d.openAngle,
      isOpen: true,
    });
  }

  // M) Interactive Wall Light Switches
  const switchRigs: LightSwitchRig[] = [];
  for (const ls of getLightZoneSpecs()) {
    const swGroup = new THREE.Group();
    swGroup.position.set(ls.switchX, 1.25, ls.switchZ);
    swGroup.rotation.y = ls.switchRy;
    swGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.03), mats.darkSteel));
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.02), mats.ledCyan);
    led.position.set(0, 0, 0.015);
    swGroup.add(led);
    cutawayWallsGroup.add(swGroup);
    switchRigs.push({ id: ls.id, ledMesh: led });
  }

  return {
    root,
    exteriorShellGroup,
    ceilingGroup,
    interiorsGroup,
    zoneHitboxes,
    zoneHighlightMesh,
    doorRigs,
    switchRigs,
    simWheels,
    gymBelts,
    gymBikeFlywheel,
    gymCableBar,
    gymCableStacks,
    dispose: () => {
      hitboxMat.dispose();
      zoneHighlightMat.dispose();
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
    },
  };
}
