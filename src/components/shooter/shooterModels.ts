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
    color: 0xe0f2fe,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.06,
    metalness: 0.05,
    roughness: 0.02,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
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
      // Open hollow holographic sight rails so the center sightline is never obstructed
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.072), darkPolymer);
      base.position.set(0, recH * 0.5 + 0.018, 0.01);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.008, 0.064), darkPolymer);
      topBar.position.set(0, recH * 0.5 + 0.068, 0.01);
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.048, 0.064), darkPolymer);
      leftBar.position.set(-0.025, recH * 0.5 + 0.043, 0.01);
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.048, 0.064), darkPolymer);
      rightBar.position.set(0.025, recH * 0.5 + 0.043, 0.01);
      const redDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.0032, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      redDot.position.set(0, recH * 0.5 + 0.043, 0.042);
      group.add(base, topBar, leftBar, rightBar, redDot);
      adsPos.set(0, -(recH * 0.5 + 0.043), -0.26);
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

  // Realistic tactical gloved hands & forearm gripping the first-person weapon
  if (!isWorldProp) {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xc29572,
      roughness: 0.72,
      metalness: 0.02,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d35,
      roughness: 0.88,
      metalness: 0.08,
    });
    const knuckleMat = new THREE.MeshStandardMaterial({
      color: 0x1e1f1c,
      roughness: 0.55,
      metalness: 0.35,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x454a3d,
      roughness: 0.92,
      metalness: 0.04,
    });

    // Support (left) gloved hand & forearm gripping the forward handguard
    const leftArm = new THREE.Group();
    const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.42, 10), skinMat);
    lForearm.rotation.z = -0.35;
    lForearm.rotation.x = Math.PI / 2 - 0.16;
    lForearm.position.set(-0.18, -0.14, 0.04);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.06, 0.18, 10), sleeveMat);
    lSleeve.rotation.z = -0.35;
    lSleeve.rotation.x = Math.PI / 2 - 0.16;
    lSleeve.position.set(-0.24, -0.17, 0.22);
    const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.078, 0.105), gloveMat);
    lGlove.position.set(-0.045, -0.045, isSidearm ? -0.06 : -0.26);
    lGlove.rotation.set(0.1, 0.25, -0.32);
    const lKnuckles = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.024, 0.03), knuckleMat);
    lKnuckles.position.set(-0.055, -0.022, isSidearm ? -0.095 : -0.295);
    lKnuckles.rotation.set(0.1, 0.25, -0.32);
    const lThumb = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.06, 0.032), gloveMat);
    lThumb.position.set(-0.048, 0.015, isSidearm ? -0.05 : -0.24);
    lThumb.rotation.x = 0.55;
    leftArm.add(lForearm, lSleeve, lGlove, lKnuckles, lThumb);

    // Firing (right) gloved hand gripping the rear pistol grip
    const rightHand = new THREE.Group();
    const rGlove = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.09, 0.086), gloveMat);
    rGlove.position.set(0.028, -0.088, isSidearm ? 0.068 : 0.105);
    rGlove.rotation.x = 0.25;
    const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.28, 10), sleeveMat);
    rForearm.rotation.x = Math.PI / 2 - 0.12;
    rForearm.position.set(0.075, -0.13, isSidearm ? 0.2 : 0.24);
    rightHand.add(rGlove, rForearm);

    group.add(leftArm, rightHand);
  }

  // Multi-plane starburst muzzle flash mesh for fiery realistic gunfire
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd66b,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(isWorldProp ? 0.24 : 0.14, 0),
    flashMat
  );
  muzzleFlash.position.copy(muzzlePoint.position);
  muzzleFlash.scale.set(1.05, 1.05, 2.8);

  const flareSpikeA = new THREE.Mesh(
    new THREE.PlaneGeometry(isWorldProp ? 0.72 : 0.38, isWorldProp ? 0.16 : 0.085),
    flashMat
  );
  flareSpikeA.position.set(0, 0, -0.06);
  const flareSpikeB = new THREE.Mesh(
    new THREE.PlaneGeometry(isWorldProp ? 0.16 : 0.085, isWorldProp ? 0.72 : 0.38),
    flashMat
  );
  flareSpikeB.position.set(0, 0, -0.06);
  muzzleFlash.add(flareSpikeA, flareSpikeB);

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
    color: 0x111827,
    emissive: profile.visorHex,
    emissiveIntensity: 0.22,
    metalness: 0.92,
    roughness: 0.12,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x221f1c,
    metalness: 0.12,
    roughness: 0.82,
  });
  const patchMat = new THREE.MeshBasicMaterial({
    color: profile.visorHex,
  });

  // Ground contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const makeLeg = (sideX: number) => {
    const hip = new THREE.Group();
    hip.position.set(sideX, 0.9, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.102, 0.44, 12), suitMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;

    const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, 0.14), vestMat);
    cargoPocket.position.set(sideX < 0 ? -0.108 : 0.108, -0.22, 0);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), gearMat);
    kneePad.scale.set(0.88, 0.82, 0.65);
    kneePad.position.set(0, -0.44, -0.088);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.078, 0.39, 12), suitMat);
    calf.position.set(0, -0.63, 0);
    calf.castShadow = true;

    const shinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.045), gearMat);
    shinGuard.position.set(0, -0.62, -0.085);

    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.092, 0.13, 10), bootMat);
    bootAnkle.position.set(0, -0.78, 0);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.1, 0.29), bootMat);
    bootFoot.position.set(0, -0.84, -0.055);
    bootFoot.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.032, 0.305), gearMat);
    sole.position.set(0, -0.885, -0.055);

    hip.add(thigh, cargoPocket, kneePad, calf, shinGuard, bootAnkle, bootFoot, sole);
    if (sideX > 0) {
      // Tactical drop-leg pistol holster on right thigh
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.2, 0.125), gearMat);
      holster.position.set(0.125, -0.22, -0.02);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 6, 12), gearMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, -0.2, 0);
      hip.add(holster, strap);
    }
    return hip;
  };

  const leftLeg = makeLeg(-0.155);
  const rightLeg = makeLeg(0.155);

  // Pelvis + modular war belt + belt pouches + canteen
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.215, 0.2, 12), suitMat);
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.position.set(0, 0.9, 0);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.26, 0.11, 14), gearMat);
  belt.scale.set(1.13, 1, 0.8);
  belt.position.set(0, 0.93, 0);
  const groinFlap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.05), vestMat);
  groinFlap.position.set(0, 0.84, -0.19);
  const dumpPouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.09), vestMat);
  dumpPouch.position.set(-0.22, 0.9, 0.08);
  root.add(pelvis, groinFlap, dumpPouch);

  // Contoured armored tactical torso (hit target!)
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.22, 0.62, 14), suitMat);
  bodyMesh.scale.set(1.18, 1, 0.76);
  bodyMesh.position.set(0, 1.25, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.userData = { npcId, isHead: false };

  const vestShell = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.48, 0.37), vestMat);
  vestShell.position.set(0, 0.02, -0.01);
  vestShell.userData = { npcId, isHead: false };
  bodyMesh.add(vestShell);

  const plateFront = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.08), gearMat);
  plateFront.position.set(0, 0.04, -0.2);
  plateFront.userData = { npcId, isHead: false };
  bodyMesh.add(plateFront);

  // 3 angled rifle mag pouches + chest radio + throat collar
  for (let m = -1; m <= 1; m++) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.15, 0.068), vestMat);
    pouch.position.set(m * 0.125, -0.09, -0.26);
    pouch.rotation.x = 0.06;
    bodyMesh.add(pouch);
  }
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.055), gearMat);
  radio.position.set(-0.18, 0.14, -0.22);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.1, 12), vestMat);
  collar.position.set(0, 0.3, 0);
  bodyMesh.add(radio, collar);

  // Tactical assault backpack + bedroll + radio whip antenna
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.19), vestMat);
  pack.position.set(0, 0.03, 0.25);
  const packPouch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.07), gearMat);
  packPouch.position.set(0, -0.08, 0.36);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 10), suitMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, -0.22, 0.27);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.56, 6), gearMat);
  antenna.position.set(0.14, 0.4, 0.27);
  const irPatchBack = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.02), patchMat);
  irPatchBack.position.set(0, 0.16, 0.35);
  bodyMesh.add(pack, packPouch, bedroll, antenna, irPatchBack);

  // Shoulder pauldrons with subtle team ID patch
  const pauldronGeo = new THREE.SphereGeometry(0.15, 12, 10);
  const leftShoulder = new THREE.Mesh(pauldronGeo, vestMat);
  leftShoulder.scale.set(0.95, 1.05, 1.1);
  leftShoulder.position.set(-0.37, 1.47, 0);
  const rightShoulder = new THREE.Mesh(pauldronGeo, vestMat);
  rightShoulder.scale.set(0.95, 1.05, 1.1);
  rightShoulder.position.set(0.37, 1.47, 0);
  const patchL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.09), patchMat);
  patchL.position.set(-0.48, 1.46, 0);
  const patchR = patchL.clone();
  patchR.position.x = 0.48;
  root.add(patchL, patchR);

  // Articulated upper/lower arms + elbow pads + tactical gloves
  const leftUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.3, 10), suitMat);
  leftUpperArm.position.set(-0.34, 1.34, -0.1);
  leftUpperArm.rotation.set(0.95, 0, -0.32);
  const leftElbow = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), gearMat);
  leftElbow.position.set(-0.27, 1.25, -0.22);
  const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.3, 10), suitMat);
  leftForearm.position.set(-0.14, 1.25, -0.36);
  leftForearm.rotation.set(Math.PI / 2, 0, -0.62);

  const rightUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.3, 10), suitMat);
  rightUpperArm.position.set(0.34, 1.34, -0.1);
  rightUpperArm.rotation.set(0.95, 0, 0.22);
  const rightElbow = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), gearMat);
  rightElbow.position.set(0.3, 1.25, -0.21);
  const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.24, 10), suitMat);
  rightForearm.position.set(0.25, 1.24, -0.3);
  rightForearm.rotation.set(Math.PI / 2, 0, 0.25);

  const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), gearMat);
  leftGlove.position.set(-0.02, 1.25, -0.47);
  const rightGlove = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), gearMat);
  rightGlove.position.set(0.21, 1.23, -0.34);
  root.add(leftElbow, leftForearm, rightElbow, rightForearm);

  // Build the soldier's REAL distinct weapon model (scaled for crisp 3rd-person visibility)
  const heldGun = buildWeaponViewModel(weaponSpec, true);
  heldGun.group.position.set(0.2, 1.28, -0.38);
  heldGun.group.scale.setScalar(1.24);
  heldGun.group.traverse((child) => {
    if (child instanceof THREE.Mesh && child !== heldGun.muzzleFlash) {
      child.castShadow = true;
    }
  });

  // Realistic head, balaclava, FAST ballistic helmet, side rails, ComTac headset, reflective goggles
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.105, 0.14, 12), balaclavaMat);
  neck.position.set(0, 1.57, 0);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  headMesh.scale.set(0.92, 1.08, 0.98);
  headMesh.position.set(0, 1.75, 0);
  headMesh.castShadow = true;
  headMesh.userData = { npcId, isHead: true };

  // Lower balaclava covering nose/mouth/jaw + chin strap
  const mask = new THREE.Mesh(
    new THREE.SphereGeometry(0.186, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    balaclavaMat
  );
  mask.userData = { npcId, isHead: true };
  headMesh.add(mask);

  // High-cut FAST ballistic helmet shell + rear counterweight pouch + ARC side rails
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    helmetMat
  );
  helmet.scale.set(1.02, 0.96, 1.08);
  helmet.position.set(0, 0.025, 0.015);
  helmet.userData = { npcId, isHead: true };
  headMesh.add(helmet);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.055), gearMat);
  counterweight.position.set(0, 0.05, 0.21);
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.18), gearMat);
  railL.position.set(-0.208, 0.075, 0.01);
  const railR = railL.clone();
  railR.position.x = 0.208;
  headMesh.add(counterweight, railL, railR);

  // NVG shroud mount + dual night-vision tubes flipped up on helmet brow
  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.05), gearMat);
  nvgMount.position.set(0, 0.135, -0.195);
  const nvgBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.09), gearMat);
  nvgBridge.position.set(0, 0.18, -0.2);
  const nvgTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.09, 10), gearMat);
  nvgTubeL.rotation.x = Math.PI / 2 - 0.35;
  nvgTubeL.position.set(-0.042, 0.195, -0.23);
  const nvgTubeR = nvgTubeL.clone();
  nvgTubeR.position.x = 0.042;
  headMesh.add(nvgMount, nvgBridge, nvgTubeL, nvgTubeR);

  // Ballistic tactical goggles with sculpted dark reflective frame
  const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.095, 0.055), gearMat);
  goggleFrame.position.set(0, 0.025, -0.165);
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.072, 0.025), visorMat);
  goggles.position.set(0, 0.025, -0.19);
  goggles.userData = { npcId, isHead: true };
  headMesh.add(goggleFrame, goggles);

  // ComTac ear-protection headset + boom microphone
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.045, 12), vestMat);
  earL.rotation.z = Math.PI / 2;
  earL.position.set(-0.195, 0.0, 0.01);
  const earR = earL.clone();
  earR.position.x = 0.195;
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), gearMat);
  mic.rotation.z = Math.PI / 2;
  mic.rotation.y = 0.55;
  mic.position.set(-0.13, -0.055, -0.11);
  headMesh.add(earL, earR, mic);

  // Floating Nameplate (Soldier Callsign + Weapon name) + HP Bar
  const labelGroup = new THREE.Group();
  labelGroup.position.set(0, 2.34, 0);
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
