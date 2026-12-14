export type GymExerciseKind =
  | 'treadmill'
  | 'bike'
  | 'dumbbells'
  | 'bench'
  | 'strength';

export interface GymSessionState {
  kind: GymExerciseKind;
  equipmentName: string;
  active: boolean;
  speedKmh: number;
  resistanceLevel: number;
  elapsedSeconds: number;
  reps: number;
  calories: number;
  distanceMeters: number;
  animPhase: number;
  repProgress: number;
}

export function createGymSession(kind: GymExerciseKind, equipmentName: string): GymSessionState {
  const isCardio = kind === 'treadmill' || kind === 'bike';
  return {
    kind,
    equipmentName,
    active: isCardio,
    speedKmh: kind === 'treadmill' ? 7.2 : kind === 'bike' ? 18.0 : 0,
    resistanceLevel: 4,
    elapsedSeconds: 0,
    reps: 0,
    calories: 0,
    distanceMeters: 0,
    animPhase: 0,
    repProgress: 0,
  };
}

export function stepGymSession(state: GymSessionState, dt: number): GymSessionState {
  if (dt <= 0) return state;
  const clampedDt = Math.min(dt, 0.25);

  let next = { ...state };
  if (next.kind === 'treadmill' || next.kind === 'bike') {
    if (!next.active) return next;
    next.elapsedSeconds += clampedDt;
    const speedMps = (next.speedKmh * 1000) / 3600;
    next.distanceMeters += speedMps * clampedDt;
    const rate = next.kind === 'treadmill' ? 0.14 + next.speedKmh * 0.018 : 0.12 + next.resistanceLevel * 0.025;
    next.calories += rate * clampedDt;
    next.animPhase += clampedDt * (next.kind === 'treadmill' ? next.speedKmh * 1.35 : next.speedKmh * 0.45);
  } else {
    // Rep-based animations smoothly decay back to 0 when resting
    if (next.active) {
      next.elapsedSeconds += clampedDt;
      next.repProgress += clampedDt * 1.45;
      if (next.repProgress >= 1) {
        next.repProgress = 0;
        next.active = false;
        next.reps += 1;
        next.calories += 0.45 + next.resistanceLevel * 0.06;
      }
      next.animPhase = Math.sin(next.repProgress * Math.PI);
    } else {
      next.elapsedSeconds += clampedDt * 0.25;
      next.animPhase = Math.max(0, next.animPhase - clampedDt * 4);
    }
  }
  return next;
}

export function triggerGymRep(state: GymSessionState): GymSessionState {
  if (state.kind === 'treadmill' || state.kind === 'bike') {
    return { ...state, active: !state.active };
  }
  if (state.active) return state;
  return { ...state, active: true, repProgress: 0 };
}

export function adjustGymIntensity(state: GymSessionState, delta: number): GymSessionState {
  if (state.kind === 'treadmill') {
    const nextSpeed = Math.max(2.0, Math.min(16.0, Math.round((state.speedKmh + delta * 1.2) * 10) / 10));
    return { ...state, speedKmh: nextSpeed };
  }
  if (state.kind === 'bike') {
    const nextSpeed = Math.max(8.0, Math.min(34.0, Math.round((state.speedKmh + delta * 2.5) * 10) / 10));
    const nextRes = Math.max(1, Math.min(10, state.resistanceLevel + (delta > 0 ? 1 : -1)));
    return { ...state, speedKmh: nextSpeed, resistanceLevel: nextRes };
  }
  const nextRes = Math.max(1, Math.min(10, state.resistanceLevel + (delta > 0 ? 1 : -1)));
  return { ...state, resistanceLevel: nextRes };
}

// ---------------------------------------------------------------------------
// 3D Racing Simulator Track & Vehicle Physics
// ---------------------------------------------------------------------------
export interface RacingInput {
  throttle: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
  handbrake: boolean;
}

export interface RacingState {
  x: number;
  z: number;
  heading: number; // radians, 0 = -Z
  speed: number; // m/s (positive forward, negative reverse)
  steerAngle: number; // -1..1 normalized visual wheel rotation
  gear: number; // -1 = R, 1..6 forward
  rpm: number; // 1200..8400
  lap: number;
  totalLaps: number;
  lapTime: number;
  bestLapTime: number | null;
  checkpointIndex: number;
  finished: boolean;
  offTrack: boolean;
  aiProgress: number; // 0..1 pace car around circuit
}

/**
 * Closed oval-technical motorsport circuit (in local racing world coordinates).
 * Parametric rounded stadium circuit with radiusR = 32m, straightHalf = 42m.
 */
export const RACING_TRACK = {
  straightHalfZ: 38,
  turnRadiusX: 30,
  trackHalfWidth: 6.2,
  totalLaps: 3,
} as const;

export function createRacingState(): RacingState {
  return {
    x: RACING_TRACK.turnRadiusX,
    z: 14,
    heading: 0,
    speed: 0,
    steerAngle: 0,
    gear: 1,
    rpm: 1400,
    lap: 1,
    totalLaps: RACING_TRACK.totalLaps,
    lapTime: 0,
    bestLapTime: null,
    checkpointIndex: 0,
    finished: false,
    offTrack: false,
    aiProgress: 0.04,
  };
}

/**
 * Computes signed distance from track centerline and nearest point on the stadium circuit.
 */
export function distanceToTrackCenterline(x: number, z: number): number {
  const halfS = RACING_TRACK.straightHalfZ;
  const R = RACING_TRACK.turnRadiusX;

  if (Math.abs(z) <= halfS) {
    // Along East or West straights
    return Math.abs(Math.abs(x) - R);
  }
  const cz = z > 0 ? halfS : -halfS;
  const radialDist = Math.hypot(x, z - cz);
  return Math.abs(radialDist - R);
}

/**
 * Evaluates parametric position (x, z, heading) along track center for s in [0, 1).
 */
export function sampleRacingCircuit(sNorm: number): { x: number; z: number; heading: number } {
  const s = ((sNorm % 1) + 1) % 1;
  const L = RACING_TRACK.straightHalfZ * 2;
  const C = Math.PI * RACING_TRACK.turnRadiusX;
  const totalLen = 2 * L + 2 * C;
  const d = s * totalLen;
  const R = RACING_TRACK.turnRadiusX;
  const h = RACING_TRACK.straightHalfZ;

  if (d < L) {
    // East straight going North (-Z)
    return { x: R, z: h - d, heading: 0 };
  }
  if (d < L + C) {
    // North hairpin going from East (+R) to West (-R)
    const theta = ((d - L) / C) * Math.PI;
    return {
      x: R * Math.cos(theta),
      z: -h - R * Math.sin(theta),
      heading: theta,
    };
  }
  if (d < 2 * L + C) {
    // West straight going South (+Z)
    const d2 = d - (L + C);
    return { x: -R, z: -h + d2, heading: Math.PI };
  }
  // South hairpin going from West (-R) to East (+R)
  const theta = ((d - (2 * L + C)) / C) * Math.PI;
  return {
    x: -R * Math.cos(theta),
    z: h + R * Math.sin(theta),
    heading: Math.PI + theta,
  };
}

export function stepRacingState(state: RacingState, input: RacingInput, rawDt: number): RacingState {
  const dt = Math.min(Math.max(rawDt, 0), 0.06);
  if (dt <= 0) return state;

  let { x, z, heading, speed, steerAngle, lap, lapTime, bestLapTime, checkpointIndex, finished, aiProgress } =
    state;

  const steerInput = (input.steerLeft ? 1 : 0) - (input.steerRight ? 1 : 0);
  const targetSteer = steerInput;
  steerAngle += (targetSteer - steerAngle) * Math.min(1, dt * 10);

  const maxSpeed = 48; // ~173 km/h
  const maxReverse = -14;
  const accel = 26;
  const brakeForce = 36;

  if (input.throttle) {
    if (speed < 0) speed += brakeForce * dt;
    else speed += accel * (1 - (speed / maxSpeed) * 0.45) * dt;
  } else if (input.brake) {
    if (speed > 0.6) speed -= brakeForce * dt;
    else speed -= accel * 0.65 * dt;
  } else {
    // Natural rolling drag
    speed *= Math.exp(-0.95 * dt);
    if (Math.abs(speed) < 0.08) speed = 0;
  }

  if (input.handbrake) {
    speed *= Math.exp(-3.6 * dt);
  }

  const distFromCenter = distanceToTrackCenterline(x, z);
  const offTrack = distFromCenter > RACING_TRACK.trackHalfWidth;
  if (offTrack && Math.abs(speed) > 14) {
    speed *= Math.exp(-1.8 * dt);
  }

  speed = Math.max(maxReverse, Math.min(maxSpeed, speed));

  // Speed-sensitive steering yaw rate (with subtle handbrake drift boost)
  const speedFactor = Math.min(1, Math.abs(speed) / 6);
  const reverseSign = speed >= -0.05 ? 1 : -1;
  const driftMul = input.handbrake ? 1.38 : 1.0;
  const turnRate = 1.95 * steerAngle * speedFactor * reverseSign * driftMul;
  heading += turnRate * dt;

  // Forward vector: heading=0 points toward -Z
  const fx = -Math.sin(heading);
  const fz = -Math.cos(heading);
  x += fx * speed * dt;
  z += fz * speed * dt;

  // Keep vehicle inside outer track safety barriers (max +/- 18m from centerline)
  const outerLimit = RACING_TRACK.turnRadiusX + 16;
  if (Math.abs(x) > outerLimit) {
    x = Math.sign(x) * outerLimit;
    speed *= 0.65;
  }
  const zLimit = RACING_TRACK.straightHalfZ + RACING_TRACK.turnRadiusX + 16;
  if (Math.abs(z) > zLimit) {
    z = Math.sign(z) * zLimit;
    speed *= 0.65;
  }

  // Update AI pace car smoothly around circuit
  aiProgress = (aiProgress + dt * 0.058) % 1;

  // Lap & sector checkpoint logic (0: start/east, 1: north sector z < -36, 2: west sector x < -10)
  if (!finished) {
    lapTime += dt;
    if (checkpointIndex === 0 && z < -RACING_TRACK.straightHalfZ + 4) {
      checkpointIndex = 1;
    } else if (checkpointIndex === 1 && x < -10) {
      checkpointIndex = 2;
    } else if (checkpointIndex === 2 && x > 10 && z >= -4 && z <= 12) {
      // Crossed start/finish line on East straight!
      if (bestLapTime === null || lapTime < bestLapTime) {
        bestLapTime = lapTime;
      }
      if (lap >= state.totalLaps) {
        finished = true;
      } else {
        lap += 1;
        lapTime = 0;
        checkpointIndex = 0;
      }
    }
  }

  const absKmh = Math.abs(speed) * 3.6;
  const gear = speed < -0.5 ? -1 : Math.min(6, Math.max(1, Math.floor(absKmh / 28) + 1));
  const gearMin = gear <= 1 ? 0 : (gear - 1) * 28;
  const gearSpan = 32;
  const rpm =
    speed < -0.5
      ? 2400 + Math.min(4000, absKmh * 80)
      : Math.round(1400 + Math.min(1, Math.max(0, (absKmh - gearMin) / gearSpan)) * 6600);

  return {
    x,
    z,
    heading,
    speed,
    steerAngle,
    gear,
    rpm,
    lap,
    totalLaps: state.totalLaps,
    lapTime,
    bestLapTime,
    checkpointIndex,
    finished,
    offTrack,
    aiProgress,
  };
}

// ---------------------------------------------------------------------------
// VR Target Arena Pure Logic
// ---------------------------------------------------------------------------
export interface VrTarget {
  id: number;
  angle: number;
  elevation: number;
  distance: number;
  kind: 'drone' | 'orb';
  active: boolean;
  hitFlash: number;
  speed: number;
}

export interface VrGameState {
  score: number;
  hits: number;
  shots: number;
  combo: number;
  timeRemaining: number;
  targets: VrTarget[];
  finished: boolean;
}

export function createVrGameState(): VrGameState {
  const targets: VrTarget[] = [];
  for (let i = 0; i < 8; i++) {
    targets.push({
      id: i + 1,
      angle: (i / 8) * Math.PI * 2,
      elevation: 1.55 + ((i % 3) - 1) * 0.45,
      distance: 4.5 + (i % 2) * 1.4,
      kind: i % 2 === 0 ? 'drone' : 'orb',
      active: true,
      hitFlash: 0,
      speed: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 3) * 0.14),
    });
  }
  return {
    score: 0,
    hits: 0,
    shots: 0,
    combo: 0,
    timeRemaining: 45,
    targets,
    finished: false,
  };
}

export function stepVrGameState(state: VrGameState, dt: number): VrGameState {
  if (state.finished || dt <= 0) return state;
  const clamped = Math.min(dt, 0.1);
  const timeRemaining = Math.max(0, state.timeRemaining - clamped);
  const targets = state.targets.map((t) => ({
    ...t,
    angle: t.angle + t.speed * clamped,
    hitFlash: Math.max(0, t.hitFlash - clamped * 4),
  }));
  return {
    ...state,
    timeRemaining,
    targets,
    finished: timeRemaining <= 0,
  };
}

export function scoreVrHit(state: VrGameState, targetId: number | null): VrGameState {
  if (state.finished) return state;
  const shots = state.shots + 1;
  if (targetId === null) {
    return { ...state, shots, combo: 0 };
  }
  const combo = state.combo + 1;
  const points = 100 + Math.min(combo - 1, 5) * 25;
  const targets = state.targets.map((t) =>
    t.id === targetId
      ? {
          ...t,
          angle: t.angle + 1.2 + (t.id % 3) * 0.4,
          elevation: 1.2 + ((t.id + combo) % 4) * 0.35,
          hitFlash: 1,
        }
      : t
  );
  return {
    ...state,
    score: state.score + points,
    hits: state.hits + 1,
    shots,
    combo,
    targets,
  };
}
