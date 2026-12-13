import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface SspireMaterials {
  concreteSlab: THREE.MeshStandardMaterial;
  exteriorPlaza: THREE.MeshStandardMaterial;
  exteriorFacadeDark: THREE.MeshStandardMaterial;
  exteriorMetalTrim: THREE.MeshStandardMaterial;
  interiorWall: THREE.MeshStandardMaterial;
  acousticWall: THREE.MeshStandardMaterial;
  walnutSlat: THREE.MeshStandardMaterial;
  porcelainFloor: THREE.MeshStandardMaterial;
  gamingCarpet: THREE.MeshStandardMaterial;
  vipCarpet: THREE.MeshStandardMaterial;
  consoleCarpet: THREE.MeshStandardMaterial;
  terrazzoFloor: THREE.MeshStandardMaterial;
  racingFloor: THREE.MeshStandardMaterial;
  vrFloor: THREE.MeshStandardMaterial;
  utilityFloor: THREE.MeshStandardMaterial;
  ceilingBaffle: THREE.MeshStandardMaterial;
  roofShell: THREE.MeshStandardMaterial;
  glassPartition: THREE.MeshPhysicalMaterial;
  brushedMetal: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  matteBlackPlastic: THREE.MeshStandardMaterial;
  deskTop: THREE.MeshStandardMaterial;
  chairLeather: THREE.MeshStandardMaterial;
  sofaFabric: THREE.MeshStandardMaterial;
  diningTableTop: THREE.MeshStandardMaterial;
  stainlessSteel: THREE.MeshStandardMaterial;
  ps5White: THREE.MeshStandardMaterial;
  xboxBlack: THREE.MeshStandardMaterial;
  planterLeaf: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  ledOrange: THREE.MeshStandardMaterial;
  ledCyan: THREE.MeshStandardMaterial;
  ledViolet: THREE.MeshStandardMaterial;
  ledWarmWhite: THREE.MeshStandardMaterial;
  signReception: THREE.MeshStandardMaterial;
  signExterior: THREE.MeshStandardMaterial;
  signEats: THREE.MeshStandardMaterial;
  screenMenu: THREE.MeshStandardMaterial;
  screenBroadcast: THREE.MeshStandardMaterial;
  screenPC: THREE.MeshStandardMaterial;
  screenBooking: THREE.MeshStandardMaterial;
  screenPS5: THREE.MeshStandardMaterial;
  screenXbox: THREE.MeshStandardMaterial;
  screenRacing: THREE.MeshStandardMaterial;
  screenVR: THREE.MeshStandardMaterial;
  gymFloor: THREE.MeshStandardMaterial;
  wallMirror: THREE.MeshStandardMaterial;
  signFit: THREE.MeshStandardMaterial;
  roomSignMats: Record<string, THREE.MeshStandardMaterial>;
  dispose: () => void;
}

export function createSspireMaterials(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): SspireMaterials {
  const mats: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const glassPartition = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xb9dcff,
      metalness: 0.05,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 1.0,
      ior: 1.5,
      thickness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );

  const roomSignMats: Record<string, THREE.MeshStandardMaterial> = {};
  for (const [key, tex] of Object.entries(textures.roomSignTextures)) {
    roomSignMats[key] = reg(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.1,
      })
    );
  }

  return {
    concreteSlab: reg(
      new THREE.MeshStandardMaterial({
        color: 0x161c28,
        roughness: 0.88,
        metalness: 0.08,
      })
    ),
    exteriorPlaza: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1e2533,
        roughness: 0.82,
        metalness: 0.06,
      })
    ),
    exteriorFacadeDark: reg(
      new THREE.MeshStandardMaterial({
        color: 0x181f2c,
        roughness: 0.48,
        metalness: 0.55,
      })
    ),
    exteriorMetalTrim: reg(
      new THREE.MeshStandardMaterial({
        color: 0x2c3444,
        roughness: 0.25,
        metalness: 0.85,
      })
    ),
    interiorWall: reg(
      new THREE.MeshStandardMaterial({
        color: 0x242b38,
        roughness: 0.78,
        metalness: 0.08,
      })
    ),
    acousticWall: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1c222e,
        bumpMap: textures.acousticHexBump,
        bumpScale: 0.035,
        roughness: 0.92,
        metalness: 0.05,
      })
    ),
    walnutSlat: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.walnutColor,
        roughness: 0.62,
        metalness: 0.08,
      })
    ),
    porcelainFloor: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.porcelainColor,
        bumpMap: textures.porcelainBump,
        bumpScale: 0.008,
        roughness: 0.28,
        metalness: 0.12,
      })
    ),
    gamingCarpet: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.gamingCarpetColor,
        bumpMap: textures.gamingCarpetBump,
        bumpScale: 0.015,
        roughness: 0.92,
        metalness: 0.02,
      })
    ),
    vipCarpet: reg(
      new THREE.MeshStandardMaterial({
        color: 0xcbc7f5,
        map: textures.gamingCarpetColor,
        bumpMap: textures.gamingCarpetBump,
        bumpScale: 0.015,
        roughness: 0.9,
        metalness: 0.03,
      })
    ),
    consoleCarpet: reg(
      new THREE.MeshStandardMaterial({
        color: 0xbfe6f2,
        map: textures.gamingCarpetColor,
        bumpMap: textures.gamingCarpetBump,
        bumpScale: 0.015,
        roughness: 0.9,
        metalness: 0.02,
      })
    ),
    terrazzoFloor: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.terrazzoColor,
        roughness: 0.34,
        metalness: 0.08,
      })
    ),
    racingFloor: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.racingFloorColor,
        roughness: 0.72,
        metalness: 0.12,
      })
    ),
    vrFloor: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.vrPadColor,
        roughness: 0.85,
        metalness: 0.04,
      })
    ),
    utilityFloor: reg(
      new THREE.MeshStandardMaterial({
        color: 0x262e3d,
        roughness: 0.5,
        metalness: 0.15,
      })
    ),
    ceilingBaffle: reg(
      new THREE.MeshStandardMaterial({
        color: 0x19202c,
        roughness: 0.75,
        metalness: 0.2,
      })
    ),
    roofShell: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1c2330,
        roughness: 0.7,
        metalness: 0.35,
      })
    ),
    glassPartition,
    brushedMetal: reg(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.24,
        metalness: 0.88,
      })
    ),
    darkSteel: reg(
      new THREE.MeshStandardMaterial({
        color: 0x202632,
        roughness: 0.38,
        metalness: 0.78,
      })
    ),
    matteBlackPlastic: reg(
      new THREE.MeshStandardMaterial({
        color: 0x12161f,
        roughness: 0.72,
        metalness: 0.12,
      })
    ),
    deskTop: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1b212e,
        roughness: 0.45,
        metalness: 0.18,
      })
    ),
    chairLeather: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1e2533,
        roughness: 0.58,
        metalness: 0.08,
      })
    ),
    sofaFabric: reg(
      new THREE.MeshStandardMaterial({
        color: 0x2a3345,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    diningTableTop: reg(
      new THREE.MeshStandardMaterial({
        color: 0x4b3629,
        roughness: 0.52,
        metalness: 0.06,
      })
    ),
    stainlessSteel: reg(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.92,
      })
    ),
    ps5White: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.25,
        metalness: 0.1,
      })
    ),
    xboxBlack: reg(
      new THREE.MeshStandardMaterial({
        color: 0x14181f,
        roughness: 0.65,
        metalness: 0.2,
      })
    ),
    planterLeaf: reg(
      new THREE.MeshStandardMaterial({
        color: 0x2f5a44,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    ceramicWhite: reg(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.18,
        metalness: 0.05,
      })
    ),
    ledOrange: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffad66,
        emissive: 0xffad66,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    ),
    ledCyan: reg(
      new THREE.MeshStandardMaterial({
        color: 0x39d7e8,
        emissive: 0x39d7e8,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    ),
    ledViolet: reg(
      new THREE.MeshStandardMaterial({
        color: 0xa99bff,
        emissive: 0xa99bff,
        emissiveIntensity: 1.35,
        roughness: 0.2,
      })
    ),
    ledWarmWhite: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffe4c4,
        emissive: 0xffd19c,
        emissiveIntensity: 1.15,
        roughness: 0.25,
      })
    ),
    signReception: reg(
      new THREE.MeshStandardMaterial({
        map: textures.sspireWallSign,
        emissiveMap: textures.sspireWallSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      })
    ),
    signExterior: reg(
      new THREE.MeshStandardMaterial({
        map: textures.sspireExteriorSign,
        emissiveMap: textures.sspireExteriorSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.95,
        roughness: 0.25,
      })
    ),
    signEats: reg(
      new THREE.MeshStandardMaterial({
        map: textures.sspireEatsSign,
        emissiveMap: textures.sspireEatsSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.8,
        roughness: 0.35,
      })
    ),
    screenMenu: reg(
      new THREE.MeshStandardMaterial({
        map: textures.menuBoardScreen,
        emissiveMap: textures.menuBoardScreen,
        emissive: 0xffffff,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    ),
    screenBroadcast: reg(
      new THREE.MeshStandardMaterial({
        map: textures.loungeBroadcastScreen,
        emissiveMap: textures.loungeBroadcastScreen,
        emissive: 0xffffff,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    ),
    screenPC: reg(
      new THREE.MeshStandardMaterial({
        map: textures.pcScreenWallpaper,
        emissiveMap: textures.pcScreenWallpaper,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.18,
      })
    ),
    screenBooking: reg(
      new THREE.MeshStandardMaterial({
        map: textures.bookingScreen,
        emissiveMap: textures.bookingScreen,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.18,
      })
    ),
    screenPS5: reg(
      new THREE.MeshStandardMaterial({
        map: textures.ps5Screen,
        emissiveMap: textures.ps5Screen,
        emissive: 0xffffff,
        emissiveIntensity: 0.75,
        roughness: 0.18,
      })
    ),
    screenXbox: reg(
      new THREE.MeshStandardMaterial({
        map: textures.xboxScreen,
        emissiveMap: textures.xboxScreen,
        emissive: 0xffffff,
        emissiveIntensity: 0.75,
        roughness: 0.18,
      })
    ),
    screenRacing: reg(
      new THREE.MeshStandardMaterial({
        map: textures.racingScreen,
        emissiveMap: textures.racingScreen,
        emissive: 0xffffff,
        emissiveIntensity: 0.8,
        roughness: 0.18,
      })
    ),
    screenVR: reg(
      new THREE.MeshStandardMaterial({
        map: textures.vrScreen,
        emissiveMap: textures.vrScreen,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.18,
      })
    ),
    gymFloor: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.gymFloorColor,
        roughness: 0.84,
        metalness: 0.05,
      })
    ),
    wallMirror: reg(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.05,
        metalness: 0.96,
        envMapIntensity: 1.45,
      })
    ),
    signFit: reg(
      new THREE.MeshStandardMaterial({
        map: textures.sspireFitSign,
        emissiveMap: textures.sspireFitSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        roughness: 0.28,
      })
    ),
    roomSignMats,
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}
