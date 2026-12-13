import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeLinearTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  porcelainColor: THREE.CanvasTexture;
  porcelainBump: THREE.CanvasTexture;
  gamingCarpetColor: THREE.CanvasTexture;
  gamingCarpetBump: THREE.CanvasTexture;
  terrazzoColor: THREE.CanvasTexture;
  racingFloorColor: THREE.CanvasTexture;
  vrPadColor: THREE.CanvasTexture;
  walnutColor: THREE.CanvasTexture;
  acousticHexBump: THREE.CanvasTexture;
  sspireWallSign: THREE.CanvasTexture;
  sspireExteriorSign: THREE.CanvasTexture;
  sspireEatsSign: THREE.CanvasTexture;
  menuBoardScreen: THREE.CanvasTexture;
  loungeBroadcastScreen: THREE.CanvasTexture;
  pcScreenWallpaper: THREE.CanvasTexture;
  bookingScreen: THREE.CanvasTexture;
  ps5Screen: THREE.CanvasTexture;
  xboxScreen: THREE.CanvasTexture;
  racingScreen: THREE.CanvasTexture;
  vrScreen: THREE.CanvasTexture;
  gymFloorColor: THREE.CanvasTexture;
  sspireFitSign: THREE.CanvasTexture;
  roomSignTextures: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const allTextures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    allTextures.push(t);
    return t;
  };

  // 1. Large-format dark architectural porcelain tile (2x2 tiles per 512px)
  const [pCanvas, pCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = '#1b222e';
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    const grad = pCtx.createLinearGradient(x, y, x + 90, y + 60);
    grad.addColorStop(0, 'rgba(255,255,255,0.015)');
    grad.addColorStop(0.5, 'rgba(180,200,225,0.03)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    pCtx.fillStyle = grad;
    pCtx.fillRect(x, y, 110, 75);
  }
  pCtx.strokeStyle = '#0f141d';
  pCtx.lineWidth = 4;
  pCtx.strokeRect(0, 0, 256, 256);
  pCtx.strokeRect(256, 0, 256, 256);
  pCtx.strokeRect(0, 256, 256, 256);
  pCtx.strokeRect(256, 256, 256, 256);
  const porcelainColor = track(finalizeColorTexture(pCanvas, maxAnisotropy, 10, 8));

  const [pbCanvas, pbCtx] = makeCanvas(512, 512);
  pbCtx.fillStyle = '#c8c8c8';
  pbCtx.fillRect(0, 0, 512, 512);
  pbCtx.strokeStyle = '#404040';
  pbCtx.lineWidth = 5;
  pbCtx.strokeRect(0, 0, 256, 256);
  pbCtx.strokeRect(256, 0, 256, 256);
  pbCtx.strokeRect(0, 256, 256, 256);
  pbCtx.strokeRect(256, 256, 256, 256);
  const porcelainBump = track(finalizeLinearTexture(pbCanvas, maxAnisotropy, 10, 8));

  // 2. Gaming carpet tiles (woven dark slate + subtle directional weave)
  const [gcCanvas, gcCtx] = makeCanvas(512, 512);
  gcCtx.fillStyle = '#151b26';
  gcCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 8) {
    gcCtx.fillStyle = y % 16 === 0 ? 'rgba(57, 215, 232, 0.025)' : 'rgba(255, 255, 255, 0.015)';
    gcCtx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 64) {
    gcCtx.strokeStyle = 'rgba(10, 14, 22, 0.55)';
    gcCtx.lineWidth = 2;
    gcCtx.beginPath();
    gcCtx.moveTo(x, 0);
    gcCtx.lineTo(x, 512);
    gcCtx.stroke();
  }
  const gamingCarpetColor = track(finalizeColorTexture(gcCanvas, maxAnisotropy, 6, 8));

  const [gcbCanvas, gcbCtx] = makeCanvas(256, 256);
  gcbCtx.fillStyle = '#909090';
  gcbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      gcbCtx.fillStyle = (x + y) % 8 === 0 ? '#b2b2b2' : '#707070';
      gcbCtx.fillRect(x, y, 2, 2);
    }
  }
  const gamingCarpetBump = track(finalizeLinearTexture(gcbCanvas, maxAnisotropy, 14, 16));

  // 3. Terrazzo for SSPIRE Eats dining area
  const [tzCanvas, tzCtx] = makeCanvas(512, 512);
  tzCtx.fillStyle = '#212733';
  tzCtx.fillRect(0, 0, 512, 512);
  const chipColors = ['#343e4f', '#2b3342', '#ffad66', '#9aa5b8', '#424d61'];
  for (let i = 0; i < 240; i++) {
    const cx = (i * 137 + 19) % 512;
    const cy = (i * 211 + 43) % 512;
    const r = 2 + (i % 5);
    tzCtx.fillStyle = chipColors[i % chipColors.length];
    tzCtx.globalAlpha = i % 7 === 0 ? 0.42 : 0.28;
    tzCtx.beginPath();
    tzCtx.arc(cx, cy, r, 0, Math.PI * 2);
    tzCtx.fill();
  }
  tzCtx.globalAlpha = 1;
  tzCtx.strokeStyle = '#141923';
  tzCtx.lineWidth = 3;
  tzCtx.strokeRect(0, 0, 256, 256);
  tzCtx.strokeRect(256, 0, 256, 256);
  tzCtx.strokeRect(0, 256, 256, 256);
  tzCtx.strokeRect(256, 256, 256, 256);
  const terrazzoColor = track(finalizeColorTexture(tzCanvas, maxAnisotropy, 5, 4));

  // 4. Racing rubberized floor with motorsport grid
  const [rfCanvas, rfCtx] = makeCanvas(512, 512);
  rfCtx.fillStyle = '#141820';
  rfCtx.fillRect(0, 0, 512, 512);
  rfCtx.strokeStyle = '#252d3b';
  rfCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    rfCtx.beginPath();
    rfCtx.moveTo(i, 0);
    rfCtx.lineTo(i, 512);
    rfCtx.stroke();
    rfCtx.beginPath();
    rfCtx.moveTo(0, i);
    rfCtx.lineTo(512, i);
    rfCtx.stroke();
  }
  rfCtx.fillStyle = 'rgba(255, 173, 102, 0.14)';
  for (let i = 0; i < 512; i += 64) {
    rfCtx.fillRect(i, 0, 24, 6);
  }
  const racingFloorColor = track(finalizeColorTexture(rfCanvas, maxAnisotropy, 3, 3));

  // 5. VR Soft Safety Pad
  const [vrCanvas, vrCtx] = makeCanvas(512, 512);
  vrCtx.fillStyle = '#1a2130';
  vrCtx.fillRect(0, 0, 512, 512);
  vrCtx.strokeStyle = 'rgba(169, 155, 255, 0.24)';
  vrCtx.lineWidth = 3;
  vrCtx.strokeRect(22, 22, 468, 468);
  vrCtx.strokeStyle = 'rgba(57, 215, 232, 0.35)';
  vrCtx.lineWidth = 2;
  vrCtx.beginPath();
  vrCtx.arc(256, 256, 170, 0, Math.PI * 2);
  vrCtx.stroke();
  vrCtx.beginPath();
  vrCtx.arc(256, 256, 24, 0, Math.PI * 2);
  vrCtx.stroke();
  const vrPadColor = track(finalizeColorTexture(vrCanvas, maxAnisotropy, 1, 1));
  vrPadColor.wrapS = THREE.ClampToEdgeWrapping;
  vrPadColor.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Smoked Walnut architectural timber slats
  const [wCanvas, wCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#2d2018';
  wCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 24) {
    wCtx.fillStyle = x % 48 === 0 ? '#3a291f' : '#291c15';
    wCtx.fillRect(x, 0, 18, 512);
    wCtx.fillStyle = '#11141c';
    wCtx.fillRect(x + 18, 0, 6, 512);
  }
  const walnutColor = track(finalizeColorTexture(wCanvas, maxAnisotropy, 3, 1));

  // 7. Acoustic hexagonal wall bump map
  const [ahCanvas, ahCtx] = makeCanvas(256, 256);
  ahCtx.fillStyle = '#707070';
  ahCtx.fillRect(0, 0, 256, 256);
  const drawHex = (cx: number, cy: number, r: number, shade: string) => {
    ahCtx.fillStyle = shade;
    ahCtx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ahCtx.moveTo(px, py);
      else ahCtx.lineTo(px, py);
    }
    ahCtx.closePath();
    ahCtx.fill();
  };
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const cx = col * 52 + (row % 2 ? 26 : 0);
      const cy = row * 45;
      drawHex(cx, cy, 20, (row + col) % 2 === 0 ? '#b8b8b8' : '#969696');
    }
  }
  const acousticHexBump = track(finalizeLinearTexture(ahCanvas, maxAnisotropy, 6, 2));

  // 8. SSPIRE Reception Feature Wall Sign
  const [rsCanvas, rsCtx] = makeCanvas(1024, 256);
  rsCtx.fillStyle = '#111722';
  rsCtx.fillRect(0, 0, 1024, 256);
  // Subtle geometric diamond emblem + wordmark
  rsCtx.strokeStyle = '#39D7E8';
  rsCtx.lineWidth = 6;
  rsCtx.beginPath();
  rsCtx.moveTo(150, 66);
  rsCtx.lineTo(205, 128);
  rsCtx.lineTo(150, 190);
  rsCtx.lineTo(95, 128);
  rsCtx.closePath();
  rsCtx.stroke();
  rsCtx.fillStyle = '#FFAD66';
  rsCtx.beginPath();
  rsCtx.moveTo(150, 92);
  rsCtx.lineTo(178, 128);
  rsCtx.lineTo(150, 164);
  rsCtx.lineTo(122, 128);
  rsCtx.closePath();
  rsCtx.fill();
  rsCtx.fillStyle = '#F4F6FA';
  rsCtx.font = '700 108px "Outfit", system-ui, sans-serif';
  rsCtx.textBaseline = 'middle';
  rsCtx.fillText('SSPIRE', 245, 118);
  rsCtx.fillStyle = '#FFAD66';
  rsCtx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  rsCtx.fillText('GAMING  ·  ESPORTS  ·  LOUNGE', 250, 192);
  const sspireWallSign = track(finalizeColorTexture(rsCanvas, maxAnisotropy, 1, 1));
  sspireWallSign.wrapS = THREE.ClampToEdgeWrapping;
  sspireWallSign.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Exterior Illuminated Facade Sign
  const [exCanvas, exCtx] = makeCanvas(1024, 256);
  exCtx.fillStyle = '#0e131d';
  exCtx.fillRect(0, 0, 1024, 256);
  exCtx.strokeStyle = 'rgba(255, 173, 102, 0.55)';
  exCtx.lineWidth = 4;
  exCtx.strokeRect(18, 18, 988, 220);
  exCtx.fillStyle = '#FFFFFF';
  exCtx.font = '700 124px "Outfit", system-ui, sans-serif';
  exCtx.textAlign = 'center';
  exCtx.textBaseline = 'middle';
  exCtx.fillText('SSPIRE', 512, 128);
  const sspireExteriorSign = track(finalizeColorTexture(exCanvas, maxAnisotropy, 1, 1));
  sspireExteriorSign.wrapS = THREE.ClampToEdgeWrapping;
  sspireExteriorSign.wrapT = THREE.ClampToEdgeWrapping;

  // 10. SSPIRE Eats Sign
  const [esCanvas, esCtx] = makeCanvas(768, 192);
  esCtx.fillStyle = '#181e29';
  esCtx.fillRect(0, 0, 768, 192);
  esCtx.fillStyle = '#FFAD66';
  esCtx.font = '700 78px "Outfit", system-ui, sans-serif';
  esCtx.textAlign = 'center';
  esCtx.textBaseline = 'middle';
  esCtx.fillText('SSPIRE EATS', 384, 86);
  esCtx.fillStyle = '#E2E8F0';
  esCtx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  esCtx.fillText('CRAFT KITCHEN  ·  ESPRESSO BAR', 384, 146);
  const sspireEatsSign = track(finalizeColorTexture(esCanvas, maxAnisotropy, 1, 1));
  sspireEatsSign.wrapS = THREE.ClampToEdgeWrapping;
  sspireEatsSign.wrapT = THREE.ClampToEdgeWrapping;

  // 11. Menu Board Display
  const [mbCanvas, mbCtx] = makeCanvas(512, 256);
  mbCtx.fillStyle = '#131924';
  mbCtx.fillRect(0, 0, 512, 256);
  mbCtx.fillStyle = '#FFAD66';
  mbCtx.fillRect(24, 24, 464, 4);
  mbCtx.font = '700 22px "Outfit", sans-serif';
  mbCtx.fillText('SIGNATURE BITES & COLD BREWS', 28, 56);
  mbCtx.fillStyle = '#E2E8F0';
  mbCtx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  const items = [
    ['Wagyu Smash Burger', '$16'],
    ['Truffle Chicken Bao', '$14'],
    ['Crispy Katsu Bowl', '$15'],
    ['Yuzu Nitro Cold Brew', '$7'],
    ['Matcha Tonic Fizz', '$8'],
  ];
  items.forEach(([name, price], i) => {
    const y = 96 + i * 30;
    mbCtx.fillStyle = '#CBD5E1';
    mbCtx.fillText(name, 28, y);
    mbCtx.fillStyle = '#39D7E8';
    mbCtx.fillText(price, 440, y);
  });
  const menuBoardScreen = track(finalizeColorTexture(mbCanvas, maxAnisotropy, 1, 1));
  menuBoardScreen.wrapS = THREE.ClampToEdgeWrapping;
  menuBoardScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 12. Lounge Esports Broadcast Wall
  const [lbCanvas, lbCtx] = makeCanvas(1024, 512);
  const lbGrad = lbCtx.createLinearGradient(0, 0, 1024, 512);
  lbGrad.addColorStop(0, '#0f172a');
  lbGrad.addColorStop(0.5, '#1e1b4b');
  lbGrad.addColorStop(1, '#083344');
  lbCtx.fillStyle = lbGrad;
  lbCtx.fillRect(0, 0, 1024, 512);
  lbCtx.strokeStyle = 'rgba(57, 215, 232, 0.35)';
  lbCtx.lineWidth = 3;
  lbCtx.strokeRect(32, 32, 960, 448);
  lbCtx.fillStyle = '#39D7E8';
  lbCtx.font = '600 26px "Outfit", sans-serif';
  lbCtx.fillText('SSPIRE ARENA BROADCAST', 64, 86);
  lbCtx.fillStyle = '#FFFFFF';
  lbCtx.font = '700 64px "Outfit", sans-serif';
  lbCtx.fillText('GRAND FINALS  2 : 1', 64, 180);
  lbCtx.fillStyle = '#FFAD66';
  lbCtx.fillRect(64, 224, 340, 8);
  lbCtx.fillStyle = '#A99BFF';
  lbCtx.fillRect(420, 224, 260, 8);
  lbCtx.fillStyle = '#CBD5E1';
  lbCtx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  lbCtx.fillText('ROOM 01 LIVE STAGE FEED', 64, 290);
  const loungeBroadcastScreen = track(finalizeColorTexture(lbCanvas, maxAnisotropy, 1, 1));
  loungeBroadcastScreen.wrapS = THREE.ClampToEdgeWrapping;
  loungeBroadcastScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 13. PC Screen Wallpaper
  const [pcCanvas, pcCtx] = makeCanvas(512, 256);
  const pcGrad = pcCtx.createLinearGradient(0, 0, 512, 256);
  pcGrad.addColorStop(0, '#0e1b2d');
  pcGrad.addColorStop(0.6, '#1b2640');
  pcGrad.addColorStop(1, '#261e3d');
  pcCtx.fillStyle = pcGrad;
  pcCtx.fillRect(0, 0, 512, 256);
  pcCtx.strokeStyle = '#39D7E8';
  pcCtx.lineWidth = 3;
  pcCtx.beginPath();
  pcCtx.moveTo(190, 128);
  pcCtx.lineTo(256, 62);
  pcCtx.lineTo(322, 128);
  pcCtx.lineTo(256, 194);
  pcCtx.closePath();
  pcCtx.stroke();
  pcCtx.fillStyle = '#FFAD66';
  pcCtx.fillRect(40, 226, 432, 6);
  const pcScreenWallpaper = track(finalizeColorTexture(pcCanvas, maxAnisotropy, 1, 1));
  pcScreenWallpaper.wrapS = THREE.ClampToEdgeWrapping;
  pcScreenWallpaper.wrapT = THREE.ClampToEdgeWrapping;

  // 14. Reception Booking Screen
  const [bkCanvas, bkCtx] = makeCanvas(512, 256);
  bkCtx.fillStyle = '#0f1726';
  bkCtx.fillRect(0, 0, 512, 256);
  bkCtx.fillStyle = '#1b263b';
  bkCtx.fillRect(16, 16, 480, 44);
  bkCtx.fillStyle = '#FFAD66';
  bkCtx.font = '700 20px "Outfit", sans-serif';
  bkCtx.fillText('SSPIRE CHECK-IN  ·  15 PCs  ·  5 CONSOLES', 30, 44);
  for (let row = 0; row < 4; row++) {
    bkCtx.fillStyle = row % 2 === 0 ? '#182234' : '#141d2c';
    bkCtx.fillRect(16, 76 + row * 40, 480, 32);
    bkCtx.fillStyle = row === 1 ? '#FFAD66' : '#39D7E8';
    bkCtx.fillRect(24, 84 + row * 40, 14, 16);
    bkCtx.fillStyle = '#E2E8F0';
    bkCtx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    bkCtx.fillText(`STATION GROUP 0${row + 1}   —   READY`, 52, 98 + row * 40);
  }
  const bookingScreen = track(finalizeColorTexture(bkCanvas, maxAnisotropy, 1, 1));
  bookingScreen.wrapS = THREE.ClampToEdgeWrapping;
  bookingScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 15. PS5 4K TV Screen (Cool Cyan / Ice Blue aesthetic)
  const [psCanvas, psCtx] = makeCanvas(512, 288);
  const psGrad = psCanvas.getContext('2d')!.createLinearGradient(0, 0, 512, 288);
  psGrad.addColorStop(0, '#071b36');
  psGrad.addColorStop(1, '#0b3c5d');
  psCtx.fillStyle = psGrad;
  psCtx.fillRect(0, 0, 512, 288);
  psCtx.strokeStyle = '#39D7E8';
  psCtx.lineWidth = 4;
  psCtx.strokeRect(20, 20, 472, 248);
  psCtx.fillStyle = '#F8FAFC';
  psCtx.font = '700 44px "Outfit", sans-serif';
  psCtx.fillText('PLAYSTATION 5', 44, 118);
  psCtx.fillStyle = '#39D7E8';
  psCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  psCtx.fillText('4K 120HZ  ·  DUALSENSE POD', 46, 165);
  const ps5Screen = track(finalizeColorTexture(psCanvas, maxAnisotropy, 1, 1));
  ps5Screen.wrapS = THREE.ClampToEdgeWrapping;
  ps5Screen.wrapT = THREE.ClampToEdgeWrapping;

  // 16. Xbox 4K TV Screen (Deep Emerald / Warm Amber contrast)
  const [xbCanvas, xbCtx] = makeCanvas(512, 288);
  const xbGrad = xbCtx.createLinearGradient(0, 0, 512, 288);
  xbGrad.addColorStop(0, '#0c2419');
  xbGrad.addColorStop(1, '#1a2d24');
  xbCtx.fillStyle = xbGrad;
  xbCtx.fillRect(0, 0, 512, 288);
  xbCtx.strokeStyle = '#FFAD66';
  xbCtx.lineWidth = 4;
  xbCtx.strokeRect(20, 20, 472, 248);
  xbCtx.fillStyle = '#F8FAFC';
  xbCtx.font = '700 44px "Outfit", sans-serif';
  xbCtx.fillText('XBOX SERIES X', 44, 118);
  xbCtx.fillStyle = '#FFAD66';
  xbCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  xbCtx.fillText('4K DOLBY VISION  ·  LOUNGE POD', 46, 165);
  const xboxScreen = track(finalizeColorTexture(xbCanvas, maxAnisotropy, 1, 1));
  xboxScreen.wrapS = THREE.ClampToEdgeWrapping;
  xboxScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 17. Racing Telemetry Triple Screen
  const [rcCanvas, rcCtx] = makeCanvas(512, 256);
  const rcGrad = rcCtx.createLinearGradient(0, 0, 0, 256);
  rcGrad.addColorStop(0, '#121826');
  rcGrad.addColorStop(0.55, '#1f2937');
  rcGrad.addColorStop(0.56, '#0d1117');
  rcGrad.addColorStop(1, '#171c26');
  rcCtx.fillStyle = rcGrad;
  rcCtx.fillRect(0, 0, 512, 256);
  // Perspective track lines
  rcCtx.strokeStyle = '#FFAD66';
  rcCtx.lineWidth = 5;
  rcCtx.beginPath();
  rcCtx.moveTo(220, 144);
  rcCtx.lineTo(60, 256);
  rcCtx.moveTo(292, 144);
  rcCtx.lineTo(452, 256);
  rcCtx.stroke();
  rcCtx.fillStyle = '#39D7E8';
  rcCtx.font = '700 32px "JetBrains Mono", monospace';
  rcCtx.fillText('248 KM/H   GEAR 6', 92, 66);
  const racingScreen = track(finalizeColorTexture(rcCanvas, maxAnisotropy, 1, 1));
  racingScreen.wrapS = THREE.ClampToEdgeWrapping;
  racingScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 18. VR Spectator Wall Display
  const [vsCanvas, vsCtx] = makeCanvas(512, 288);
  const vsGrad = vsCtx.createLinearGradient(0, 0, 512, 288);
  vsGrad.addColorStop(0, '#181433');
  vsGrad.addColorStop(1, '#0f283b');
  vsCtx.fillStyle = vsGrad;
  vsCtx.fillRect(0, 0, 512, 288);
  vsCtx.strokeStyle = '#A99BFF';
  vsCtx.lineWidth = 4;
  vsCtx.beginPath();
  vsCtx.arc(256, 134, 68, 0, Math.PI * 2);
  vsCtx.stroke();
  vsCtx.fillStyle = '#F4F6FA';
  vsCtx.font = '700 30px "Outfit", sans-serif';
  vsCtx.textAlign = 'center';
  vsCtx.fillText('VR STUDIO 05', 256, 244);
  const vrScreen = track(finalizeColorTexture(vsCanvas, maxAnisotropy, 1, 1));
  vrScreen.wrapS = THREE.ClampToEdgeWrapping;
  vrScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 19. Room Identification Signage
  const roomSigns: Array<[string, string, string, string]> = [
    ['01', 'MAIN PC ARENA', '10 STATIONS', '#39D7E8'],
    ['02', 'PRIVATE PC SUITE', '5 STATIONS', '#A99BFF'],
    ['03', 'CONSOLE LOUNGE', '3 PS5 · 2 XBOX', '#39D7E8'],
    ['04', 'RACING SIM', '2 COCKPITS', '#FFAD66'],
    ['05', 'VR EXPERIENCE', 'FREE-ROAM STUDIO', '#A99BFF'],
    ['FIT', 'SSPIRE FIT', 'MINI GYM STUDIO', '#39D7E8'],
  ];

  // 20. Rubber Gym Flooring (dark vulcanized EPDM with cyan/orange fleck)
  const [gfCanvas, gfCtx] = makeCanvas(512, 512);
  gfCtx.fillStyle = '#141922';
  gfCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const gx = (i * 173 + 29) % 512;
    const gy = (i * 251 + 61) % 512;
    gfCtx.fillStyle =
      i % 15 === 0
        ? 'rgba(57, 215, 232, 0.42)'
        : i % 19 === 0
          ? 'rgba(255, 173, 102, 0.35)'
          : 'rgba(148, 163, 184, 0.22)';
    gfCtx.fillRect(gx, gy, 3, 3);
  }
  gfCtx.strokeStyle = 'rgba(10, 14, 22, 0.6)';
  gfCtx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 128) {
    gfCtx.beginPath();
    gfCtx.moveTo(p, 0);
    gfCtx.lineTo(p, 512);
    gfCtx.stroke();
    gfCtx.beginPath();
    gfCtx.moveTo(0, p);
    gfCtx.lineTo(512, p);
    gfCtx.stroke();
  }
  const gymFloorColor = track(finalizeColorTexture(gfCanvas, maxAnisotropy, 3, 2));

  // 21. SSPIRE Fit Branded Wall Sign
  const [fitCanvas, fitCtx] = makeCanvas(768, 192);
  fitCtx.fillStyle = '#131924';
  fitCtx.fillRect(0, 0, 768, 192);
  fitCtx.strokeStyle = 'rgba(57, 215, 232, 0.55)';
  fitCtx.lineWidth = 4;
  fitCtx.strokeRect(12, 12, 744, 168);
  fitCtx.fillStyle = '#F4F6FA';
  fitCtx.font = '700 74px "Outfit", system-ui, sans-serif';
  fitCtx.textAlign = 'center';
  fitCtx.textBaseline = 'middle';
  fitCtx.fillText('SSPIRE FIT', 384, 82);
  fitCtx.fillStyle = '#39D7E8';
  fitCtx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  fitCtx.fillText('CONDITIONING  ·  RECOVERY STUDIO', 384, 144);
  const sspireFitSign = track(finalizeColorTexture(fitCanvas, maxAnisotropy, 1, 1));
  sspireFitSign.wrapS = THREE.ClampToEdgeWrapping;
  sspireFitSign.wrapT = THREE.ClampToEdgeWrapping;

  const roomSignTextures: Record<string, THREE.CanvasTexture> = {};
  for (const [num, title, sub, accent] of roomSigns) {
    const [c, cx] = makeCanvas(512, 160);
    cx.fillStyle = '#141a25';
    cx.fillRect(0, 0, 512, 160);
    cx.fillStyle = accent;
    cx.fillRect(0, 0, 12, 160);
    cx.fillStyle = accent;
    cx.font = '700 54px "Outfit", sans-serif';
    cx.fillText(num, 32, 82);
    cx.fillStyle = '#F4F6FA';
    cx.font = '700 30px "Outfit", sans-serif';
    cx.fillText(title, 120, 68);
    cx.fillStyle = '#9AA5B8';
    cx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    cx.fillText(sub, 120, 108);
    const tex = track(finalizeColorTexture(c, maxAnisotropy, 1, 1));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    roomSignTextures[num] = tex;
  }

  return {
    porcelainColor,
    porcelainBump,
    gamingCarpetColor,
    gamingCarpetBump,
    terrazzoColor,
    racingFloorColor,
    vrPadColor,
    walnutColor,
    acousticHexBump,
    sspireWallSign,
    sspireExteriorSign,
    sspireEatsSign,
    menuBoardScreen,
    loungeBroadcastScreen,
    pcScreenWallpaper,
    bookingScreen,
    ps5Screen,
    xboxScreen,
    racingScreen,
    vrScreen,
    gymFloorColor,
    sspireFitSign,
    roomSignTextures,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
