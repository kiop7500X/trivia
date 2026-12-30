import * as THREE from 'three';

export interface ArenaTextures {
  groundMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  outerSandMap: THREE.CanvasTexture;
  concreteWallMap: THREE.CanvasTexture;
  concreteBumpMap: THREE.CanvasTexture;
  brickWallMap: THREE.CanvasTexture;
  brickBumpMap: THREE.CanvasTexture;
  sandstoneWallMap: THREE.CanvasTexture;
  crateWoodMap: THREE.CanvasTexture;
  crateBumpMap: THREE.CanvasTexture;
  containerRedMap: THREE.CanvasTexture;
  containerBlueMap: THREE.CanvasTexture;
  containerOliveMap: THREE.CanvasTexture;
  sandbagMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  skyMap: THREE.CanvasTexture;
  courtyardSkyMap: THREE.CanvasTexture;
  industrialConcreteMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isData = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function seededNoise(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function addSurfaceSpeckle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  alpha: number,
  rng: () => number
) {
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const s = 1 + rng() * 3;
    const bright = rng() > 0.56 ? 210 : 18;
    ctx.fillStyle = `rgba(${bright},${bright - 4},${bright - 8},${(rng() * alpha).toFixed(3)})`;
    ctx.fillRect(x, y, s, s);
  }
}

export function createArenaTextures(maxAnisotropy: number): ArenaTextures {
  const rng = seededNoise(90210);

  // 1. Rich weathered courtyard stone pavers (warm earthy ochre-brown, never bleached white)
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gCtx = groundCanvas.getContext('2d')!;
  gCtx.fillStyle = '#6f5c46';
  gCtx.fillRect(0, 0, 512, 512);

  const tile = 128;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade =
        (gx + gy) % 2 === 0
          ? 'rgba(138,114,86,0.38)'
          : 'rgba(66,54,40,0.28)';
      gCtx.fillStyle = shade;
      gCtx.fillRect(gx * tile + 2, gy * tile + 2, tile - 4, tile - 4);
      gCtx.strokeStyle = 'rgba(34,26,18,0.58)';
      gCtx.lineWidth = 4;
      gCtx.strokeRect(gx * tile + 2, gy * tile + 2, tile - 4, tile - 4);

      // Subtle hairline crack inside some slabs
      if (rng() > 0.45) {
        gCtx.strokeStyle = 'rgba(28,22,16,0.36)';
        gCtx.lineWidth = 1.5;
        gCtx.beginPath();
        const sx = gx * tile + 20 + rng() * 80;
        const sy = gy * tile + 10;
        gCtx.moveTo(sx, sy);
        gCtx.lineTo(sx + (rng() - 0.5) * 40, sy + 55);
        gCtx.lineTo(sx + (rng() - 0.5) * 55, sy + 115);
        gCtx.stroke();
      }
    }
  }
  addSurfaceSpeckle(gCtx, 512, 512, 6500, 0.16, rng);

  // 2. Dusty weathered asphalt road
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 512;
  asphaltCanvas.height = 512;
  const aCtx = asphaltCanvas.getContext('2d')!;
  aCtx.fillStyle = '#3b3c3a';
  aCtx.fillRect(0, 0, 512, 512);
  // Tire track wear bands
  aCtx.fillStyle = 'rgba(24,24,22,0.28)';
  aCtx.fillRect(90, 0, 82, 512);
  aCtx.fillRect(340, 0, 82, 512);
  // Faded yellow center dashes
  aCtx.fillStyle = 'rgba(182,142,58,0.62)';
  for (let y = 24; y < 512; y += 128) {
    aCtx.fillRect(249, y, 14, 72);
  }
  // Dust drift along edges
  const leftDust = aCtx.createLinearGradient(0, 0, 95, 0);
  leftDust.addColorStop(0, 'rgba(122,98,68,0.55)');
  leftDust.addColorStop(1, 'rgba(122,98,68,0)');
  aCtx.fillStyle = leftDust;
  aCtx.fillRect(0, 0, 95, 512);
  const rightDust = aCtx.createLinearGradient(512, 0, 417, 0);
  rightDust.addColorStop(0, 'rgba(122,98,68,0.55)');
  rightDust.addColorStop(1, 'rgba(122,98,68,0)');
  aCtx.fillStyle = rightDust;
  aCtx.fillRect(417, 0, 95, 512);
  addSurfaceSpeckle(aCtx, 512, 512, 8500, 0.22, rng);

  // 3. Outer desert rocky ground (deep warm canyon ochre, not pale cream)
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 512;
  sandCanvas.height = 512;
  const sCtx = sandCanvas.getContext('2d')!;
  sCtx.fillStyle = '#8b6d4b';
  sCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    sCtx.fillStyle =
      i % 2 === 0 ? 'rgba(104,76,48,0.34)' : 'rgba(154,124,84,0.28)';
    sCtx.beginPath();
    sCtx.ellipse(
      rng() * 512,
      rng() * 512,
      45 + rng() * 95,
      12 + rng() * 28,
      (rng() - 0.5) * 0.25,
      0,
      Math.PI * 2
    );
    sCtx.fill();
  }
  addSurfaceSpeckle(sCtx, 512, 512, 6500, 0.14, rng);

  // 4. Dark weathered reinforced concrete wall + matching bump map (never white!)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 512;
  wallCanvas.height = 512;
  const wCtx = wallCanvas.getContext('2d')!;
  const wallBump = document.createElement('canvas');
  wallBump.width = 512;
  wallBump.height = 512;
  const wbCtx = wallBump.getContext('2d')!;

  wCtx.fillStyle = '#4c4b47';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 512, 512);

  // Formwork concrete panels
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      const tone = Math.floor(rng() * 24) - 12;
      wCtx.fillStyle = `rgb(${78 + tone}, ${75 + tone}, ${69 + tone})`;
      wCtx.fillRect(x + 2, y + 2, 124, 124);
      wCtx.strokeStyle = 'rgba(22,20,18,0.68)';
      wCtx.lineWidth = 4;
      wCtx.strokeRect(x + 1, y + 1, 126, 126);

      wbCtx.strokeStyle = '#202020';
      wbCtx.lineWidth = 4;
      wbCtx.strokeRect(x + 1, y + 1, 126, 126);

      // Tie-rod bolt holes
      const holes: Array<[number, number]> = [
        [x + 22, y + 24],
        [x + 106, y + 24],
        [x + 22, y + 104],
        [x + 106, y + 104],
      ];
      for (const [hx, hy] of holes) {
        wCtx.fillStyle = '#262420';
        wCtx.beginPath();
        wCtx.arc(hx, hy, 4, 0, Math.PI * 2);
        wCtx.fill();
        wbCtx.fillStyle = '#181818';
        wbCtx.beginPath();
        wbCtx.arc(hx, hy, 4.5, 0, Math.PI * 2);
        wbCtx.fill();
      }
    }
  }
  // Rain streaks & weathering drips from top
  for (let i = 0; i < 42; i++) {
    const sx = rng() * 512;
    const sw = 4 + rng() * 14;
    const sh = 60 + rng() * 240;
    const grad = wCtx.createLinearGradient(sx, 0, sx, sh);
    grad.addColorStop(0, 'rgba(26,24,20,0.42)');
    grad.addColorStop(1, 'rgba(26,24,20,0)');
    wCtx.fillStyle = grad;
    wCtx.fillRect(sx, 0, sw, sh);
  }
  // Heavy earthy bottom grime & sand splash
  const bottomGrime = wCtx.createLinearGradient(0, 320, 0, 512);
  bottomGrime.addColorStop(0, 'rgba(42,32,22,0)');
  bottomGrime.addColorStop(1, 'rgba(42,32,22,0.68)');
  wCtx.fillStyle = bottomGrime;
  wCtx.fillRect(0, 320, 512, 192);
  // Subtle olive moss band near bottom
  const topDark = wCtx.createLinearGradient(0, 0, 0, 48);
  topDark.addColorStop(0, 'rgba(20,18,16,0.52)');
  topDark.addColorStop(1, 'rgba(20,18,16,0)');
  wCtx.fillStyle = topDark;
  wCtx.fillRect(0, 0, 512, 48);
  addSurfaceSpeckle(wCtx, 512, 512, 7000, 0.2, rng);
  addSurfaceSpeckle(wbCtx, 512, 512, 5000, 0.28, rng);

  // 5. Dark aged red-brown brick wall + bump map
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 512;
  brickCanvas.height = 512;
  const bCtx = brickCanvas.getContext('2d')!;
  const brickBump = document.createElement('canvas');
  brickBump.width = 512;
  brickBump.height = 512;
  const bbCtx = brickBump.getContext('2d')!;

  bCtx.fillStyle = '#332924'; // dark mortar
  bCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#252525';
  bbCtx.fillRect(0, 0, 512, 512);

  const bw = 64;
  const bh = 32;
  for (let row = 0; row < 512 / bh; row++) {
    const offset = (row % 2) * (bw / 2);
    for (let col = -1; col < 512 / bw + 1; col++) {
      const r = 96 + Math.floor(rng() * 34);
      const g = 52 + Math.floor(rng() * 20);
      const b = 38 + Math.floor(rng() * 14);
      bCtx.fillStyle = `rgb(${r},${g},${b})`;
      bCtx.fillRect(col * bw + offset + 3, row * bh + 3, bw - 6, bh - 6);
      bbCtx.fillStyle = `rgb(${165 + Math.floor(rng() * 55)},${165 + Math.floor(rng() * 55)},${165 + Math.floor(rng() * 55)})`;
      bbCtx.fillRect(col * bw + offset + 3, row * bh + 3, bw - 6, bh - 6);
    }
  }
  const brickGrime = bCtx.createLinearGradient(0, 340, 0, 512);
  brickGrime.addColorStop(0, 'rgba(24,18,14,0)');
  brickGrime.addColorStop(1, 'rgba(24,18,14,0.58)');
  bCtx.fillStyle = brickGrime;
  bCtx.fillRect(0, 340, 512, 172);
  addSurfaceSpeckle(bCtx, 512, 512, 5500, 0.16, rng);

  // 6. Rich desert ochre/brown sandstone block wall (dark enough never to look white)
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const stCtx = stoneCanvas.getContext('2d')!;
  stCtx.fillStyle = '#5c4935';
  stCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    const off = ((y / 64) % 2) * 64;
    for (let x = -64; x < 576; x += 128) {
      const v = Math.floor(rng() * 26) - 13;
      stCtx.fillStyle = `rgb(${112 + v}, ${88 + Math.floor(v * 0.8)}, ${62 + Math.floor(v * 0.6)})`;
      stCtx.fillRect(x + off + 2, y + 2, 124, 60);
      stCtx.strokeStyle = 'rgba(38,28,18,0.55)';
      stCtx.lineWidth = 3;
      stCtx.strokeRect(x + off + 1, y + 1, 126, 62);
    }
  }
  stCtx.fillStyle = bottomGrime;
  stCtx.fillRect(0, 320, 512, 192);
  addSurfaceSpeckle(stCtx, 512, 512, 6000, 0.16, rng);

  // 7. Dark weathered wooden tactical crate + bump map
  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 256;
  crateCanvas.height = 256;
  const cCtx = crateCanvas.getContext('2d')!;
  const crateBump = document.createElement('canvas');
  crateBump.width = 256;
  crateBump.height = 256;
  const cbCtx = crateBump.getContext('2d')!;

  cCtx.fillStyle = '#6c4727';
  cCtx.fillRect(0, 0, 256, 256);
  cbCtx.fillStyle = '#909090';
  cbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    cCtx.fillStyle = y % 64 === 0 ? 'rgba(255,210,150,0.08)' : 'rgba(28,14,6,0.18)';
    cCtx.fillRect(0, y, 256, 30);
    cCtx.fillStyle = 'rgba(24,12,4,0.65)';
    cCtx.fillRect(0, y + 30, 256, 2);
    cbCtx.fillStyle = '#252525';
    cbCtx.fillRect(0, y + 30, 256, 2);
  }
  cCtx.strokeStyle = '#472c15';
  cCtx.lineWidth = 26;
  cCtx.strokeRect(13, 13, 230, 230);
  cCtx.beginPath();
  cCtx.moveTo(18, 18);
  cCtx.lineTo(238, 238);
  cCtx.stroke();
  cbCtx.strokeStyle = '#d4d4d4';
  cbCtx.lineWidth = 26;
  cbCtx.strokeRect(13, 13, 230, 230);
  cbCtx.beginPath();
  cbCtx.moveTo(18, 18);
  cbCtx.lineTo(238, 238);
  cbCtx.stroke();
  // Stencil mark
  cCtx.fillStyle = 'rgba(220,200,165,0.42)';
  cCtx.font = 'bold 22px monospace';
  cCtx.fillText('AMMO', 96, 136);
  addSurfaceSpeckle(cCtx, 256, 256, 2200, 0.14, rng);

  // 8. Corrugated shipping container helper with rust & grime
  const makeContainer = (base: string, dark: string, stripe: string) => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = dark;
      ctx.fillRect(x, 0, 9, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 9, 0, 4, 256);
    }
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillRect(0, 234, 512, 22);
    // Rust streaks
    for (let i = 0; i < 20; i++) {
      const rx = rng() * 512;
      const rw = 8 + rng() * 24;
      const rh = 30 + rng() * 90;
      ctx.fillStyle = `rgba(74,32,16,${(0.18 + rng() * 0.25).toFixed(2)})`;
      ctx.fillRect(rx, rng() > 0.5 ? 0 : 256 - rh, rw, rh);
    }
    addSurfaceSpeckle(ctx, 512, 256, 3000, 0.14, rng);
    return cv;
  };

  // 9. Sandbag burlap texture
  const sandbagCanvas = document.createElement('canvas');
  sandbagCanvas.width = 256;
  sandbagCanvas.height = 128;
  const sbCtx = sandbagCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#5c4f38';
  sbCtx.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      sbCtx.fillStyle = (row + col) % 2 === 0 ? '#746448' : '#65573f';
      sbCtx.beginPath();
      sbCtx.roundRect(col * 64 + off + 3, row * 32 + 3, 58, 26, 10);
      sbCtx.fill();
      sbCtx.strokeStyle = 'rgba(28,22,14,0.55)';
      sbCtx.lineWidth = 2;
      sbCtx.stroke();
    }
  }
  addSurfaceSpeckle(sbCtx, 256, 128, 1200, 0.16, rng);

  // 10. Soft radial contact shadow decal beneath every soldier
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(10,8,6,0.58)');
  shGrad.addColorStop(0.6, 'rgba(10,8,6,0.22)');
  shGrad.addColorStop(1, 'rgba(10,8,6,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  // 11. Golden-hour desert sky gradient dome texture
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 64;
  skyCanvas.height = 512;
  const skCtx = skyCanvas.getContext('2d')!;
  const skGrad = skCtx.createLinearGradient(0, 0, 0, 512);
  skGrad.addColorStop(0.0, '#1e3f66');
  skGrad.addColorStop(0.32, '#4f7ea8');
  skGrad.addColorStop(0.5, '#c4a886');
  skGrad.addColorStop(0.56, '#9c7e5d');
  skGrad.addColorStop(1.0, '#5a4632');
  skCtx.fillStyle = skGrad;
  skCtx.fillRect(0, 0, 64, 512);
  const skyMap = new THREE.CanvasTexture(skyCanvas);
  skyMap.colorSpace = THREE.SRGBColorSpace;

  // 12. Bright hazy sunlit industrial courtyard sky gradient
  const cSkyCanvas = document.createElement('canvas');
  cSkyCanvas.width = 64;
  cSkyCanvas.height = 512;
  const cskCtx = cSkyCanvas.getContext('2d')!;
  const cskGrad = cskCtx.createLinearGradient(0, 0, 0, 512);
  cskGrad.addColorStop(0.0, '#6a96bd');
  cskGrad.addColorStop(0.24, '#9eb7cc');
  cskGrad.addColorStop(0.44, '#d9d3c7');
  cskGrad.addColorStop(0.51, '#ede3d1');
  cskGrad.addColorStop(0.57, '#c7b8a3');
  cskGrad.addColorStop(1.0, '#786c5c');
  cskCtx.fillStyle = cskGrad;
  cskCtx.fillRect(0, 0, 64, 512);
  const courtyardSkyMap = new THREE.CanvasTexture(cSkyCanvas);
  courtyardSkyMap.colorSpace = THREE.SRGBColorSpace;

  // 13. Sunlit raw architectural concrete slab texture (for industrial courtyard walls & floors)
  const indCanvas = document.createElement('canvas');
  indCanvas.width = 512;
  indCanvas.height = 512;
  const iCtx = indCanvas.getContext('2d')!;
  iCtx.fillStyle = '#9c968c';
  iCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      const shade = Math.floor(rng() * 24) - 12;
      iCtx.fillStyle = `rgb(${156 + shade}, ${150 + shade}, ${140 + shade})`;
      iCtx.fillRect(x + 2, y + 2, 124, 124);
      iCtx.strokeStyle = 'rgba(62,56,48,0.45)';
      iCtx.lineWidth = 3;
      iCtx.strokeRect(x + 1, y + 1, 126, 126);
      const holes: Array<[number, number]> = [
        [x + 18, y + 20],
        [x + 110, y + 20],
        [x + 18, y + 108],
        [x + 110, y + 108],
      ];
      for (const [hx, hy] of holes) {
        iCtx.fillStyle = 'rgba(42,38,32,0.58)';
        iCtx.beginPath();
        iCtx.arc(hx, hy, 3.2, 0, Math.PI * 2);
        iCtx.fill();
      }
    }
  }
  // Vertical weather drips & subtle dust streaks
  for (let i = 0; i < 38; i++) {
    const sx = rng() * 512;
    const sw = 4 + rng() * 16;
    const sh = 70 + rng() * 260;
    const grad = iCtx.createLinearGradient(sx, 0, sx, sh);
    grad.addColorStop(0, 'rgba(68,62,54,0.24)');
    grad.addColorStop(1, 'rgba(68,62,54,0)');
    iCtx.fillStyle = grad;
    iCtx.fillRect(sx, 0, sw, sh);
  }
  const indGrime = iCtx.createLinearGradient(0, 380, 0, 512);
  indGrime.addColorStop(0, 'rgba(82,70,56,0)');
  indGrime.addColorStop(1, 'rgba(82,70,56,0.34)');
  iCtx.fillStyle = indGrime;
  iCtx.fillRect(0, 380, 512, 132);
  addSurfaceSpeckle(iCtx, 512, 512, 7500, 0.14, rng);

  const groundMap = finalizeTexture(groundCanvas, 20, 20, maxAnisotropy);
  const asphaltMap = finalizeTexture(asphaltCanvas, 1, 14, maxAnisotropy);
  const outerSandMap = finalizeTexture(sandCanvas, 28, 28, maxAnisotropy);
  const concreteWallMap = finalizeTexture(wallCanvas, 4, 1, maxAnisotropy);
  const concreteBumpMap = finalizeTexture(wallBump, 4, 1, maxAnisotropy, true);
  const brickWallMap = finalizeTexture(brickCanvas, 2, 1, maxAnisotropy);
  const brickBumpMap = finalizeTexture(brickBump, 2, 1, maxAnisotropy, true);
  const sandstoneWallMap = finalizeTexture(stoneCanvas, 3, 1, maxAnisotropy);
  const crateWoodMap = finalizeTexture(crateCanvas, 1, 1, maxAnisotropy);
  const crateBumpMap = finalizeTexture(crateBump, 1, 1, maxAnisotropy, true);
  const containerRedMap = finalizeTexture(makeContainer('#752c23', 'rgba(30,10,8,0.42)', '#4a1b15'), 1, 1, maxAnisotropy);
  const containerBlueMap = finalizeTexture(makeContainer('#223f58', 'rgba(8,18,28,0.44)', '#16293a'), 1, 1, maxAnisotropy);
  const containerOliveMap = finalizeTexture(makeContainer('#3e4a31', 'rgba(18,24,12,0.42)', '#28301f'), 1, 1, maxAnisotropy);
  const sandbagMap = finalizeTexture(sandbagCanvas, 2, 1, maxAnisotropy);
  const industrialConcreteMap = finalizeTexture(indCanvas, 2, 2, maxAnisotropy);

  return {
    groundMap,
    asphaltMap,
    outerSandMap,
    concreteWallMap,
    concreteBumpMap,
    brickWallMap,
    brickBumpMap,
    sandstoneWallMap,
    crateWoodMap,
    crateBumpMap,
    containerRedMap,
    containerBlueMap,
    containerOliveMap,
    sandbagMap,
    contactShadowMap,
    skyMap,
    courtyardSkyMap,
    industrialConcreteMap,
    dispose: () => {
      groundMap.dispose();
      asphaltMap.dispose();
      outerSandMap.dispose();
      concreteWallMap.dispose();
      concreteBumpMap.dispose();
      brickWallMap.dispose();
      brickBumpMap.dispose();
      sandstoneWallMap.dispose();
      crateWoodMap.dispose();
      crateBumpMap.dispose();
      containerRedMap.dispose();
      containerBlueMap.dispose();
      containerOliveMap.dispose();
      sandbagMap.dispose();
      contactShadowMap.dispose();
      skyMap.dispose();
      courtyardSkyMap.dispose();
      industrialConcreteMap.dispose();
    },
  };
}
