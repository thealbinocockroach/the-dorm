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

export interface RoomTextureSet {
  plasterBase: THREE.CanvasTexture;
  rightWallGraffiti: THREE.CanvasTexture;
  leftBoomDecal: THREE.CanvasTexture;
  switchWallDecal: THREE.CanvasTexture;
  exteriorStucco: THREE.CanvasTexture;
  exteriorTwoTonePlain: THREE.CanvasTexture;
  exteriorCorridorTextWall: THREE.CanvasTexture;
  exteriorDoorDecal: THREE.CanvasTexture;
  transom54Decal: THREE.CanvasTexture;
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

  // 2. Right wall (2048x1024) with authentic molding groove & traced sketches above Desk #1
  //    Traced directly from photo_4, photo_5, photo_6, photo_7, and 16860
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

    // Horizontal plaster molding groove near top + vertical seam
    ctx.strokeStyle = 'rgba(130, 95, 68, 0.36)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 212);
    ctx.lineTo(2048, 212);
    ctx.moveTo(1040, 212);
    ctx.lineTo(1040, 1024);
    ctx.stroke();

    // Desk #1 spans u in [0.54, 0.75] -> x in [1110, 1536], desk surface at y ~ 745
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pencilStroke = (lw: number, alpha = 0.62) => {
      ctx.strokeStyle = `rgba(62, 58, 55, ${alpha})`;
      ctx.lineWidth = lw;
    };

    // A) Large Spiky 3-Flame Crown Face with squinting eyes & big tongue sticking out left (photo_5 & 16860)
    //    Centered around x = 1368, spanning y = 225..595
    pencilStroke(2.6, 0.62);
    ctx.beginPath();
    // Outer left side down from tall left spike tip (1326, 225)
    ctx.moveTo(1326, 225);
    ctx.bezierCurveTo(1312, 308, 1284, 415, 1298, 495);
    ctx.bezierCurveTo(1314, 554, 1418, 562, 1442, 490);
    ctx.bezierCurveTo(1462, 430, 1448, 338, 1422, 272);
    // Right peak down to valley, middle peak, valley, back to left peak
    ctx.lineTo(1396, 378);
    ctx.lineTo(1378, 294);
    ctx.lineTo(1358, 378);
    ctx.lineTo(1326, 225);
    ctx.stroke();

    // Small pencil dot at tip of tallest left spike (photo_5)
    ctx.fillStyle = 'rgba(62, 58, 55, 0.58)';
    ctx.beginPath();
    ctx.arc(1326, 224, 4, 0, Math.PI * 2);
    ctx.fill();

    // Horizontal squinted closed eyes with inner line
    for (const [ex, ey] of [
      [1340, 424],
      [1404, 422],
    ]) {
      pencilStroke(2.3, 0.6);
      ctx.beginPath();
      ctx.ellipse(ex, ey, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex - 15, ey);
      ctx.lineTo(ex + 15, ey);
      ctx.stroke();
    }

    // Wide crescent smile
    pencilStroke(2.4, 0.62);
    ctx.beginPath();
    ctx.moveTo(1332, 456);
    ctx.bezierCurveTo(1352, 492, 1396, 492, 1420, 452);
    ctx.stroke();

    // Long tongue sticking down-left with central groove line (photo_5)
    ctx.beginPath();
    ctx.moveTo(1338, 466);
    ctx.bezierCurveTo(1320, 502, 1284, 536, 1272, 558);
    ctx.bezierCurveTo(1262, 578, 1296, 594, 1324, 568);
    ctx.bezierCurveTo(1346, 546, 1368, 506, 1384, 480);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1328, 520);
    ctx.lineTo(1306, 542);
    ctx.stroke();

    // Small 6-ray star & blue swoosh mark to the left of the flame face (photo_5)
    pencilStroke(1.8, 0.48);
    ctx.beginPath();
    ctx.moveTo(1224, 408);
    ctx.lineTo(1248, 434);
    ctx.moveTo(1248, 408);
    ctx.lineTo(1224, 434);
    ctx.moveTo(1236, 402);
    ctx.lineTo(1236, 440);
    ctx.moveTo(1218, 421);
    ctx.lineTo(1254, 421);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(42, 74, 114, 0.65)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(1214, 386);
    ctx.lineTo(1246, 372);
    ctx.lineTo(1222, 392);
    ctx.stroke();

    // B) Blue pen swallow/bird flying upper-right (photo_5) around x = 1525, y = 266
    ctx.strokeStyle = 'rgba(40, 74, 116, 0.72)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    // Bird body + curved head facing right-up
    ctx.moveTo(1502, 268);
    ctx.bezierCurveTo(1518, 254, 1544, 248, 1554, 256);
    ctx.bezierCurveTo(1560, 262, 1550, 276, 1532, 282);
    ctx.lineTo(1508, 294);
    ctx.lineTo(1522, 278);
    // Tail feathers left
    ctx.lineTo(1494, 276);
    ctx.lineTo(1506, 272);
    ctx.lineTo(1492, 266);
    ctx.closePath();
    ctx.stroke();
    // Feather lines inside body
    ctx.beginPath();
    ctx.moveTo(1518, 266);
    ctx.lineTo(1538, 264);
    ctx.moveTo(1516, 272);
    ctx.lineTo(1534, 270);
    ctx.stroke();

    // C) Detailed spiky-haired bearded portrait + hand-drawn "Abusha" below (photo_4 & photo_5)
    //    Located directly beneath the flame face at x = 1352, y = 626
    pencilStroke(1.9, 0.68);
    ctx.fillStyle = 'rgba(54, 50, 48, 0.62)';
    // Dense spiky vertical hair tuft
    ctx.beginPath();
    ctx.moveTo(1335, 622);
    for (let s = 0; s <= 14; s++) {
      const hx = 1332 + s * 2.9;
      const hy = 594 + (s % 2 === 0 ? -4 : 6) + Math.abs(s - 7) * 0.4;
      ctx.lineTo(hx, hy);
    }
    ctx.lineTo(1371, 622);
    ctx.quadraticCurveTo(1353, 616, 1335, 622);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Face contour + ears + beard band along jaw
    pencilStroke(1.8, 0.66);
    ctx.beginPath();
    ctx.moveTo(1336, 622);
    ctx.bezierCurveTo(1334, 646, 1343, 656, 1353, 656);
    ctx.bezierCurveTo(1363, 656, 1372, 646, 1370, 622);
    ctx.stroke();
    // Beard shading along lower jaw
    pencilStroke(3.2, 0.62);
    ctx.beginPath();
    ctx.arc(1353, 635, 16, 0.25, Math.PI - 0.25);
    ctx.stroke();
    // Eyes, brows, nose, mustache/lips
    pencilStroke(1.5, 0.72);
    ctx.beginPath();
    ctx.moveTo(1342, 627);
    ctx.lineTo(1348, 626);
    ctx.moveTo(1358, 626);
    ctx.lineTo(1364, 627);
    ctx.moveTo(1353, 629);
    ctx.lineTo(1353, 636);
    ctx.moveTo(1348, 641);
    ctx.lineTo(1358, 641);
    ctx.stroke();

    // Hand-drawn pencil "Abusha" below portrait (photo_4)
    pencilStroke(2.2, 0.56);
    ctx.beginPath();
    // A
    ctx.moveTo(1312, 696);
    ctx.lineTo(1322, 666);
    ctx.lineTo(1330, 696);
    ctx.moveTo(1315, 686);
    ctx.lineTo(1328, 684);
    // b
    ctx.moveTo(1336, 668);
    ctx.lineTo(1336, 694);
    ctx.bezierCurveTo(1344, 694, 1344, 682, 1336, 684);
    // u
    ctx.moveTo(1348, 682);
    ctx.bezierCurveTo(1348, 696, 1356, 696, 1356, 682);
    // s
    ctx.moveTo(1367, 682);
    ctx.bezierCurveTo(1359, 682, 1369, 692, 1361, 693);
    // h
    ctx.moveTo(1372, 670);
    ctx.lineTo(1372, 693);
    ctx.moveTo(1372, 684);
    ctx.bezierCurveTo(1378, 680, 1380, 686, 1380, 693);
    // a
    ctx.moveTo(1392, 685);
    ctx.arc(1388, 687, 4.5, 0, Math.PI * 2);
    ctx.moveTo(1392, 684);
    ctx.lineTo(1394, 693);
    ctx.stroke();

    // D) Left-center above Desk #1 (photo_7): Ghost head with red mouth + blue winged "Valar Morgulis" + "Childlike Things"
    // Ghost contour (x ~ 1168, y ~ 396)
    pencilStroke(2.0, 0.52);
    ctx.beginPath();
    ctx.moveTo(1148, 412);
    ctx.bezierCurveTo(1142, 368, 1184, 354, 1196, 386);
    ctx.bezierCurveTo(1204, 404, 1216, 408, 1206, 420);
    ctx.bezierCurveTo(1196, 428, 1190, 444, 1168, 444);
    ctx.bezierCurveTo(1152, 444, 1150, 426, 1148, 412);
    ctx.stroke();
    // Eyes & little '+' between eyes
    ctx.beginPath();
    ctx.ellipse(1162, 396, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.ellipse(1178, 390, 4.5, 5.5, 0, 0, Math.PI * 2);
    ctx.moveTo(1170, 396);
    ctx.lineTo(1170, 408);
    ctx.moveTo(1166, 402);
    ctx.lineTo(1175, 402);
    ctx.stroke();
    // Red crayon oval mouth
    ctx.fillStyle = 'rgba(182, 48, 46, 0.78)';
    ctx.beginPath();
    ctx.ellipse(1174, 416, 10, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Little chin crease under mouth
    ctx.beginPath();
    ctx.moveTo(1172, 428);
    ctx.quadraticCurveTo(1178, 424, 1184, 429);
    ctx.stroke();

    // Winged/Comet-tail Blue Banner "Valar Morgulis" (photo_7)
    ctx.save();
    ctx.translate(1178, 482);
    ctx.rotate(-0.34);
    ctx.strokeStyle = 'rgba(20, 108, 146, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    // 3 jagged tail points on left, sweeping up to curved rounded tip on right
    ctx.moveTo(-42, -8);
    ctx.lineTo(-28, -4);
    ctx.lineTo(-38, 4);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-34, 18);
    ctx.bezierCurveTo(4, 16, 30, 8, 44, 2);
    ctx.bezierCurveTo(54, -4, 52, -20, 34, -22);
    ctx.bezierCurveTo(12, -24, -14, -14, -42, -8);
    ctx.stroke();
    // Lower sweeping fin underneath
    ctx.beginPath();
    ctx.moveTo(2, 10);
    ctx.bezierCurveTo(6, 24, -10, 36, -24, 44);
    ctx.bezierCurveTo(-4, 34, 16, 22, 24, 8);
    ctx.stroke();
    // Hand-lettered "Valar" and curved "Morgulis"
    ctx.strokeStyle = 'rgba(18, 86, 122, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(18, 86, 122, 0.9)';
    ctx.font = 'italic bold 16px serif';
    ctx.fillText('Valar', -18, 2);
    ctx.font = 'italic bold 12px serif';
    ctx.fillText('Morgulis', 4, 14);
    ctx.restore();

    // Faint pencil "Childlike Things" lower-left of Valar Morgulis (photo_7)
    pencilStroke(1.5, 0.45);
    ctx.fillStyle = 'rgba(76, 70, 66, 0.45)';
    ctx.font = '20px serif';
    ctx.fillText('Childlike', 1076, 526);
    ctx.fillText('Things', 1078, 550);

    // E) Green marker cursive "Amigas" tilted up-right (~ -52°) + tiny "was" (photo_6)
    ctx.save();
    ctx.translate(1168, 636);
    ctx.rotate(-0.88);
    ctx.strokeStyle = 'rgba(12, 128, 78, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    // A loop
    ctx.moveTo(0, 2);
    ctx.lineTo(14, -24);
    ctx.lineTo(24, 0);
    ctx.moveTo(3, -8);
    ctx.lineTo(22, -10);
    // m-i-g-a-s flowing cursive wave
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
    // dot over i
    ctx.fillStyle = 'rgba(12, 128, 78, 0.9)';
    ctx.beginPath();
    ctx.arc(47, -17, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 11px serif';
    ctx.fillText('was', 44, 16);
    ctx.restore();

    // Blue circular stamp rim peeking on far left (photo_6)
    ctx.strokeStyle = 'rgba(28, 92, 152, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(1058, 646, 22, -1.2, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1058, 646, 15, -1.0, 1.0);
    ctx.stroke();

    // Amharic lines in light pencil below Amigas (photo_6)
    ctx.fillStyle = 'rgba(66, 62, 58, 0.56)';
    ctx.font = '19px sans-serif';
    ctx.fillText('ስለ ርስታ ጀማ', 1170, 692);
    ctx.fillText('ሩም 11 ሩቅ ነው በያ', 1178, 720);
    ctx.fillText('ራስ', 1174, 748);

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
    ctx.translate(230, 128);
    ctx.rotate(0.52); // ~30 deg downward tilt matching photo_3
    ctx.strokeStyle = 'rgba(46, 44, 42, 0.66)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.0;

    // Hand-drawn "B o o m !"
    // B
    ctx.beginPath();
    ctx.moveTo(-88, -32);
    ctx.lineTo(-88, 12);
    ctx.moveTo(-88, -32);
    ctx.bezierCurveTo(-60, -34, -58, -12, -88, -10);
    ctx.bezierCurveTo(-56, -10, -54, 14, -88, 12);
    // o
    ctx.moveTo(-34, -4);
    ctx.ellipse(-42, -2, 10, 11, 0, 0, Math.PI * 2);
    // o
    ctx.moveTo(-6, -2);
    ctx.ellipse(-14, 0, 10, 11, 0, 0, Math.PI * 2);
    // m
    ctx.moveTo(6, -10);
    ctx.lineTo(6, 11);
    ctx.bezierCurveTo(10, -10, 18, -10, 20, 11);
    ctx.bezierCurveTo(24, -10, 32, -10, 34, 11);
    // !
    ctx.moveTo(52, -24);
    ctx.lineTo(48, 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(46, 44, 42, 0.66)';
    ctx.beginPath();
    ctx.arc(47, 13, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Below it: "No more tension!" angled slightly steeper matching photo_3
    ctx.translate(-32, 48);
    ctx.rotate(0.08);
    ctx.font = '32px serif';
    ctx.fillStyle = 'rgba(46, 44, 42, 0.64)';
    ctx.fillText('No more tension!', -108, 18);
    ctx.restore();

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2c. Interior pilaster switch wall decal: traced from photo_2
  const switchWallDecal = (() => {
    const { canvas, ctx } = createCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Faint diagonal upper-left note (photo_2)
    ctx.save();
    ctx.translate(64, 148);
    ctx.rotate(-0.65);
    ctx.fillStyle = 'rgba(72, 68, 65, 0.36)';
    ctx.font = '18px serif';
    ctx.fillText('The only way for', 0, 0);
    ctx.fillText('... is Jesus ...', 8, 22);
    ctx.fillText('I tell you the truth', 12, 44);
    ctx.restore();

    // Stacked "Jabaadha!" / "Jabaadhaa!" / "Jabaadha!" markings (photo_2)
    ctx.fillStyle = 'rgba(48, 44, 42, 0.72)';
    ctx.font = '29px serif';
    ctx.fillText('Jabaadha!', 192, 138);
    ctx.font = '33px serif';
    ctx.fillText('Jabaadhaa!', 178, 228);
    ctx.font = '30px serif';
    ctx.fillText('Jabaadha!', 176, 288);

    // Faint crossed horizontal Jabaadhaa on left edge above switch (photo_2)
    ctx.fillStyle = 'rgba(62, 58, 56, 0.42)';
    ctx.font = '14px serif';
    ctx.fillText('Jabaadhaa', 44, 304);
    ctx.strokeStyle = 'rgba(62, 58, 56, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(40, 300);
    ctx.lineTo(122, 300);
    ctx.stroke();

    // Blue paint smudge directly above switch box (photo_2)
    ctx.fillStyle = 'rgba(32, 86, 138, 0.78)';
    ctx.beginPath();
    ctx.ellipse(144, 336, 14, 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // "* Power Protection" beside switch with underline on P and bold X over Protection's P (photo_2)
    ctx.fillStyle = 'rgba(48, 44, 42, 0.72)';
    ctx.font = '25px serif';
    ctx.fillText('* Power Protection', 202, 376);
    ctx.strokeStyle = 'rgba(42, 40, 40, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    // Underline under P of Power
    ctx.moveTo(220, 382);
    ctx.lineTo(234, 382);
    // Bold X drawn over P of Protection
    ctx.moveTo(294, 355);
    ctx.lineTo(316, 386);
    ctx.moveTo(316, 355);
    ctx.lineTo(294, 386);
    ctx.stroke();

    ctx.font = '26px serif';
    ctx.fillText('* 1', 210, 442);
    ctx.restore();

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
  const makeTwoToneWall = (withCorridorText: boolean) => {
    const { canvas, ctx } = createCanvas(1024, 512);
    const rand = seededRand(withCorridorText ? 265 : 260);
    const splitY = 282; // ~1.24m height split on 2.75m wall

    // Upper cream/peach
    ctx.fillStyle = '#e5ccb2';
    ctx.fillRect(0, 0, 1024, splitY);

    // Lower muted teal-blue dado (photo_71, photo_22, photo_29)
    ctx.fillStyle = '#73aab8';
    ctx.fillRect(0, splitY, 1024, 512 - splitY);

    for (let i = 0; i < 480; i++) {
      const x = rand() * 1024;
      const y = rand() * 512;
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
    ctx.fillRect(0, 420, 1024, 92);

    if (withCorridorText) {
      // Exact traced corridor wall writings (photo_9, photo_10, photo_11, photo_22, photo_29, photo_32)
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // "Paradox" / "Paper." in thin pencil just above teal dado (photo_11 & photo_29)
      ctx.strokeStyle = 'rgba(52, 48, 46, 0.72)';
      ctx.lineWidth = 1.9;
      ctx.fillStyle = 'rgba(52, 48, 46, 0.72)';
      ctx.font = '25px serif';
      ctx.fillText('Paradox', 268, 222);
      ctx.fillText('Paper.', 318, 254);

      // "Playing  gu......" + double-stroked outline "B" (photo_10 & photo_32)
      ctx.font = '21px serif';
      ctx.fillText('Playing', 540, 214);
      // Handwritten curly 'g' + 'u' + 6 dots matching photo_10
      ctx.beginPath();
      ctx.moveTo(626, 200);
      ctx.bezierCurveTo(638, 198, 634, 208, 626, 210);
      ctx.bezierCurveTo(640, 210, 642, 226, 628, 224);
      ctx.bezierCurveTo(622, 222, 624, 212, 634, 210);
      ctx.stroke();
      ctx.fillText('u......', 642, 214);

      // Tall outlined pencil 'B' to the right (photo_10)
      ctx.strokeStyle = 'rgba(65, 60, 58, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(712, 186);
      ctx.lineTo(710, 232);
      ctx.bezierCurveTo(732, 230, 736, 214, 718, 210);
      ctx.bezierCurveTo(734, 206, 734, 186, 712, 186);
      ctx.stroke();

      // Reddish pencil "EX" & tiny "Boom" along teal boundary (photo_9 & photo_32)
      ctx.strokeStyle = 'rgba(158, 72, 68, 0.68)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      // E
      ctx.moveTo(818, 188);
      ctx.lineTo(802, 188);
      ctx.lineTo(798, 232);
      ctx.lineTo(818, 228);
      ctx.moveTo(800, 208);
      ctx.lineTo(816, 208);
      // X
      ctx.moveTo(834, 190);
      ctx.lineTo(856, 232);
      ctx.moveTo(856, 190);
      ctx.lineTo(832, 232);
      ctx.stroke();

      ctx.fillStyle = 'rgba(56, 52, 50, 0.48)';
      ctx.font = '11px serif';
      ctx.fillText('Boom', 816, 276);

      // Small blue paint drops near stairwell jamb (photo_22)
      ctx.fillStyle = 'rgba(28, 86, 148, 0.8)';
      for (const [bx, by] of [
        [892, 314],
        [876, 336],
        [882, 362],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  };

  const exteriorTwoTonePlain = makeTwoToneWall(false);
  const exteriorCorridorTextWall = makeTwoToneWall(true);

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

    ctx.fillStyle = '#1d1e20';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('5', 114, 52);

    ctx.translate(152, 212);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(20, 20, 22, 0.82)';
    ctx.font = 'italic 20px serif';
    ctx.fillText('this dorm', 0, 0);
    ctx.restore();

    return track(finalizeColorTexture(canvas, maxAnisotropy));
  })();

  // 2g. Exterior transom "54" decal (photo_71)
  const transom54Decal = (() => {
    const { canvas, ctx } = createCanvas(256, 64);
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = 'rgba(24, 22, 20, 0.85)';
    ctx.font = 'bold 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText('54', 128, 44);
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
    exteriorStucco,
    exteriorTwoTonePlain,
    exteriorCorridorTextWall,
    exteriorDoorDecal,
    transom54Decal,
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
