import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  ViewMode,
  ZONES,
  ZoneId,
} from '../architecture/blueprint';
import {
  AABB2D,
  WALKTHROUGH_CONFIG,
  WALKTHROUGH_SPAWNS,
  buildWalkthroughColliders,
  getZoneAtPosition,
  resolvePlayerMovement,
} from '../architecture/walkthrough';
import { sspireAudio } from '../simulation/audio';
import {
  FoodMenuItem,
  InteractableKind,
  InteractableSpec,
  buildInteractables,
  findNearestInteractable,
  getLightZoneSpecs,
} from '../simulation/catalog';
import {
  GymExerciseKind,
  GymSessionState,
  RacingInput,
  RacingState,
  VrGameState,
  adjustGymIntensity,
  createGymSession,
  createRacingState,
  createVrGameState,
  sampleRacingCircuit,
  scoreVrHit,
  stepGymSession,
  stepRacingState,
  stepVrGameState,
  triggerGymRep,
} from '../simulation/minigames';
import { buildSspireArchitecture, BuiltArchitecture } from './building';
import { createSspireMaterials, SspireMaterials } from './materials';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  RacingWorldRig,
  VrArenaWorldRig,
  createFoodTrayMesh,
  createHeldControllerRig,
  createHeldDumbbellPair,
  createInteractionBeacon,
  createRacingWorldGroup,
  createVrArenaWorldGroup,
} from './worldProps';

export interface ProjectedLabel {
  id: ZoneId;
  code: string;
  shortName: string;
  accentColor: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface WalkthroughPlayerState {
  x: number;
  z: number;
  yaw: number;
  zoneId: ZoneId;
  pointerLocked: boolean;
}

export type ActiveActivityType =
  | 'explore'
  | 'pc'
  | 'ps5'
  | 'xbox'
  | 'racing'
  | 'vr'
  | 'gym'
  | 'food-menu'
  | 'dining'
  | 'sofa'
  | 'reception';

export interface NearbyPromptState {
  id: string;
  kind: InteractableKind;
  label: string;
  promptText: string;
}

export interface SimulationStateSnapshot {
  activity: ActiveActivityType;
  activeItem: InteractableSpec | null;
  paused: boolean;
  muted: boolean;
  nearbyPrompt: NearbyPromptState | null;
  carriedFood: FoodMenuItem | null;
  gymSession: GymSessionState | null;
  racingState: RacingState | null;
  vrState: VrGameState | null;
  eatingBites: number;
  eatingTotalBites: number;
  checkedInGuest: boolean;
  lastEventBanner: string | null;
}

export interface SspireSceneCallbacks {
  onZoneSelect: (zoneId: ZoneId | null) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onWalkthroughUpdate?: (state: WalkthroughPlayerState) => void;
  onSimulationUpdate?: (sim: SimulationStateSnapshot) => void;
  onWalkthroughExit?: () => void;
  onWebglError?: (message: string) => void;
}

const _projVec = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SspireSceneController {
  private container: HTMLElement;
  private callbacks: SspireSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private hemiLight!: THREE.HemisphereLight;
  private textures!: ProceduralTextureSet;
  private materials!: SspireMaterials;
  private architecture!: BuiltArchitecture;
  private envRT: THREE.WebGLRenderTarget | null = null;

  // Interactive simulation worlds & rigs
  private interactables: InteractableSpec[] = buildInteractables();
  private closedDoorIds = new Set<string>();
  private doorOpenMap: Record<string, boolean> = {};
  private lightOnMap: Record<string, boolean> = {};
  private zoneLights = new Map<string, { light: THREE.PointLight; defaultIntensity: number }>();
  private beacon!: THREE.Group;

  private racingWorld!: RacingWorldRig;
  private vrWorld!: VrArenaWorldRig;

  // Player-attached props & tabletop food
  private heldAnchor!: THREE.Group;
  private ps5CtrlProp!: THREE.Group;
  private xboxCtrlProp!: THREE.Group;
  private dumbbellProp!: THREE.Group;
  private carriedFoodProp: THREE.Group | null = null;
  private tabletopFoodProp: THREE.Group | null = null;

  private frameId = 0;
  private timeoutId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;

  // Camera transition state
  private transitioning = false;
  private targetCamPos = new THREE.Vector3(26.5, 23.0, 27.5);
  private targetLookAt = new THREE.Vector3(0, 0.8, -0.5);
  private targetFov = 38;
  private lastTickTime = performance.now();

  // Mode state
  private viewMode: ViewMode = 'cutaway';
  private showCeiling = false;
  private showLabels = true;
  private selectedZoneId: ZoneId | null = null;

  // Saved overview camera state when entering walkthrough
  private savedOverviewMode: Exclude<ViewMode, 'walkthrough'> = 'cutaway';
  private savedOverviewPos = new THREE.Vector3(26.5, 23.0, 27.5);
  private savedOverviewTarget = new THREE.Vector3(0, 0.8, -0.5);
  private savedOverviewFov = 38;

  // First-person walkthrough state
  private colliders: AABB2D[] = buildWalkthroughColliders();
  private fpPos = new THREE.Vector3(0, WALKTHROUGH_CONFIG.eyeHeight, 14.1);
  private fpYaw = 0;
  private fpPitch = 0;
  private fpVelY = 0;
  private fpJumpOffset = 0;
  private fpHeadBobPhase = 0;
  private fpTransitioning = false;
  private fpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private fpTargetQuat = new THREE.Quaternion();
  private fpForward = new THREE.Vector3();
  private fpRight = new THREE.Vector3();
  private keysHeld = new Set<string>();
  private joystickInput = { x: 0, y: 0 };
  private racingTouchInput: Partial<RacingInput> = {};
  private draggingLook = false;
  private activeLookPointerId: number | null = null;
  private pointerDownClient = { x: 0, y: 0 };
  private lastDragClient = { x: 0, y: 0 };
  private dragMoved = false;
  private pointerLocked = false;
  private lastWalkthroughEmit = 0;
  private lastWalkthroughZone: ZoneId = 'entrance';

  // Interactive activity state
  private activity: ActiveActivityType = 'explore';
  private activeItem: InteractableSpec | null = null;
  private savedStandingPose = { x: 0, y: WALKTHROUGH_CONFIG.eyeHeight, z: 14.1, yaw: 0, pitch: 0 };
  private seatBaseYaw = 0;
  private paused = false;
  private nearbyPrompt: NearbyPromptState | null = null;
  private carriedFood: FoodMenuItem | null = null;
  private gymSession: GymSessionState | null = null;
  private racingState: RacingState | null = null;
  private vrState: VrGameState | null = null;
  private vrLaserTimer = 0;
  private eatingBites = 0;
  private readonly eatingTotalBites = 6;
  private eatingAnimTimer = 0;
  private checkedInGuest = false;
  private lastEventBanner: string | null = null;
  private bannerTimeout = 0;
  private lastSimEmit = 0;

  // Pointer click tracking
  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();

  constructor(container: HTMLElement, callbacks: SspireSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.init();
  }

  private init() {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebglError?.('WebGL is unavailable in this browser.');
      return;
    }

    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.tabIndex = -1;
    canvas.style.outline = 'none';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111722);
    this.scene.fog = new THREE.FogExp2(0x111722, 0.0072);

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 260);
    this.camera.position.copy(this.targetCamPos);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(this.targetLookAt);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 85;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitioning = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // Studio environment IBL
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    // Three-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x88b2e6, 0x161c28, 0.72);
    this.scene.add(this.hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffeed8, 1.55);
    keyLight.position.set(22, 32, 24);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x64b5f6, 0.52);
    rimLight.position.set(-22, 18, -20);
    this.scene.add(rimLight);

    // Interactive zone accent point lights mapped to switch specs
    for (const ls of getLightZoneSpecs()) {
      const pl = new THREE.PointLight(ls.color, ls.defaultIntensity, ls.distance, 1.6);
      pl.position.set(ls.lightX, 3.2, ls.lightZ);
      this.scene.add(pl);
      this.zoneLights.set(ls.id, { light: pl, defaultIntensity: ls.defaultIntensity });
      this.lightOnMap[ls.id] = true;
    }

    // Build textures, PBR materials, and full 36m x 25m SSPIRE architecture
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createSspireMaterials(this.textures, this.isSoftwareGl);
    this.architecture = buildSspireArchitecture(this.materials);
    this.scene.add(this.architecture.root);

    for (const door of this.architecture.doorRigs) {
      this.doorOpenMap[door.id] = door.isOpen;
    }

    // Build world beacon, held props, and lazy-activated 3D activity worlds
    this.beacon = createInteractionBeacon();
    this.scene.add(this.beacon);

    this.heldAnchor = new THREE.Group();
    this.ps5CtrlProp = createHeldControllerRig('ps5');
    this.xboxCtrlProp = createHeldControllerRig('xbox');
    this.dumbbellProp = createHeldDumbbellPair();
    this.ps5CtrlProp.visible = false;
    this.xboxCtrlProp.visible = false;
    this.dumbbellProp.visible = false;
    this.heldAnchor.add(this.ps5CtrlProp, this.xboxCtrlProp, this.dumbbellProp);
    this.scene.add(this.heldAnchor);

    this.racingWorld = createRacingWorldGroup();
    this.scene.add(this.racingWorld.root);

    this.vrWorld = createVrArenaWorldGroup();
    this.scene.add(this.vrWorld.root);

    this.applyVisibility();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);

    this.requestRender();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebglError?.('3D graphics context was interrupted.');
  };

  private getWalkthroughFov(): number {
    const aspect = this.camera?.aspect || 1.6;
    return aspect < 0.8 ? 78 : 65;
  }

  private handleResize = () => {
    if (this.disposed || !this.renderer) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    if (this.viewMode === 'walkthrough') {
      this.camera.fov = this.getWalkthroughFov();
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  };

  private normalizeWalkthroughKey(e: KeyboardEvent): string | null {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
      case 'KeyS':
      case 'ArrowDown':
      case 'KeyA':
      case 'ArrowLeft':
      case 'KeyD':
      case 'ArrowRight':
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'Space':
        return e.code;
      default: {
        const k = e.key?.toLowerCase();
        if (k === 'w') return 'KeyW';
        if (k === 's') return 'KeyS';
        if (k === 'a') return 'KeyA';
        if (k === 'd') return 'KeyD';
        if (k === ' ') return 'Space';
        if (k === 'shift') return 'ShiftLeft';
        return null;
      }
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.disposed || this.viewMode !== 'walkthrough') return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    // P toggles Pause
    if ((e.code === 'KeyP' || e.key?.toLowerCase() === 'p') && !e.repeat) {
      e.preventDefault();
      this.togglePause();
      return;
    }

    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault();
      if (this.paused) {
        this.setPaused(false);
        return;
      }
      if (this.activity !== 'explore') {
        this.exitActivity();
        return;
      }
      this.exitWalkthrough();
      this.callbacks.onWalkthroughExit?.();
      return;
    }

    if (this.paused) return;

    // E triggers context-sensitive interaction
    if ((e.code === 'KeyE' || e.key?.toLowerCase() === 'e') && !e.repeat) {
      e.preventDefault();
      if (this.activity === 'explore') {
        this.interactWithNearest();
      } else if (
        this.activity === 'sofa' ||
        this.activity === 'reception' ||
        this.activity === 'food-menu'
      ) {
        this.exitActivity();
      }
      return;
    }

    const mapped = this.normalizeWalkthroughKey(e);
    if (mapped) {
      if (mapped === 'Space') {
        if (this.activity === 'explore') {
          e.preventDefault();
          this.triggerWalkthroughJump();
        } else if (this.activity === 'vr' && !e.repeat) {
          e.preventDefault();
          this.fireVrLaser();
        } else if (this.activity === 'gym' && !e.repeat) {
          e.preventDefault();
          this.triggerGymAction();
        } else if (this.activity === 'dining' && !e.repeat) {
          e.preventDefault();
          this.takeDiningBite();
        }
      }
      this.keysHeld.add(mapped);
      this.fpTransitioning = false;
      this.lastTickTime = performance.now();
      this.requestRender();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const mapped = this.normalizeWalkthroughKey(e);
    if (mapped && this.keysHeld.delete(mapped)) {
      this.requestRender();
    }
  };

  private handleWindowBlur = () => {
    this.keysHeld.clear();
    this.draggingLook = false;
    this.activeLookPointerId = null;
    this.joystickInput.x = 0;
    this.joystickInput.y = 0;
    this.racingTouchInput = {};
    sspireAudio.stopEngineLoop();
  };

  private handlePointerLockChange = () => {
    if (this.disposed) return;
    const canvas = this.renderer?.domElement;
    this.pointerLocked = Boolean(canvas && document.pointerLockElement === canvas);
    if (this.viewMode === 'walkthrough') {
      this.emitWalkthroughState(true);
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    if (this.viewMode === 'walkthrough' && this.activeLookPointerId === null && !this.paused) {
      this.activeLookPointerId = e.pointerId;
      this.draggingLook = true;
      this.dragMoved = false;
      this.pointerDownClient.x = e.clientX;
      this.pointerDownClient.y = e.clientY;
      this.lastDragClient.x = e.clientX;
      this.lastDragClient.y = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.disposed || this.viewMode !== 'walkthrough' || this.paused) return;
    if (this.activity === 'pc' || this.activity === 'ps5' || this.activity === 'xbox' || this.activity === 'food-menu' || this.activity === 'reception') {
      return;
    }

    if (this.pointerLocked) {
      this.applyLookDelta(e.movementX * 0.0024, e.movementY * 0.0022);
      return;
    }
    if (this.draggingLook && e.pointerId === this.activeLookPointerId) {
      const dx = e.clientX - this.lastDragClient.x;
      const dy = e.clientY - this.lastDragClient.y;
      this.lastDragClient.x = e.clientX;
      this.lastDragClient.y = e.clientY;
      if (Math.hypot(e.clientX - this.pointerDownClient.x, e.clientY - this.pointerDownClient.y) > 4) {
        this.dragMoved = true;
      }
      this.applyLookDelta(dx * 0.0036, dy * 0.0032);
    }
  };

  private applyLookDelta(dyaw: number, dpitch: number) {
    this.fpYaw -= dyaw;
    if (this.activity !== 'explore' && this.activity !== 'vr') {
      // Gently limit head look while seated in cockpit, sofa, or dining chair
      const rel = this.fpYaw - this.seatBaseYaw;
      const clampedRel = THREE.MathUtils.clamp(rel, -0.58, 0.58);
      this.fpYaw = this.seatBaseYaw + clampedRel;
    }
    this.fpPitch = THREE.MathUtils.clamp(this.fpPitch - dpitch, -1.22, 1.22);
    this.fpTransitioning = false;
    this.requestRender();
  }

  private handlePointerUp = (e: PointerEvent) => {
    if (this.disposed) return;

    if (this.viewMode === 'walkthrough') {
      if (e.pointerId === this.activeLookPointerId) {
        this.activeLookPointerId = null;
        this.draggingLook = false;
      }
      const wasDrag = this.dragMoved;
      this.dragMoved = false;

      if (!wasDrag && !this.paused && this.activity === 'vr') {
        this.fireVrLaser();
        return;
      }

      if (
        !wasDrag &&
        this.activity === 'explore' &&
        e.pointerType === 'mouse' &&
        !this.pointerLocked &&
        !this.isSoftwareGl
      ) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Graceful fallback to drag-to-look
        }
      }
      return;
    }

    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.architecture.zoneHitboxes, false);
    if (hits.length > 0) {
      const zoneId = hits[0].object.userData.zoneId as ZoneId;
      this.selectZone(zoneId, true);
    }
  };

  private applyVisibility() {
    if (!this.architecture) return;
    if (this.viewMode === 'exterior') {
      this.architecture.root.visible = true;
      this.architecture.exteriorShellGroup.visible = true;
      this.architecture.ceilingGroup.visible = true;
      this.hemiLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.12;
    } else if (this.viewMode === 'walkthrough') {
      const inDedicatedWorld = this.activity === 'racing' || this.activity === 'vr';
      this.architecture.root.visible = !inDedicatedWorld;
      this.racingWorld.root.visible = this.activity === 'racing';
      this.vrWorld.root.visible = this.activity === 'vr';
      this.architecture.exteriorShellGroup.visible = true;
      this.architecture.ceilingGroup.visible = true;
      this.hemiLight.intensity = inDedicatedWorld ? 1.35 : 1.18;
      this.renderer.toneMappingExposure = 1.24;
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = this.activity === 'racing' ? 0.0028 : 0.0072;
      }
    } else if (this.viewMode === 'floorplan') {
      this.architecture.root.visible = true;
      this.architecture.exteriorShellGroup.visible = false;
      this.architecture.ceilingGroup.visible = false;
      this.hemiLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.12;
    } else {
      this.architecture.root.visible = true;
      this.architecture.exteriorShellGroup.visible = false;
      this.architecture.ceilingGroup.visible = this.showCeiling;
      this.hemiLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.12;
    }
  }

  public setViewMode(mode: ViewMode) {
    if (mode === 'walkthrough') {
      this.enterWalkthrough();
      return;
    }
    if (this.viewMode === 'walkthrough') {
      this.exitActivity(true);
      this.cleanupWalkthroughInput();
    }
    this.viewMode = mode;
    this.controls.enabled = true;
    this.camera.near = 0.2;
    this.camera.updateProjectionMatrix();
    this.applyVisibility();
    if (mode === 'exterior') {
      this.goToPreset('exterior');
    } else if (mode === 'floorplan') {
      this.goToPreset('floorplan');
    } else {
      this.goToPreset('overview');
    }
    this.requestRender();
  }

  public enterWalkthrough(spawnZoneId: ZoneId = 'entrance') {
    if (this.disposed) return;

    if (this.viewMode !== 'walkthrough') {
      this.savedOverviewMode = this.viewMode;
      this.savedOverviewPos.copy(this.camera.position);
      this.savedOverviewTarget.copy(this.controls.target);
      this.savedOverviewFov = this.camera.fov;
    }

    const spawn =
      WALKTHROUGH_SPAWNS.find((s) => s.zoneId === spawnZoneId) ?? WALKTHROUGH_SPAWNS[0];

    this.viewMode = 'walkthrough';
    this.activity = 'explore';
    this.activeItem = null;
    this.paused = false;
    this.transitioning = false;
    this.controls.enabled = false;
    this.selectZone(null, false);
    this.applyVisibility();

    this.fpPos.set(spawn.x, WALKTHROUGH_CONFIG.eyeHeight, spawn.z);
    this.fpYaw = spawn.yaw;
    this.fpPitch = 0;
    this.fpVelY = 0;
    this.fpJumpOffset = 0;
    this.fpHeadBobPhase = 0;

    this.camera.near = 0.1;
    this.camera.fov = this.getWalkthroughFov();
    this.camera.updateProjectionMatrix();
    this.renderer.domElement.focus({ preventScroll: true });

    if (spawnZoneId === 'entrance' && !this.isSoftwareGl) {
      this.fpTransitioning = true;
    } else {
      this.fpTransitioning = false;
      this.syncCameraToWalkthroughPose();
    }

    this.lastTickTime = performance.now();
    this.updateProximityTarget();
    this.emitWalkthroughState(true);
    this.emitSimulationState(true);
    this.requestRender();
  }

  public teleportWalkthroughTo(zoneId: ZoneId) {
    if (this.viewMode !== 'walkthrough') {
      this.enterWalkthrough(zoneId);
      return;
    }
    if (this.activity !== 'explore') {
      this.exitActivity(true);
    }
    const spawn =
      WALKTHROUGH_SPAWNS.find((s) => s.zoneId === zoneId) ?? WALKTHROUGH_SPAWNS[0];
    this.fpPos.set(spawn.x, WALKTHROUGH_CONFIG.eyeHeight, spawn.z);
    this.fpYaw = spawn.yaw;
    this.fpPitch = 0;
    this.fpVelY = 0;
    this.fpJumpOffset = 0;
    this.fpTransitioning = false;
    this.paused = false;
    this.renderer.domElement.focus({ preventScroll: true });
    this.syncCameraToWalkthroughPose();
    this.updateProximityTarget();
    this.emitWalkthroughState(true);
    this.emitSimulationState(true);
    this.requestRender();
  }

  public exitWalkthrough() {
    if (this.disposed || this.viewMode !== 'walkthrough') return;
    this.exitActivity(true);
    this.cleanupWalkthroughInput();
    this.beacon.visible = false;
    this.heldAnchor.visible = false;
    this.viewMode = this.savedOverviewMode;
    this.controls.enabled = true;
    this.camera.near = 0.2;
    this.camera.updateProjectionMatrix();
    this.applyVisibility();

    this.targetCamPos.copy(this.savedOverviewPos);
    this.targetLookAt.copy(this.savedOverviewTarget);
    this.targetFov = this.savedOverviewFov;
    this.lastTickTime = performance.now();
    this.transitioning = true;
    this.requestRender();
  }

  // ---------------------------------------------------------------------------
  // Interactive Activities, Equipment, Doors, Lights & Food API
  // ---------------------------------------------------------------------------
  public getInteractablesList(): InteractableSpec[] {
    return this.interactables;
  }

  public jumpToAndInteract(interactableId: string) {
    const item = this.interactables.find((i) => i.id === interactableId);
    if (!item) return;
    if (this.viewMode !== 'walkthrough') {
      this.enterWalkthrough(item.zoneId);
    }
    if (this.activity !== 'explore') {
      this.exitActivity(true);
    }
    this.paused = false;

    // Position player right next to the target facing it, then activate
    const standPos = item.activityPose
      ? { x: item.activityPose.x, z: item.activityPose.z, yaw: item.activityPose.yaw }
      : { x: item.x, z: item.z + 1.0, yaw: 0 };

    // If stand position collides (e.g. inside sofa/desk), use safe zone spawn
    if (item.kind === 'food-counter') {
      this.fpPos.set(14.8, WALKTHROUGH_CONFIG.eyeHeight, 4.35);
      this.fpYaw = 0;
    } else if (item.kind === 'reception') {
      this.fpPos.set(0.8, WALKTHROUGH_CONFIG.eyeHeight, 9.2);
      this.fpYaw = 0;
    } else {
      this.fpPos.set(standPos.x, WALKTHROUGH_CONFIG.eyeHeight, standPos.z);
      this.fpYaw = standPos.yaw;
    }
    this.fpPitch = 0;
    this.activateInteractable(item);
  }

  public interactWithNearest() {
    if (this.viewMode !== 'walkthrough' || this.activity !== 'explore') return;
    this.updateProximityTarget();
    if (!this.nearbyPrompt) return;
    const item = this.interactables.find((i) => i.id === this.nearbyPrompt!.id);
    if (item) {
      this.activateInteractable(item);
    }
  }

  private activateInteractable(item: InteractableSpec) {
    // 1. Immediate world toggles (Doors & Light Switches)
    if (item.kind === 'door' && item.targetKey) {
      const door = this.architecture.doorRigs.find((d) => d.id === item.targetKey);
      if (door) {
        door.isOpen = !door.isOpen;
        this.doorOpenMap[door.id] = door.isOpen;
        if (door.isOpen) this.closedDoorIds.delete(door.id);
        else this.closedDoorIds.add(door.id);
        this.colliders = buildWalkthroughColliders(this.closedDoorIds);
        sspireAudio.playDoor(door.isOpen);
        this.flashBanner(`${door.isOpen ? 'Opened' : 'Closed'} ${item.label}`);
        this.updateProximityTarget();
        this.emitSimulationState(true);
        this.requestRender();
      }
      return;
    }

    if (item.kind === 'light-switch' && item.targetKey) {
      const entry = this.zoneLights.get(item.targetKey);
      if (entry) {
        const nextOn = !(this.lightOnMap[item.targetKey] ?? true);
        this.lightOnMap[item.targetKey] = nextOn;
        entry.light.intensity = nextOn ? entry.defaultIntensity : 0;
        const sw = this.architecture.switchRigs.find((s) => s.id === item.targetKey);
        if (sw) {
          sw.ledMesh.material = nextOn ? this.materials.ledCyan : this.materials.matteBlackPlastic;
        }
        sspireAudio.playLightSwitch(nextOn);
        this.flashBanner(`${item.label} ${nextOn ? 'On' : 'Off'}`);
        this.updateProximityTarget();
        this.emitSimulationState(true);
        this.requestRender();
      }
      return;
    }

    // Save current standing pose for clean ESC return
    this.savedStandingPose = {
      x: this.fpPos.x,
      y: WALKTHROUGH_CONFIG.eyeHeight,
      z: this.fpPos.z,
      yaw: this.fpYaw,
      pitch: this.fpPitch,
    };

    // Release pointer lock when UI-centric activities open
    if (
      item.kind === 'pc' ||
      item.kind === 'ps5' ||
      item.kind === 'xbox' ||
      item.kind === 'food-counter' ||
      item.kind === 'reception'
    ) {
      this.releasePointerLock();
    }

    this.activeItem = item;
    this.beacon.visible = false;
    this.keysHeld.clear();
    this.joystickInput.x = 0;
    this.joystickInput.y = 0;
    sspireAudio.playInteract();

    if (item.kind === 'food-counter') {
      this.activity = 'food-menu';
      this.emitSimulationState(true);
      this.requestRender();
      return;
    }

    if (item.kind === 'reception') {
      this.activity = 'reception';
      this.checkedInGuest = true;
      this.emitSimulationState(true);
      this.requestRender();
      return;
    }

    // Apply seated / station pose
    if (item.activityPose) {
      this.fpPos.set(item.activityPose.x, item.activityPose.y, item.activityPose.z);
      this.fpYaw = item.activityPose.yaw;
      this.fpPitch = item.activityPose.pitch;
      this.seatBaseYaw = item.activityPose.yaw;
    }

    if (item.kind === 'pc') {
      this.activity = 'pc';
    } else if (item.kind === 'ps5') {
      this.activity = 'ps5';
      this.ps5CtrlProp.visible = true;
      this.xboxCtrlProp.visible = false;
    } else if (item.kind === 'xbox') {
      this.activity = 'xbox';
      this.xboxCtrlProp.visible = true;
      this.ps5CtrlProp.visible = false;
    } else if (item.kind === 'sofa') {
      this.activity = 'sofa';
    } else if (item.kind === 'racing') {
      this.activity = 'racing';
      this.racingState = createRacingState();
      this.fpPos.set(this.racingState.x, 1.18, this.racingState.z);
      this.fpYaw = this.racingState.heading;
      this.fpPitch = -0.07;
      this.seatBaseYaw = this.racingState.heading;
      this.applyVisibility();
    } else if (item.kind === 'vr') {
      this.activity = 'vr';
      this.vrState = createVrGameState();
      this.fpPos.set(0, 1.65, 0.5);
      this.fpYaw = 0;
      this.fpPitch = 0;
      this.applyVisibility();
    } else if (item.kind.startsWith('gym-')) {
      this.activity = 'gym';
      const gKind: GymExerciseKind =
        item.kind === 'gym-treadmill'
          ? 'treadmill'
          : item.kind === 'gym-bike'
            ? 'bike'
            : item.kind === 'gym-dumbbells'
              ? 'dumbbells'
              : item.kind === 'gym-bench'
                ? 'bench'
                : 'strength';
      this.gymSession = createGymSession(gKind, item.label);
      this.dumbbellProp.visible = gKind === 'dumbbells';
    } else if (item.kind === 'dining-table') {
      this.activity = 'dining';
      this.eatingBites = 0;
      if (this.carriedFood && item.surfacePos) {
        this.placeFoodOnTable(this.carriedFood, item.surfacePos);
      }
    }

    this.syncCameraToWalkthroughPose();
    this.emitWalkthroughState(true);
    this.emitSimulationState(true);
    this.requestRender();
  }

  public exitActivity(silent = false) {
    if (this.activity === 'explore') return;

    const prevActivity = this.activity;
    this.activity = 'explore';
    this.activeItem = null;
    this.paused = false;
    this.ps5CtrlProp.visible = false;
    this.xboxCtrlProp.visible = false;
    this.dumbbellProp.visible = false;
    this.gymSession = null;
    this.racingState = null;
    this.vrState = null;
    this.racingTouchInput = {};
    sspireAudio.stopEngineLoop();

    if (this.tabletopFoodProp) {
      this.scene.remove(this.tabletopFoodProp);
      this.tabletopFoodProp = null;
    }

    if (!silent) {
      sspireAudio.playExit();
    }

    // Return to saved standing pose outside equipment/seat
    if (
      prevActivity !== 'food-menu' &&
      prevActivity !== 'reception'
    ) {
      this.fpPos.set(
        this.savedStandingPose.x,
        WALKTHROUGH_CONFIG.eyeHeight,
        this.savedStandingPose.z
      );
      this.fpYaw = this.savedStandingPose.yaw;
      this.fpPitch = 0;
    }

    this.applyVisibility();
    this.syncCameraToWalkthroughPose();
    this.updateProximityTarget();
    this.renderer.domElement.focus({ preventScroll: true });
    this.emitWalkthroughState(true);
    this.emitSimulationState(true);
    this.requestRender();
  }

  public togglePause() {
    this.setPaused(!this.paused);
  }

  public setPaused(nextPaused: boolean) {
    this.paused = nextPaused;
    if (nextPaused) {
      this.keysHeld.clear();
      this.joystickInput.x = 0;
      this.joystickInput.y = 0;
      this.racingTouchInput = {};
      this.releasePointerLock();
      sspireAudio.stopEngineLoop();
    } else {
      this.lastTickTime = performance.now();
      this.renderer.domElement.focus({ preventScroll: true });
    }
    this.emitSimulationState(true);
    this.requestRender();
  }

  public setMuted(muted: boolean) {
    sspireAudio.setMuted(muted);
    this.emitSimulationState(true);
  }

  public toggleMute(): boolean {
    const next = !sspireAudio.isMuted();
    this.setMuted(next);
    return next;
  }

  // Gym controls
  public triggerGymAction() {
    if (this.activity !== 'gym' || !this.gymSession) return;
    this.gymSession = triggerGymRep(this.gymSession);
    sspireAudio.playGymRep();
    this.emitSimulationState(true);
    this.requestRender();
  }

  public adjustGymLevel(delta: number) {
    if (this.activity !== 'gym' || !this.gymSession) return;
    this.gymSession = adjustGymIntensity(this.gymSession, delta);
    sspireAudio.playInteract();
    this.emitSimulationState(true);
    this.requestRender();
  }

  // Racing touch controls
  public setRacingTouchControl(key: keyof RacingInput, pressed: boolean) {
    this.racingTouchInput[key] = pressed;
    if (pressed && this.activity === 'racing') {
      this.lastTickTime = performance.now();
      this.requestRender();
    }
  }

  public resetRacingTrack() {
    if (this.activity !== 'racing') return;
    this.racingState = createRacingState();
    this.emitSimulationState(true);
    this.requestRender();
  }

  // VR Laser fire & restart
  public fireVrLaser() {
    if (this.activity !== 'vr' || !this.vrState || this.paused) return;
    if (this.vrState.finished) {
      this.vrState = createVrGameState();
      this.emitSimulationState(true);
      this.requestRender();
      return;
    }

    sspireAudio.playShot();
    this.vrLaserTimer = 0.14;
    this.vrWorld.laserBeam.visible = true;
    this.vrWorld.laserBeam.position.set(
      this.fpPos.x,
      this.fpPos.y - 0.16,
      this.fpPos.z
    );
    this.vrWorld.laserBeam.rotation.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
    _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    this.vrWorld.laserBeam.position.addScaledVector(_rayDir, 4.5);

    this.raycaster.set(this.camera.position, _rayDir);
    const meshes: THREE.Object3D[] = [];
    this.vrWorld.targetMeshes.forEach((g) => meshes.push(g));
    const hits = this.raycaster.intersectObjects(meshes, true);

    let hitId: number | null = null;
    if (hits.length > 0) {
      const rawId = hits[0].object.userData.vrTargetId;
      if (typeof rawId === 'number') {
        hitId = rawId;
      }
    }

    this.vrState = scoreVrHit(this.vrState, hitId);
    if (hitId !== null) {
      sspireAudio.playLaserHit(this.vrState.combo);
    }
    this.emitSimulationState(true);
    this.requestRender();
  }

  // SSPIRE Eats food ordering & dining
  public orderFoodItem(item: FoodMenuItem) {
    this.carriedFood = item;
    if (this.carriedFoodProp) {
      this.heldAnchor.remove(this.carriedFoodProp);
    }
    this.carriedFoodProp = createFoodTrayMesh(item.visualKind);
    this.carriedFoodProp.position.set(0.28, -0.32, -0.52);
    this.carriedFoodProp.rotation.y = -0.2;
    this.heldAnchor.add(this.carriedFoodProp);

    sspireAudio.playOrderDing();
    this.flashBanner(`Order ready: ${item.name} — walk to a dining table and press E`);
    this.activity = 'explore';
    this.activeItem = null;
    this.emitSimulationState(true);
    this.requestRender();
  }

  private placeFoodOnTable(item: FoodMenuItem, surface: { x: number; y: number; z: number }) {
    if (this.carriedFoodProp) {
      this.heldAnchor.remove(this.carriedFoodProp);
      this.carriedFoodProp = null;
    }
    if (this.tabletopFoodProp) {
      this.scene.remove(this.tabletopFoodProp);
    }
    const mesh = createFoodTrayMesh(item.visualKind);
    mesh.position.set(surface.x, surface.y, surface.z);
    this.scene.add(mesh);
    this.tabletopFoodProp = mesh;
  }

  public takeDiningBite() {
    if (this.activity !== 'dining' || !this.carriedFood) return;
    if (this.eatingBites >= this.eatingTotalBites) return;

    this.eatingBites += 1;
    this.eatingAnimTimer = 0.45;
    sspireAudio.playEatBite();

    if (this.tabletopFoodProp) {
      const remaining = Math.max(0.22, 1 - this.eatingBites / (this.eatingTotalBites + 1));
      this.tabletopFoodProp.scale.set(1, remaining, 1);
    }

    if (this.eatingBites >= this.eatingTotalBites) {
      this.flashBanner(`Finished enjoying ${this.carriedFood.name}!`);
      this.carriedFood = null;
      if (this.tabletopFoodProp) {
        this.scene.remove(this.tabletopFoodProp);
        this.tabletopFoodProp = null;
      }
    }
    this.emitSimulationState(true);
    this.requestRender();
  }

  private flashBanner(text: string) {
    this.lastEventBanner = text;
    if (this.bannerTimeout) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      if (!this.disposed) {
        this.lastEventBanner = null;
        this.emitSimulationState(true);
      }
    }, 3600);
  }

  private releasePointerLock() {
    if (document.pointerLockElement === this.renderer?.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.pointerLocked = false;
  }

  public setVirtualJoystick(x: number, y: number) {
    this.joystickInput.x = THREE.MathUtils.clamp(x, -1, 1);
    this.joystickInput.y = THREE.MathUtils.clamp(y, -1, 1);
    if (this.viewMode === 'walkthrough' && (Math.abs(x) > 0.02 || Math.abs(y) > 0.02)) {
      this.fpTransitioning = false;
      this.lastTickTime = performance.now();
      this.requestRender();
    }
  }

  public applyTouchLook(deltaX: number, deltaY: number) {
    if (this.viewMode !== 'walkthrough' || this.paused) return;
    this.applyLookDelta(deltaX * 0.0045, deltaY * 0.0038);
  }

  public triggerWalkthroughJump() {
    if (this.viewMode !== 'walkthrough' || this.paused) return;
    if (this.activity === 'vr') {
      this.fireVrLaser();
      return;
    }
    if (this.activity === 'gym') {
      this.triggerGymAction();
      return;
    }
    if (this.activity !== 'explore') return;
    if (this.fpJumpOffset <= 0.01 && Math.abs(this.fpVelY) < 0.05) {
      this.fpVelY = WALKTHROUGH_CONFIG.jumpVelocity;
      this.lastTickTime = performance.now();
      this.requestRender();
    }
  }

  private cleanupWalkthroughInput() {
    this.keysHeld.clear();
    this.draggingLook = false;
    this.joystickInput.x = 0;
    this.joystickInput.y = 0;
    this.racingTouchInput = {};
    this.fpTransitioning = false;
    this.releasePointerLock();
  }

  private syncCameraToWalkthroughPose() {
    let bobY = 0;
    let extraPitch = 0;
    if (this.activity === 'explore' && this.fpJumpOffset <= 0.001 && !this.isSoftwareGl) {
      bobY = Math.sin(this.fpHeadBobPhase) * 0.012;
    } else if (this.activity === 'gym' && this.gymSession?.kind === 'treadmill' && this.gymSession.active) {
      bobY = Math.abs(Math.sin(this.gymSession.animPhase)) * 0.045;
    } else if (this.activity === 'gym' && this.gymSession?.kind === 'bench' && this.gymSession.active) {
      bobY = this.gymSession.animPhase * 0.14;
    } else if (this.activity === 'dining' && this.eatingAnimTimer > 0) {
      extraPitch = -Math.sin((this.eatingAnimTimer / 0.45) * Math.PI) * 0.16;
    }

    const baseY =
      this.activity === 'explore' ? WALKTHROUGH_CONFIG.eyeHeight : this.fpPos.y;

    this.camera.position.set(
      this.fpPos.x,
      baseY + this.fpJumpOffset + bobY,
      this.fpPos.z
    );
    this.fpEuler.set(this.fpPitch + extraPitch, this.fpYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.fpEuler);

    // Sync player-held props anchor to camera
    this.heldAnchor.position.copy(this.camera.position);
    this.heldAnchor.quaternion.copy(this.camera.quaternion);
    this.heldAnchor.visible =
      this.viewMode === 'walkthrough' &&
      (this.ps5CtrlProp.visible ||
        this.xboxCtrlProp.visible ||
        this.dumbbellProp.visible ||
        this.carriedFoodProp !== null);

    // Subtle controller / dumbbell animations
    if (this.ps5CtrlProp.visible || this.xboxCtrlProp.visible) {
      const ctrl = this.ps5CtrlProp.visible ? this.ps5CtrlProp : this.xboxCtrlProp;
      const tiltX = (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 0.12 : 0) -
        (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 0.12 : 0);
      ctrl.position.set(0, -0.26, -0.44);
      ctrl.rotation.set(-0.32, 0, tiltX);
    }

    if (this.dumbbellProp.visible && this.gymSession) {
      const curl = this.gymSession.animPhase;
      this.dumbbellProp.position.set(0, -0.32 + curl * 0.22, -0.44 + curl * 0.08);
      this.dumbbellProp.rotation.x = -0.35 + curl * 0.95;
    }
  }

  private updateProximityTarget() {
    if (this.viewMode !== 'walkthrough' || this.activity !== 'explore') {
      this.nearbyPrompt = null;
      this.beacon.visible = false;
      return;
    }

    const found = findNearestInteractable(
      this.fpPos.x,
      this.fpPos.z,
      this.fpYaw,
      this.interactables,
      {
        hasCarriedFood: Boolean(this.carriedFood),
        doorOpenMap: this.doorOpenMap,
        lightOnMap: this.lightOnMap,
      }
    );

    if (!found) {
      this.nearbyPrompt = null;
      this.beacon.visible = false;
      return;
    }

    this.nearbyPrompt = {
      id: found.item.id,
      kind: found.item.kind,
      label: found.item.label,
      promptText: found.promptText,
    };

    this.beacon.visible = true;
    this.beacon.position.set(found.item.x, found.item.y + 0.18, found.item.z);
  }

  private emitWalkthroughState(force = false) {
    if (!this.callbacks.onWalkthroughUpdate) return;
    const now = performance.now();
    const zoneId =
      this.activity === 'vr'
        ? 'room05'
        : this.activity === 'racing'
          ? 'room04'
          : getZoneAtPosition(this.fpPos.x, this.fpPos.z);

    if (!force && zoneId === this.lastWalkthroughZone && now - this.lastWalkthroughEmit < 90) {
      return;
    }
    this.lastWalkthroughEmit = now;
    this.lastWalkthroughZone = zoneId;
    this.callbacks.onWalkthroughUpdate({
      x: this.fpPos.x,
      z: this.fpPos.z,
      yaw: this.fpYaw,
      zoneId,
      pointerLocked: this.pointerLocked,
    });
  }

  private emitSimulationState(force = false) {
    if (!this.callbacks.onSimulationUpdate) return;
    const now = performance.now();
    if (!force && now - this.lastSimEmit < 95) return;
    this.lastSimEmit = now;

    this.callbacks.onSimulationUpdate({
      activity: this.activity,
      activeItem: this.activeItem,
      paused: this.paused,
      muted: sspireAudio.isMuted(),
      nearbyPrompt: this.nearbyPrompt,
      carriedFood: this.carriedFood,
      gymSession: this.gymSession ? { ...this.gymSession } : null,
      racingState: this.racingState ? { ...this.racingState } : null,
      vrState: this.vrState ? { ...this.vrState } : null,
      eatingBites: this.eatingBites,
      eatingTotalBites: this.eatingTotalBites,
      checkedInGuest: this.checkedInGuest,
      lastEventBanner: this.lastEventBanner,
    });
  }

  public setShowCeiling(show: boolean) {
    this.showCeiling = show;
    this.applyVisibility();
    this.requestRender();
  }

  public setShowLabels(show: boolean) {
    this.showLabels = show;
    if (!show) {
      this.callbacks.onLabelsUpdate([]);
    } else {
      this.emitProjectedLabels();
    }
  }

  public goToPreset(presetId: CameraPresetId) {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    if (this.viewMode === 'walkthrough') {
      this.exitActivity(true);
      this.cleanupWalkthroughInput();
      this.controls.enabled = true;
      this.camera.near = 0.2;
      this.camera.updateProjectionMatrix();
    }

    if (preset.viewModeHint && preset.viewModeHint !== this.viewMode) {
      this.viewMode = preset.viewModeHint;
      this.applyVisibility();
    }

    this.targetCamPos.set(...preset.position);
    this.targetLookAt.set(...preset.target);
    this.targetFov = preset.fov;
    this.lastTickTime = performance.now();
    this.transitioning = true;

    if (preset.zoneId) {
      this.selectZone(preset.zoneId, false);
    } else {
      this.selectZone(null, false);
    }
    this.requestRender();
  }

  public selectZone(zoneId: ZoneId | null, focusCamera: boolean) {
    this.selectedZoneId = zoneId;
    this.callbacks.onZoneSelect(zoneId);

    const hl = this.architecture?.zoneHighlightMesh;
    if (hl) {
      if (!zoneId) {
        hl.visible = false;
      } else {
        const zone = ZONES.find((z) => z.id === zoneId);
        if (zone) {
          const w = zone.bounds.xMax - zone.bounds.xMin;
          const d = zone.bounds.zMax - zone.bounds.zMin;
          const cx = (zone.bounds.xMin + zone.bounds.xMax) / 2;
          const cz = (zone.bounds.zMin + zone.bounds.zMax) / 2;
          hl.scale.set(w - 0.2, 1, d - 0.2);
          hl.position.set(cx, 0.04, cz);
          (hl.material as THREE.MeshBasicMaterial).color.set(zone.accentColor);
          hl.visible = true;

          if (focusCamera) {
            if (this.viewMode === 'exterior' && zoneId !== 'entrance') {
              this.viewMode = 'cutaway';
              this.applyVisibility();
            }
            this.targetCamPos.set(...zone.cameraPosition);
            this.targetLookAt.set(...zone.cameraTarget);
            this.targetFov = 42;
            this.lastTickTime = performance.now();
            this.transitioning = true;
          }
        }
      }
    }
    this.requestRender();
  }

  private emitProjectedLabels() {
    if (!this.showLabels || this.viewMode === 'walkthrough' || this.disposed || !this.camera || !this.renderer) {
      if (this.viewMode === 'walkthrough') {
        this.callbacks.onLabelsUpdate([]);
      }
      return;
    }
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const labels: ProjectedLabel[] = [];
    for (const zone of ZONES) {
      if (zone.id === 'hallways' && this.viewMode !== 'floorplan') continue;
      _projVec.set(zone.labelPosition[0], zone.labelPosition[1], zone.labelPosition[2]);
      _projVec.project(this.camera);

      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const x = ((_projVec.x + 1) / 2) * width;
      const y = ((-_projVec.y + 1) / 2) * height;
      const onScreen = x > 60 && x < width - 60 && y > 64 && y < height - 120;

      labels.push({
        id: zone.id,
        code: zone.code,
        shortName: zone.shortName,
        accentColor: zone.accentColor,
        x,
        y,
        visible: inFront && onScreen,
      });
    }
    this.callbacks.onLabelsUpdate(labels);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.timeoutId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(cb, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private requestRender() {
    if (this.disposed || !this.renderer) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;

    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;

      const now = performance.now();
      const maxDt =
        this.viewMode === 'walkthrough' ? (this.isSoftwareGl ? 0.45 : 0.06) : 0.08;
      const dt = Math.min((now - this.lastTickTime) / 1000, maxDt);
      this.lastTickTime = now;

      let keepAnimating = false;

      if (this.viewMode === 'walkthrough') {
        // Animate swinging room doors smoothly
        for (const door of this.architecture.doorRigs) {
          const target = door.isOpen ? door.openAngle : door.closedAngle;
          const diff = target - door.currentAngle;
          if (Math.abs(diff) > 0.004) {
            door.currentAngle = THREE.MathUtils.damp(door.currentAngle, target, 10, dt);
            door.pivot.rotation.y = door.currentAngle;
            keepAnimating = true;
          } else if (door.currentAngle !== target) {
            door.currentAngle = target;
            door.pivot.rotation.y = target;
          }
        }

        if (this.fpTransitioning) {
          const lambda = 9.0;
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.fpPos.x, lambda, dt);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, WALKTHROUGH_CONFIG.eyeHeight, lambda, dt);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.fpPos.z, lambda, dt);
          this.fpEuler.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
          this.fpTargetQuat.setFromEuler(this.fpEuler);
          this.camera.quaternion.slerp(this.fpTargetQuat, 1 - Math.exp(-lambda * dt));
          if (this.camera.position.distanceTo(this.fpPos) < 0.08) {
            this.fpTransitioning = false;
            this.syncCameraToWalkthroughPose();
          } else {
            keepAnimating = true;
          }
        } else if (!this.paused) {
          if (this.activity === 'explore') {
            const fwdKey =
              (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
              (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
            const strafeKey =
              (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0) -
              (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0);

            const rawForward = THREE.MathUtils.clamp(fwdKey + this.joystickInput.y, -1, 1);
            const rawStrafe = THREE.MathUtils.clamp(strafeKey + this.joystickInput.x, -1, 1);
            const inputMag = Math.hypot(rawForward, rawStrafe);

            if (inputMag > 0.01) {
              const normF = inputMag > 1 ? rawForward / inputMag : rawForward;
              const normS = inputMag > 1 ? rawStrafe / inputMag : rawStrafe;
              const sprinting = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
              const speed = sprinting ? WALKTHROUGH_CONFIG.sprintSpeed : WALKTHROUGH_CONFIG.walkSpeed;

              this.fpForward.set(-Math.sin(this.fpYaw), 0, -Math.cos(this.fpYaw));
              this.fpRight.set(Math.cos(this.fpYaw), 0, -Math.sin(this.fpYaw));

              const stepDt = this.isSoftwareGl ? Math.max(dt, 0.22) : Math.max(dt, 0.016);
              const dx = (this.fpForward.x * normF + this.fpRight.x * normS) * speed * stepDt;
              const dz = (this.fpForward.z * normF + this.fpRight.z * normS) * speed * stepDt;

              const next = resolvePlayerMovement(
                this.fpPos.x,
                this.fpPos.z,
                dx,
                dz,
                this.colliders
              );
              this.fpPos.x = next.x;
              this.fpPos.z = next.z;
              this.fpHeadBobPhase += stepDt * (sprinting ? 13 : 9.5);
              keepAnimating = true;
            }

            if (this.fpJumpOffset > 0 || this.fpVelY > 0) {
              const stepDt = Math.max(dt, 0.016);
              this.fpJumpOffset += this.fpVelY * stepDt;
              this.fpVelY -= WALKTHROUGH_CONFIG.gravity * stepDt;
              if (this.fpJumpOffset > WALKTHROUGH_CONFIG.maxJumpHeight) {
                this.fpJumpOffset = WALKTHROUGH_CONFIG.maxJumpHeight;
                this.fpVelY = Math.min(0, this.fpVelY);
              }
              if (this.fpJumpOffset <= 0) {
                this.fpJumpOffset = 0;
                this.fpVelY = 0;
              } else {
                keepAnimating = true;
              }
            }

            this.updateProximityTarget();
          } else if (this.activity === 'racing' && this.racingState) {
            const rInput: RacingInput = {
              throttle:
                this.keysHeld.has('KeyW') ||
                this.keysHeld.has('ArrowUp') ||
                Boolean(this.racingTouchInput.throttle) ||
                this.joystickInput.y > 0.2,
              brake:
                this.keysHeld.has('KeyS') ||
                this.keysHeld.has('ArrowDown') ||
                Boolean(this.racingTouchInput.brake) ||
                this.joystickInput.y < -0.2,
              steerLeft:
                this.keysHeld.has('KeyA') ||
                this.keysHeld.has('ArrowLeft') ||
                Boolean(this.racingTouchInput.steerLeft) ||
                this.joystickInput.x < -0.2,
              steerRight:
                this.keysHeld.has('KeyD') ||
                this.keysHeld.has('ArrowRight') ||
                Boolean(this.racingTouchInput.steerRight) ||
                this.joystickInput.x > 0.2,
              handbrake:
                this.keysHeld.has('Space') || Boolean(this.racingTouchInput.handbrake),
            };
            const simDt = this.isSoftwareGl ? Math.max(dt, 0.045) : Math.max(dt, 0.016);
            this.racingState = stepRacingState(this.racingState, rInput, simDt);

            this.fpPos.set(this.racingState.x, 1.18, this.racingState.z);
            this.fpYaw = this.racingState.heading;
            this.seatBaseYaw = this.racingState.heading;
            this.fpPitch = -0.07;

            // Update 3D Cockpit, Steering Wheel & Pace Car
            this.racingWorld.cockpitGroup.position.set(this.racingState.x, 0, this.racingState.z);
            this.racingWorld.cockpitGroup.rotation.y = this.racingState.heading;
            this.racingWorld.cockpitWheel.rotation.z = this.racingState.steerAngle * 0.7;
            const speedNorm = Math.min(1, Math.abs(this.racingState.speed) / 48);
            this.racingWorld.speedBarMesh.scale.x = Math.max(0.08, speedNorm);

            const aiPose = sampleRacingCircuit(this.racingState.aiProgress);
            this.racingWorld.paceCar.position.set(aiPose.x, 0.02, aiPose.z);
            this.racingWorld.paceCar.rotation.y = aiPose.heading;

            sspireAudio.updateEngineLoop(this.racingState.rpm, true);
            keepAnimating = true;
          } else if (this.activity === 'vr' && this.vrState) {
            const vrDt = this.isSoftwareGl ? Math.max(dt, 0.05) : Math.max(dt, 0.016);
            this.vrState = stepVrGameState(this.vrState, vrDt);

            // Allow gentle room-scale movement inside VR pad radius
            const fwdKey =
              (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
              (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
            const strafeKey =
              (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0) -
              (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0);
            const rawF = THREE.MathUtils.clamp(fwdKey + this.joystickInput.y, -1, 1);
            const rawS = THREE.MathUtils.clamp(strafeKey + this.joystickInput.x, -1, 1);
            if (Math.hypot(rawF, rawS) > 0.05) {
              this.fpForward.set(-Math.sin(this.fpYaw), 0, -Math.cos(this.fpYaw));
              this.fpRight.set(Math.cos(this.fpYaw), 0, -Math.sin(this.fpYaw));
              const nx = this.fpPos.x + (this.fpForward.x * rawF + this.fpRight.x * rawS) * 2.4 * vrDt;
              const nz = this.fpPos.z + (this.fpForward.z * rawF + this.fpRight.z * rawS) * 2.4 * vrDt;
              const r = Math.hypot(nx, nz);
              if (r <= 3.8) {
                this.fpPos.x = nx;
                this.fpPos.z = nz;
              }
            }

            // Sync 3D VR targets
            for (const target of this.vrState.targets) {
              const meshGroup = this.vrWorld.targetMeshes.get(target.id);
              if (meshGroup) {
                meshGroup.position.set(
                  Math.sin(target.angle) * target.distance,
                  target.elevation + Math.sin(now * 0.0025 + target.id) * 0.12,
                  -Math.cos(target.angle) * target.distance
                );
                meshGroup.rotation.y += vrDt * 1.4;
                const s = 1 + target.hitFlash * 0.35;
                meshGroup.scale.set(s, s, s);
              }
            }

            if (this.vrLaserTimer > 0) {
              this.vrLaserTimer = Math.max(0, this.vrLaserTimer - vrDt);
              if (this.vrLaserTimer <= 0) {
                this.vrWorld.laserBeam.visible = false;
              }
            }

            if (!this.vrState.finished) keepAnimating = true;
          } else if (this.activity === 'gym' && this.gymSession) {
            const gDt = this.isSoftwareGl ? Math.max(dt, 0.06) : Math.max(dt, 0.016);
            const prevReps = this.gymSession.reps;
            this.gymSession = stepGymSession(this.gymSession, gDt);
            if (this.gymSession.reps > prevReps) {
              sspireAudio.playGymRep();
            }

            // Animate 3D gym equipment in scene!
            if (this.gymSession.kind === 'treadmill' && this.gymSession.active) {
              const beltIdx = this.activeItem?.id === 'gym-treadmill-2' ? 1 : 0;
              const belt = this.architecture.gymBelts[beltIdx];
              if (belt) {
                belt.position.z = ((this.gymSession.animPhase * 0.12) % 0.35) - 0.175;
              }
              keepAnimating = true;
            } else if (this.gymSession.kind === 'bike' && this.gymSession.active) {
              if (this.architecture.gymBikeFlywheel) {
                this.architecture.gymBikeFlywheel.rotation.x += gDt * (this.gymSession.speedKmh * 0.65);
              }
              keepAnimating = true;
            } else if (this.gymSession.kind === 'strength') {
              if (this.architecture.gymCableBar) {
                this.architecture.gymCableBar.position.y = 2.12 - this.gymSession.animPhase * 0.42;
              }
              for (const stack of this.architecture.gymCableStacks) {
                stack.position.y = 0.72 + this.gymSession.animPhase * 0.32;
              }
              if (this.gymSession.active || this.gymSession.animPhase > 0.01) keepAnimating = true;
            } else if (this.gymSession.kind === 'dumbbells' || this.gymSession.kind === 'bench') {
              if (this.gymSession.active || this.gymSession.animPhase > 0.01) keepAnimating = true;
            }
          } else if (this.activity === 'dining') {
            if (this.eatingAnimTimer > 0) {
              this.eatingAnimTimer = Math.max(0, this.eatingAnimTimer - dt);
              keepAnimating = true;
            }
          }

          if (this.beacon.visible) {
            this.beacon.rotation.y += dt * 1.4;
          }

          this.syncCameraToWalkthroughPose();
          this.emitWalkthroughState(false);
          this.emitSimulationState(false);
        }
      } else {
        if (this.transitioning) {
          if (this.isSoftwareGl) {
            this.camera.position.copy(this.targetCamPos);
            this.controls.target.copy(this.targetLookAt);
            this.camera.fov = this.targetFov;
            this.camera.updateProjectionMatrix();
            this.transitioning = false;
          } else {
            const lambda = 7.5;
            this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, lambda, dt);
            this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, lambda, dt);
            this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, lambda, dt);

            this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetLookAt.x, lambda, dt);
            this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetLookAt.y, lambda, dt);
            this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetLookAt.z, lambda, dt);

            this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, lambda, dt);
            this.camera.updateProjectionMatrix();

            const posDist = this.camera.position.distanceTo(this.targetCamPos);
            const tgtDist = this.controls.target.distanceTo(this.targetLookAt);
            if (posDist < 0.04 && tgtDist < 0.04 && Math.abs(this.camera.fov - this.targetFov) < 0.1) {
              this.camera.position.copy(this.targetCamPos);
              this.controls.target.copy(this.targetLookAt);
              this.camera.fov = this.targetFov;
              this.camera.updateProjectionMatrix();
              this.transitioning = false;
            } else {
              keepAnimating = true;
            }
          }
        }

        const controlsChanged = this.controls.update();
        if (controlsChanged && !this.isSoftwareGl) {
          keepAnimating = true;
        }
      }

      this.renderer.render(this.scene, this.camera);
      this.emitProjectedLabels();

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || keepAnimating) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.timeoutId);
    clearTimeout(this.bannerTimeout);
    sspireAudio.stopEngineLoop();
    this.cleanupWalkthroughInput();

    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);

    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('webglcontextlost', this.handleContextLost);
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('pointermove', this.handlePointerMove);
      canvas.removeEventListener('pointerup', this.handlePointerUp);
      canvas.removeEventListener('pointercancel', this.handlePointerUp);
    }

    this.controls?.dispose();
    this.architecture?.dispose();
    this.materials?.dispose();
    this.textures?.dispose();
    this.envRT?.dispose();
    this.renderer?.dispose();
  }
}
