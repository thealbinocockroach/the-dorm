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

  // 2. Right wall with authentic recessed panel groove & pencil sketches (from 16888 & 16883)
  const rightWallGraffiti = (() => {
    const { canvas, ctx } = createCanvas(1024, 512);
    const rand = seededRand(202);
    ctx.fillStyle = '#dfbfa4';
    ctx.fillRect(0, 0, 1024, 512);

    for (let i = 0; i < 650; i++) {
      const x = rand() * 1024;
      const y = rand() * 512;
      const r = 18 + rand() * 54;
      const tone = rand() > 0.5 ? 'rgba(245, 228, 212, 0.1)' : 'rgba(160, 122, 92, 0.07)';
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizontal plaster molding groove near top (seen in 16835, 16870)
    ctx.strokeStyle = 'rgba(130, 95, 68, 0.38)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 106);
    ctx.lineTo(1024, 106);
    ctx.stroke();

    // Vertical groove near locker #1 / front transition
    ctx.beginPath();
    ctx.moveTo(410, 106);
    ctx.lineTo(410, 512);
    ctx.stroke();

    // Pencil & pen sketches above Desk #1 (around x: 430..710, y: 150..410)
    ctx.save();
    ctx.strokeStyle = 'rgba(62, 58, 56, 0.52)';
    ctx.fillStyle = 'rgba(62, 58, 56, 0.52)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Spiky smiling flame/crown head sticking out tongue (iconic drawing from 16883/16888)
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(575, 290);
    ctx.bezierCurveTo(568, 260, 578, 210, 588, 178);
    ctx.lineTo(596, 226);
    ctx.lineTo(605, 162);
    ctx.lineTo(615, 226);
    ctx.lineTo(626, 180);
    ctx.bezierCurveTo(638, 214, 646, 260, 636, 290);
    ctx.bezierCurveTo(626, 312, 586, 312, 575, 290);
    ctx.stroke();

    // Eyes & grin & tongue
    ctx.beginPath();
    ctx.ellipse(594, 245, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(618, 245, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(606, 262, 18, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(604, 278);
    ctx.quadraticCurveTo(596, 292, 591, 294);
    ctx.stroke();

    // Small bearded face sketch underneath spiky head
    ctx.beginPath();
    ctx.arc(606, 336, 8, 0, Math.PI * 2);
    ctx.fill();

    // Rocket / fish doodle & "Amigas" in green ink
    ctx.strokeStyle = 'rgba(48, 52, 62, 0.6)';
    ctx.beginPath();
    ctx.moveTo(525, 242);
    ctx.quadraticCurveTo(548, 232, 562, 244);
    ctx.quadraticCurveTo(548, 256, 525, 246);
    ctx.stroke();

    ctx.save();
    ctx.translate(490, 232);
    ctx.rotate(-0.65);
    ctx.font = 'italic 15px serif';
    ctx.fillStyle = 'rgba(18, 118, 72, 0.72)';
    ctx.fillText('Amigas', 0, 0);
    ctx.restore();

    // Faint glasses & lettering sketches
    ctx.strokeStyle = 'rgba(72, 66, 62, 0.38)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(496, 198, 9, 0, Math.PI * 2);
    ctx.arc(518, 198, 9, 0, Math.PI * 2);
    ctx.moveTo(505, 198);
    ctx.lineTo(509, 198);
    ctx.stroke();

    // Small figure sketch upper-center
    ctx.beginPath();
    ctx.arc(548, 148, 5, 0, Math.PI * 2);
    ctx.moveTo(548, 153);
    ctx.lineTo(548, 174);
    ctx.moveTo(548, 158);
    ctx.lineTo(537, 170);
    ctx.moveTo(548, 158);
    ctx.lineTo(559, 170);
    ctx.moveTo(548, 174);
    ctx.lineTo(539, 188);
    ctx.moveTo(548, 174);
    ctx.lineTo(557, 188);
    ctx.stroke();

    ctx.font = '11px monospace';
    ctx.fillStyle = 'rgba(72, 66, 62, 0.45)';
    ctx.fillText('Rasta', 665, 285);
    ctx.fillText('11 ...', 465, 265);
    ctx.restore();

    // Floor-line darkening
    const bottomGrad = ctx.createLinearGradient(0, 415, 0, 512);
    bottomGrad.addColorStop(0, 'rgba(80,62,48,0)');
    bottomGrad.addColorStop(1, 'rgba(80,62,48,0.2)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, 415, 1024, 97);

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
