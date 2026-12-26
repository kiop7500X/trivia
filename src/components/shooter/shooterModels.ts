import * as THREE from 'three';
import type { WeaponSpec } from './shooterWeapons';

export interface BuiltViewModel {
  group: THREE.Group;
  muzzleFlash: THREE.Mesh;
  muzzlePoint: THREE.Object3D;
  restPos: THREE.Vector3;
  adsPos: THREE.Vector3;
}

/**
 * Builds a composite multi-part PBR 3D weapon viewmodel from any of the 25 WeaponSpecs.
 * Shares silhouette richness across pistols, revolvers, SMGs, bullpups, shotguns,
 * assault rifles, LMGs, DMRs, and .50-cal anti-materiel snipers.
 */
export function buildWeaponViewModel(spec: WeaponSpec, isWorldProp = false): BuiltViewModel {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.bodyHex,
    metalness: spec.archetype === 'pistol' || spec.archetype === 'magnum' ? 0.78 : 0.65,
    roughness: 0.34,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentHex,
    metalness: 0.88,
    roughness: 0.24,
  });
  const stockMat = new THREE.MeshStandardMaterial({
    color: spec.stockHex,
    metalness: 0.1,
    roughness: 0.76,
  });
  const darkPolymer = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    metalness: 0.14,
    roughness: 0.74,
  });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.52,
    metalness: 0.2,
    roughness: 0.08,
    transparent: true,
    opacity: 0.55,
  });

  const muzzlePoint = new THREE.Object3D();
  const restPos = new THREE.Vector3(0.24, -0.22, -0.44);
  const adsPos = new THREE.Vector3(0, -0.1, -0.3);

  const isSidearm = spec.archetype === 'pistol' || spec.archetype === 'magnum';
  const isShotgun = spec.archetype === 'shotgun';
  const isSniper = spec.archetype === 'sniper' || spec.archetype === 'dmr';
  const isLmg = spec.archetype === 'lmg';

  if (isSidearm) {
    restPos.set(0.22, -0.2, -0.36);
    adsPos.set(0, -0.068, -0.25);

    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(spec.archetype === 'magnum' ? 0.056 : 0.044, 0.056, 0.24 + spec.barrelLen * 0.4),
      bodyMat
    );
    slide.position.set(0, 0.036, -0.05);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.22), darkPolymer);
    frame.position.set(0, -0.004, -0.03);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.128, 0.062), stockMat);
    grip.position.set(0, -0.076, 0.062);
    grip.rotation.x = 0.26;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, spec.barrelLen, 10),
      accentMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.036, -0.16 - spec.barrelLen * 0.45);
    group.add(slide, frame, grip, barrel);

    if (spec.drumMag) {
      // Revolver cylinder
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 12), accentMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0.025, -0.03);
      group.add(cyl);
    }

    let tipZ = -0.18 - spec.barrelLen * 0.9;
    if (spec.hasSuppressor) {
      const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 12), darkPolymer);
      sup.rotation.x = Math.PI / 2;
      sup.position.set(0, 0.036, tipZ - 0.08);
      group.add(sup);
      tipZ -= 0.18;
    }
    const sight = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.014, 0.012),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    sight.position.set(0, 0.07, -0.15);
    group.add(sight);
    muzzlePoint.position.set(0, 0.036, tipZ);
  } else {
    // Long-arm weapons (SMG, Shotgun, Rifle, LMG, DMR, Sniper)
    const recLen = isLmg ? 0.48 : isSniper ? 0.5 : spec.archetype === 'smg' ? 0.34 : 0.42;
    const recH = isLmg ? 0.125 : isShotgun ? 0.1 : 0.105;
    const recW = isLmg ? 0.092 : 0.074;

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(recW, recH, recLen), bodyMat);
    const handguard = new THREE.Mesh(
      new THREE.BoxGeometry(recW * 0.85, recH * 0.68, spec.barrelLen * 0.62),
      isShotgun ? stockMat : darkPolymer
    );
    handguard.position.set(0, isShotgun ? -0.02 : 0.008, -recLen * 0.5 - spec.barrelLen * 0.25);

    const barrelR = spec.id === 'barrett' ? 0.024 : isShotgun ? 0.022 : 0.014;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR, barrelR * 1.12, spec.barrelLen, 12),
      accentMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -recLen * 0.48 - spec.barrelLen * 0.48);

    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(recW * 0.72, recH * 1.05, spec.archetype === 'smg' ? 0.2 : 0.28),
      stockMat
    );
    stock.position.set(0, -0.015, recLen * 0.5 + 0.13);
    if (isShotgun) stock.rotation.x = -0.14;

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.056), darkPolymer);
    grip.position.set(0, -0.095, 0.1);
    grip.rotation.x = 0.28;

    group.add(receiver, handguard, barrel, stock, grip);

    if (isShotgun) {
      const magTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.019, 0.019, spec.barrelLen * 0.78, 12),
        bodyMat
      );
      magTube.rotation.x = Math.PI / 2;
      magTube.position.set(0, -0.02, -recLen * 0.45 - spec.barrelLen * 0.35);
      group.add(magTube);
    }

    // Magazine variations (top bullpup, drum/box LMG, curved AK/MP5, standard straight)
    if (spec.topMag) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.3), darkPolymer);
      top.position.set(0, 0.068, -0.06);
      group.add(top);
    } else if (spec.drumMag) {
      if (isLmg) {
        const boxMag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.14), stockMat);
        boxMag.position.set(0.01, -0.12, -0.06);
        group.add(boxMag);
      } else {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.08, 14), darkPolymer);
        drum.rotation.x = Math.PI / 2;
        drum.position.set(0, -0.105, -0.08);
        group.add(drum);
      }
    } else if (!isShotgun) {
      const mag = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, spec.archetype === 'smg' ? 0.19 : 0.165, 0.072),
        darkPolymer
      );
      mag.position.set(0, -0.11, -0.09);
      mag.rotation.x = spec.curvedMag ? 0.42 : 0.22;
      group.add(mag);
    }

    // Top Picatinny rail + optic
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.016, recLen * 0.8), accentMat);
    rail.position.set(0, recH * 0.5 + 0.008, -0.02);
    group.add(rail);

    if (spec.hasScope) {
      const scopeLen = isSniper ? 0.34 : 0.2;
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, scopeLen, 14),
        darkPolymer
      );
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, recH * 0.5 + 0.062, -0.04);
      const bell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.039, 0.025, 0.09, 14),
        bodyMat
      );
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, recH * 0.5 + 0.062, -0.04 - scopeLen * 0.5 - 0.02);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), opticGlass);
      lens.position.set(0, recH * 0.5 + 0.062, -0.04 + scopeLen * 0.5 + 0.002);
      group.add(tube, bell, lens);
      adsPos.set(0, -(recH * 0.5 + 0.062), -0.2);
    } else if (spec.hasHolo) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.05, 0.078), darkPolymer);
      frame.position.set(0, recH * 0.5 + 0.04, 0.01);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.032), opticGlass);
      lens.position.set(0, recH * 0.5 + 0.04, 0.05);
      group.add(frame, lens);
      adsPos.set(0, -(recH * 0.5 + 0.04), -0.28);
    } else {
      adsPos.set(0, -(recH * 0.5 + 0.025), -0.32);
    }

    let tipZ = -recLen * 0.48 - spec.barrelLen;
    if (spec.id === 'barrett') {
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.048, 0.14), accentMat);
      brake.position.set(0, 0.02, tipZ - 0.06);
      group.add(brake);
      tipZ -= 0.14;
    } else if (spec.hasSuppressor) {
      const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 12), darkPolymer);
      sup.rotation.x = Math.PI / 2;
      sup.position.set(0, 0.02, tipZ - 0.08);
      group.add(sup);
      tipZ -= 0.18;
    }
    muzzlePoint.position.set(0, 0.02, tipZ - 0.03);
  }

  // Muzzle flash star mesh
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(isWorldProp ? 0.16 : 0.095, 0),
    flashMat
  );
  muzzleFlash.position.copy(muzzlePoint.position);
  muzzleFlash.scale.set(0.85, 0.85, 2.2);

  group.add(muzzlePoint, muzzleFlash);
  if (!isWorldProp) {
    group.position.copy(restPos);
  }

  return { group, muzzleFlash, muzzlePoint, restPos, adsPos };
}

export interface BuiltNpcModel {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  headMesh: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  muzzleFlash: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  labelGroup: THREE.Group;
  contactShadow: THREE.Mesh;
}

export interface NpcProfile {
  name: string;
  vestHex: number;
  suitHex: number;
  helmetHex: number;
  visorHex: number;
}

export const NPC_PROFILES: NpcProfile[] = [
  { name: 'VIPER', vestHex: 0x4b5539, suitHex: 0x2c3027, helmetHex: 0x33382c, visorHex: 0xef4444 },
  { name: 'KHALID', vestHex: 0x7c5c3e, suitHex: 0x473828, helmetHex: 0x564431, visorHex: 0xf59e0b },
  { name: 'SHADOW', vestHex: 0x2a2f38, suitHex: 0x1b1e24, helmetHex: 0x22262e, visorHex: 0x38bdf8 },
  { name: 'FALCON', vestHex: 0x6b2f2a, suitHex: 0x302926, helmetHex: 0x3a2523, visorHex: 0xf97316 },
  { name: 'SAQR', vestHex: 0x385060, suitHex: 0x222e36, helmetHex: 0x2c3c47, visorHex: 0x22d3ee },
  { name: 'NOMAD', vestHex: 0x5a4c3a, suitHex: 0x2f2b24, helmetHex: 0x3d3528, visorHex: 0xef4444 },
  { name: 'REAPER', vestHex: 0x352b3b, suitHex: 0x201c24, helmetHex: 0x27202b, visorHex: 0xe879f9 },
  { name: 'COBRA', vestHex: 0x3a4d3f, suitHex: 0x242e26, helmetHex: 0x2c382f, visorHex: 0xfbbf24 },
  { name: 'WOLF', vestHex: 0x4a4540, suitHex: 0x292623, helmetHex: 0x36322e, visorHex: 0xf87171 },
  { name: 'GHOST', vestHex: 0x424a52, suitHex: 0x252a2f, helmetHex: 0x30363d, visorHex: 0x60a5fa },
];

function createNameTagSprite(name: string, weaponShort: string, accentHex: number): THREE.Sprite {
  const cv = document.createElement('canvas');
  cv.width = 320;
  cv.height = 68;
  const ctx = cv.getContext('2d')!;

  const accentColor = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = 'rgba(10, 14, 20, 0.85)';
  ctx.beginPath();
  ctx.roundRect(10, 8, 300, 52, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(36, 34, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 54, 34);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(weaponShort, 294, 35);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.37, 1);
  return sprite;
}

export function buildNpcModel(
  npcId: number,
  profile: NpcProfile,
  weaponSpec: WeaponSpec,
  contactShadowMap: THREE.CanvasTexture
): BuiltNpcModel {
  const root = new THREE.Group();

  const vestMat = new THREE.MeshStandardMaterial({
    color: profile.vestHex,
    metalness: 0.14,
    roughness: 0.78,
  });
  const suitMat = new THREE.MeshStandardMaterial({
    color: profile.suitHex,
    metalness: 0.08,
    roughness: 0.88,
  });
  const gearMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e22,
    metalness: 0.25,
    roughness: 0.62,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb9855a,
    metalness: 0.04,
    roughness: 0.82,
  });
  const balaclavaMat = new THREE.MeshStandardMaterial({
    color: 0x202224,
    metalness: 0.06,
    roughness: 0.9,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: profile.helmetHex,
    metalness: 0.38,
    roughness: 0.45,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: profile.visorHex,
    emissive: profile.visorHex,
    emissiveIntensity: 0.85,
    metalness: 0.82,
    roughness: 0.15,
  });

  // Ground contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const makeLeg = (sideX: number) => {
    const hip = new THREE.Group();
    hip.position.set(sideX, 0.88, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.44, 10), suitMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.1), gearMat);
    kneePad.position.set(0, -0.44, -0.075);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.082, 0.4, 10), suitMat);
    calf.position.set(0, -0.62, 0);
    calf.castShadow = true;

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 0.29), gearMat);
    boot.position.set(0, -0.8, -0.04);
    boot.castShadow = true;

    hip.add(thigh, kneePad, calf, boot);
    if (sideX > 0) {
      // Tactical thigh holster on right leg
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.13), gearMat);
      holster.position.set(0.12, -0.2, 0);
      hip.add(holster);
    }
    return hip;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.16, 12), gearMat);
  belt.position.set(0, 0.9, 0);

  // Tapered realistic torso with armored plate carrier & mag pouches
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.62, 12), vestMat);
  bodyMesh.scale.set(1.18, 1, 0.72);
  bodyMesh.position.set(0, 1.24, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.userData = { npcId, isHead: false };

  const plateFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.1), gearMat);
  plateFront.position.set(0, 0.03, -0.2);
  plateFront.userData = { npcId, isHead: false };
  bodyMesh.add(plateFront);

  for (let m = -1; m <= 1; m++) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.07), vestMat);
    pouch.position.set(m * 0.13, -0.08, -0.27);
    bodyMesh.add(pouch);
  }

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), gearMat);
  pack.position.set(0, 0.02, 0.25);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 6), gearMat);
  antenna.position.set(0.14, 0.36, 0.26);
  bodyMesh.add(pack, antenna);

  const shoulderGeo = new THREE.SphereGeometry(0.145, 10, 8);
  const leftShoulder = new THREE.Mesh(shoulderGeo, vestMat);
  leftShoulder.position.set(-0.37, 1.46, 0);
  const rightShoulder = new THREE.Mesh(shoulderGeo, vestMat);
  rightShoulder.position.set(0.37, 1.46, 0);

  // Articulated arms holding their ACTUAL assigned weapon
  const leftUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.46, 10), suitMat);
  leftUpperArm.position.set(-0.32, 1.32, -0.2);
  leftUpperArm.rotation.set(1.08, 0, -0.42);
  const rightUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.46, 10), suitMat);
  rightUpperArm.position.set(0.32, 1.32, -0.22);
  rightUpperArm.rotation.set(1.16, 0, 0.18);

  const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), gearMat);
  leftGlove.position.set(-0.04, 1.25, -0.44);
  const rightGlove = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), gearMat);
  rightGlove.position.set(0.22, 1.23, -0.32);

  // Build the soldier's REAL distinct weapon model (scaled slightly for crisp 3rd-person visibility)
  const heldGun = buildWeaponViewModel(weaponSpec, true);
  heldGun.group.position.set(0.2, 1.28, -0.36);
  heldGun.group.scale.setScalar(1.22);
  heldGun.group.traverse((child) => {
    if (child instanceof THREE.Mesh && child !== heldGun.muzzleFlash) {
      child.castShadow = true;
    }
  });

  // Neck + rounded head + balaclava + FAST helmet + NVG mount + glowing goggles
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.14, 10), balaclavaMat);
  neck.position.set(0, 1.56, 0);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), skinMat);
  headMesh.scale.set(0.94, 1.08, 0.98);
  headMesh.position.set(0, 1.75, 0);
  headMesh.castShadow = true;
  headMesh.userData = { npcId, isHead: true };

  const mask = new THREE.Mesh(
    new THREE.SphereGeometry(0.189, 12, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    balaclavaMat
  );
  mask.userData = { npcId, isHead: true };
  headMesh.add(mask);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.218, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmet.position.set(0, 0.025, 0.01);
  helmet.userData = { npcId, isHead: true };
  headMesh.add(helmet);

  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.06), gearMat);
  nvgMount.position.set(0, 0.12, -0.2);
  headMesh.add(nvgMount);

  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.085, 0.06), visorMat);
  goggles.position.set(0, 0.03, -0.175);
  goggles.userData = { npcId, isHead: true };
  headMesh.add(goggles);

  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), gearMat);
  earL.rotation.z = Math.PI / 2;
  earL.position.set(-0.2, 0.01, 0);
  const earR = earL.clone();
  earR.position.x = 0.2;
  headMesh.add(earL, earR);

  // Floating Nameplate (Soldier Callsign + Weapon name) + HP Bar
  const labelGroup = new THREE.Group();
  labelGroup.position.set(0, 2.28, 0);
  const nameSprite = createNameTagSprite(profile.name, weaponSpec.shortEn, profile.visorHex);
  nameSprite.position.set(0, 0.24, 0);

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x090d14, side: THREE.DoubleSide })
  );
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.062),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
  );
  hpBarFill.position.z = 0.01;
  labelGroup.add(nameSprite, hpBg, hpBarFill);

  root.add(
    leftLeg,
    rightLeg,
    belt,
    bodyMesh,
    leftShoulder,
    rightShoulder,
    leftUpperArm,
    rightUpperArm,
    leftGlove,
    rightGlove,
    heldGun.group,
    neck,
    headMesh,
    labelGroup
  );

  return {
    root,
    bodyMesh,
    headMesh,
    leftLeg,
    rightLeg,
    muzzleFlash: heldGun.muzzleFlash,
    hpBarFill,
    labelGroup,
    contactShadow,
  };
}
