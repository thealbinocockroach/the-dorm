import * as THREE from 'three';

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Hand-drawn vector glyph helper (0-1 normalized coords per glyph) for genuine pencil/marker handwriting
type StrokeSegment = [number, number][];
const VECTOR_GLYPHS: Record<string, { w: number; s: StrokeSegment[] }> = {
  A: { w: 0.72, s: [[[0.06, 1], [0.36, 0.02], [0.66, 1]], [[0.18, 0.65], [0.54, 0.65]]] },
  B: { w: 0.66, s: [[[0.1, 0], [0.1, 1]], [[0.1, 0.02], [0.5, 0.04], [0.58, 0.24], [0.48, 0.46], [0.1, 0.48], [0.54, 0.5], [0.62, 0.76], [0.5, 0.98], [0.1, 0.99]]] },
  C: { w: 0.66, s: [[[0.6, 0.16], [0.44, 0.03], [0.22, 0.08], [0.08, 0.34], [0.08, 0.68], [0.22, 0.94], [0.46, 0.98], [0.62, 0.84]]] },
  D: { w: 0.68, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.1, 0.03], [0.48, 0.08], [0.62, 0.36], [0.62, 0.66], [0.46, 0.94], [0.1, 0.98]]] },
  E: { w: 0.62, s: [[[0.56, 0.04], [0.12, 0.04], [0.1, 0.96], [0.58, 0.96]], [[0.11, 0.48], [0.48, 0.48]]] },
  F: { w: 0.58, s: [[[0.54, 0.04], [0.12, 0.04], [0.1, 0.98]], [[0.11, 0.48], [0.46, 0.48]]] },
  G: { w: 0.7, s: [[[0.6, 0.16], [0.42, 0.03], [0.2, 0.1], [0.08, 0.42], [0.1, 0.76], [0.28, 0.96], [0.56, 0.92], [0.62, 0.56], [0.38, 0.56]]] },
  H: { w: 0.66, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.56, 0.02], [0.56, 0.98]], [[0.1, 0.5], [0.56, 0.5]]] },
  I: { w: 0.36, s: [[[0.18, 0.04], [0.18, 0.96]], [[0.06, 0.04], [0.3, 0.04]], [[0.06, 0.96], [0.3, 0.96]]] },
  J: { w: 0.56, s: [[[0.44, 0.04], [0.44, 0.72], [0.34, 0.96], [0.14, 0.96], [0.06, 0.78]]] },
  K: { w: 0.64, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.56, 0.04], [0.11, 0.52], [0.58, 0.98]]] },
  L: { w: 0.56, s: [[[0.12, 0.02], [0.1, 0.96], [0.52, 0.96]]] },
  M: { w: 0.82, s: [[[0.08, 0.98], [0.12, 0.04], [0.41, 0.6], [0.7, 0.04], [0.74, 0.98]]] },
  N: { w: 0.68, s: [[[0.1, 0.98], [0.1, 0.04], [0.56, 0.96], [0.56, 0.02]]] },
  O: { w: 0.7, s: [[[0.35, 0.03], [0.12, 0.18], [0.07, 0.52], [0.14, 0.86], [0.36, 0.98], [0.58, 0.84], [0.64, 0.48], [0.56, 0.14], [0.35, 0.03]]] },
  P: { w: 0.62, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.1, 0.04], [0.48, 0.06], [0.58, 0.26], [0.48, 0.48], [0.1, 0.5]]] },
  R: { w: 0.66, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.1, 0.04], [0.48, 0.06], [0.56, 0.26], [0.46, 0.48], [0.1, 0.5]], [[0.26, 0.5], [0.58, 0.98]]] },
  S: { w: 0.6, s: [[[0.52, 0.14], [0.38, 0.03], [0.16, 0.08], [0.1, 0.28], [0.22, 0.45], [0.48, 0.56], [0.54, 0.78], [0.4, 0.96], [0.16, 0.94], [0.08, 0.82]]] },
  T: { w: 0.62, s: [[[0.04, 0.04], [0.58, 0.04]], [[0.31, 0.04], [0.3, 0.98]]] },
  U: { w: 0.66, s: [[[0.1, 0.04], [0.1, 0.74], [0.24, 0.96], [0.46, 0.96], [0.58, 0.74], [0.58, 0.04]]] },
  V: { w: 0.66, s: [[[0.08, 0.04], [0.33, 0.96], [0.58, 0.04]]] },
  W: { w: 0.88, s: [[[0.06, 0.04], [0.24, 0.96], [0.44, 0.34], [0.64, 0.96], [0.82, 0.04]]] },
  X: { w: 0.64, s: [[[0.08, 0.04], [0.56, 0.96]], [[0.56, 0.04], [0.08, 0.96]]] },
  Y: { w: 0.62, s: [[[0.08, 0.04], [0.31, 0.5], [0.54, 0.04]], [[0.31, 0.5], [0.3, 0.98]]] },
  a: { w: 0.54, s: [[[0.44, 0.46], [0.26, 0.42], [0.1, 0.56], [0.1, 0.84], [0.24, 0.96], [0.42, 0.84], [0.44, 0.46], [0.46, 0.96]]] },
  b: { w: 0.54, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.1, 0.52], [0.3, 0.42], [0.46, 0.58], [0.44, 0.86], [0.28, 0.98], [0.1, 0.9]]] },
  c: { w: 0.48, s: [[[0.42, 0.52], [0.28, 0.42], [0.12, 0.52], [0.08, 0.78], [0.22, 0.96], [0.42, 0.9]]] },
  d: { w: 0.54, s: [[[0.44, 0.02], [0.44, 0.98]], [[0.44, 0.54], [0.24, 0.42], [0.1, 0.56], [0.1, 0.84], [0.26, 0.96], [0.44, 0.84]]] },
  e: { w: 0.52, s: [[[0.1, 0.68], [0.44, 0.64], [0.42, 0.46], [0.26, 0.42], [0.1, 0.58], [0.12, 0.86], [0.28, 0.98], [0.44, 0.88]]] },
  f: { w: 0.42, s: [[[0.38, 0.1], [0.26, 0.02], [0.18, 0.14], [0.18, 0.98]], [[0.06, 0.44], [0.34, 0.44]]] },
  g: { w: 0.54, s: [[[0.44, 0.48], [0.26, 0.42], [0.1, 0.56], [0.12, 0.84], [0.28, 0.92], [0.44, 0.76], [0.44, 0.48], [0.44, 1.12], [0.3, 1.28], [0.12, 1.2]]] },
  h: { w: 0.54, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.1, 0.58], [0.26, 0.42], [0.42, 0.5], [0.44, 0.98]]] },
  i: { w: 0.28, s: [[[0.14, 0.44], [0.14, 0.98]], [[0.13, 0.18], [0.16, 0.24]]] },
  j: { w: 0.34, s: [[[0.22, 0.44], [0.22, 1.1], [0.12, 1.26], [0.02, 1.18]], [[0.21, 0.18], [0.24, 0.24]]] },
  k: { w: 0.5, s: [[[0.1, 0.02], [0.1, 0.98]], [[0.42, 0.44], [0.11, 0.7], [0.44, 0.98]]] },
  l: { w: 0.26, s: [[[0.13, 0.02], [0.13, 0.98]]] },
  m: { w: 0.78, s: [[[0.08, 0.44], [0.08, 0.98]], [[0.08, 0.56], [0.24, 0.42], [0.4, 0.54], [0.4, 0.98]], [[0.4, 0.56], [0.56, 0.42], [0.7, 0.54], [0.7, 0.98]]] },
  n: { w: 0.54, s: [[[0.1, 0.44], [0.1, 0.98]], [[0.1, 0.58], [0.26, 0.42], [0.42, 0.52], [0.44, 0.98]]] },
  o: { w: 0.54, s: [[[0.27, 0.42], [0.1, 0.54], [0.08, 0.82], [0.24, 0.98], [0.42, 0.84], [0.44, 0.56], [0.27, 0.42]]] },
  p: { w: 0.54, s: [[[0.1, 0.42], [0.1, 1.28]], [[0.1, 0.52], [0.28, 0.42], [0.44, 0.58], [0.44, 0.84], [0.28, 0.98], [0.1, 0.88]]] },
  r: { w: 0.4, s: [[[0.1, 0.44], [0.1, 0.98]], [[0.1, 0.62], [0.22, 0.44], [0.36, 0.48]]] },
  s: { w: 0.46, s: [[[0.38, 0.48], [0.24, 0.42], [0.1, 0.52], [0.18, 0.68], [0.38, 0.76], [0.36, 0.94], [0.18, 0.98], [0.08, 0.9]]] },
  t: { w: 0.38, s: [[[0.18, 0.14], [0.18, 0.88], [0.3, 0.96]], [[0.06, 0.44], [0.32, 0.44]]] },
  u: { w: 0.54, s: [[[0.1, 0.44], [0.1, 0.84], [0.24, 0.98], [0.42, 0.84], [0.44, 0.44], [0.46, 0.98]]] },
  v: { w: 0.5, s: [[[0.08, 0.44], [0.25, 0.96], [0.42, 0.44]]] },
  w: { w: 0.74, s: [[[0.06, 0.44], [0.2, 0.96], [0.37, 0.54], [0.54, 0.96], [0.68, 0.44]]] },
  x: { w: 0.48, s: [[[0.08, 0.44], [0.4, 0.96]], [[0.4, 0.44], [0.08, 0.96]]] },
  y: { w: 0.52, s: [[[0.08, 0.44], [0.26, 0.94]], [[0.44, 0.44], [0.24, 1.08], [0.12, 1.26]]] },
  '0': { w: 0.6, s: [[[0.3, 0.04], [0.1, 0.22], [0.08, 0.74], [0.26, 0.96], [0.48, 0.8], [0.5, 0.24], [0.3, 0.04]]] },
  '1': { w: 0.4, s: [[[0.12, 0.2], [0.24, 0.04], [0.24, 0.98]]] },
  '2': { w: 0.58, s: [[[0.1, 0.24], [0.24, 0.04], [0.46, 0.08], [0.5, 0.3], [0.1, 0.96], [0.52, 0.96]]] },
  '3': { w: 0.58, s: [[[0.1, 0.14], [0.32, 0.04], [0.48, 0.22], [0.32, 0.46], [0.2, 0.48], [0.48, 0.6], [0.48, 0.88], [0.28, 0.98], [0.08, 0.88]]] },
  '4': { w: 0.6, s: [[[0.44, 0.98], [0.44, 0.06], [0.08, 0.64], [0.54, 0.64]]] },
  '5': { w: 0.58, s: [[[0.48, 0.06], [0.14, 0.06], [0.12, 0.44], [0.38, 0.42], [0.5, 0.66], [0.4, 0.94], [0.14, 0.94]]] },
  '9': { w: 0.58, s: [[[0.48, 0.26], [0.32, 0.06], [0.12, 0.18], [0.14, 0.46], [0.36, 0.5], [0.48, 0.3], [0.46, 0.78], [0.28, 0.98], [0.12, 0.9]]] },
  '!': { w: 0.24, s: [[[0.12, 0.04], [0.11, 0.72]], [[0.1, 0.9], [0.13, 0.96]]] },
  '.': { w: 0.22, s: [[[0.09, 0.88], [0.13, 0.95]]] },
  '_': { w: 0.46, s: [[[0.04, 0.98], [0.42, 0.98]]] },
  '*': { w: 0.46, s: [[[0.23, 0.24], [0.23, 0.68]], [[0.06, 0.4], [0.4, 0.52]], [[0.4, 0.4], [0.06, 0.52]]] },
  '\'': { w: 0.2, s: [[[0.1, 0.04], [0.08, 0.28]]] },
  '©': { w: 0.66, s: [[[0.33, 0.14], [0.12, 0.28], [0.08, 0.58], [0.2, 0.84], [0.44, 0.86], [0.56, 0.64], [0.54, 0.32], [0.33, 0.14]], [[0.4, 0.38], [0.28, 0.36], [0.22, 0.52], [0.28, 0.66], [0.4, 0.64]]] },
  ' ': { w: 0.34, s: [] },
};

function drawHandText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  lineWidth = 1.6,
  slant = -0.06,
  jitterSeed = 17
) {
  const rand = seededRand(jitterSeed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let cursor = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const g = VECTOR_GLYPHS[ch] ?? VECTOR_GLYPHS[ch.toUpperCase()];
    if (!g) {
      cursor += size * 0.36;
      continue;
    }
    const yOff = (rand() - 0.5) * size * 0.06;
    const scaleJitter = 0.95 + rand() * 0.1;
    const h = size * scaleJitter;
    for (const seg of g.s) {
      if (seg.length < 2) continue;
      ctx.beginPath();
      seg.forEach(([px, py], idx) => {
        const vx = cursor + px * size + (1 - py) * size * slant + (rand() - 0.5) * size * 0.025;
        const vy = y - h + py * h + yOff + (rand() - 0.5) * size * 0.025;
        if (idx === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.stroke();
    }
    cursor += g.w * size * (0.94 + rand() * 0.08);
  }
  ctx.restore();
}

function drawStrokePaths(
  ctx: CanvasRenderingContext2D,
  paths: StrokeSegment[],
  ox: number,
  oy: number,
  scaleX: number,
  scaleY: number
) {
  for (const seg of paths) {
    if (seg.length < 2) continue;
    ctx.beginPath();
    seg.forEach(([px, py], idx) => {
      const vx = ox + px * scaleX;
      const vy = oy + py * scaleY;
      if (idx === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.stroke();
  }
}

export interface RoomTextureSet {
  plasterBase: THREE.CanvasTexture;
  rightWallGraffiti: THREE.CanvasTexture;
  leftBoomDecal: THREE.CanvasTexture;
  switchWallDecal: THREE.CanvasTexture;
  pilasterWallDecal: THREE.CanvasTexture;
  exteriorStucco: THREE.CanvasTexture;
  exteriorTwoTonePlain: THREE.CanvasTexture;
  exteriorWindowCornerWall: THREE.CanvasTexture;
  exteriorDoorLeftLoopDecal: THREE.CanvasTexture;
  exteriorCorridorTextWall: THREE.CanvasTexture;
  exteriorDoorDecal: THREE.CanvasTexture;
  interiorDoorDecal: THREE.CanvasTexture;
  transom54Decal: THREE.CanvasTexture;
  frontWallDecal: THREE.CanvasTexture;
  lockerUpperDecal: THREE.CanvasTexture;
  lockerLowerDecal: THREE.CanvasTexture;
  concreteFloor: THREE.CanvasTexture;
  ceilingPanels: THREE.CanvasTexture;
  ethioFoamMattress: THREE.CanvasTexture;
  pinkFloralSheet: THREE.CanvasTexture;
  turquoiseBlanket: THREE.CanvasTexture;
  yellowOchreDamask: THREE.CanvasTexture;
  woodDesk: THREE.CanvasTexture;
  woodDeskStained: THREE.CanvasTexture;
  laptopStickers: THREE.CanvasTexture;
  bookCover: THREE.CanvasTexture;
  tealMetal: THREE.CanvasTexture;
  darkSteel: THREE.CanvasTexture;
  frostedGlass: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  fabricCreaseBump: THREE.CanvasTexture;
  backpackCanvas: THREE.CanvasTexture;
  all: THREE.Texture[];
}

export function createRoomTextures(maxAnisotropy: number): RoomTextureSet {
  const all: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Warm peach plaster wall texture
  const plasterBase = (() => {
    const { canvas, ctx } = createCanvas(512, 512);
    const rand = seededRand(101);
    ctx.fillStyle = '#dcbba0';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 16 + rand() * 48;
      const tone = rand() > 0.5 ? 'rgba(244, 224, 203, 0.09)' : 'rgba(155, 118, 90, 0.075)';
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle vertical scuffing near floor
    const bottomGrad = ctx.createLinearGradient(0, 390, 0, 512);
    bottomGrad.addColorStop(0, 'rgba(90,68,52,0)');
    bottomGrad.addColorStop(1, 'rgba(90,68,52,0.16)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, 390, 512, 122);

    // Subtle fine grit specks
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(95,70,50,0.08)' : 'rgba(255,245,235,0.08)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2. Right wall (2048x1024) with authentic molding groove & traced sketches in exact positions
  //    Room coords: u=0 is -Z (Back wall -2.94m), u=1 is +Z (Front wall +2.94m)
  //    Bunk #2: x=[63..738], Locker #1: x=[780..1086], Desk #1: x=[1108..1498], Bunk #1: x=[1872..2000]
  const rightWallGraffiti = (() => {
    const { canvas, ctx } = createCanvas(2048, 1024);
    const rand = seededRand(202);
    ctx.fillStyle = '#dfbfa4';
    ctx.fillRect(0, 0, 2048, 1024);

    for (let i = 0; i < 1100; i++) {
      const x = rand() * 2048;
      const y = rand() * 1024;
      const r = 24 + rand() * 80;
      const tone = rand() > 0.5 ? 'rgba(245, 228, 212, 0.1)' : 'rgba(160, 122, 92, 0.07)';
      const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizontal plaster molding groove near top + vertical seam directly right of Locker #1 (16883, 16920)
    ctx.strokeStyle = 'rgba(130, 95, 68, 0.36)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 212);
    ctx.lineTo(2048, 212);
    ctx.moveTo(1096, 212);
    ctx.lineTo(1096, 1024);
    ctx.stroke();

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pencilStroke = (lw: number, alpha = 0.62) => {
      ctx.strokeStyle = `rgba(62, 58, 55, ${alpha})`;
      ctx.lineWidth = lw;
    };

    // 0) Above Bunk #2 (-Z corner, traced from 16883): faint 7-leaf star & "Ame b" & "30 ..."
    pencilStroke(1.7, 0.34);
    const starX = 212;
    const starY = 252;
    for (let i = 0; i < 7; i++) {
      const ang = -Math.PI / 2 + (i - 3) * 0.44;
      const len = 32 - Math.abs(i - 3) * 5;
      ctx.beginPath();
      ctx.moveTo(starX, starY + 12);
      ctx.lineTo(starX + Math.sin(ang) * len, starY - Math.cos(ang) * len);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(302, 412);
    ctx.rotate(-0.46);
    drawHandText(ctx, 'Ame b', 0, 0, 20, 'rgba(62, 58, 55, 0.38)', 1.5, -0.08, 31);
    ctx.restore();
    drawHandText(ctx, '30 ...', 506, 476, 17, 'rgba(62, 58, 55, 0.32)', 1.3, -0.04, 32);

    // A) Leftmost above Desk #1 directly beside Locker #1 (16920, photo_5):
    //    Large 3-Flame Crown Face (x = 1170, y = 325..620)
    const fx = 1172;
    pencilStroke(2.5, 0.62);
    ctx.beginPath();
    ctx.moveTo(fx - 34, 330);
    ctx.bezierCurveTo(fx - 46, 404, fx - 70, 494, fx - 56, 562);
    ctx.bezierCurveTo(fx - 40, 616, fx + 46, 620, fx + 68, 558);
    ctx.bezierCurveTo(fx + 86, 504, fx + 74, 424, fx + 50, 366);
    ctx.lineTo(fx + 26, 458);
    ctx.lineTo(fx + 10, 384);
    ctx.lineTo(fx - 8, 458);
    ctx.lineTo(fx - 34, 330);
    ctx.stroke();

    ctx.fillStyle = 'rgba(62, 58, 55, 0.58)';
    ctx.beginPath();
    ctx.arc(fx - 34, 329, 3.6, 0, Math.PI * 2);
    ctx.fill();

    for (const [ex, ey] of [
      [fx - 20, 500],
      [fx + 34, 498],
    ]) {
      pencilStroke(2.2, 0.6);
      ctx.beginPath();
      ctx.ellipse(ex, ey, 14, 6.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex - 13, ey);
      ctx.lineTo(ex + 13, ey);
      ctx.stroke();
    }

    pencilStroke(2.3, 0.62);
    ctx.beginPath();
    ctx.moveTo(fx - 26, 528);
    ctx.bezierCurveTo(fx - 8, 560, fx + 28, 560, fx + 48, 526);
    ctx.stroke();

    // Long tongue sticking down-left
    ctx.beginPath();
    ctx.moveTo(fx - 22, 538);
    ctx.bezierCurveTo(fx - 38, 568, fx - 68, 598, fx - 78, 616);
    ctx.bezierCurveTo(fx - 86, 632, fx - 56, 646, fx - 32, 622);
    ctx.bezierCurveTo(fx - 14, 604, fx + 4, 570, fx + 18, 548);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fx - 30, 584);
    ctx.lineTo(fx - 48, 602);
    ctx.stroke();

    // C) Detailed spiky-haired bearded portrait + hand-drawn "Abusha" below flame face (16920, photo_4)
    const px = 1166;
    pencilStroke(1.8, 0.68);
    ctx.fillStyle = 'rgba(54, 50, 48, 0.62)';
    ctx.beginPath();
    ctx.moveTo(px - 15, 672);
    for (let s = 0; s <= 12; s++) {
      const hx = px - 16 + s * 2.8;
      const hy = 648 + (s % 2 === 0 ? -4 : 5) + Math.abs(s - 6) * 0.4;
      ctx.lineTo(hx, hy);
    }
    ctx.lineTo(px + 16, 672);
    ctx.quadraticCurveTo(px, 667, px - 15, 672);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    pencilStroke(1.6, 0.66);
    ctx.beginPath();
    ctx.moveTo(px - 14, 672);
    ctx.bezierCurveTo(px - 16, 692, px - 8, 701, px, 701);
    ctx.bezierCurveTo(px + 8, 701, px + 16, 692, px + 14, 672);
    ctx.stroke();
    pencilStroke(2.8, 0.62);
    ctx.beginPath();
    ctx.arc(px, 683, 13, 0.25, Math.PI - 0.25);
    ctx.stroke();
    pencilStroke(1.4, 0.72);
    ctx.beginPath();
    ctx.moveTo(px - 9, 676);
    ctx.lineTo(px - 4, 675);
    ctx.moveTo(px + 4, 675);
    ctx.lineTo(px + 9, 676);
    ctx.moveTo(px, 678);
    ctx.lineTo(px, 684);
    ctx.moveTo(px - 4, 688);
    ctx.lineTo(px + 4, 688);
    ctx.stroke();

    drawHandText(ctx, 'Abusha', px - 22, 728, 16, 'rgba(62, 58, 55, 0.54)', 1.7, -0.05, 44);

    // B) Upper row above Desk #1 (traced from 16920 & 16835):
    //    Left-to-right: "እያወከኝ" -> faint shield "10" -> seated figure -> "fm" -> "አሳካፊ"
    pencilStroke(1.7, 0.56);
    // "እያወከኝ" (vector traced Ethiopic strokes)
    drawStrokePaths(
      ctx,
      [
        // እ
        [[0, 14], [0, 4], [8, 4], [8, 14], [16, 14], [16, 4]],
        [[4, 14], [4, 20]],
        // ያ
        [[24, 10], [24, 2], [32, 2], [32, 16], [24, 16], [24, 10]],
        // ወ
        [[42, 4], [42, 16], [52, 16], [52, 4], [42, 4]],
        [[47, 4], [47, 16]],
        // ከ
        [[60, 4], [60, 16]],
        [[60, 10], [68, 4], [68, 16]],
        // ኝ
        [[76, 4], [86, 4], [81, 4], [81, 16]],
        [[74, 2], [88, 2]],
      ],
      1174,
      268,
      1.05,
      1.05
    );

    // Faint oval shield with "10" (16920 upper-left)
    pencilStroke(1.3, 0.28);
    ctx.beginPath();
    ctx.moveTo(1272, 250);
    ctx.bezierCurveTo(1268, 224, 1296, 216, 1308, 240);
    ctx.bezierCurveTo(1316, 260, 1290, 276, 1272, 250);
    ctx.stroke();
    drawHandText(ctx, '10', 1280, 252, 12, 'rgba(66, 62, 58, 0.3)', 1.2, -0.04, 49);

    // Seated female figure line drawing (16920 & 16835)
    pencilStroke(1.6, 0.54);
    ctx.beginPath();
    // Head + hair
    ctx.ellipse(1352, 244, 7, 9, 0, 0, Math.PI * 2);
    ctx.moveTo(1344, 252);
    ctx.bezierCurveTo(1338, 236, 1364, 232, 1360, 254);
    // Torso & arms spread
    ctx.moveTo(1352, 253);
    ctx.lineTo(1342, 282);
    ctx.lineTo(1362, 282);
    ctx.closePath();
    ctx.moveTo(1346, 258);
    ctx.lineTo(1328, 276);
    ctx.moveTo(1358, 258);
    ctx.lineTo(1378, 276);
    // Bent spread legs
    ctx.moveTo(1344, 282);
    ctx.lineTo(1322, 304);
    ctx.lineTo(1334, 306);
    ctx.moveTo(1360, 282);
    ctx.lineTo(1382, 304);
    ctx.lineTo(1370, 306);
    ctx.stroke();

    // "fm" / Ethiopic "ቸ ጠ" mark right of figure (16920 & 16835)
    pencilStroke(1.6, 0.48);
    drawStrokePaths(
      ctx,
      [
        [[0, 2], [12, 2]],
        [[6, 2], [6, 22]],
        [[0, 12], [12, 12]],
        [[20, 22], [20, 8], [26, 8], [26, 22]],
        [[26, 8], [32, 8], [32, 22]],
      ],
      1400,
      244,
      1.05,
      1.05
    );

    // Faint "አሳካፊ" to lower-right of "fm" (16920)
    pencilStroke(1.3, 0.34);
    drawStrokePaths(
      ctx,
      [
        [[0, 14], [4, 2], [8, 14], [2, 10], [7, 10]],
        [[14, 14], [14, 4], [22, 4], [22, 14]],
        [[28, 2], [28, 14]],
        [[28, 8], [36, 3], [36, 14]],
        [[42, 2], [50, 2], [46, 2], [46, 14]],
      ],
      1438,
      284,
      1.0,
      1.0
    );

    // D) Center above Desk #1 (16920, photo_7): Ghost head + winged "Valar Morgulis" + "Childlike Things"
    const gx = 1384;
    const gy = 436;
    pencilStroke(2.0, 0.54);
    ctx.beginPath();
    ctx.moveTo(gx - 20, gy + 16);
    ctx.bezierCurveTo(gx - 26, gy - 28, gx + 16, gy - 42, gx + 28, gy - 10);
    ctx.bezierCurveTo(gx + 36, gy + 8, gx + 48, gy + 12, gx + 38, gy + 24);
    ctx.bezierCurveTo(gx + 28, gy + 32, gx + 22, gy + 48, gx, gy + 48);
    ctx.bezierCurveTo(gx - 16, gy + 48, gx - 18, gy + 30, gx - 20, gy + 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(gx - 6, gy, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.ellipse(gx + 10, gy - 6, 4.5, 5.5, 0, 0, Math.PI * 2);
    ctx.moveTo(gx + 2, gy);
    ctx.lineTo(gx + 2, gy + 12);
    ctx.moveTo(gx - 2, gy + 6);
    ctx.lineTo(gx + 7, gy + 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(182, 48, 46, 0.78)';
    ctx.beginPath();
    ctx.ellipse(gx + 6, gy + 20, 10, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(gx + 4, gy + 32);
    ctx.quadraticCurveTo(gx + 10, gy + 28, gx + 16, gy + 33);
    ctx.stroke();

    // Winged/Comet Blue Banner "Valar Morgulis" — hand-traced vector lettering (photo_7)
    ctx.save();
    ctx.translate(1402, 514);
    ctx.rotate(-0.34);
    ctx.strokeStyle = 'rgba(20, 108, 146, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-42, -8);
    ctx.lineTo(-28, -4);
    ctx.lineTo(-38, 4);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-34, 18);
    ctx.bezierCurveTo(4, 16, 30, 8, 44, 2);
    ctx.bezierCurveTo(54, -4, 52, -20, 34, -22);
    ctx.bezierCurveTo(12, -24, -14, -14, -42, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 10);
    ctx.bezierCurveTo(6, 24, -10, 36, -24, 44);
    ctx.bezierCurveTo(-4, 34, 16, 22, 24, 8);
    ctx.stroke();
    drawHandText(ctx, 'Valar', -20, 2, 16, 'rgba(18, 86, 122, 0.92)', 2.1, -0.12, 71);
    drawHandText(ctx, 'Morgulis', -1, 14, 10.5, 'rgba(18, 86, 122, 0.92)', 1.7, -0.1, 72);
    ctx.restore();

    // Faint pencil "Childlike Things" (photo_7, 16920)
    drawHandText(ctx, 'Childlike', 1304, 554, 18, 'rgba(76, 70, 66, 0.44)', 1.4, -0.05, 73);
    drawHandText(ctx, 'Things', 1306, 576, 18, 'rgba(76, 70, 66, 0.44)', 1.4, -0.05, 74);

    // E) Right-of-center above Desk #1 (16920, 16835, photo_6):
    //    Round spectacles doodle + faint cross/script + green "Amigas" + "was" + 3 Amharic lines
    pencilStroke(1.5, 0.34);
    ctx.beginPath();
    ctx.ellipse(1504, 386, 18, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(1552, 384, 18, 22, 0, 0, Math.PI * 2);
    ctx.moveTo(1522, 384);
    ctx.lineTo(1534, 384);
    ctx.moveTo(1570, 382);
    ctx.lineTo(1580, 382);
    ctx.stroke();

    // Faint curved loop doodle to the right of spectacles (16920)
    pencilStroke(1.5, 0.28);
    ctx.beginPath();
    ctx.moveTo(1612, 376);
    ctx.bezierCurveTo(1618, 398, 1632, 398, 1636, 378);
    ctx.moveTo(1636, 370);
    ctx.lineTo(1636, 412);
    ctx.moveTo(1658, 368);
    ctx.lineTo(1658, 414);
    ctx.moveTo(1646, 392);
    ctx.lineTo(1672, 392);
    ctx.stroke();

    // Green marker cursive "Amigas" + tiny "was" (16920, photo_6)
    ctx.save();
    ctx.translate(1520, 488);
    ctx.rotate(-0.88);
    ctx.strokeStyle = 'rgba(12, 128, 78, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(14, -24);
    ctx.lineTo(24, 0);
    ctx.moveTo(3, -8);
    ctx.lineTo(22, -10);
    ctx.moveTo(24, -2);
    ctx.bezierCurveTo(28, -14, 33, -12, 34, -2);
    ctx.bezierCurveTo(37, -14, 42, -12, 43, -2);
    ctx.lineTo(48, -11);
    ctx.lineTo(50, -2);
    ctx.bezierCurveTo(54, -14, 62, -12, 62, -2);
    ctx.bezierCurveTo(64, 10, 56, 14, 52, 6);
    ctx.bezierCurveTo(60, -2, 68, -12, 74, -4);
    ctx.bezierCurveTo(78, -12, 86, -10, 82, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(12, 128, 78, 0.9)';
    ctx.beginPath();
    ctx.arc(47, -17, 2.2, 0, Math.PI * 2);
    ctx.fill();
    drawHandText(ctx, 'was', 44, 14, 9.5, 'rgba(12, 128, 78, 0.9)', 1.5, -0.05, 81);
    ctx.restore();

    // Blue pen bird/swallow upper-left of Desk #1 near molding (photo_5)
    ctx.strokeStyle = 'rgba(40, 74, 116, 0.72)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(1262, 266);
    ctx.bezierCurveTo(1278, 252, 1304, 246, 1314, 254);
    ctx.bezierCurveTo(1320, 260, 1310, 274, 1292, 280);
    ctx.lineTo(1268, 292);
    ctx.lineTo(1282, 276);
    ctx.lineTo(1254, 274);
    ctx.lineTo(1266, 270);
    ctx.lineTo(1252, 264);
    ctx.closePath();
    ctx.stroke();

    // Vector-traced Amharic lines in pencil below Amigas (photo_6 & 16920):
    // Line 1: "ስለ ርስታ ጀማ"
    pencilStroke(1.6, 0.56);
    drawStrokePaths(
      ctx,
      [
        // ስ
        [[0, 2], [0, 18], [6, 18], [6, 4]],
        // ለ
        [[14, 18], [14, 4], [22, 4], [22, 18]],
        // ር
        [[36, 18], [36, 4], [46, 4]],
        // ስ
        [[52, 2], [52, 18], [58, 18], [58, 4]],
        // ታ
        [[64, 4], [74, 4], [69, 4], [69, 18]],
        // ጀ
        [[86, 2], [96, 2]],
        [[91, 2], [91, 16], [85, 16], [85, 10], [96, 10]],
        // ማ
        [[102, 18], [102, 6], [108, 6], [108, 18], [108, 6], [114, 6], [114, 18]],
      ],
      1524,
      542,
      1.05,
      1.05
    );
    // Line 2: "ሩም 11 ሩቅ ነው በያ"
    drawStrokePaths(
      ctx,
      [
        [[0, 16], [0, 4], [10, 4]],
        [[0, 10], [8, 10]],
        [[16, 4], [16, 16], [24, 16], [24, 4]],
        [[24, 10], [30, 10]],
        [[36, 16], [36, 6], [42, 6], [42, 16], [42, 6], [48, 6], [48, 16]],
        [[60, 4], [60, 16]],
        [[68, 4], [68, 16]],
        [[82, 16], [82, 4], [92, 4]],
        [[98, 4], [98, 16], [106, 16], [106, 4]],
        [[118, 4], [118, 16]],
        [[118, 10], [126, 10], [126, 4]],
        [[132, 4], [132, 14], [140, 14], [140, 4]],
        [[152, 4], [152, 14], [160, 14], [160, 4]],
        [[166, 8], [166, 2], [174, 2], [174, 14], [166, 14], [166, 8]],
      ],
      1530,
      572,
      1.0,
      1.0
    );
    // Line 3: "ራስ"
    drawStrokePaths(
      ctx,
      [
        [[0, 16], [0, 4], [10, 4]],
        [[16, 2], [16, 16], [24, 16], [24, 4]],
      ],
      1526,
      604,
      1.05,
      1.05
    );

    // F) Further right toward Bunk #1 (traced from 16836): diagonal underlined "RASTA" + Amharic + "0..."
    ctx.save();
    ctx.translate(1690, 526);
    ctx.rotate(-0.34);
    drawHandText(ctx, 'RASTA', 0, 0, 26, 'rgba(54, 50, 48, 0.56)', 1.9, -0.04, 91);
    pencilStroke(1.8, 0.52);
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(104, 4);
    ctx.stroke();
    // Amharic loop next to RASTA (16836)
    drawStrokePaths(
      ctx,
      [
        [[0, 18], [0, 4], [10, 4], [10, 18]],
        [[16, 6], [16, 18], [24, 18], [24, 2], [16, 2]],
      ],
      128,
      -26,
      1.1,
      1.1
    );
    ctx.restore();
    drawHandText(ctx, '01...', 1790, 568, 16, 'rgba(62, 58, 55, 0.36)', 1.4, -0.04, 92);

    // G) Far right next to Front Bunk #1 headboard (traced from 16845): Large outlined "D I"
    pencilStroke(2.2, 0.56);
    ctx.save();
    ctx.translate(1945, 445);
    ctx.rotate(Math.PI / 2);
    drawHandText(ctx, 'D I', 0, 0, 46, 'rgba(48, 44, 42, 0.55)', 2.1, -0.02, 95);
    ctx.restore();

    ctx.restore();

    // Floor-line darkening
    const bottomGrad = ctx.createLinearGradient(0, 830, 0, 1024);
    bottomGrad.addColorStop(0, 'rgba(80,62,48,0)');
    bottomGrad.addColorStop(1, 'rgba(80,62,48,0.2)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, 830, 2048, 194);

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2b. Interior left-wall pencil writing above Desk #2: "Boom! No more tension!" (traced from photo_3)
  const leftBoomDecal = (() => {
    const { canvas, ctx } = createCanvas(512, 384);
    ctx.clearRect(0, 0, 512, 384);

    const wash = ctx.createRadialGradient(256, 190, 20, 256, 190, 205);
    wash.addColorStop(0, 'rgba(115, 92, 72, 0.14)');
    wash.addColorStop(1, 'rgba(115, 92, 72, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 384);

    ctx.save();
    ctx.translate(226, 128);
    ctx.rotate(0.52); // ~30 deg downward tilt matching photo_3
    ctx.strokeStyle = 'rgba(46, 44, 42, 0.66)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.0;

    // Hand-drawn "B o o m !"
    ctx.beginPath();
    ctx.moveTo(-88, -32);
    ctx.lineTo(-88, 12);
    ctx.moveTo(-88, -32);
    ctx.bezierCurveTo(-60, -34, -58, -12, -88, -10);
    ctx.bezierCurveTo(-56, -10, -54, 14, -88, 12);
    ctx.moveTo(-34, -4);
    ctx.ellipse(-42, -2, 10, 11, 0, 0, Math.PI * 2);
    ctx.moveTo(-6, -2);
    ctx.ellipse(-14, 0, 10, 11, 0, 0, Math.PI * 2);
    ctx.moveTo(6, -10);
    ctx.lineTo(6, 11);
    ctx.bezierCurveTo(10, -10, 18, -10, 20, 11);
    ctx.bezierCurveTo(24, -10, 32, -10, 34, 11);
    ctx.moveTo(52, -24);
    ctx.lineTo(48, 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(46, 44, 42, 0.66)';
    ctx.beginPath();
    ctx.arc(47, 13, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Hand-traced vector strokes for "No more tension!" angled slightly steeper matching photo_3
    ctx.translate(-34, 56);
    ctx.rotate(0.08);
    drawHandText(ctx, 'No more tension!', -112, 18, 28, 'rgba(46, 44, 42, 0.64)', 2.1, -0.08, 105);
    ctx.restore();

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2c. Interior Left Wall bay between Window (z=0.85, x=0) and Pilaster (z=0.34, x=512): traced from photo_2
  //     Mapped onto 0.50m x 0.75m plane centered at (-halfW + 0.004, 1.575, 0.595).
  //     Switch at (z=0.70, y=1.38) -> pixel (148, 584)
  const switchWallDecal = (() => {
    const { canvas, ctx } = createCanvas(512, 768);
    ctx.clearRect(0, 0, 512, 768);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Faint diagonal upper-left note (photo_2)
    ctx.save();
    ctx.translate(46, 212);
    ctx.rotate(-0.65);
    drawHandText(ctx, 'The only way for', 0, 0, 17, 'rgba(68, 64, 61, 0.36)', 1.35, -0.05, 111);
    drawHandText(ctx, '... is Jesus ...', 14, 24, 17, 'rgba(68, 64, 61, 0.36)', 1.35, -0.05, 112);
    drawHandText(ctx, 'I tell you the truth', 18, 48, 16, 'rgba(68, 64, 61, 0.36)', 1.3, -0.05, 113);
    ctx.restore();

    // Bespoke hand-drawn "Jabaadha!" / "Jabaadhaa!" / "Jabaadha!" matching loops & bangs in photo_2
    drawHandText(ctx, 'Jabaadha!', 192, 326, 27, 'rgba(48, 44, 42, 0.74)', 2.0, -0.06, 121);
    drawHandText(ctx, 'Jabaadhaa!', 178, 430, 31, 'rgba(48, 44, 42, 0.74)', 2.1, -0.07, 122);
    drawHandText(ctx, 'Jabaadha!', 176, 496, 28, 'rgba(48, 44, 42, 0.74)', 2.0, -0.06, 123);

    // Faint crossed horizontal Jabaadhaa on window edge above switch (photo_2)
    drawHandText(ctx, 'Jabaadhaa', 34, 510, 13, 'rgba(62, 58, 56, 0.42)', 1.2, -0.04, 124);
    ctx.strokeStyle = 'rgba(62, 58, 56, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(30, 506);
    ctx.lineTo(114, 506);
    ctx.stroke();

    // Blue paint smudge directly above square switch box at (148, 542) (photo_2)
    ctx.fillStyle = 'rgba(26, 86, 144, 0.82)';
    ctx.beginPath();
    ctx.ellipse(148, 546, 22, 16, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // "* Power Protection" beside switch with underline on P and bold X over Protection's P (photo_2)
    drawHandText(ctx, '* Power Protection', 202, 592, 23, 'rgba(46, 42, 40, 0.74)', 1.9, -0.05, 125);
    ctx.strokeStyle = 'rgba(40, 38, 38, 0.84)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    // Underline under P of Power
    ctx.moveTo(214, 599);
    ctx.lineTo(232, 599);
    // Bold X drawn over P of Protection
    ctx.moveTo(298, 570);
    ctx.lineTo(320, 600);
    ctx.moveTo(320, 570);
    ctx.lineTo(298, 600);
    ctx.stroke();

    drawHandText(ctx, '* 1', 204, 668, 25, 'rgba(46, 42, 40, 0.74)', 1.9, -0.04, 126);
    ctx.restore();

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2c-2. Interior Pilaster Decal (z in [0.00, 0.34], x = -halfW + 0.183):
  //       Left edge (+Z): "2" / "2" (photo_2 right edge). Upper-right (-Z door jamb): "...is ok / ...w will be / ...more! / No" (16921/16922)
  const pilasterWallDecal = (() => {
    const { canvas, ctx } = createCanvas(256, 576);
    ctx.clearRect(0, 0, 256, 576);

    // Stacked "2" and "2" near window corner (+Z, x=0 side) matching photo_2 top-right
    drawHandText(ctx, '2', 12, 162, 28, 'rgba(46, 42, 40, 0.72)', 2.1, -0.05, 131);
    drawHandText(ctx, '2', 14, 206, 28, 'rgba(46, 42, 40, 0.72)', 2.1, -0.05, 132);

    // Upper-right edge next to Door #54 matching 16921 & 16922 top-left
    drawHandText(ctx, '...is ok', 120, 96, 22, 'rgba(54, 50, 48, 0.56)', 1.7, -0.04, 133);
    drawHandText(ctx, '...w will be', 102, 128, 22, 'rgba(54, 50, 48, 0.56)', 1.7, -0.04, 134);
    drawHandText(ctx, '...more!', 114, 156, 22, 'rgba(54, 50, 48, 0.56)', 1.7, -0.04, 135);
    drawHandText(ctx, 'No', 142, 206, 20, 'rgba(54, 50, 48, 0.44)', 1.5, -0.06, 136);

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2d. Rough tan/beige pebble-dash exterior stucco for window facade (photo_45, photo_50, photo_15)
  const exteriorStucco = (() => {
    const { canvas, ctx } = createCanvas(512, 512);
    const rand = seededRand(240);
    ctx.fillStyle = '#bca17f';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const sz = 1.5 + rand() * 3.0;
      ctx.fillStyle =
        rand() > 0.48
          ? `rgba(232, 212, 182, ${0.18 + rand() * 0.22})`
          : `rgba(104, 82, 58, ${0.18 + rand() * 0.25})`;
      ctx.fillRect(x, y, sz, sz);
    }

    for (let i = 0; i < 45; i++) {
      const x = rand() * 512;
      const grad = ctx.createLinearGradient(x, 0, x, 512);
      grad.addColorStop(0, 'rgba(92, 74, 52, 0.08)');
      grad.addColorStop(1, 'rgba(92, 74, 52, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 6 + rand() * 14, 512);
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy, 2, 2));
  })();

  // 2e. Two-tone exterior corridor wall helper (warm peach upper, muted teal-blue lower dado)
  type TwoToneVariant = 'plain' | 'corridor' | 'windowCorner';
  const makeTwoToneWall = (variant: TwoToneVariant) => {
    const isWindowCorner = variant === 'windowCorner';
    const w = isWindowCorner ? 512 : 1024;
    const h = 512;
    const { canvas, ctx } = createCanvas(w, h);
    const rand = seededRand(variant === 'corridor' ? 265 : isWindowCorner ? 270 : 260);
    const splitY = 282; // ~1.24m height split on 2.75m wall

    // Upper cream/peach
    ctx.fillStyle = '#e5ccb2';
    ctx.fillRect(0, 0, w, splitY);

    // Lower muted teal-blue dado (photo_71, photo_22, photo_29, photo_63)
    ctx.fillStyle = '#73aab8';
    ctx.fillRect(0, splitY, w, h - splitY);

    for (let i = 0; i < (isWindowCorner ? 240 : 480); i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 16 + rand() * 48;
      ctx.fillStyle =
        y < splitY
          ? rand() > 0.5
            ? 'rgba(255, 244, 232, 0.08)'
            : 'rgba(170, 134, 104, 0.06)'
          : rand() > 0.5
            ? 'rgba(155, 212, 224, 0.09)'
            : 'rgba(58, 98, 112, 0.08)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const bot = ctx.createLinearGradient(0, 420, 0, 512);
    bot.addColorStop(0, 'rgba(42, 48, 46, 0)');
    bot.addColorStop(1, 'rgba(42, 48, 46, 0.22)');
    ctx.fillStyle = bot;
    ctx.fillRect(0, 420, w, 92);

    if (variant === 'corridor') {
      // Exact traced corridor wall writings reading L-to-R facing -X (u=0 open +Z end, u=1 closed -Z end)
      // Switch mesh sits at z=-0.22 -> u=0.277 -> x_px=284, y=1.15m -> y_px=298
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1) Blue paint splatter dots near open end left of switch (photo_22)
      ctx.fillStyle = 'rgba(28, 86, 148, 0.82)';
      for (const [bx, by] of [
        [78, 314],
        [98, 336],
        [86, 362],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint vertical pencil tick above-left of switch (photo_27)
      ctx.strokeStyle = 'rgba(65, 60, 58, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(234, 242);
      ctx.lineTo(238, 266);
      ctx.stroke();

      // 2) "Paradox" / "Paper." right of switch in thin pencil just above teal dado (photo_11, photo_27)
      drawHandText(ctx, 'Paradox', 402, 224, 22, 'rgba(52, 48, 46, 0.72)', 1.8, -0.05, 141);
      drawHandText(ctx, 'Paper.', 446, 256, 22, 'rgba(52, 48, 46, 0.72)', 1.8, -0.05, 142);

      // 3) "Playing gu......" + tall outlined "B" further right (photo_10, photo_32)
      drawHandText(ctx, 'Playing', 562, 214, 18, 'rgba(52, 48, 46, 0.7)', 1.7, -0.04, 143);
      ctx.strokeStyle = 'rgba(52, 48, 46, 0.72)';
      ctx.lineWidth = 1.8;
      // Handwritten curly 'g' + 'u' + 6 dots matching photo_10
      ctx.beginPath();
      ctx.moveTo(646, 200);
      ctx.bezierCurveTo(658, 198, 654, 208, 646, 210);
      ctx.bezierCurveTo(660, 210, 662, 226, 648, 224);
      ctx.bezierCurveTo(642, 222, 644, 212, 654, 210);
      ctx.stroke();
      drawHandText(ctx, 'u', 664, 214, 16, 'rgba(52, 48, 46, 0.7)', 1.7, -0.03, 144);
      ctx.fillStyle = 'rgba(52, 48, 46, 0.68)';
      for (let d = 0; d < 6; d++) {
        ctx.beginPath();
        ctx.arc(679 + d * 6, 211 + (d % 2), 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tall outlined pencil 'B' to the right (photo_10)
      ctx.strokeStyle = 'rgba(65, 60, 58, 0.56)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(732, 186);
      ctx.lineTo(730, 232);
      ctx.bezierCurveTo(752, 230, 756, 214, 738, 210);
      ctx.bezierCurveTo(754, 206, 754, 186, 732, 186);
      ctx.stroke();

      // 4) Reddish pencil "EX" & tiny "Boom" along teal boundary (photo_9, photo_32)
      ctx.strokeStyle = 'rgba(158, 72, 68, 0.68)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(852, 190);
      ctx.lineTo(836, 190);
      ctx.lineTo(832, 234);
      ctx.lineTo(852, 230);
      ctx.moveTo(834, 210);
      ctx.lineTo(850, 210);
      ctx.moveTo(868, 192);
      ctx.lineTo(890, 234);
      ctx.moveTo(890, 192);
      ctx.lineTo(866, 234);
      ctx.stroke();

      drawHandText(ctx, 'Boom', 836, 276, 10, 'rgba(56, 52, 50, 0.5)', 1.1, -0.05, 145);
      ctx.restore();
    } else if (isWindowCorner) {
      // Exterior Window-Corner Pillar (doorRightTrim, z in [-0.06, +0.24], photo_49, photo_63, photo_41)
      // Directly beside pebble-dash window stucco (+Z right side)
      ctx.save();
      drawHandText(ctx, '©_Torr_YT.', 48, 304, 14, 'rgba(42, 68, 76, 0.44)', 1.25, -0.05, 151);
      drawHandText(ctx, 'Paro...', 64, 326, 13, 'rgba(42, 68, 76, 0.36)', 1.15, -0.05, 152);
      // Small corner mark right at the split on the +Z stucco corner (photo_41)
      drawHandText(ctx, '11.25', 452, 280, 9, 'rgba(48, 44, 42, 0.42)', 1.0, 0, 153);
      ctx.restore();
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  };

  const exteriorTwoTonePlain = makeTwoToneWall('plain');
  const exteriorCorridorTextWall = makeTwoToneWall('corridor');
  const exteriorWindowCornerWall = makeTwoToneWall('windowCorner');

  // 2e-2. Exterior door left wall loop doodle (photo_67, photo_69) just left of Door #54 jamb
  const exteriorDoorLeftLoopDecal = (() => {
    const { canvas, ctx } = createCanvas(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(56, 52, 48, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(48, 46);
    ctx.bezierCurveTo(40, 74, 52, 92, 64, 82);
    ctx.bezierCurveTo(80, 68, 86, 46, 68, 44);
    ctx.stroke();
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2f. Exterior door decal: torn white "5" sticker & vertical cursive "this dorm" (photo_71)
  const exteriorDoorDecal = (() => {
    const { canvas, ctx } = createCanvas(256, 512);
    ctx.clearRect(0, 0, 256, 512);

    ctx.save();
    ctx.fillStyle = '#ecebe6';
    ctx.beginPath();
    ctx.moveTo(106, 24);
    ctx.lineTo(148, 22);
    ctx.lineTo(146, 48);
    ctx.lineTo(150, 62);
    ctx.lineTo(124, 60);
    ctx.lineTo(108, 63);
    ctx.lineTo(110, 42);
    ctx.closePath();
    ctx.fill();

    // Hand-traced vector stencil "5" inside torn sticker
    ctx.strokeStyle = '#1d1e20';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 30);
    ctx.lineTo(116, 30);
    ctx.lineTo(115, 40);
    ctx.bezierCurveTo(128, 39, 130, 52, 114, 52);
    ctx.stroke();

    // Vertical hand-written "this dorm" traced in vector strokes (photo_71)
    ctx.translate(152, 212);
    ctx.rotate(-Math.PI / 2);
    drawHandText(ctx, 'this dorm', 0, 0, 17, 'rgba(20, 20, 22, 0.84)', 1.8, -0.08, 161);
    ctx.restore();

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2f-2. Interior Door #54 chalk/pencil markings (traced from 16922)
  const interiorDoorDecal = (() => {
    const { canvas, ctx } = createCanvas(256, 512);
    ctx.clearRect(0, 0, 256, 512);
    ctx.strokeStyle = 'rgba(210, 214, 218, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    // Small crossed rectangle mark on left middle of door (16922)
    ctx.strokeRect(42, 248, 16, 18);
    ctx.beginPath();
    ctx.moveTo(42, 248);
    ctx.lineTo(58, 266);
    ctx.moveTo(58, 248);
    ctx.lineTo(42, 266);
    ctx.stroke();
    // Vertical faint writing near center rib
    ctx.save();
    ctx.translate(128, 178);
    ctx.rotate(Math.PI / 2);
    drawHandText(ctx, 'One...', 0, 0, 15, 'rgba(210, 214, 218, 0.2)', 1.3, -0.04, 162);
    ctx.restore();
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2g. Exterior transom "54" decal (traced from photo_71)
  const transom54Decal = (() => {
    const { canvas, ctx } = createCanvas(256, 64);
    ctx.clearRect(0, 0, 256, 64);
    // Faint small "54" left of main marker (visible in photo_71)
    drawHandText(ctx, '54', 56, 48, 12, 'rgba(28, 26, 24, 0.42)', 1.2, -0.04, 165);
    // Main bold hand-drawn marker "54"
    drawHandText(ctx, '54', 106, 47, 32, 'rgba(24, 22, 20, 0.88)', 3.6, -0.05, 166);
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2h. Interior Front Wall (+Z) markings above Bunk #1 (traced from 16845)
  const frontWallDecal = (() => {
    const { canvas, ctx } = createCanvas(1024, 512);
    ctx.clearRect(0, 0, 1024, 512);
    // Corner "Const..." directly above Bunk #1 headboard on +X side (u=0 is +X, LEFT on screen)
    drawHandText(ctx, 'Const...', 36, 456, 22, 'rgba(54, 50, 46, 0.46)', 1.6, -0.04, 171);
    // Upper note "To ... / ... / ..." further toward center-right
    drawHandText(ctx, 'To can...', 420, 132, 20, 'rgba(54, 50, 46, 0.36)', 1.4, -0.05, 172);
    drawHandText(ctx, 'we are...', 426, 162, 18, 'rgba(54, 50, 46, 0.32)', 1.3, -0.05, 173);
    drawHandText(ctx, 'forever...', 430, 192, 18, 'rgba(54, 50, 46, 0.3)', 1.3, -0.05, 174);
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2i. Locker #1 door decals (traced from 16859, 16883, 16884)
  const lockerUpperDecal = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    drawHandText(ctx, 'Ame 29', 94, 82, 18, 'rgba(12, 42, 34, 0.38)', 1.4, -0.04, 181);
    drawHandText(ctx, 'M', 162, 138, 16, 'rgba(12, 42, 34, 0.32)', 1.3, -0.04, 182);
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  const lockerLowerDecal = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    drawHandText(ctx, "I'M THE WINNER", 34, 42, 15, 'rgba(12, 42, 34, 0.38)', 1.3, -0.04, 183);
    // Small spiky-haired grumpy face doodle from 16884 & 16911
    ctx.strokeStyle = 'rgba(14, 44, 36, 0.52)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(108, 92, 14, 0, Math.PI * 2);
    // Spiky hair
    ctx.moveTo(96, 82);
    ctx.lineTo(94, 72);
    ctx.lineTo(102, 78);
    ctx.lineTo(108, 70);
    ctx.lineTo(114, 78);
    ctx.lineTo(122, 72);
    ctx.lineTo(118, 82);
    // Eyes & frown
    ctx.moveTo(102, 88);
    ctx.lineTo(105, 88);
    ctx.moveTo(111, 88);
    ctx.lineTo(114, 88);
    ctx.moveTo(102, 98);
    ctx.quadraticCurveTo(108, 93, 114, 98);
    ctx.stroke();
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 3. Dark screeded cement floor texture
  const concreteFloor = (() => {
    const { canvas, ctx } = createCanvas(1024, 1024);
    const rand = seededRand(303);
    ctx.fillStyle = '#4f514b';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 950; i++) {
      const x = rand() * 1024;
      const y = rand() * 1024;
      const r = 14 + rand() * 68;
      const light = rand() > 0.46;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, light ? 'rgba(116,120,112,0.08)' : 'rgba(38,40,36,0.11)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle slab expansion lines
    ctx.strokeStyle = 'rgba(32, 34, 30, 0.35)';
    ctx.lineWidth = 2;
    [340, 680].forEach((pos) => {
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(1024, pos);
      ctx.stroke();
    });
    [512].forEach((pos) => {
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, 1024);
      ctx.stroke();
    });

    // Edge ambient wear
    const edge = ctx.createRadialGradient(512, 512, 240, 512, 512, 680);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(20,22,19,0.28)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, 1024, 1024);

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 4. White ceiling panels with seam lines & subtle wear
  const ceilingPanels = (() => {
    const { canvas, ctx } = createCanvas(512, 512);
    const rand = seededRand(404);
    ctx.fillStyle = '#e7e8e6';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(205,205,200,0.12)' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, 12 + rand() * 35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(135, 138, 140, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 170) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Small dark seam gap like in 16913
    ctx.fillStyle = 'rgba(55, 48, 42, 0.55)';
    ctx.beginPath();
    ctx.moveTo(192, 170);
    ctx.quadraticCurveTo(255, 162, 310, 170);
    ctx.quadraticCurveTo(255, 176, 192, 170);
    ctx.fill();

    return track(finalizeColorTexture(canvas, maxAnisotropy, 1, 2));
  })();

  // 5. Ethio Foam floral damask mattress fabric (16895 / 16851 / 16858)
  const ethioFoamMattress = (() => {
    const { canvas, ctx } = createCanvas(512, 512);
    ctx.fillStyle = '#ebe0c5';
    ctx.fillRect(0, 0, 512, 512);

    const drawDamaskMedallion = (cx: number, cy: number, s: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);

      // Burgundy scroll arms
      ctx.fillStyle = '#8b2f39';
      for (let a = 0; a < 4; a++) {
        ctx.save();
        ctx.rotate((a * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.bezierCurveTo(28, -32, 46, -12, 26, 8);
        ctx.bezierCurveTo(14, 18, 4, 8, 0, -14);
        ctx.fill();
        ctx.restore();
      }

      // Slate-indigo core flower
      ctx.fillStyle = '#48495c';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rx = Math.cos(ang) * 20;
        const ry = Math.sin(ang) * 20;
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(rx * 1.1, ry * 0.6, rx, ry);
        ctx.quadraticCurveTo(rx * 0.6, ry * 1.1, 0, 0);
      }
      ctx.fill();

      // Teal petal tips
      ctx.fillStyle = '#1f7b74';
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 22, Math.sin(ang) * 22, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawEthioStamp = (cx: number, cy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(72, 82, 74, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(30, 102, 82, 0.42)';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ETHIO FOAM', 0, -25);
      ctx.restore();
    };

    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const offset = row % 2 === 0 ? 0 : 64;
        drawDamaskMedallion(col * 128 + 64 + offset, row * 128 + 64, 1.08);
        if ((row + col) % 2 === 0) {
          drawEthioStamp(col * 128 + 128, row * 128 + 128);
        }
      }
    }

    // Gentle fabric crease lines
    ctx.strokeStyle = 'rgba(130, 110, 82, 0.14)';
    ctx.lineWidth = 2;
    for (let y = 32; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y + 6);
      ctx.stroke();
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy, 2, 1));
  })();

  // 6. Bright pink/coral floral bedsheet (from 16867 / 16854)
  const pinkFloralSheet = (() => {
    const { canvas, ctx } = createCanvas(512, 512);
    const rand = seededRand(505);
    ctx.fillStyle = '#cf3755';
    ctx.fillRect(0, 0, 512, 512);

    const colors = ['#f3e7dc', '#3ab5d9', '#e8b647', '#f08295'];
    for (let i = 0; i < 48; i++) {
      const cx = rand() * 512;
      const cy = rand() * 512;
      const col = colors[i % colors.length];
      const rad = 8 + rand() * 11;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(ang) * rad * 0.7,
          Math.sin(ang) * rad * 0.7,
          rad * 0.45,
          rad * 0.3,
          ang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = '#f5d26b';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy, 2, 1));
  })();

  // 7. Turquoise & white swirl blanket (from 16867)
  const turquoiseBlanket = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    const rand = seededRand(606);
    ctx.fillStyle = '#0d8bb8';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(218, 240, 248, 0.72)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 26; i++) {
      const cx = rand() * 256;
      const cy = rand() * 256;
      const r = 10 + rand() * 18;
      ctx.beginPath();
      ctx.arc(cx, cy, r, rand() * Math.PI, rand() * Math.PI + 3.6);
      ctx.stroke();
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy, 2, 2));
  })();

  // 8. Yellow ochre damask sheet/pillow (from 16858)
  const yellowOchreDamask = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    ctx.fillStyle = '#dba03c';
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = c * 85 + 42;
        const cy = r * 85 + 42;
        ctx.fillStyle = '#18424d';
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9c3a1f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 9. Honey-ochre laminate tabletop (Desk #1 & Desk #2)
  const makeWoodDesk = (stained: boolean) => {
    const { canvas, ctx } = createCanvas(512, 256);
    const rand = seededRand(stained ? 708 : 707);
    ctx.fillStyle = '#c88c48';
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 140; i++) {
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(148, 92, 34, 0.14)' : 'rgba(228, 178, 112, 0.14)';
      ctx.lineWidth = 1 + rand() * 2;
      const y = rand() * 256;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(160, y + (rand() - 0.5) * 14, 340, y + (rand() - 0.5) * 14, 512, y);
      ctx.stroke();
    }

    // Slight dark edge trim wear
    ctx.strokeStyle = 'rgba(42, 30, 22, 0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, 512, 256);

    if (stained) {
      // Dark ink smudge along back wall edge (matches 16869)
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = `rgba(26, 28, 32, ${0.35 + rand() * 0.45})`;
        ctx.beginPath();
        ctx.arc(210 + (rand() - 0.5) * 60, 14 + rand() * 18, 2 + rand() * 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  };

  const woodDesk = makeWoodDesk(false);
  const woodDeskStained = makeWoodDesk(true);

  // 10. Sticker-bombed white laptop lid (from 16900)
  const laptopStickers = (() => {
    const { canvas, ctx } = createCanvas(256, 180);
    const rand = seededRand(808);
    ctx.fillStyle = '#e6e4e7';
    ctx.fillRect(0, 0, 256, 180);

    const stickerColors = ['#2d3138', '#e66c84', '#f2cf66', '#4a9ec7', '#ffffff'];
    for (let i = 0; i < 34; i++) {
      const x = 60 + rand() * 136;
      const y = 32 + rand() * 116;
      const r = 7 + rand() * 13;
      ctx.fillStyle = stickerColors[i % stickerColors.length];
      ctx.strokeStyle = '#1f2228';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 11. Book cover with bold black triangle & red bars (from 16861 / 16900)
  const bookCover = (() => {
    const { canvas, ctx } = createCanvas(180, 240);
    ctx.fillStyle = '#f0efec';
    ctx.fillRect(0, 0, 180, 240);

    ctx.fillStyle = '#1a1b1f';
    ctx.beginPath();
    ctx.moveTo(90, 62);
    ctx.lineTo(136, 148);
    ctx.lineTo(44, 148);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#b9342e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(36, 108);
    ctx.lineTo(144, 96);
    ctx.moveTo(52, 134);
    ctx.lineTo(132, 126);
    ctx.stroke();

    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(42, 34, 96, 5);
    ctx.fillRect(58, 176, 64, 4);
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 12. Teal-green painted metal locker surface
  const tealMetal = (() => {
    const { canvas, ctx } = createCanvas(256, 512);
    const rand = seededRand(909);
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#109373');
    grad.addColorStop(0.65, '#19a782');
    grad.addColorStop(1, '#327b71');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(18, 60, 52, 0.08)' : 'rgba(170, 245, 225, 0.06)';
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 512, 8 + rand() * 24, 0, Math.PI * 2);
      ctx.fill();
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 13. Dark brown-black painted steel frame
  const darkSteel = (() => {
    const { canvas, ctx } = createCanvas(128, 128);
    ctx.fillStyle = '#261e1a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(215, 215, 210, 0.06)';
    for (let i = 0; i < 30; i++) {
      ctx.fillRect((i * 19) % 120, (i * 37) % 120, 4, 2);
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 14. Frosted diamond-textured window glass (from 16841 / 16843)
  const frostedGlass = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    ctx.fillStyle = '#eef4f7';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(185, 200, 212, 0.45)';
    ctx.lineWidth = 1;
    for (let i = -256; i < 512; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 256, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }
    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 15. Soft radial contact shadow
  const contactShadow = (() => {
    const { canvas, ctx } = createCanvas(128, 128);
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(10, 10, 10, 0.65)');
    grad.addColorStop(0.55, 'rgba(10, 10, 10, 0.25)');
    grad.addColorStop(1, 'rgba(10, 10, 10, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return track(finalizeColorTexture(canvas, 1));
  })();

  // 16. Linear-space fabric weave + soft fold bump map
  const fabricCreaseBump = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    const rand = seededRand(950);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    // Soft organic fabric undulations
    for (let i = 0; i < 42; i++) {
      const x1 = rand() * 256;
      const y1 = rand() * 256;
      const x2 = x1 + (rand() - 0.5) * 180;
      const y2 = y1 + (rand() - 0.5) * 120;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(215,215,215,0.22)' : 'rgba(50,50,50,0.22)';
      ctx.lineWidth = 4 + rand() * 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2 + (rand() - 0.5) * 30, (y1 + y2) / 2, x2, y2);
      ctx.stroke();
    }

    // Fine crosshatch cloth weave
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.needsUpdate = true;
    all.push(tex);
    return tex;
  })();

  // 17. Light slate-blue canvas fabric texture for backpack (from 16869)
  const backpackCanvas = (() => {
    const { canvas, ctx } = createCanvas(256, 256);
    const rand = seededRand(960);
    ctx.fillStyle = '#a3b6c2';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(225,235,242,0.12)' : 'rgba(72,90,104,0.11)';
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 256, 12 + rand() * 28, 4 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(65,80,92,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 3) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  return {
    plasterBase,
    rightWallGraffiti,
    leftBoomDecal,
    switchWallDecal,
    pilasterWallDecal,
    exteriorStucco,
    exteriorTwoTonePlain,
    exteriorWindowCornerWall,
    exteriorDoorLeftLoopDecal,
    exteriorCorridorTextWall,
    exteriorDoorDecal,
    interiorDoorDecal,
    transom54Decal,
    frontWallDecal,
    lockerUpperDecal,
    lockerLowerDecal,
    concreteFloor,
    ceilingPanels,
    ethioFoamMattress,
    pinkFloralSheet,
    turquoiseBlanket,
    yellowOchreDamask,
    woodDesk,
    woodDeskStained,
    laptopStickers,
    bookCover,
    tealMetal,
    darkSteel,
    frostedGlass,
    contactShadow,
    fabricCreaseBump,
    backpackCanvas,
    all,
  };
}
