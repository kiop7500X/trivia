import * as THREE from 'three';
import type { ProductDef } from './supermarketData';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function createTileFloorTexture(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#e8e4dc';
  ctx.fillRect(0, 0, 512, 512);
  const step = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const alt = (x + y) % 2 === 0;
      ctx.fillStyle = alt ? '#f2eee6' : '#e4ded2';
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      // Subtle porcelain speckles
      ctx.fillStyle = alt ? 'rgba(180,170,155,0.16)' : 'rgba(130,120,105,0.14)';
      for (let i = 0; i < 18; i++) {
        const px = x * step + 8 + ((i * 37 + x * 13 + y * 29) % (step - 16));
        const py = y * step + 8 + ((i * 53 + x * 17 + y * 11) % (step - 16));
        ctx.fillRect(px, py, 2, 2);
      }
      // Grout highlight
      ctx.strokeStyle = '#c2b9aa';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
    }
  }

  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#404040'; // glossy tiles
  rctx.fillRect(0, 0, 256, 256);
  rctx.strokeStyle = '#c0c0c0'; // matte grout
  rctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    rctx.beginPath();
    rctx.moveTo(p, 0);
    rctx.lineTo(p, 256);
    rctx.stroke();
    rctx.beginPath();
    rctx.moveTo(0, p);
    rctx.lineTo(256, p);
    rctx.stroke();
  }

  const map = configureTex(c, 5.5, 4.5);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5.5, 4.5);
  roughnessMap.needsUpdate = true;
  return { map, roughnessMap };
}

export function createWoodTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b4824f';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = Math.sin(y * 0.14) * 14 + Math.cos(y * 0.04) * 10;
    const r = Math.min(255, Math.max(0, Math.round(182 + shade)));
    const g = Math.min(255, Math.max(0, Math.round(130 + shade * 0.78)));
    const b = Math.min(255, Math.max(0, Math.round(78 + shade * 0.52)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, 256, 3);
  }
  ctx.fillStyle = 'rgba(72,40,12,0.12)';
  ctx.fillRect(0, 126, 256, 2);
  return configureTex(c, 1, 1);
}

export function createWallTexture(baseHex: string, accentHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle plaster grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 420; i++) {
    ctx.fillRect((i * 47) % 256, (i * 83) % 256, 3, 2);
  }
  // Wainscot bottom strip
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 178, 256, 78);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 174, 256, 5);
  return configureTex(c, 3, 1);
}

export function createBrickFloorTexture(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  // Warm mortar base
  ctx.fillStyle = '#c8baa6';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const brickH = 512 / rows;
  const brickW = 512 / cols;
  const mortar = 5;

  const palette = ['#a45e43', '#965339', '#b0684b', '#8d4c34', '#ab6245', '#9d583e'];

  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#dcdcdc'; // matte mortar
  rctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? brickW * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const hash = Math.abs((r * 73 + (col + 4) * 31) % palette.length);
      const bx = col * brickW + offset + mortar * 0.5;
      const by = r * brickH + mortar * 0.5;
      const bw = brickW - mortar;
      const bh = brickH - mortar;

      ctx.fillStyle = palette[hash];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle bevel highlight & shadow for 3D brick depth
      ctx.fillStyle = 'rgba(255,235,215,0.16)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillRect(bx, by, 4, bh);
      ctx.fillStyle = 'rgba(45,20,12,0.20)';
      ctx.fillRect(bx, by + bh - 5, bw, 5);
      ctx.fillRect(bx + bw - 4, by, 4, bh);

      // Fine clay speckles
      for (let i = 0; i < 16; i++) {
        const sx = bx + 6 + ((i * 29 + r * 17 + col * 13) % Math.max(10, bw - 12));
        const sy = by + 6 + ((i * 41 + r * 23 + col * 7) % Math.max(10, bh - 12));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(65,30,18,0.16)' : 'rgba(255,220,190,0.12)';
        ctx.fillRect(sx, sy, 3, 2);
      }

      // Roughness map brick face (slightly satin terracotta)
      rctx.fillStyle = hash % 2 === 0 ? '#7d7d7d' : '#8c8c8c';
      rctx.fillRect(bx * 0.5, by * 0.5, bw * 0.5, bh * 0.5);
    }
  }

  const map = configureTex(c, 5.2, 4.0);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5.2, 4.0);
  roughnessMap.needsUpdate = true;
  return { map, roughnessMap };
}

export function createBrickWallTexture(
  palette: string[] = ['#a64b37', '#944130', '#b5563f', '#893b2b', '#9e4735', '#ad523c'],
  mortarHex = '#d5c9b8',
  trimHex = '#5a3924',
  repeatX = 3.5,
  repeatY = 1.4
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const cols = 4;
  const brickH = 512 / rows;
  const brickW = 512 / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? brickW * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const hash = Math.abs((r * 59 + (col + 5) * 43) % palette.length);
      const bx = col * brickW + offset + mortar * 0.5;
      const by = r * brickH + mortar * 0.5;
      const bw = brickW - mortar;
      const bh = brickH - mortar;

      ctx.fillStyle = palette[hash];
      ctx.fillRect(bx, by, bw, bh);

      // Top light & bottom dark bevel
      ctx.fillStyle = 'rgba(255,235,215,0.14)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = 'rgba(30,12,8,0.22)';
      ctx.fillRect(bx, by + bh - 4, bw, 4);

      // Brick surface grain
      for (let i = 0; i < 14; i++) {
        const sx = bx + 6 + ((i * 31 + r * 19 + col * 11) % Math.max(10, bw - 12));
        const sy = by + 4 + ((i * 23 + r * 13 + col * 29) % Math.max(8, bh - 8));
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,220,195,0.10)' : 'rgba(40,16,10,0.14)';
        ctx.fillRect(sx, sy, 4, 2);
      }
    }
  }

  // Subtle dark wooden baseboard trim along the bottom
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 468, 512, 44);
  ctx.fillStyle = 'rgba(255,235,205,0.22)';
  ctx.fillRect(0, 464, 512, 5);

  return configureTex(c, repeatX, repeatY);
}

export function createSidewalkTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#d2dae3' : '#c6cfda';
      ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      ctx.strokeRect(x * 64, y * 64, 64, 64);
    }
  }
  return configureTex(c, 7, 3);
}

export function createRoadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 71) % 512, (i * 43) % 256, 2, 2);
  }
  ctx.fillStyle = '#f8fafc';
  for (let x = 20; x < 512; x += 128) {
    ctx.fillRect(x, 120, 68, 12);
  }
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 8, 512, 5);
  ctx.fillRect(0, 243, 512, 5);
  return configureTex(c, 5, 1);
}

export function createConveyorTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#374151';
  for (let y = 0; y < 256; y += 16) {
    ctx.fillRect(0, y, 128, 3);
  }
  return configureTex(c, 1, 2);
}

export function createStoreSignTexture(text: string, sub: string, bg: string, fg: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 256);
  // Crisp golden border
  ctx.strokeStyle = fg;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.fillStyle = fg;
  ctx.font = 'bold 96px "Segoe UI", Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 108);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(sub, 512, 192);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createOpenSignTexture(isOpen: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = isOpen ? '#052e16' : '#450a0a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = isOpen ? '#4ade80' : '#f87171';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = isOpen ? '#86efac' : '#fca5a5';
  ctx.font = 'bold 54px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isOpen ? 'OPEN' : 'CLOSED', 128, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createCardboardTexture(product: ProductDef): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(0, 0, 256, 256);
  // Tape stripe
  ctx.fillStyle = '#a87d52';
  ctx.fillRect(0, 110, 256, 36);
  // Brand sticker label
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(28, 36, 200, 124);
  ctx.fillStyle = product.color;
  ctx.fillRect(28, 36, 200, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(product.nameEn.toUpperCase(), 128, 59);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(product.nameAr, 128, 108);
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`QTY × ${product.boxQty}`, 128, 142);
  // Barcode lines
  ctx.fillStyle = '#0f172a';
  for (let x = 44; x < 140; x += 6) {
    ctx.fillRect(x, 184, x % 12 === 0 ? 4 : 2, 42);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createProductTexture(product: ProductDef): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = product.color;
  ctx.fillRect(0, 0, 128, 128);
  // Accent diagonal band
  ctx.fillStyle = product.accent;
  ctx.fillRect(0, 16, 128, 22);
  ctx.fillRect(0, 96, 128, 32);
  // White label badge
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(14, 42, 100, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(product.nameEn.split(' ')[0].toUpperCase(), 64, 58);
  ctx.fillStyle = product.color === '#f8fafc' ? '#0284c7' : product.color;
  ctx.font = 'bold 18px "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(product.nameAr.split(' ')[0], 64, 78);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createScreenTexture(line1: string, line2: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 128, 52);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(line2, 128, 96);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createSectionBannerTexture(titleAr: string, titleEn: string, bg: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 112);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 112);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 98, 512, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px "Segoe UI", Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(titleAr, 256, 48);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText(titleEn, 256, 82);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
