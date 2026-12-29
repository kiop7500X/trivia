import * as THREE from 'three';

export const INTERIOR_ORIGIN_Y = 120;
export const INTERIOR_FLOOR2_OFFSET = 3.6;
export const INTERIOR_HALF_W = 5.4;
export const INTERIOR_HALF_D = 4.4;
export const INTERIOR_DOOR = { x: 0, z: 3.9 };
export const INTERIOR_STAIRS = { x: 3.4, z: -1.4 };

export interface HouseInteriorHandle {
  group: THREE.Group;
  wallMats: THREE.MeshStandardMaterial[];
  setAccentColor: (hex: string) => void;
  dispose: () => void;
}

export function buildHouseInterior(): HouseInteriorHandle {
  const group = new THREE.Group();
  group.position.set(0, INTERIOR_ORIGIN_Y, 0);
  group.visible = false;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const wallMat = track(new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.9 }));
  const accentWallMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.85 }));
  const floorWoodMat = track(new THREE.MeshStandardMaterial({ color: 0xb07d4b, roughness: 0.68 }));
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3d22, roughness: 0.72 }));
  const trimMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
  const rugMat1 = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.95 }));
  const rugMat2 = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.95 }));
  const sofaMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 }));
  const pillowMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }));
  const windowGlassMat = track(new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
  const lampGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xfff8d6 }));

  const W = 12;
  const D = 10;
  const H = 7.4;

  // Warm interior lights (Floor 1 & Floor 2)
  const pLight1 = new THREE.PointLight(0xfff5e0, 22, 22, 1.3);
  pLight1.position.set(-1.0, 3.1, 0.2);
  group.add(pLight1);
  const pLight2 = new THREE.PointLight(0xfff5e0, 22, 22, 1.3);
  pLight2.position.set(-1.0, 6.7, 0.0);
  group.add(pLight2);
  const fillLight = new THREE.AmbientLight(0xfffbeb, 0.75);
  group.add(fillLight);

  // ── Outer Shell (Floor 1, Ceiling, 4 Walls) ────────────────────────────────
  const floor1 = new THREE.Mesh(track(new THREE.BoxGeometry(W, 0.25, D)), floorWoodMat);
  floor1.position.set(0, -0.125, 0);
  floor1.receiveShadow = true;
  group.add(floor1);

  const ceiling = new THREE.Mesh(track(new THREE.BoxGeometry(W, 0.2, D)), trimMat);
  ceiling.position.set(0, H, 0);
  group.add(ceiling);

  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(W, H, 0.28)), wallMat);
  backWall.position.set(0, H / 2, -D / 2);
  group.add(backWall);

  const frontWall = new THREE.Mesh(track(new THREE.BoxGeometry(W, H, 0.28)), wallMat);
  frontWall.position.set(0, H / 2, D / 2);
  group.add(frontWall);

  const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, H, D)), accentWallMat);
  leftWall.position.set(-W / 2, H / 2, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, H, D)), wallMat);
  rightWall.position.set(W / 2, H / 2, 0);
  group.add(rightWall);

  // ── Floor 1: Front Door & Welcome Mat ──────────────────────────────────────
  const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 2.55, 0.16)), trimMat);
  doorFrame.position.set(0, 1.28, D / 2 - 0.16);
  group.add(doorFrame);

  const doorPanel = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 2.38, 0.12)), darkWoodMat);
  doorPanel.position.set(0, 1.2, D / 2 - 0.2);
  group.add(doorPanel);

  const doorKnob = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.08, 10, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 }))
  );
  doorKnob.position.set(0.48, 1.15, D / 2 - 0.3);
  group.add(doorKnob);

  const mat = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.7, 0.04, 0.95)),
    track(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.95 }))
  );
  mat.position.set(0, 0.02, 3.85);
  group.add(mat);

  // Windows on both floors
  for (const [wx, wy, wz, ry] of [
    [-5.82, 1.9, -1.6, Math.PI / 2],
    [-5.82, 5.5, -1.6, Math.PI / 2],
    [5.82, 1.9, 1.6, Math.PI / 2],
    [5.82, 5.5, 1.6, Math.PI / 2],
    [-2.5, 5.5, -4.82, 0],
  ] as const) {
    const winFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 1.6, 0.1)), trimMat);
    winFrame.position.set(wx, wy, wz);
    winFrame.rotation.y = ry;
    group.add(winFrame);
    const glass = new THREE.Mesh(track(new THREE.PlaneGeometry(1.9, 1.3)), windowGlassMat);
    glass.position.set(
      wx + (ry !== 0 ? (wx < 0 ? 0.07 : -0.07) : 0),
      wy,
      wz + (ry === 0 ? 0.07 : 0)
    );
    glass.rotation.y = ry === 0 ? 0 : wx < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(glass);
  }

  // ── Floor 1: Living Room (Left) ────────────────────────────────────────────
  const rug1 = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.03, 3.2)), rugMat1);
  rug1.position.set(-2.6, 0.015, 0.6);
  group.add(rug1);

  // Sofa
  const sofaBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.45, 0.95)), sofaMat);
  sofaBase.position.set(-2.6, 0.25, -0.5);
  group.add(sofaBase);
  const sofaBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.85, 0.24)), sofaMat);
  sofaBack.position.set(-2.6, 0.55, -0.92);
  group.add(sofaBack);
  for (const px of [-3.3, -2.6, -1.9]) {
    const pil = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.35, 0.2)), pillowMat);
    pil.position.set(px, 0.62, -0.74);
    group.add(pil);
  }

  // Coffee table
  const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.08, 0.8)), darkWoodMat);
  tableTop.position.set(-2.6, 0.48, 0.85);
  group.add(tableTop);
  for (const lx of [-3.2, -2.0]) {
    for (const lz of [0.55, 1.15]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.46, 0.08)), darkWoodMat);
      leg.position.set(lx, 0.23, lz);
      group.add(leg);
    }
  }

  // Flat-screen TV & console against front-left wall
  const tvConsole = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.55, 0.5)), darkWoodMat);
  tvConsole.position.set(-2.6, 0.28, 2.3);
  group.add(tvConsole);
  const tvScreen = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.85, 1.05, 0.08)),
    track(new THREE.MeshBasicMaterial({ color: 0x0f172a }))
  );
  tvScreen.position.set(-2.6, 1.12, 2.3);
  group.add(tvScreen);
  const tvGlow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.7, 0.9)),
    track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  tvGlow.position.set(-2.6, 1.12, 2.25);
  tvGlow.rotation.y = Math.PI;
  group.add(tvGlow);

  // ── Floor 1: Kitchenette (Back-Left-Center) ────────────────────────────────
  const counterMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
  const counter = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.95, 0.9)), counterMat);
  counter.position.set(-0.2, 0.48, -4.35);
  group.add(counter);
  const fridge = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.95, 2.05, 0.85)),
    track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4, roughness: 0.3 }))
  );
  fridge.position.set(1.7, 1.02, -4.35);
  group.add(fridge);

  // Ceiling Lamp Floor 1
  const lamp1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.72, 0.2, 12)), lampGlowMat);
  lamp1.position.set(-1.8, 3.35, 0.4);
  group.add(lamp1);

  // ── Working Wooden Staircase (Right Side: Floor 1 -> Floor 2) ──────────────
  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const sy = (i + 0.5) * (INTERIOR_FLOOR2_OFFSET / steps);
    const sz = 2.6 - i * 0.48;
    const step = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.14, 0.5)), darkWoodMat);
    step.position.set(3.8, sy, sz);
    group.add(step);
  }
  // Staircase handrail
  const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, 6.4)), trimMat);
  rail.position.set(2.9, 2.45, -0.1);
  rail.rotation.x = Math.atan2(INTERIOR_FLOOR2_OFFSET, 5.7);
  group.add(rail);

  // ── Floor 2 Deck (y = 3.6) with Open Stairwell Cutout on Right ─────────────
  const deckMain = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.22, D)), floorWoodMat);
  deckMain.position.set(-1.75, INTERIOR_FLOOR2_OFFSET - 0.11, 0);
  deckMain.receiveShadow = true;
  group.add(deckMain);

  // Upper landing at top of stairs
  const deckLanding = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 0.22, 2.4)), floorWoodMat);
  deckLanding.position.set(4.25, INTERIOR_FLOOR2_OFFSET - 0.11, -3.8);
  group.add(deckLanding);

  // Balcony safety railing overlooking Floor 1
  const balcRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.95, 7.6)), trimMat);
  balcRail.position.set(2.45, INTERIOR_FLOOR2_OFFSET + 0.48, 1.2);
  group.add(balcRail);

  // ── Floor 2: Cozy Bedroom (Left Side) ──────────────────────────────────────
  const f2y = INTERIOR_FLOOR2_OFFSET;
  const rug2 = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.03, 3.0)), rugMat2);
  rug2.position.set(-2.6, f2y + 0.015, -1.2);
  group.add(rug2);

  // Bed
  const bedFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.45, 2.6)), darkWoodMat);
  bedFrame.position.set(-3.2, f2y + 0.24, -2.5);
  group.add(bedFrame);
  const mattress = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.05, 0.35, 2.4)),
    track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 }))
  );
  mattress.position.set(-3.2, f2y + 0.56, -2.45);
  group.add(mattress);
  const blanket = new THREE.Mesh(track(new THREE.BoxGeometry(2.08, 0.22, 1.55)), accentWallMat);
  blanket.position.set(-3.2, f2y + 0.68, -2.0);
  group.add(blanket);
  for (const px of [-3.68, -2.72]) {
    const pil = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.18, 0.44)), pillowMat);
    pil.position.set(px, f2y + 0.78, -3.3);
    group.add(pil);
  }
  const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 1.15, 0.16)), darkWoodMat);
  headboard.position.set(-3.2, f2y + 0.7, -3.75);
  group.add(headboard);

  // Study Desk + Chair + Glowing Monitor
  const desk = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.76, 0.85)), darkWoodMat);
  desk.position.set(-3.2, f2y + 0.38, 2.8);
  group.add(desk);
  const monitor = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.85, 0.5, 0.06)),
    track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  monitor.position.set(-3.2, f2y + 1.05, 3.0);
  group.add(monitor);
  const deskLamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 10, 10)), lampGlowMat);
  deskLamp.position.set(-3.85, f2y + 0.96, 2.95);
  group.add(deskLamp);

  // Wardrobe
  const wardrobe = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 2.2, 0.65)), darkWoodMat);
  wardrobe.position.set(0.2, f2y + 1.1, -4.4);
  group.add(wardrobe);

  // Ceiling Lamp Floor 2
  const lamp2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.72, 0.2, 12)), lampGlowMat);
  lamp2.position.set(-1.5, f2y + 3.45, 0.0);
  group.add(lamp2);

  // Potted indoor plant on Floor 1
  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.25, 0.2, 0.45, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 }))
  );
  pot.position.set(-5.0, 0.22, 3.7);
  group.add(pot);
  const leaves = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.42, 10, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }))
  );
  leaves.position.set(-5.0, 0.78, 3.7);
  group.add(leaves);

  return {
    group,
    wallMats: [accentWallMat],
    setAccentColor(hex: string) {
      accentWallMat.color.set(hex);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
