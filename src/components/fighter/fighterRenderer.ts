import type { ArenaDef, FighterDef } from './fighterRoster';

export interface FighterDrawState {
  x: number;
  y: number; // feet y position
  facing: 1 | -1;
  pose: 'idle' | 'walk' | 'jump' | 'block' | 'light' | 'heavy' | 'special' | 'hit' | 'ko';
  poseTime: number;
  animTime: number;
  flashHit: number;
  shieldActive: number;
  healActive: number;
  auraColor?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHair(ctx: CanvasRenderingContext2D, def: FighterDef, headY: number) {
  ctx.fillStyle = def.hairColor;
  const s = def.hairStyle;

  if (s === 'spiky' || s === 'tall_spiky') {
    const peak = s === 'tall_spiky' ? -30 : -23;
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16, Math.PI, 0);
    ctx.lineTo(19, headY - 6);
    ctx.lineTo(12, headY - 14);
    ctx.lineTo(15, peak + 4);
    ctx.lineTo(4, headY - 16);
    ctx.lineTo(0, peak);
    ctx.lineTo(-7, headY - 15);
    ctx.lineTo(-14, peak + 5);
    ctx.lineTo(-16, headY - 8);
    ctx.lineTo(-20, headY - 3);
    ctx.closePath();
    ctx.fill();
  } else if (s === 'swept') {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16, Math.PI * 0.9, Math.PI * 2.08);
    ctx.lineTo(-22, headY - 12);
    ctx.lineTo(-12, headY - 18);
    ctx.closePath();
    ctx.fill();
    // Headband
    ctx.fillStyle = def.scarfColor || def.accentColor;
    ctx.fillRect(-16, headY - 10, 32, 4.5);
    ctx.beginPath();
    ctx.moveTo(-16, headY - 8);
    ctx.lineTo(-27, headY - 4);
    ctx.lineTo(-24, headY + 2);
    ctx.lineTo(-15, headY - 5);
    ctx.fill();
  } else if (s === 'wavy') {
    ctx.beginPath();
    ctx.arc(0, headY - 3, 17, Math.PI * 0.85, Math.PI * 2.15);
    ctx.quadraticCurveTo(18, headY - 19, 2, headY - 21);
    ctx.quadraticCurveTo(-18, headY - 18, -17, headY - 2);
    ctx.fill();
  } else if (s === 'hood_up') {
    ctx.fillStyle = def.primaryColor;
    ctx.beginPath();
    ctx.arc(0, headY - 1, 20, Math.PI * 0.65, Math.PI * 2.35);
    ctx.quadraticCurveTo(0, headY - 28, -20, headY + 6);
    ctx.fill();
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, headY - 1, 18.5, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
    // Headphones
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-18, headY - 6, 5, 11);
    ctx.fillRect(13, headY - 6, 5, 11);
  } else if (s === 'curly_fade') {
    ctx.beginPath();
    ctx.arc(0, headY - 6, 15.5, Math.PI, 0);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 6, headY - 15 + Math.abs(i) * 1.6, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s === 'tied_back') {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-18, headY - 4, 8, 4.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-14, headY - 8, 4, 8);
  } else if (s === 'buzz') {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 15.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
  } else if (s === 'slicked') {
    ctx.beginPath();
    ctx.moveTo(-16, headY - 1);
    ctx.quadraticCurveTo(-15, headY - 22, 6, headY - 19);
    ctx.quadraticCurveTo(18, headY - 16, 16, headY - 3);
    ctx.quadraticCurveTo(0, headY - 11, -16, headY - 1);
    ctx.fill();
  } else if (s === 'aviator') {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Goggles resting on forehead
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-16, headY - 12, 32, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-5, headY - 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, headY - 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (s === 'high_ponytail' || s === 'sleek_pony') {
    // Back flowing ponytail
    ctx.beginPath();
    ctx.moveTo(-10, headY - 12);
    ctx.quadraticCurveTo(-30, headY - 18, -32, headY + 12);
    ctx.quadraticCurveTo(-24, headY + 4, -14, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
    // Ribbon / headband
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.arc(-13, headY - 11, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (s === 'sleek_pony') {
      ctx.fillStyle = def.primaryColor;
      ctx.fillRect(-16, headY - 9, 32, 3.8);
    }
  } else if (s === 'witch_hat') {
    // Long wavy hair behind
    ctx.beginPath();
    ctx.moveTo(-16, headY - 6);
    ctx.lineTo(-22, headY + 26);
    ctx.lineTo(14, headY + 22);
    ctx.lineTo(15, headY - 6);
    ctx.fill();
    // Brim & cone hat
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.ellipse(0, headY - 11, 29, 6, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, headY - 11);
    ctx.lineTo(-4, headY - 40);
    ctx.lineTo(15, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-14, headY - 15, 28, 3.5);
  } else if (s === 'braid') {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Flowing braid
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-15 - i * 2.5, headY + i * 7, 5 - i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-15, headY - 11, 30, 3);
  } else if (s === 'bob') {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 16.8, Math.PI * 0.72, Math.PI * 2.28);
    ctx.lineTo(16, headY + 12);
    ctx.lineTo(-18, headY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(8, headY - 9, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (s === 'twintails') {
    ctx.beginPath();
    ctx.moveTo(-12, headY - 10);
    ctx.quadraticCurveTo(-29, headY - 4, -27, headY + 26);
    ctx.lineTo(-18, headY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, headY - 10);
    ctx.quadraticCurveTo(25, headY - 2, 23, headY + 24);
    ctx.lineTo(15, headY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 3, 16, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(-16, headY - 12, 5, 5);
    ctx.fillRect(10, headY - 12, 5, 5);
  } else if (s === 'messy_bun') {
    ctx.beginPath();
    ctx.arc(0, headY - 3, 16, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8, headY - 20, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.ellipse(-2, headY - 16, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (s === 'long_crown') {
    ctx.beginPath();
    ctx.moveTo(-16, headY - 6);
    ctx.quadraticCurveTo(-24, headY + 15, -20, headY + 38);
    ctx.lineTo(12, headY + 32);
    ctx.lineTo(16, headY - 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 3, 16.5, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Golden crown
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-11, headY - 14);
    ctx.lineTo(-9, headY - 26);
    ctx.lineTo(-3, headY - 18);
    ctx.lineTo(0, headY - 29);
    ctx.lineTo(4, headY - 18);
    ctx.lineTo(10, headY - 25);
    ctx.lineTo(11, headY - 14);
    ctx.closePath();
    ctx.fill();
  } else if (s === 'winged_hair') {
    ctx.beginPath();
    ctx.moveTo(-16, headY - 4);
    ctx.lineTo(-22, headY + 24);
    ctx.lineTo(10, headY + 18);
    ctx.lineTo(15, headY - 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 3, 16, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
    // Wing ornament
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-10, headY - 10);
    ctx.lineTo(-25, headY - 22);
    ctx.lineTo(-18, headY - 6);
    ctx.closePath();
    ctx.fill();
  } else if (s === 'twin_buns_beret') {
    ctx.beginPath();
    ctx.arc(-14, headY - 10, 7, 0, Math.PI * 2);
    ctx.arc(13, headY - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 3, 15.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    // Pastel beret
    ctx.fillStyle = def.primaryColor;
    ctx.beginPath();
    ctx.ellipse(-2, headY - 15, 19, 7, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.arc(-3, headY - 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  def: FighterDef,
  st: FighterDrawState
) {
  ctx.save();
  ctx.translate(st.x, st.y);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional aura glow when casting special or healing
  if (st.pose === 'special' || st.healActive > 0) {
    const aura = ctx.createRadialGradient(0, -68, 8, 0, -68, 70);
    aura.addColorStop(0, `${st.healActive > 0 ? '#4ade80' : def.auraColor}99`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -68, 70, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(st.facing, 1);

  // KO lying down rotation
  if (st.pose === 'ko') {
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI / 2 + 0.08);
    ctx.translate(0, 56);
  }

  const t = st.animTime;
  const bob = st.pose === 'idle' ? Math.sin(t * 5.2) * 3 : 0;
  const walkSwing = st.pose === 'walk' ? Math.sin(t * 14) : 0;
  const crouchDrop = st.pose === 'block' ? 14 : 0;
  const lean =
    st.pose === 'walk'
      ? 0.09
      : st.pose === 'hit'
        ? -0.22
        : st.pose === 'light'
          ? 0.14
          : st.pose === 'heavy'
            ? 0.24
            : st.pose === 'special'
              ? 0.18
              : 0;

  ctx.translate(0, bob + crouchDrop);
  ctx.rotate(lean);

  const hipY = -48;
  const shoulderY = -96;
  const headY = -120;

  // Hit flash tint helper
  const flash = st.flashHit > 0;

  // Flowing Cape (behind torso)
  if (def.hasCape) {
    const sway = Math.sin(t * 7) * 9 + (st.pose === 'walk' ? 14 : 0);
    ctx.fillStyle = flash ? '#ffffff' : def.capeColor;
    ctx.beginPath();
    ctx.moveTo(-10, shoulderY);
    ctx.quadraticCurveTo(-36 - sway * 0.6, shoulderY + 34, -42 - sway, hipY + 36);
    ctx.lineTo(-10, hipY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, shoulderY);
    ctx.quadraticCurveTo(-36 - sway * 0.6, shoulderY + 34, -42 - sway, hipY + 36);
    ctx.stroke();
  }

  // Flowing Scarf tail (behind neck)
  if (def.hasScarf) {
    const sway = Math.sin(t * 9) * 8 + (st.pose === 'walk' ? 16 : 0);
    ctx.strokeStyle = flash ? '#ffffff' : def.scarfColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 2);
    ctx.quadraticCurveTo(-28 - sway * 0.5, shoulderY + 14, -42 - sway, shoulderY + 4 + Math.cos(t * 8) * 6);
    ctx.stroke();
  }

  // Determine limb angles
  let backLegAngle = walkSwing * -0.48;
  let frontLegAngle = walkSwing * 0.48;
  let backArmAngle = 0.25 + walkSwing * 0.3;
  let frontArmAngle = -0.35 - walkSwing * 0.3;
  let kickOut = false;

  if (st.pose === 'jump') {
    backLegAngle = -0.5;
    frontLegAngle = 0.65;
    backArmAngle = -0.9;
    frontArmAngle = -1.2;
  } else if (st.pose === 'block') {
    backArmAngle = -1.6;
    frontArmAngle = -1.9;
    backLegAngle = -0.25;
    frontLegAngle = 0.25;
  } else if (st.pose === 'light') {
    frontArmAngle = -1.55;
    backArmAngle = 0.4;
  } else if (st.pose === 'heavy') {
    kickOut = true;
    frontLegAngle = -1.35;
    backLegAngle = 0.32;
    frontArmAngle = -0.6;
    backArmAngle = 0.85;
  } else if (st.pose === 'special') {
    frontArmAngle = -1.52;
    backArmAngle = -1.35;
  } else if (st.pose === 'hit') {
    frontArmAngle = 0.7;
    backArmAngle = 0.9;
  }

  const drawLeg = (hipX: number, angle: number, isFront: boolean) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(angle);
    // Leg trouser
    ctx.fillStyle = flash ? '#ffffff' : isFront ? def.pantsColor : def.bootColor;
    drawRoundedRect(ctx, -7, 0, 14, 34, 6);
    ctx.fill();
    // Boot
    ctx.fillStyle = flash ? '#ffffff' : def.bootColor;
    drawRoundedRect(ctx, -8, 28, 20, 14, 5);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-6, 30, 16, 3);
    ctx.restore();
  };

  const drawArm = (sx: number, angle: number, reachBoost: number) => {
    ctx.save();
    ctx.translate(sx, shoulderY + 6);
    ctx.rotate(angle);
    // Sleeve / upper arm
    ctx.fillStyle = flash ? '#ffffff' : def.primaryColor;
    drawRoundedRect(ctx, -6, 0, 12, 28 + reachBoost, 6);
    ctx.fill();
    // Cuff trim
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-6.5, 22 + reachBoost, 13, 4);

    if (def.hasGloves) {
      // Oversized glossy boxing / combat glove!
      ctx.fillStyle = flash ? '#ffffff' : def.gloveColor;
      ctx.beginPath();
      ctx.arc(0, 32 + reachBoost, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Gloss highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-3, 28 + reachBoost, 4, 2.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // Wrist wrap
      ctx.fillStyle = def.secondaryColor;
      ctx.fillRect(-6.5, 20 + reachBoost, 13, 5);
    } else {
      // Clean hand silhouette
      ctx.fillStyle = flash ? '#ffffff' : def.skinColor;
      ctx.beginPath();
      ctx.arc(0, 31 + reachBoost, 6.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Back arm & back leg
  drawArm(-6, backArmAngle, st.pose === 'special' ? 8 : 0);
  drawLeg(-7, backLegAngle, false);

  // Front leg behind/above skirt depending on pose
  if (!kickOut) drawLeg(7, frontLegAngle, true);

  // Skirt / Hakama / Long Coat lower garment for stylish silhouettes
  const isSkirted =
    def.outfitStyle === 'skirt_kimono' ||
    def.outfitStyle === 'biker_skirt' ||
    def.outfitStyle === 'alchemist' ||
    def.outfitStyle === 'empress_gown' ||
    def.outfitStyle === 'valkyrie' ||
    def.outfitStyle === 'skate_coat' ||
    def.outfitStyle === 'mage_cloak';

  if (isSkirted) {
    ctx.fillStyle = flash ? '#ffffff' : def.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-15, hipY - 6);
    ctx.lineTo(15, hipY - 6);
    ctx.lineTo(24, hipY + (def.outfitStyle === 'empress_gown' ? 32 : 20));
    ctx.lineTo(-24, hipY + (def.outfitStyle === 'empress_gown' ? 32 : 20));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-24, hipY + (def.outfitStyle === 'empress_gown' ? 30 : 18));
    ctx.lineTo(24, hipY + (def.outfitStyle === 'empress_gown' ? 30 : 18));
    ctx.stroke();
  } else if (def.outfitStyle === 'trench' || def.outfitStyle === 'kimono' || def.outfitStyle === 'desert_tunic') {
    ctx.fillStyle = flash ? '#ffffff' : def.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-15, hipY - 4);
    ctx.lineTo(15, hipY - 4);
    ctx.lineTo(19, hipY + 26);
    ctx.lineTo(-19, hipY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-16, hipY + 21, 32, 3.5);
  }

  // Torso outfit core
  ctx.fillStyle = flash ? '#ffffff' : def.primaryColor;
  drawRoundedRect(ctx, -16, shoulderY, 32, 50, 10);
  ctx.fill();

  // Inner shirt / vest / kimono lapel details (makes outfits genuinely rich & stylish!)
  ctx.fillStyle = flash ? '#ffffff' : def.secondaryColor;
  if (def.outfitStyle === 'varsity' || def.outfitStyle === 'bomber' || def.outfitStyle === 'trench') {
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY + 2);
    ctx.lineTo(6, shoulderY + 2);
    ctx.lineTo(4, hipY - 4);
    ctx.lineTo(-4, hipY - 4);
    ctx.closePath();
    ctx.fill();
  } else if (def.outfitStyle === 'kimono' || def.outfitStyle === 'skirt_kimono') {
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 2);
    ctx.lineTo(9, shoulderY + 2);
    ctx.lineTo(2, shoulderY + 28);
    ctx.closePath();
    ctx.fill();
  } else if (def.outfitStyle === 'hoodie' || def.outfitStyle === 'crop_hoodie') {
    // Hoodie diagonal stripe & pocket accent
    ctx.fillRect(-12, shoulderY + 14, 24, 5);
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-11, shoulderY + 34, 22, 4);
  } else if (def.outfitStyle === 'tracksuit' || def.outfitStyle === 'biker_skirt') {
    ctx.fillRect(-3, shoulderY + 2, 6, 46);
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-16, shoulderY + 12, 32, 3.5);
    ctx.fillRect(-16, shoulderY + 20, 32, 3.5);
  } else if (def.outfitStyle === 'knight' || def.outfitStyle === 'valkyrie' || def.outfitStyle === 'armor_vest') {
    // Chest plate & shoulder pauldrons
    ctx.fillStyle = flash ? '#ffffff' : def.secondaryColor;
    drawRoundedRect(ctx, -12, shoulderY + 4, 24, 24, 6);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.arc(-14, shoulderY + 6, 8, 0, Math.PI * 2);
    ctx.arc(14, shoulderY + 6, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stylized V-collar / emblem
    ctx.beginPath();
    ctx.moveTo(-7, shoulderY + 2);
    ctx.lineTo(7, shoulderY + 2);
    ctx.lineTo(0, shoulderY + 20);
    ctx.closePath();
    ctx.fill();
  }

  // Waist belt / sash
  ctx.fillStyle = def.accentColor;
  ctx.fillRect(-17, hipY - 9, 34, 7);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4, hipY - 10, 8, 9);

  // Scarf collar ring
  if (def.hasScarf) {
    ctx.fillStyle = def.scarfColor;
    drawRoundedRect(ctx, -15, shoulderY - 5, 30, 11, 5);
    ctx.fill();
  }

  // Kick leg rendered on top when kicking
  if (kickOut) drawLeg(7, frontLegAngle, true);

  // Smooth FACELESS Head (NO eyes, NO nose, NO mouth!)
  ctx.fillStyle = flash ? '#ffffff' : def.skinColor;
  ctx.beginPath();
  ctx.ellipse(0, headY, 15, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Subtle cel-shaded cheek rim for polish without adding a face
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Stylish hairstyle / hat
  drawHair(ctx, def, headY);

  // Front arm (with boxing glove boost during punch!)
  drawArm(6, frontArmAngle, st.pose === 'light' ? 16 : st.pose === 'special' ? 10 : 0);

  // Active energy shield bubble
  if (st.shieldActive > 0) {
    ctx.strokeStyle = def.auraColor;
    ctx.fillStyle = `${def.auraColor}30`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -68, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawArena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorY: number,
  arena: ArenaDef,
  time: number
) {
  // Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, arena.skyTop);
  sky.addColorStop(1, arena.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, floorY);

  if (arena.id === 'rooftop') {
    // Glowing Sunset Sun
    const sun = ctx.createRadialGradient(w * 0.5, floorY - 120, 12, w * 0.5, floorY - 120, 170);
    sun.addColorStop(0, '#fef08a');
    sun.addColorStop(0.4, '#fb923c');
    sun.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(w * 0.5, floorY - 120, 170, 0, Math.PI * 2);
    ctx.fill();
    // City skyline silhouettes
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    const heights = [120, 180, 95, 210, 150, 130, 195, 110, 165, 225, 140, 175];
    const bw = w / heights.length;
    heights.forEach((bh, i) => {
      ctx.fillRect(i * bw + 2, floorY - bh, bw - 4, bh);
      // Warm lit windows
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      for (let wy = floorY - bh + 18; wy < floorY - 24; wy += 24) {
        for (let wx = i * bw + 12; wx < (i + 1) * bw - 14; wx += 18) {
          if ((wx + wy + i) % 3 !== 0) ctx.fillRect(wx, wy, 7, 10);
        }
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    });
    // Rooftop guardrail
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, floorY - 38);
    ctx.lineTo(w, floorY - 38);
    ctx.stroke();
    for (let x = 20; x < w; x += 68) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, floorY - 40, 5, 40);
    }
  } else if (arena.id === 'sakura') {
    // Soft moon
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(w * 0.78, 95, 48, 0, Math.PI * 2);
    ctx.fill();
    // Distant pagoda silhouette
    ctx.fillStyle = 'rgba(63, 25, 58, 0.72)';
    ctx.fillRect(w * 0.44, floorY - 140, 120, 140);
    for (let tier = 0; tier < 3; tier++) {
      const ty = floorY - 110 - tier * 42;
      const tw = 165 - tier * 26;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - tw / 2, ty);
      ctx.lineTo(w * 0.5, ty - 26);
      ctx.lineTo(w * 0.5 + tw / 2, ty);
      ctx.closePath();
      ctx.fill();
    }
    // Cherry blossom canopies on both sides
    for (const cx of [70, 160, w - 70, w - 160]) {
      ctx.fillStyle = '#3b1d2e';
      ctx.fillRect(cx - 10, floorY - 150, 20, 150);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(cx, floorY - 165, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(cx + 18, floorY - 180, 44, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (arena.id === 'cyber') {
    // Perspective neon grid sky backdrop
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(w / 2 + (x - w / 2) * 1.6, floorY);
      ctx.stroke();
    }
    for (let y = 40; y < floorY; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Glowing neon towers
    for (let i = 0; i < 8; i++) {
      const tx = i * (w / 7) - 20;
      const th = 120 + (i % 3) * 65;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(tx, floorY - th, 68, th);
      ctx.strokeStyle = i % 2 === 0 ? '#22d3ee' : '#ec4899';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx, floorY - th, 68, th);
    }
  } else {
    // Desert citadel dunes & arches
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(w * 0.28, 100, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.quadraticCurveTo(w * 0.25, floorY - 125, w * 0.55, floorY - 40);
    ctx.quadraticCurveTo(w * 0.8, floorY - 140, w, floorY - 25);
    ctx.lineTo(w, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(w * 0.36, floorY - 130, w * 0.28, 130);
    // Battlements
    for (let x = w * 0.36; x < w * 0.64; x += 28) {
      ctx.fillRect(x, floorY - 148, 16, 20);
    }
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(w * 0.5, floorY - 10, 38, Math.PI, 0);
    ctx.fill();
  }

  // Drifting ambient particles (petals / sparks / dust)
  ctx.fillStyle = arena.particleColor;
  for (let i = 0; i < 18; i++) {
    const px = ((i * 97 + time * (arena.id === 'sakura' ? 36 : 22)) % (w + 40)) - 20;
    const py = ((i * 53 + Math.sin(time * 2 + i) * 28 + time * (arena.id === 'sakura' ? 28 : 10)) % floorY);
    ctx.globalAlpha = 0.45 + Math.sin(time * 3 + i) * 0.25;
    ctx.beginPath();
    ctx.ellipse(px, py, arena.id === 'sakura' ? 5 : 2.5, arena.id === 'sakura' ? 3 : 2.5, time + i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Arena Floor
  ctx.fillStyle = arena.floorTop;
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.fillStyle = arena.accent;
  ctx.fillRect(0, floorY, w, 4);
  ctx.fillStyle = arena.floorSide;
  ctx.fillRect(0, floorY + 26, w, h - floorY - 26);

  // Subtle perspective floor lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const topX = w * 0.1 + (w * 0.8 * i) / 10;
    const botX = (w * i) / 10;
    ctx.beginPath();
    ctx.moveTo(topX, floorY + 4);
    ctx.lineTo(botX, h);
    ctx.stroke();
  }
}
