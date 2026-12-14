import * as THREE from 'three';
import { SspireMaterials } from './materials';

function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

/**
 * Identical esports-grade PC gaming station used in Room 01 (10x) and Room 02 (5x).
 * Bottom-center pivot at y = 0. Facing -Z when rotationY = 0 (player sits at +Z looking toward -Z).
 */
export function createGamingPCStation(
  mats: SspireMaterials,
  accentMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // 1. Desk surface & chamfered architectural legs
  const deskW = 1.56;
  const deskD = 0.76;
  const deskH = 0.74;
  group.add(makeBox(deskW, 0.04, deskD, mats.deskTop, 0, deskH, 0));
  // Rear edge LED ambient strip
  group.add(makeBox(deskW - 0.08, 0.02, 0.025, accentMat, 0, deskH - 0.01, -deskD / 2 + 0.015, false, false));
  // Left & Right steel C-legs + feet
  for (const side of [-1, 1]) {
    const lx = side * (deskW / 2 - 0.08);
    group.add(makeBox(0.05, deskH - 0.04, 0.06, mats.darkSteel, lx, (deskH - 0.04) / 2, -0.08));
    group.add(makeBox(0.05, 0.035, deskD - 0.1, mats.darkSteel, lx, 0.0175, 0));
  }
  // Under-desk cable management tray
  group.add(makeBox(deskW - 0.28, 0.08, 0.14, mats.matteBlackPlastic, 0, deskH - 0.12, -deskD / 2 + 0.11));

  // 2. Dual Monitors on shared articulated arm
  const armPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 12), mats.darkSteel);
  armPole.position.set(-0.18, deskH + 0.21, -0.26);
  group.add(armPole);

  const monitorAngles = [
    { x: -0.49, z: -0.19, ry: 0.22 },
    { x: 0.11, z: -0.19, ry: -0.18 },
  ];
  for (const cfg of monitorAngles) {
    const mon = new THREE.Group();
    mon.position.set(cfg.x, deskH + 0.34, cfg.z);
    mon.rotation.y = cfg.ry;
    mon.add(makeBox(0.6, 0.34, 0.025, mats.matteBlackPlastic, 0, 0, 0));
    const screen = makeBox(0.57, 0.31, 0.006, mats.screenPC, 0, 0, 0.014, false, false);
    mon.add(screen);
    group.add(mon);
  }

  // 3. Tempered-glass RGB Gaming PC Tower (right side of desk)
  const pcGroup = new THREE.Group();
  pcGroup.position.set(0.58, deskH + 0.02, -0.05);
  pcGroup.add(makeBox(0.22, 0.46, 0.44, mats.matteBlackPlastic, 0, 0.23, 0));
  // Glass side panel
  pcGroup.add(makeBox(0.01, 0.4, 0.38, mats.glassPartition, -0.112, 0.23, 0, false, false));
  // Internal illuminated GPU + 3 front RGB intake rings
  pcGroup.add(makeBox(0.06, 0.035, 0.24, mats.ledCyan, -0.04, 0.21, 0.02, false, false));
  for (let i = 0; i < 3; i++) {
    const fan = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 16), accentMat);
    fan.position.set(0, 0.11 + i * 0.12, 0.222);
    pcGroup.add(fan);
  }
  group.add(pcGroup);

  // 4. Peripherals: Deskmat, Keyboard, Mouse, Headset Stand
  group.add(makeBox(0.86, 0.005, 0.36, mats.acousticWall, -0.16, deskH + 0.022, 0.1, false, true));
  group.add(makeBox(0.36, 0.016, 0.13, mats.matteBlackPlastic, -0.22, deskH + 0.032, 0.1));
  group.add(makeBox(0.34, 0.004, 0.11, accentMat, -0.22, deskH + 0.041, 0.1, false, false));
  group.add(makeBox(0.06, 0.028, 0.11, mats.matteBlackPlastic, 0.08, deskH + 0.036, 0.11));
  // Headset stand + headset
  group.add(makeBox(0.08, 0.015, 0.08, mats.darkSteel, -0.64, deskH + 0.028, 0.06));
  group.add(makeBox(0.018, 0.24, 0.018, mats.darkSteel, -0.64, deskH + 0.15, 0.06));
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16, Math.PI), mats.chairLeather);
  headband.position.set(-0.64, deskH + 0.26, 0.06);
  group.add(headband);

  // 5. Multi-part Ergonomic Esports Chair (centered in front of keyboard at x = -0.16, z = 0.56)
  const chair = createGamingChair(mats, accentMat);
  chair.position.set(-0.16, 0, 0.58);
  group.add(chair);

  return group;
}

export function createGamingChair(
  mats: SspireMaterials,
  accentMat: THREE.Material
): THREE.Group {
  const chair = new THREE.Group();
  // 5-star wheel base
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const arm = makeBox(0.045, 0.03, 0.3, mats.darkSteel, Math.sin(angle) * 0.14, 0.045, Math.cos(angle) * 0.14);
    arm.rotation.y = angle;
    chair.add(arm);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 10), mats.matteBlackPlastic);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(angle) * 0.27, 0.024, Math.cos(angle) * 0.27);
    chair.add(wheel);
  }
  // Hydraulic lift
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.36, 12), mats.darkSteel);
  lift.position.set(0, 0.22, 0);
  chair.add(lift);
  // Contoured seat base + bolsters
  chair.add(makeBox(0.5, 0.09, 0.48, mats.chairLeather, 0, 0.44, 0));
  chair.add(makeBox(0.05, 0.06, 0.44, accentMat, -0.24, 0.46, 0, false, false));
  chair.add(makeBox(0.05, 0.06, 0.44, accentMat, 0.24, 0.46, 0, false, false));
  // Armrests
  for (const s of [-1, 1]) {
    chair.add(makeBox(0.035, 0.22, 0.04, mats.darkSteel, s * 0.28, 0.55, 0.02));
    chair.add(makeBox(0.075, 0.028, 0.24, mats.matteBlackPlastic, s * 0.28, 0.67, 0));
  }
  // Reclined winged backrest + headrest
  const back = new THREE.Group();
  back.position.set(0, 0.48, 0.21);
  back.rotation.x = 0.12;
  back.add(makeBox(0.46, 0.72, 0.09, mats.chairLeather, 0, 0.36, 0));
  back.add(makeBox(0.06, 0.58, 0.11, accentMat, -0.23, 0.34, -0.02, false, false));
  back.add(makeBox(0.06, 0.58, 0.11, accentMat, 0.23, 0.34, -0.02, false, false));
  back.add(makeBox(0.24, 0.14, 0.07, mats.sofaFabric, 0, 0.68, -0.04));
  chair.add(back);

  return chair;
}

/**
 * Room 03 Console Pod: Distinct visual identity for PlayStation 5 vs Xbox Series X.
 * RotationY = 0 means TV & credenza at -Z, luxury sofa at +Z facing -Z.
 */
export function createConsolePod(
  mats: SspireMaterials,
  type: 'ps5' | 'xbox'
): THREE.Group {
  const group = new THREE.Group();
  const accentMat = type === 'ps5' ? mats.ledCyan : mats.ledOrange;
  const screenMat = type === 'ps5' ? mats.screenPS5 : mats.screenXbox;

  // 1. Acoustic pod back panel & side acoustic wing dividers
  group.add(makeBox(2.4, 2.2, 0.08, mats.acousticWall, 0, 1.1, -0.78));
  group.add(makeBox(2.3, 0.03, 0.04, accentMat, 0, 2.02, -0.73, false, false));

  // 2. Floating walnut/graphite media credenza
  group.add(makeBox(1.85, 0.36, 0.44, mats.walnutSlat, 0, 0.42, -0.52));
  group.add(makeBox(1.87, 0.025, 0.46, mats.deskTop, 0, 0.61, -0.52));

  // 3. Large 65" 4K OLED Wall TV
  group.add(makeBox(1.52, 0.88, 0.045, mats.matteBlackPlastic, 0, 1.38, -0.72));
  group.add(makeBox(1.46, 0.82, 0.01, screenMat, 0, 1.38, -0.692, false, false));

  // 4. Console Hardware & Controllers (visibly distinct!)
  if (type === 'ps5') {
    // PS5 Vertical Tower: sleek white curved side plates + black core + cyan LED slit
    const ps5 = new THREE.Group();
    ps5.position.set(-0.56, 0.625, -0.5);
    ps5.add(makeBox(0.08, 0.38, 0.24, mats.matteBlackPlastic, 0, 0.19, 0));
    ps5.add(makeBox(0.016, 0.4, 0.26, mats.ps5White, -0.046, 0.2, 0));
    ps5.add(makeBox(0.016, 0.4, 0.26, mats.ps5White, 0.046, 0.2, 0));
    ps5.add(makeBox(0.012, 0.34, 0.02, mats.ledCyan, 0.035, 0.2, 0.125, false, false));
    ps5.add(makeBox(0.012, 0.34, 0.02, mats.ledCyan, -0.035, 0.2, 0.125, false, false));
    group.add(ps5);
    // 2 DualSense white controllers on charging dock
    for (const cx of [0.35, 0.52]) {
      group.add(makeBox(0.11, 0.03, 0.075, mats.ps5White, cx, 0.64, -0.48));
    }
  } else {
    // Xbox Series X Monolith: matte obsidian rectangular tower + warm amber architectural plinth + green top vent
    const xbox = new THREE.Group();
    xbox.position.set(-0.56, 0.625, -0.5);
    xbox.add(makeBox(0.16, 0.32, 0.16, mats.xboxBlack, 0, 0.16, 0));
    xbox.add(makeBox(0.17, 0.018, 0.17, mats.ledOrange, 0, 0.01, 0, false, false));
    xbox.add(makeBox(0.12, 0.01, 0.12, mats.planterLeaf, 0, 0.322, 0));
    group.add(xbox);
    // 2 matte black Xbox controllers
    for (const cx of [0.35, 0.52]) {
      group.add(makeBox(0.11, 0.03, 0.075, mats.xboxBlack, cx, 0.64, -0.48));
    }
  }

  // 5. Plush 2.5-seat luxury lounge sofa (2.05m viewing distance)
  const sofa = createLoungeSofa(mats, 2.15, accentMat);
  sofa.position.set(0, 0, 1.45);
  group.add(sofa);

  // Side drinks table beside sofa
  const sideTable = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 16), mats.darkSteel);
  sideTable.position.set(1.26, 0.24, 1.25);
  group.add(sideTable);
  const sideTop = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 16), mats.walnutSlat);
  sideTop.position.set(1.26, 0.49, 1.25);
  group.add(sideTop);

  return group;
}

export function createLoungeSofa(
  mats: SspireMaterials,
  width = 2.1,
  accentMat?: THREE.Material
): THREE.Group {
  const sofa = new THREE.Group();
  // Legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      sofa.add(
        makeBox(
          0.04,
          0.12,
          0.04,
          mats.darkSteel,
          sx * (width / 2 - 0.12),
          0.06,
          sz * 0.34
        )
      );
    }
  }
  // Frame & cushions
  sofa.add(makeBox(width, 0.16, 0.86, mats.deskTop, 0, 0.2, 0));
  sofa.add(makeBox(width - 0.18, 0.15, 0.72, mats.sofaFabric, 0, 0.35, 0.04));
  // Backrest & armrests
  sofa.add(makeBox(width, 0.54, 0.18, mats.sofaFabric, 0, 0.54, 0.35));
  sofa.add(makeBox(0.14, 0.36, 0.84, mats.sofaFabric, -width / 2 + 0.07, 0.44, 0));
  sofa.add(makeBox(0.14, 0.36, 0.84, mats.sofaFabric, width / 2 - 0.07, 0.44, 0));

  if (accentMat) {
    sofa.add(makeBox(width - 0.24, 0.015, 0.02, accentMat, 0, 0.13, -0.43, false, false));
  }
  return sofa;
}

/**
 * Room 04: Detailed Motorsport Racing Simulator Cockpit (x2)
 * Facing -Z when rotationY = 0.
 */
export function createRacingSimulator(mats: SspireMaterials): THREE.Group {
  const sim = new THREE.Group();

  // 1. High-grip rubberized motorsport pit mat underneath
  sim.add(makeBox(1.55, 0.018, 2.35, mats.matteBlackPlastic, 0, 0.009, 0, false, true));
  sim.add(makeBox(1.55, 0.02, 0.04, mats.ledOrange, 0, 0.012, 1.15, false, false));
  sim.add(makeBox(1.55, 0.02, 0.04, mats.ledCyan, 0, 0.012, -1.15, false, false));

  // 2. Extruded anodized aluminum 80/20 chassis rails
  for (const rx of [-0.28, 0.28]) {
    sim.add(makeBox(0.06, 0.1, 1.65, mats.darkSteel, rx, 0.09, 0.05));
  }
  sim.add(makeBox(0.62, 0.06, 0.08, mats.darkSteel, 0, 0.09, -0.74));
  sim.add(makeBox(0.62, 0.06, 0.08, mats.darkSteel, 0, 0.09, 0.82));

  // 3. Deep-bolstered bucket racing seat
  const seat = new THREE.Group();
  seat.position.set(0, 0.18, 0.48);
  seat.add(makeBox(0.46, 0.12, 0.48, mats.chairLeather, 0, 0.08, 0));
  const backrest = new THREE.Group();
  backrest.position.set(0, 0.1, 0.22);
  backrest.rotation.x = 0.28;
  backrest.add(makeBox(0.44, 0.72, 0.1, mats.chairLeather, 0, 0.36, 0));
  backrest.add(makeBox(0.07, 0.62, 0.16, mats.ledOrange, -0.22, 0.34, -0.04, false, false));
  backrest.add(makeBox(0.07, 0.62, 0.16, mats.ledOrange, 0.22, 0.34, -0.04, false, false));
  seat.add(backrest);
  sim.add(seat);

  // 4. Tilted aluminum 3-pedal assembly
  const pedalPlate = makeBox(0.44, 0.04, 0.34, mats.brushedMetal, 0, 0.24, -0.58);
  pedalPlate.rotation.x = -0.35;
  sim.add(pedalPlate);
  for (const px of [-0.12, 0, 0.12]) {
    const pad = makeBox(0.07, 0.16, 0.025, mats.stainlessSteel, px, 0.32, -0.62);
    pad.rotation.x = -0.22;
    sim.add(pad);
  }

  // 5. Steering Upright Frame + Direct-Drive Wheelbase + GT Rim
  for (const rx of [-0.31, 0.31]) {
    sim.add(makeBox(0.06, 0.68, 0.06, mats.darkSteel, rx, 0.44, -0.26));
  }
  sim.add(makeBox(0.68, 0.06, 0.08, mats.darkSteel, 0, 0.76, -0.26));
  // Wheelbase + shaft + animated GT steering wheel group
  sim.add(makeBox(0.15, 0.15, 0.22, mats.matteBlackPlastic, 0, 0.84, -0.24));
  const wheelAssembly = new THREE.Group();
  wheelAssembly.name = 'sim-wheel';
  wheelAssembly.position.set(0, 0.85, -0.08);
  wheelAssembly.rotation.x = -0.18;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 10, 22), mats.chairLeather);
  wheelAssembly.add(wheel);
  wheelAssembly.add(makeBox(0.24, 0.045, 0.02, mats.ledCyan, 0, 0, 0, false, false));
  sim.add(wheelAssembly);

  // 6. Sequential Gear Shifter Pod (right side rail)
  sim.add(makeBox(0.06, 0.4, 0.06, mats.darkSteel, 0.35, 0.34, 0.12));
  sim.add(makeBox(0.1, 0.08, 0.16, mats.matteBlackPlastic, 0.35, 0.56, 0.12));
  const shifterStick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), mats.stainlessSteel);
  shifterStick.position.set(0.35, 0.7, 0.12);
  shifterStick.rotation.x = -0.15;
  sim.add(shifterStick);

  // 7. Triple-Screen Sim Monitor Rig
  sim.add(makeBox(0.06, 1.15, 0.06, mats.darkSteel, -0.52, 0.58, -0.82));
  sim.add(makeBox(0.06, 1.15, 0.06, mats.darkSteel, 0.52, 0.58, -0.82));
  sim.add(makeBox(1.18, 0.05, 0.06, mats.darkSteel, 0, 1.06, -0.82));

  const screens = [
    { x: 0, z: -0.78, ry: 0 },
    { x: -0.63, z: -0.58, ry: 0.58 },
    { x: 0.63, z: -0.58, ry: -0.58 },
  ];
  for (const sc of screens) {
    const mGroup = new THREE.Group();
    mGroup.position.set(sc.x, 1.06, sc.z);
    mGroup.rotation.y = sc.ry;
    mGroup.add(makeBox(0.72, 0.42, 0.03, mats.matteBlackPlastic, 0, 0, 0));
    mGroup.add(makeBox(0.69, 0.39, 0.008, mats.screenRacing, 0, 0, 0.016, false, false));
    sim.add(mGroup);
  }

  // 8. Dedicated Sim PC Tower beside cockpit
  const tower = new THREE.Group();
  tower.position.set(-0.58, 0.02, -0.05);
  tower.add(makeBox(0.24, 0.5, 0.48, mats.matteBlackPlastic, 0, 0.25, 0));
  tower.add(makeBox(0.02, 0.4, 0.02, mats.ledOrange, 0.11, 0.25, 0.23, false, false));
  sim.add(tower);

  return sim;
}

/**
 * Room 05: VR Experience Setup (1x)
 * Completely unobstructed central 3.8m x 3.8m soft play zone + flush equipment cabinet + spectator TV.
 */
export function createVRRoomSetup(mats: SspireMaterials): THREE.Group {
  const vr = new THREE.Group();

  // 1. Soft impact safety boundary ring in center (no obstacles inside!)
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.52, 48), mats.ledViolet);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.022, 0.2);
  vr.add(ring);

  // 2. VR Equipment Cabinet & HMD Charging Stand tucked against East wall (x = +2.05)
  const cabinet = new THREE.Group();
  cabinet.position.set(2.02, 0, -0.3);
  cabinet.add(makeBox(0.46, 1.15, 1.35, mats.deskTop, 0, 0.575, 0));
  cabinet.add(makeBox(0.48, 0.03, 1.37, mats.walnutSlat, 0, 1.16, 0));
  // Illuminated VR Headset + twin controllers resting on pedestal
  cabinet.add(makeBox(0.18, 0.14, 0.16, mats.matteBlackPlastic, -0.04, 1.25, 0));
  cabinet.add(makeBox(0.03, 0.09, 0.15, mats.ledCyan, -0.12, 1.25, 0, false, false));
  for (const cz of [-0.32, 0.32]) {
    const ctrl = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16), mats.ledViolet);
    ctrl.position.set(-0.04, 1.22, cz);
    ctrl.rotation.x = Math.PI / 2;
    cabinet.add(ctrl);
  }
  vr.add(cabinet);

  // 3. Large Wall-Mounted VR Spectator TV on North wall (z = -2.65)
  vr.add(makeBox(1.86, 1.06, 0.05, mats.matteBlackPlastic, -0.1, 1.58, -2.72));
  vr.add(makeBox(1.78, 0.98, 0.01, mats.screenVR, -0.1, 1.58, -2.69, false, false));

  // 4. Two corner optical tracking sensors mounted high at North corners
  for (const sx of [-2.15, 2.15]) {
    const sensor = makeBox(0.11, 0.11, 0.11, mats.matteBlackPlastic, sx, 2.45, -2.65);
    sensor.rotation.y = sx < 0 ? 0.5 : -0.5;
    vr.add(sensor);
    const led = makeBox(0.03, 0.03, 0.02, mats.ledCyan, sx, 2.45, -2.59, false, false);
    vr.add(led);
  }

  return vr;
}

/**
 * Grand Reception Desk + Illuminated SSPIRE Back Feature Wall
 */
export function createGrandReceptionAssembly(mats: SspireMaterials): THREE.Group {
  const rec = new THREE.Group();

  // 1. Sculpted Custom Reception Counter (centered around z = +1.4 relative to reception center, facing +Z entrance)
  const desk = new THREE.Group();
  desk.position.set(0, 0, 0.4);
  // Main stone monolithic body
  desk.add(makeBox(4.4, 1.02, 0.84, mats.exteriorFacadeDark, -0.25, 0.51, 0));
  // Fluted walnut front accent panel
  desk.add(makeBox(3.4, 0.78, 0.06, mats.walnutSlat, -0.35, 0.55, 0.43));
  // Warm orange recessed plinth glow across full width
  desk.add(makeBox(5.55, 0.06, 0.8, mats.ledOrange, 0.35, 0.035, 0.02, false, false));
  // Cyan architectural top overhang bevel strip
  desk.add(makeBox(4.48, 0.035, 0.9, mats.deskTop, -0.25, 1.04, 0.02));
  desk.add(makeBox(3.45, 0.02, 0.02, mats.ledCyan, -0.35, 0.97, 0.45, false, false));
  // ADA accessible lower check-in wing cleanly extending on right
  desk.add(makeBox(1.25, 0.72, 0.84, mats.exteriorFacadeDark, 2.55, 0.36, 0));
  desk.add(makeBox(1.3, 0.035, 0.9, mats.deskTop, 2.55, 0.74, 0.02));

  // Dual Staff Check-in Workstations & Booking Monitors
  for (const wx of [-1.05, 0.85]) {
    desk.add(makeBox(0.58, 0.34, 0.03, mats.matteBlackPlastic, wx, 1.27, -0.15));
    desk.add(makeBox(0.55, 0.31, 0.01, mats.screenBooking, wx, 1.27, -0.17, false, false));
    desk.add(makeBox(0.05, 0.14, 0.05, mats.darkSteel, wx, 1.11, -0.15));
    // Task chair behind counter
    const chair = createGamingChair(mats, mats.ledOrange);
    chair.position.set(wx, 0, -0.82);
    chair.rotation.y = Math.PI;
    desk.add(chair);
  }
  rec.add(desk);

  // 2. Signature SSPIRE Back Feature Wall (smoked walnut slats + illuminated logo emblem)
  const wall = new THREE.Group();
  wall.position.set(0, 0, -3.55);
  wall.add(makeBox(6.8, 2.55, 0.16, mats.walnutSlat, 0, 1.275, 0));
  wall.add(makeBox(4.2, 1.15, 0.08, mats.matteBlackPlastic, 0, 1.55, 0.1));
  wall.add(makeBox(4.05, 1.02, 0.02, mats.signReception, 0, 1.55, 0.145, false, false));
  // Vertical warm architectural light coves flanking the feature wall
  wall.add(makeBox(0.05, 2.45, 0.06, mats.ledOrange, -3.42, 1.225, 0.08, false, false));
  wall.add(makeBox(0.05, 2.45, 0.06, mats.ledOrange, 3.42, 1.225, 0.08, false, false));
  rec.add(wall);

  return rec;
}

export function createCoffeeTable(mats: SspireMaterials): THREE.Group {
  const t = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.34, 24), mats.darkSteel);
  base.position.set(0, 0.17, 0);
  t.add(base);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.035, 28), mats.walnutSlat);
  top.position.set(0, 0.355, 0);
  t.add(top);
  // Wireless charging puck on table
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16), mats.ledCyan);
  puck.position.set(0.22, 0.376, 0.12);
  t.add(puck);
  return t;
}

export function createDiningTableSet(mats: SspireMaterials): THREE.Group {
  const set = new THREE.Group();
  // Table pedestal + walnut top
  set.add(makeBox(0.48, 0.03, 0.48, mats.darkSteel, 0, 0.015, 0));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 12), mats.darkSteel);
  pole.position.set(0, 0.37, 0);
  set.add(pole);
  set.add(makeBox(1.32, 0.045, 0.88, mats.diningTableTop, 0, 0.74, 0));

  // 4 modern dining chairs
  const chairOffsets: Array<[number, number, number]> = [
    [-0.36, -0.62, 0],
    [0.36, -0.62, 0],
    [-0.36, 0.62, Math.PI],
    [0.36, 0.62, Math.PI],
  ];
  for (const [cx, cz, ry] of chairOffsets) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.18, 0.18]) {
        ch.add(makeBox(0.03, 0.44, 0.03, mats.darkSteel, lx, 0.22, lz));
      }
    }
    ch.add(makeBox(0.44, 0.06, 0.44, mats.sofaFabric, 0, 0.46, 0));
    ch.add(makeBox(0.44, 0.38, 0.06, mats.sofaFabric, 0, 0.66, -0.19));
    set.add(ch);
  }
  return set;
}

export function createServiceCounterAndKitchen(mats: SspireMaterials): THREE.Group {
  const k = new THREE.Group();

  // Centered at [15.1, 0.03, 2.15] covering Z: +0.5 .. +3.8 (local Z: -1.65 .. +1.65)
  // 1. Front Service & Ordering Counter (local z = +1.15 -> world z = +3.30, facing South into dining)
  const counter = new THREE.Group();
  counter.position.set(-0.2, 0, 1.15);
  counter.add(makeBox(4.8, 1.02, 0.78, mats.exteriorFacadeDark, 0, 0.51, 0));
  counter.add(makeBox(4.86, 0.04, 0.84, mats.walnutSlat, 0, 1.04, 0));
  counter.add(makeBox(4.7, 0.05, 0.04, mats.ledOrange, 0, 0.04, 0.4, false, false));
  // Glass pastry/cold drink display vitrine
  counter.add(makeBox(1.42, 0.5, 0.54, mats.glassPartition, -1.38, 1.31, 0.04, false, false));
  counter.add(makeBox(1.42, 0.03, 0.54, mats.stainlessSteel, -1.38, 1.31, 0.04));
  // Espresso machine + POS terminal
  counter.add(makeBox(0.58, 0.4, 0.44, mats.stainlessSteel, 0.4, 1.26, 0));
  counter.add(makeBox(0.36, 0.28, 0.04, mats.matteBlackPlastic, 1.65, 1.24, 0.08));
  counter.add(makeBox(0.33, 0.24, 0.01, mats.screenBooking, 1.65, 1.24, 0.1, false, false));
  k.add(counter);

  // 2. Back wall SSPIRE Eats Signage + Digital Menu Boards (mounted on dining side of Z=+2.05 pass-through wall)
  const menuWall = new THREE.Group();
  menuWall.position.set(-0.35, 0, -0.02);
  menuWall.add(makeBox(3.3, 0.62, 0.08, mats.signEats, 0, 2.24, 0.05, false, false));
  menuWall.add(makeBox(1.5, 0.72, 0.06, mats.screenMenu, -0.92, 1.48, 0.05, false, false));
  menuWall.add(makeBox(1.5, 0.72, 0.06, mats.screenMenu, 0.92, 1.48, 0.05, false, false));
  k.add(menuWall);

  // 3. Compact Galley Prep Line behind Z=+2.0 wall (local z = -1.25 -> world z = +0.90)
  // Commercial range + prep table + wash sink + reach-in stainless fridge along North kitchen wall
  k.add(makeBox(1.35, 0.88, 0.62, mats.stainlessSteel, -1.55, 0.44, -1.25));
  k.add(makeBox(1.25, 0.88, 0.62, mats.stainlessSteel, -0.15, 0.44, -1.25));
  k.add(makeBox(0.95, 0.88, 0.62, mats.stainlessSteel, 1.02, 0.44, -1.25));
  k.add(makeBox(0.86, 2.0, 0.68, mats.brushedMetal, 1.98, 1.0, -1.22));

  return k;
}

/**
 * SSPIRE Fit Mini Gym (centered at [15.1, 0.03, -0.95], covering X: 12.6..17.6, Z: -2.4..+0.5)
 * Includes 2 Treadmills, 1 Exercise Bike, Dumbbell Rack, Adjustable Bench,
 * Multi-Functional Strength Machine, Wall Mirrors, and SSPIRE Fit Wall Sign.
 */
export function createSspireFitGym(mats: SspireMaterials): THREE.Group {
  const gym = new THREE.Group();

  // 1. Wall Mirrors (North wall behind rack/treadmills + East wall)
  const northMirror = new THREE.Group();
  northMirror.position.set(0.42, 1.24, -1.32);
  northMirror.add(makeBox(3.46, 2.02, 0.04, mats.darkSteel, 0, 0, 0));
  northMirror.add(makeBox(3.34, 1.9, 0.015, mats.wallMirror, 0, 0, 0.025, false, false));
  northMirror.add(makeBox(3.38, 0.03, 0.02, mats.ledCyan, 0, 1.0, 0.03, false, false));
  gym.add(northMirror);

  const eastMirror = new THREE.Group();
  eastMirror.position.set(2.72, 1.24, -0.15);
  eastMirror.add(makeBox(0.04, 2.02, 2.32, mats.darkSteel, 0, 0, 0));
  eastMirror.add(makeBox(0.015, 1.9, 2.2, mats.wallMirror, -0.025, 0, 0, false, false));
  gym.add(eastMirror);

  // 2. SSPIRE Fit Branded Wall Sign + HVAC Ventilation Grille (South wall facing North into gym)
  const signGroup = new THREE.Group();
  signGroup.position.set(-0.55, 1.55, 1.32);
  signGroup.rotation.y = Math.PI;
  signGroup.add(makeBox(2.2, 0.56, 0.06, mats.signFit, 0, 0, 0, false, false));
  gym.add(signGroup);

  // Wall-mounted ventilation intake grille high on South-East wall
  const vent = makeBox(1.1, 0.24, 0.06, mats.brushedMetal, 1.45, 2.22, 1.32);
  gym.add(vent);

  // 3. Two Commercial Treadmills (facing North -Z toward mirror)
  [0.92, 1.9].forEach((tx, idx) => {
    const tm = new THREE.Group();
    tm.name = `gym-treadmill-${idx + 1}`;
    tm.position.set(tx, 0, -0.5);
    // Running deck & belt
    tm.add(makeBox(0.76, 0.14, 1.56, mats.darkSteel, 0, 0.09, 0.06));
    tm.add(makeBox(0.58, 0.025, 1.42, mats.matteBlackPlastic, 0, 0.17, 0.08));
    // Animated belt marker slats
    const beltGroup = new THREE.Group();
    beltGroup.name = `gym-treadmill-belt-${idx + 1}`;
    for (let bz = -0.45; bz <= 0.6; bz += 0.35) {
      beltGroup.add(makeBox(0.54, 0.004, 0.03, mats.darkSteel, 0, 0.184, bz, false, false));
    }
    tm.add(beltGroup);
    tm.add(makeBox(0.78, 0.015, 0.03, mats.ledCyan, 0, 0.165, 0.82, false, false));
    // Motor hood
    tm.add(makeBox(0.74, 0.22, 0.36, mats.exteriorFacadeDark, 0, 0.19, -0.58));
    // Twin angled uprights + console crossbar + touchscreen
    for (const sx of [-0.34, 0.34]) {
      const post = makeBox(0.065, 1.12, 0.08, mats.darkSteel, sx, 0.7, -0.54);
      post.rotation.x = -0.14;
      tm.add(post);
      // Side handrails
      tm.add(makeBox(0.05, 0.05, 0.48, mats.chairLeather, sx, 1.0, -0.32));
    }
    const console = makeBox(0.68, 0.3, 0.12, mats.matteBlackPlastic, 0, 1.24, -0.58);
    console.rotation.x = -0.45;
    tm.add(console);
    const display = makeBox(0.46, 0.22, 0.01, mats.screenPC, 0, 1.25, -0.52, false, false);
    display.rotation.x = -0.45;
    tm.add(display);
    gym.add(tm);
  });

  // 4. One Commercial Exercise Bike (South-East corner, facing West -X)
  const bike = new THREE.Group();
  bike.name = 'gym-bike-1';
  bike.position.set(1.62, 0, 1.06);
  bike.rotation.y = Math.PI / 2;
  // Base stabilizers
  bike.add(makeBox(0.48, 0.04, 0.08, mats.darkSteel, 0, 0.02, -0.42));
  bike.add(makeBox(0.48, 0.04, 0.08, mats.darkSteel, 0, 0.02, 0.42));
  bike.add(makeBox(0.14, 0.06, 0.88, mats.darkSteel, 0, 0.06, 0));
  // Flywheel disc & frame spine
  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), mats.brushedMetal);
  flywheel.name = 'gym-bike-flywheel';
  flywheel.rotation.z = Math.PI / 2;
  flywheel.position.set(0, 0.36, -0.28);
  bike.add(flywheel);
  bike.add(makeBox(0.12, 0.48, 0.44, mats.exteriorFacadeDark, 0, 0.38, 0.04));
  // Saddle post + seat + handlebars + console
  bike.add(makeBox(0.05, 0.36, 0.05, mats.stainlessSteel, 0, 0.72, 0.24));
  bike.add(makeBox(0.18, 0.07, 0.26, mats.chairLeather, 0, 0.92, 0.24));
  bike.add(makeBox(0.05, 0.44, 0.05, mats.stainlessSteel, 0, 0.82, -0.24));
  bike.add(makeBox(0.42, 0.04, 0.18, mats.chairLeather, 0, 1.05, -0.22));
  bike.add(makeBox(0.22, 0.14, 0.03, mats.screenPC, 0, 1.12, -0.26, false, false));
  gym.add(bike);

  // 5. Compact 2-Tier Dumbbell Rack with graduated hex dumbbells (North-Center against mirror)
  const rack = new THREE.Group();
  rack.position.set(-0.45, 0, -1.12);
  for (const rx of [-0.54, 0.54]) {
    rack.add(makeBox(0.06, 0.72, 0.38, mats.darkSteel, rx, 0.36, 0));
  }
  for (const [ry, rz] of [
    [0.4, 0.06],
    [0.68, -0.04],
  ]) {
    rack.add(makeBox(1.16, 0.04, 0.22, mats.darkSteel, 0, ry, rz));
    for (let i = 0; i < 4; i++) {
      const dx = -0.39 + i * 0.26;
      const headR = 0.055 + i * 0.008;
      // Dumbbell bar + two weighted hex ends
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), mats.stainlessSteel);
      bar.position.set(dx, ry + headR + 0.015, rz);
      bar.rotation.x = Math.PI / 2;
      rack.add(bar);
      for (const ez of [-0.075, 0.075]) {
        const end = new THREE.Mesh(new THREE.CylinderGeometry(headR, headR, 0.04, 6), mats.matteBlackPlastic);
        end.position.set(dx, ry + headR + 0.015, rz + ez);
        end.rotation.x = Math.PI / 2;
        rack.add(end);
      }
    }
  }
  gym.add(rack);

  // 6. Adjustable Workout Bench (Center free-weight zone)
  const bench = new THREE.Group();
  bench.position.set(-0.45, 0, 0.14);
  bench.add(makeBox(0.42, 0.04, 0.08, mats.darkSteel, 0, 0.02, -0.46));
  bench.add(makeBox(0.42, 0.04, 0.08, mats.darkSteel, 0, 0.02, 0.46));
  bench.add(makeBox(0.08, 0.07, 1.02, mats.darkSteel, 0, 0.22, 0));
  bench.add(makeBox(0.06, 0.32, 0.06, mats.darkSteel, 0, 0.2, 0.34));
  bench.add(makeBox(0.06, 0.32, 0.06, mats.darkSteel, 0, 0.2, -0.3));
  // Seat cushion + angled backrest pad
  bench.add(makeBox(0.32, 0.07, 0.34, mats.chairLeather, 0, 0.42, 0.32));
  const backPad = makeBox(0.32, 0.07, 0.74, mats.chairLeather, 0, 0.56, -0.18);
  backPad.rotation.x = 0.38;
  bench.add(backPad);
  bench.add(makeBox(0.33, 0.015, 0.32, mats.ledOrange, 0, 0.39, 0.32, false, false));
  gym.add(bench);

  // 7. Compact Multi-Functional Strength / Cable Training Rig (North-West corner, facing South +Z)
  const rig = new THREE.Group();
  rig.name = 'gym-strength-rig';
  rig.position.set(-1.78, 0, -0.78);
  // Base frame + twin weight-stack columns + top pull-up crossbar
  rig.add(makeBox(1.1, 0.05, 0.92, mats.darkSteel, 0, 0.025, 0));
  for (const cx of [-0.46, 0.46]) {
    rig.add(makeBox(0.14, 2.08, 0.22, mats.darkSteel, cx, 1.04, -0.28));
    const stack = makeBox(0.09, 1.15, 0.16, mats.matteBlackPlastic, cx, 0.72, -0.28);
    stack.name = 'gym-cable-stack';
    rig.add(stack);
    // Vertical guide rail + pulley carriage
    rig.add(makeBox(0.05, 1.98, 0.05, mats.stainlessSteel, cx, 1.02, 0.24));
    rig.add(makeBox(0.09, 0.14, 0.09, mats.ledCyan, cx, 1.25, 0.24, false, false));
    // Side support arm
    rig.add(makeBox(0.06, 0.06, 0.52, mats.darkSteel, cx, 2.04, -0.02));
  }
  // Top pull-up arch bar
  rig.add(makeBox(1.06, 0.07, 0.08, mats.darkSteel, 0, 2.06, 0.24));
  const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.96, 10), mats.stainlessSteel);
  pullBar.name = 'gym-cable-bar';
  pullBar.rotation.z = Math.PI / 2;
  pullBar.position.set(0, 2.12, 0.36);
  rig.add(pullBar);
  gym.add(rig);

  return gym;
}

export function createPlanter(mats: SspireMaterials): THREE.Group {
  const p = new THREE.Group();
  p.add(makeBox(0.75, 0.56, 0.75, mats.exteriorFacadeDark, 0, 0.28, 0));
  const soil = makeBox(0.66, 0.04, 0.66, mats.matteBlackPlastic, 0, 0.55, 0);
  p.add(soil);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.75, 8), mats.walnutSlat);
  stem.position.set(0, 0.9, 0);
  p.add(stem);
  const foliageCoords: Array<[number, number, number, number]> = [
    [0, 1.38, 0, 0.36],
    [-0.22, 1.24, 0.14, 0.25],
    [0.24, 1.26, -0.12, 0.27],
    [0.05, 1.48, 0.18, 0.22],
  ];
  for (const [fx, fy, fz, r] of foliageCoords) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats.planterLeaf);
    leaf.position.set(fx, fy, fz);
    leaf.castShadow = true;
    p.add(leaf);
  }
  return p;
}

export function createOfficeAndUtilityFixtures(
  mats: SspireMaterials,
  type: 'storage' | 'office' | 'restrooms'
): THREE.Group {
  const g = new THREE.Group();
  if (type === 'storage') {
    // Server rack + industrial shelving
    g.add(makeBox(0.85, 2.1, 0.95, mats.matteBlackPlastic, -1.5, 1.05, -0.9));
    g.add(makeBox(0.04, 1.8, 0.04, mats.ledCyan, -1.07, 1.05, -0.45, false, false));
    for (const sz of [-1.1, 1.1]) {
      g.add(makeBox(2.4, 1.95, 0.55, mats.darkSteel, 0.6, 0.975, sz));
    }
  } else if (type === 'office') {
    // Manager desk + dual monitors + ergonomic chair + filing credenza
    g.add(makeBox(1.9, 0.74, 0.82, mats.walnutSlat, 0.4, 0.37, -0.7));
    g.add(makeBox(0.6, 0.35, 0.03, mats.matteBlackPlastic, 0.15, 0.98, -0.92));
    g.add(makeBox(0.56, 0.31, 0.01, mats.screenBooking, 0.15, 0.98, -0.9, false, false));
    const chair = createGamingChair(mats, mats.ledOrange);
    chair.position.set(0.4, 0, -0.05);
    g.add(chair);
    g.add(makeBox(1.8, 1.8, 0.48, mats.interiorWall, 1.4, 0.9, 1.25));
  } else {
    // Restrooms: 3 stalls along North wall + vanity sinks along South wall
    for (const sx of [-1.5, 0, 1.5]) {
      g.add(makeBox(0.08, 2.1, 1.4, mats.exteriorFacadeDark, sx + 0.72, 1.05, -0.9));
      g.add(makeBox(0.42, 0.42, 0.58, mats.ceramicWhite, sx, 0.21, -1.25));
    }
    // Vanity counter + 3 ceramic basins + backlit mirror
    g.add(makeBox(3.4, 0.84, 0.58, mats.exteriorFacadeDark, 0.4, 0.42, 1.25));
    for (const bx of [-0.7, 0.4, 1.5]) {
      g.add(makeBox(0.46, 0.12, 0.38, mats.ceramicWhite, bx, 0.88, 1.25));
    }
    g.add(makeBox(3.3, 0.95, 0.04, mats.ledWarmWhite, 0.4, 1.55, 1.52, false, false));
  }
  return g;
}
