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
import { buildSspireArchitecture, BuiltArchitecture } from './building';
import { createSspireMaterials, SspireMaterials } from './materials';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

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

export interface SspireSceneCallbacks {
  onZoneSelect: (zoneId: ZoneId | null) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onWalkthroughUpdate?: (state: WalkthroughPlayerState) => void;
  onWalkthroughExit?: () => void;
  onWebglError?: (message: string) => void;
}

const _projVec = new THREE.Vector3();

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
  private draggingLook = false;
  private activeLookPointerId: number | null = null;
  private pointerDownClient = { x: 0, y: 0 };
  private lastDragClient = { x: 0, y: 0 };
  private dragMoved = false;
  private pointerLocked = false;
  private lastWalkthroughEmit = 0;
  private lastWalkthroughZone: ZoneId = 'entrance';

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

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 220);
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

    // Three-point warm/cool lighting rig (1 shadow caster + hemisphere + 5 architectural accent lights)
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

    // Budgeted 5 interior zone accent point lights (unshadowed)
    const accentLights: Array<[number, number, number, number, number, number]> = [
      [0.8, 3.2, 7.6, 0xffad66, 1.8, 14], // Reception warm key
      [-12.4, 3.2, -6.0, 0x39d7e8, 1.7, 15], // Room 01 Main Arena cyan
      [6.2, 3.2, -8.8, 0x39d7e8, 1.4, 13], // Room 03 Console lounge
      [8.6, 3.1, -2.1, 0xa99bff, 1.4, 10], // Room 05 VR subtle violet
      [11.6, 3.2, 7.2, 0xffad66, 1.6, 13], // SSPIRE Eats warm dining
    ];
    for (const [lx, ly, lz, color, intensity, dist] of accentLights) {
      const pl = new THREE.PointLight(color, intensity, dist, 1.6);
      pl.position.set(lx, ly, lz);
      this.scene.add(pl);
    }

    // Build textures, PBR materials, and full 36m x 25m SSPIRE architecture
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createSspireMaterials(this.textures, this.isSoftwareGl);
    this.architecture = buildSspireArchitecture(this.materials);
    this.scene.add(this.architecture.root);

    this.applyVisibility();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind resize, pointer, keyboard & pointer-lock events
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

    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault();
      this.exitWalkthrough();
      this.callbacks.onWalkthroughExit?.();
      return;
    }

    const mapped = this.normalizeWalkthroughKey(e);
    if (mapped) {
      if (mapped === 'Space') {
        e.preventDefault();
        this.triggerWalkthroughJump();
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
    if (this.viewMode === 'walkthrough' && this.activeLookPointerId === null) {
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
    if (this.disposed || this.viewMode !== 'walkthrough') return;
    if (this.pointerLocked) {
      this.fpYaw -= e.movementX * 0.0024;
      this.fpPitch = THREE.MathUtils.clamp(
        this.fpPitch - e.movementY * 0.0022,
        -1.22,
        1.22
      );
      this.fpTransitioning = false;
      this.requestRender();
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
      this.fpYaw -= dx * 0.0036;
      this.fpPitch = THREE.MathUtils.clamp(this.fpPitch - dy * 0.0032, -1.22, 1.22);
      this.fpTransitioning = false;
      this.requestRender();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.disposed) return;

    if (this.viewMode === 'walkthrough') {
      if (e.pointerId === this.activeLookPointerId) {
        this.activeLookPointerId = null;
        this.draggingLook = false;
      }
      const wasDrag = this.dragMoved;
      this.dragMoved = false;
      // Optional pointer lock on desktop mouse click when not dragging and not touch
      if (
        !wasDrag &&
        e.pointerType === 'mouse' &&
        !this.pointerLocked &&
        !this.isSoftwareGl
      ) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Fallback to drag-to-look gracefully if iframe blocks pointer lock
        }
      }
      return;
    }

    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist > 6) return; // User was orbiting/panning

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
      this.architecture.exteriorShellGroup.visible = true;
      this.architecture.ceilingGroup.visible = true;
      this.hemiLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.12;
    } else if (this.viewMode === 'walkthrough') {
      this.architecture.exteriorShellGroup.visible = true;
      this.architecture.ceilingGroup.visible = true;
      this.hemiLight.intensity = 1.18;
      this.renderer.toneMappingExposure = 1.24;
    } else if (this.viewMode === 'floorplan') {
      this.architecture.exteriorShellGroup.visible = false;
      this.architecture.ceilingGroup.visible = false;
      this.hemiLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.12;
    } else {
      // cutaway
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
      // Smooth glide down to arrival plaza entrance before handing off full FP control
      this.fpTransitioning = true;
    } else {
      this.fpTransitioning = false;
      this.syncCameraToWalkthroughPose();
    }

    this.lastTickTime = performance.now();
    this.emitWalkthroughState(true);
    this.requestRender();
  }

  public teleportWalkthroughTo(zoneId: ZoneId) {
    if (this.viewMode !== 'walkthrough') {
      this.enterWalkthrough(zoneId);
      return;
    }
    const spawn =
      WALKTHROUGH_SPAWNS.find((s) => s.zoneId === zoneId) ?? WALKTHROUGH_SPAWNS[0];
    this.fpPos.set(spawn.x, WALKTHROUGH_CONFIG.eyeHeight, spawn.z);
    this.fpYaw = spawn.yaw;
    this.fpPitch = 0;
    this.fpVelY = 0;
    this.fpJumpOffset = 0;
    this.fpTransitioning = false;
    this.renderer.domElement.focus({ preventScroll: true });
    this.syncCameraToWalkthroughPose();
    this.emitWalkthroughState(true);
    this.requestRender();
  }

  public exitWalkthrough() {
    if (this.disposed || this.viewMode !== 'walkthrough') return;
    this.cleanupWalkthroughInput();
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
    if (this.viewMode !== 'walkthrough') return;
    this.fpYaw -= deltaX * 0.0045;
    this.fpPitch = THREE.MathUtils.clamp(this.fpPitch - deltaY * 0.0038, -1.22, 1.22);
    this.fpTransitioning = false;
    this.requestRender();
  }

  public triggerWalkthroughJump() {
    if (this.viewMode !== 'walkthrough') return;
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
    this.fpTransitioning = false;
    if (document.pointerLockElement === this.renderer?.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.pointerLocked = false;
  }

  private syncCameraToWalkthroughPose() {
    const bob =
      this.fpJumpOffset <= 0.001 && !this.isSoftwareGl
        ? Math.sin(this.fpHeadBobPhase) * 0.012
        : 0;
    this.camera.position.set(
      this.fpPos.x,
      WALKTHROUGH_CONFIG.eyeHeight + this.fpJumpOffset + bob,
      this.fpPos.z
    );
    this.fpEuler.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.fpEuler);
  }

  private emitWalkthroughState(force = false) {
    if (!this.callbacks.onWalkthroughUpdate) return;
    const now = performance.now();
    const zoneId = getZoneAtPosition(this.fpPos.x, this.fpPos.z);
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
        } else {
          // Compute horizontal walking input (WASD / Arrows + virtual joystick)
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

          // Optional vertical jump physics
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

          this.syncCameraToWalkthroughPose();
          this.emitWalkthroughState(false);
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
      if (canvas.parentElement === this.container) {
        this.container.removeChild(canvas);
      }
      this.controls?.dispose();
      this.architecture?.dispose();
      this.materials?.dispose();
      this.textures?.dispose();
      this.envRT?.dispose();
      this.renderer.dispose();
    }
  }
}
