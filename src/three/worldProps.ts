import * as THREE from 'three';
import { FoodVisualKind } from '../simulation/catalog';
import { RACING_TRACK, sampleRacingCircuit } from '../simulation/minigames';

/**
 * Subtle glowing world-space ring placed at the targeted interactable object.
 */
export function createInteractionBeacon(): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.25, 28),
    new THREE.MeshBasicMaterial({
      color: 0x39d7e8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);

  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 0),
    new THREE.MeshBasicMaterial({
      color: 0xffad66,
      transparent: true,
      opacity: 0.9,
    })
  );
  diamond.position.y = 0.16;
  g.add(diamond);
  g.visible = false;
  return g;
}

/**
 * Detailed 3D Console Controller held by the player when seated on PS5 or Xbox sofas.
 */
export function createHeldControllerRig(type: 'ps5' | 'xbox'): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: type === 'ps5' ? 0xf1f5f9 : 0x181c24,
    roughness: 0.35,
    metalness: 0.12,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: type === 'ps5' ? 0x161c28 : 0x11151c,
    roughness: 0.72,
    metalness: 0.08,
  });
  const glowColor = type === 'ps5' ? 0x39d7e8 : 0xffad66;
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Main shell + left/right contoured grips
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.1), bodyMat));
  for (const s of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.12), gripMat);
    grip.position.set(s * 0.085, -0.015, 0.035);
    grip.rotation.y = s * -0.22;
    grip.rotation.x = 0.25;
    g.add(grip);
    // Thumbsticks
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.018, 12), gripMat);
    stick.position.set(s * 0.042, 0.025, 0.008);
    g.add(stick);
  }
  // Touchpad / center badge + light bar
  const centerPad = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.01, 0.042), gripMat);
  centerPad.position.set(0, 0.022, -0.015);
  g.add(centerPad);
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.008, 0.012), glowMat);
  lightBar.position.set(0, 0.022, -0.04);
  g.add(lightBar);

  // Action buttons
  const btnColors = type === 'ps5' ? [0x39d7e8, 0xa99bff, 0xf472b6, 0x34d399] : [0x22c55e, 0xef4444, 0x3b82f6, 0xf59e0b];
  const offsets = [
    [0, -0.016],
    [0.016, 0],
    [0, 0.016],
    [-0.016, 0],
  ];
  offsets.forEach(([ox, oz], idx) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.01, 10),
      new THREE.MeshStandardMaterial({ color: btnColors[idx], emissive: btnColors[idx], emissiveIntensity: 0.7 })
    );
    btn.position.set(0.068 + ox, 0.024, -0.008 + oz);
    g.add(btn);
  });

  return g;
}

/**
 * Twin hex dumbbells held in front-lower camera space during SSPIRE Fit curls.
 */
export function createHeldDumbbellPair(): THREE.Group {
  const pair = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 });
  const hexMat = new THREE.MeshStandardMaterial({ color: 0x181e29, roughness: 0.65, metalness: 0.15 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x39d7e8, emissive: 0x39d7e8, emissiveIntensity: 0.9 });

  for (const side of [-1, 1]) {
    const db = new THREE.Group();
    db.position.set(side * 0.22, 0, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 10), steel);
    bar.rotation.z = Math.PI / 2;
    db.add(bar);
    for (const ex of [-0.095, 0.095]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.048, 6), hexMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = ex;
      db.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 6, 12), accent);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = ex + Math.sign(ex) * 0.025;
      db.add(ring);
    }
    pair.add(db);
  }
  return pair;
}

/**
 * Multi-part 3D Food Tray & Dish Assembly matching every SSPIRE Eats menu item.
 */
export function createFoodTrayMesh(kind: FoodVisualKind): THREE.Group {
  const trayGroup = new THREE.Group();

  const trayMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.45, metalness: 0.2 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.05 });
  const bunMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.72 });
  const pattyMat = new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.85 });
  const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75 });
  const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.55,
    roughness: 0.1,
    metalness: 0.1,
  });

  // Tray base
  trayGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.3), trayMat));
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, 0.008, 0.31),
    new THREE.MeshStandardMaterial({ color: 0xffad66, emissive: 0xffad66, emissiveIntensity: 0.45 })
  );
  rim.position.y = 0.004;
  trayGroup.add(rim);

  const dish = new THREE.Group();
  dish.position.set(0, 0.012, 0);

  if (kind === 'burger' || kind === 'cheeseburger' || kind === 'sandwich') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.016, 20), plateMat);
    plate.position.y = 0.008;
    dish.add(plate);

    const w = kind === 'sandwich' ? 0.14 : 0.12;
    const bottomBun = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.55, w * 0.52, 0.025, 16), bunMat);
    bottomBun.position.y = 0.028;
    dish.add(bottomBun);

    const lettuce = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.6, w * 0.58, 0.012, 14), lettuceMat);
    lettuce.position.y = 0.045;
    dish.add(lettuce);

    const patty = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.54, w * 0.54, 0.026, 16),
      kind === 'burger' || kind === 'sandwich'
        ? new THREE.MeshStandardMaterial({ color: 0xc27b38, roughness: 0.78 })
        : pattyMat
    );
    patty.position.y = 0.062;
    dish.add(patty);

    if (kind === 'cheeseburger') {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.008, w * 0.96), cheeseMat);
      ch.position.y = 0.078;
      ch.rotation.y = 0.3;
      dish.add(ch);
    }

    const topBun = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.56, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      bunMat
    );
    topBun.position.y = 0.082;
    dish.add(topBun);
  } else if (kind === 'pizza') {
    const board = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.014, 24), new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.7 }));
    board.position.y = 0.007;
    dish.add(board);
    const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.014, 22), bunMat);
    crust.position.y = 0.018;
    dish.add(crust);
    const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.006, 20), cheeseMat);
    cheese.position.y = 0.026;
    dish.add(cheese);
    for (const [px, pz] of [
      [-0.045, -0.03],
      [0.048, -0.025],
      [0, 0.05],
      [-0.03, 0.04],
    ]) {
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.005, 10), tomatoMat);
      pep.position.set(px, 0.03, pz);
      dish.add(pep);
    }
  } else if (kind === 'fries') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.04, 0.095, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
    );
    cup.position.y = 0.048;
    dish.add(cup);
    for (let i = 0; i < 8; i++) {
      const fry = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.075, 0.012),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })
      );
      fry.position.set(((i % 4) - 1.5) * 0.018, 0.095 + (i % 2) * 0.012, (Math.floor(i / 4) - 0.5) * 0.02);
      fry.rotation.z = (i - 3.5) * 0.08;
      dish.add(fry);
    }
  } else if (kind === 'nachos') {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.085, 0.048, 18), plateMat);
    bowl.position.y = 0.024;
    dish.add(bowl);
    for (let i = 0; i < 9; i++) {
      const chip = new THREE.Mesh(
        new THREE.ConeGeometry(0.028, 0.04, 3),
        new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0xf59e0b : 0xfbbf24, roughness: 0.8 })
      );
      const a = (i / 9) * Math.PI * 2;
      chip.position.set(Math.cos(a) * 0.045, 0.05, Math.sin(a) * 0.045);
      chip.rotation.set(0.6, a, 0.4);
      dish.add(chip);
    }
    const salsa = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.02, 12), tomatoMat);
    salsa.position.y = 0.055;
    dish.add(salsa);
  } else if (kind === 'salad' || kind === 'meal') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.022, 22), plateMat);
    plate.position.y = 0.011;
    dish.add(plate);
    const greens = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), lettuceMat);
    greens.position.set(-0.025, 0.02, 0);
    dish.add(greens);
    const chicken = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.03, 0.055),
      new THREE.MeshStandardMaterial({ color: 0xb4692c, roughness: 0.65 })
    );
    chicken.position.set(0.03, 0.036, 0.01);
    dish.add(chicken);
    if (kind === 'meal') {
      const rice = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
      );
      rice.position.set(-0.05, 0.022, 0.035);
      dish.add(rice);
    }
  } else {
    // Drinks: hot-coffee, cold-coffee, juice, milkshake, soda
    const liquidColor =
      kind === 'hot-coffee'
        ? 0x4b2c20
        : kind === 'cold-coffee'
          ? 0x6f4e37
          : kind === 'juice'
            ? 0xf97316
            : kind === 'milkshake'
              ? 0xf5d0fe
              : 0x39d7e8;

    const cupH = kind === 'hot-coffee' ? 0.095 : 0.145;
    const cupR = kind === 'hot-coffee' ? 0.045 : 0.042;
    const outerMat = kind === 'hot-coffee' ? plateMat : glassMat;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(cupR, cupR * 0.8, cupH, 18), outerMat);
    cup.position.y = cupH / 2;
    dish.add(cup);

    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(cupR * 0.88, cupR * 0.72, cupH * 0.84, 16),
      new THREE.MeshStandardMaterial({ color: liquidColor, roughness: 0.25 })
    );
    liquid.position.y = cupH * 0.44;
    dish.add(liquid);

    if (kind !== 'hot-coffee') {
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.16, 8),
        new THREE.MeshStandardMaterial({ color: 0xffad66, roughness: 0.3 })
      );
      straw.position.set(0.012, cupH * 0.82, 0);
      straw.rotation.z = -0.18;
      dish.add(straw);
    }
  }

  trayGroup.add(dish);
  return trayGroup;
}

export interface RacingWorldRig {
  root: THREE.Group;
  paceCar: THREE.Group;
  cockpitGroup: THREE.Group;
  cockpitWheel: THREE.Group;
  speedBarMesh: THREE.Mesh;
}

/**
 * Full 3D Motorsport Circuit & Cockpit Rig rendered inside the main WebGL scene when driving Room 04 sims.
 */
export function createRacingWorldGroup(): RacingWorldRig {
  const root = new THREE.Group();
  root.visible = false;

  // Dedicated bright circuit sky/horizon fill + track ambient light
  const trackHemi = new THREE.HemisphereLight(0xa5c8ff, 0x1e293b, 1.15);
  root.add(trackHemi);

  // Vast night/twilight motorsport infield plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: 0x162030, roughness: 0.9, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  root.add(ground);

  // Subtle racing track grid lines
  const grid = new THREE.GridHelper(200, 40, 0x334766, 0x1f2d42);
  grid.position.y = -0.02;
  root.add(grid);

  // Build closed asphalt track ribbon + centerline dashes + curbs + barriers from circuit samples
  const segments = 96;
  const hw = RACING_TRACK.trackHalfWidth;
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x333f54, roughness: 0.65, metalness: 0.08 });
  const centerDashMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x94a3b8,
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  const edgeLineMat = new THREE.MeshStandardMaterial({
    color: 0x39d7e8,
    emissive: 0x39d7e8,
    emissiveIntensity: 0.45,
  });
  const curbRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  const curbWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const pylonCyan = new THREE.MeshStandardMaterial({ color: 0x39d7e8, emissive: 0x39d7e8, emissiveIntensity: 1.3 });
  const pylonOrange = new THREE.MeshStandardMaterial({ color: 0xffad66, emissive: 0xffad66, emissiveIntensity: 1.3 });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x38465e, roughness: 0.45, metalness: 0.4 });

  for (let i = 0; i < segments; i++) {
    const s0 = i / segments;
    const s1 = (i + 1) / segments;
    const p0 = sampleRacingCircuit(s0);
    const p1 = sampleRacingCircuit(s1);
    const mx = (p0.x + p1.x) / 2;
    const mz = (p0.z + p1.z) / 2;
    const segLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.35;
    const yaw = -Math.atan2(p1.x - p0.x, -(p1.z - p0.z));

    const slab = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.04, segLen), trackMat);
    slab.position.set(mx, 0, mz);
    slab.rotation.y = yaw;
    root.add(slab);

    // Dashed centerline & crisp cyan track edge borders
    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, segLen * 0.62), centerDashMat);
      dash.position.set(mx, 0.024, mz);
      dash.rotation.y = yaw;
      root.add(dash);
    }

    const nx = Math.cos(yaw);
    const nz = -Math.sin(yaw);
    const curbM = i % 2 === 0 ? curbRed : curbWhite;
    for (const side of [-1, 1]) {
      const edgeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, segLen), edgeLineMat);
      edgeStripe.position.set(mx + nx * side * (hw - 0.25), 0.024, mz + nz * side * (hw - 0.25));
      edgeStripe.rotation.y = yaw;
      root.add(edgeStripe);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, segLen), curbM);
      curb.position.set(mx + nx * side * (hw + 0.28), 0.015, mz + nz * side * (hw + 0.28));
      curb.rotation.y = yaw;
      root.add(curb);

      if (i % 2 === 0) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, segLen * 2.05), barrierMat);
        wall.position.set(mx + nx * side * (hw + 2.4), 0.32, mz + nz * side * (hw + 2.4));
        wall.rotation.y = yaw;
        root.add(wall);
      }
      if (i % 4 === 0) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 1.35, 0.2),
          side < 0 ? pylonCyan : pylonOrange
        );
        post.position.set(mx + nx * side * (hw + 2.5), 0.88, mz + nz * side * (hw + 2.5));
        root.add(post);
      }
    }
  }

  // Start / Finish Illuminated SSPIRE Gantry at (R, z=0)
  const gantry = new THREE.Group();
  gantry.position.set(RACING_TRACK.turnRadiusX, 0, 0);
  for (const sx of [-hw - 0.9, hw + 0.9]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.4, 0.5), barrierMat);
    col.position.set(sx, 2.7, 0);
    gantry.add(col);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 2.4, 1.0, 0.6), barrierMat);
  bridge.position.set(0, 5.0, 0);
  gantry.add(bridge);
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(hw * 2 + 1.2, 0.55, 0.66),
    new THREE.MeshStandardMaterial({ color: 0xffad66, emissive: 0xffad66, emissiveIntensity: 1.0 })
  );
  banner.position.set(0, 5.0, 0);
  gantry.add(banner);
  // Checkered start stripe on asphalt
  for (let cx = -hw + 0.6; cx <= hw - 0.6; cx += 1.2) {
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.02, 1.2),
      Math.round(cx) % 2 === 0 ? curbWhite : new THREE.MeshStandardMaterial({ color: 0x0b0f17 })
    );
    tile.position.set(cx, 0.025, 0);
    gantry.add(tile);
  }
  root.add(gantry);

  // AI Pace Car (multi-part GT racecar)
  const paceCar = new THREE.Group();
  const carHullMat = new THREE.MeshStandardMaterial({ color: 0x39d7e8, roughness: 0.25, metalness: 0.6 });
  const carCarbonMat = new THREE.MeshStandardMaterial({ color: 0x1a2232, roughness: 0.45, metalness: 0.35 });
  const carGlassMat = new THREE.MeshStandardMaterial({ color: 0x091322, roughness: 0.1, metalness: 0.85 });
  paceCar.add(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.52, 4.2), carHullMat)).position.y = 0.42;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 1.85), carGlassMat);
  cabin.position.set(0, 0.84, 0.15);
  paceCar.add(cabin);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.36), carCarbonMat);
  wing.position.set(0, 0.92, 1.9);
  paceCar.add(wing);
  for (const wx of [-0.92, 0.92]) {
    for (const wz of [-1.3, 1.3]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 16), carCarbonMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.34, wz);
      paceCar.add(wheel);
    }
  }
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.1, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0 })
  );
  tailLight.position.set(0, 0.5, 2.11);
  paceCar.add(tailLight);
  root.add(paceCar);

  // Sculpted Low-Profile Open-Cockpit Nose + Animated F1/GT Steering Wheel
  const cockpitGroup = new THREE.Group();
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 1.25), carCarbonMat);
  nose.position.set(0, 0.42, -1.15);
  nose.rotation.x = 0.08;
  cockpitGroup.add(nose);

  const noseStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.02, 1.2),
    pylonOrange
  );
  noseStripe.position.set(0, 0.495, -1.15);
  noseStripe.rotation.x = 0.08;
  cockpitGroup.add(noseStripe);

  // Front wheel arches subtly framing left/right bottom corners
  for (const fx of [-0.68, 0.68]) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.65), carHullMat);
    fender.position.set(fx, 0.44, -1.25);
    cockpitGroup.add(fender);
  }

  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.28), carCarbonMat);
  dash.position.set(0, 0.64, -0.52);
  cockpitGroup.add(dash);

  const speedBarMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.025, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x39d7e8, emissive: 0x39d7e8, emissiveIntensity: 1.6 })
  );
  speedBarMesh.position.set(0, 0.725, -0.4);
  cockpitGroup.add(speedBarMesh);

  const cockpitWheel = new THREE.Group();
  cockpitWheel.position.set(0, 0.84, -0.36);
  cockpitWheel.rotation.x = -0.18;
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.022, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x222b3d, roughness: 0.4 })
  );
  cockpitWheel.add(wheelRim);
  const wheelCross = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.042, 0.022), pylonOrange);
  cockpitWheel.add(wheelCross);
  cockpitGroup.add(cockpitWheel);
  root.add(cockpitGroup);

  return {
    root,
    paceCar,
    cockpitGroup,
    cockpitWheel,
    speedBarMesh,
  };
}

export interface VrArenaWorldRig {
  root: THREE.Group;
  targetMeshes: Map<number, THREE.Group>;
  laserBeam: THREE.Mesh;
}

/**
 * Immersive 3D Cyber-Dome VR Mini-Game World rendered when wearing the Room 05 VR headset.
 */
export function createVrArenaWorldGroup(): VrArenaWorldRig {
  const root = new THREE.Group();
  root.visible = false;

  // Suspended cyber arena platform
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.9, 0.3, 36),
    new THREE.MeshStandardMaterial({ color: 0x141a29, roughness: 0.5, metalness: 0.4 })
  );
  platform.position.y = -0.15;
  root.add(platform);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(5.5, 0.06, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0xa99bff, emissive: 0xa99bff, emissiveIntensity: 1.6 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;
  root.add(rim);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.03, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0x39d7e8, emissive: 0x39d7e8, emissiveIntensity: 1.4 })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.02;
  root.add(innerRing);

  // Horizon wireframe dome
  const dome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(26, 2),
    new THREE.MeshBasicMaterial({ color: 0x2a3554, wireframe: true, transparent: true, opacity: 0.38 })
  );
  root.add(dome);

  // Target drone & crystal orb meshes (8 targets)
  const targetMeshes = new Map<number, THREE.Group>();
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x39d7e8,
    emissive: 0x39d7e8,
    emissiveIntensity: 1.1,
    roughness: 0.25,
    metalness: 0.5,
  });
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xffad66,
    emissive: 0xffad66,
    emissiveIntensity: 1.1,
    roughness: 0.25,
    metalness: 0.5,
  });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x111722, roughness: 0.4, metalness: 0.7 });

  for (let i = 1; i <= 8; i++) {
    const tGroup = new THREE.Group();
    tGroup.userData.vrTargetId = i;
    const isDrone = i % 2 === 1;
    const core = new THREE.Mesh(
      isDrone ? new THREE.OctahedronGeometry(0.32, 0) : new THREE.IcosahedronGeometry(0.3, 1),
      isDrone ? cyanMat : orangeMat
    );
    core.userData.vrTargetId = i;
    tGroup.add(core);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 8, 24), coreMat);
    halo.userData.vrTargetId = i;
    tGroup.add(halo);

    // Hit hitbox sphere for responsive raycasting
    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.userData.vrTargetId = i;
    tGroup.add(hitbox);

    targetMeshes.set(i, tGroup);
    root.add(tGroup);
  }

  // Brief laser beam flash when firing
  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.025, 9, 8),
    new THREE.MeshBasicMaterial({ color: 0x39d7e8, transparent: true, opacity: 0.9 })
  );
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.visible = false;
  root.add(laserBeam);

  return { root, targetMeshes, laserBeam };
}
