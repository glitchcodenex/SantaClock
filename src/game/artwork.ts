import type { GiftType, ObstacleItem, SceneryProp } from './types';

export interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  wobble: number;
  phase: number;
}

export function createSnowflakes(count: number, w: number, h: number): Snowflake[] {
  const list: Snowflake[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * Math.max(320, w),
      y: Math.random() * Math.max(320, h),
      r: 1.2 + Math.random() * 2.8,
      vy: 28 + Math.random() * 58,
      vx: -12 + Math.random() * 24,
      alpha: 0.35 + Math.random() * 0.55,
      wobble: 10 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

export function updateAndDrawSnow(
  ctx: CanvasRenderingContext2D,
  flakes: Snowflake[],
  w: number,
  h: number,
  dt: number,
  time: number,
  windOffset = 0
): void {
  ctx.save();
  for (const f of flakes) {
    f.y += f.vy * dt;
    f.x += (f.vx + Math.sin(time * 1.1 + f.phase) * f.wobble * 0.35 + windOffset) * dt;
    if (f.y > h + 8) {
      f.y = -8;
      f.x = Math.random() * w;
    }
    if (f.x < -10) f.x = w + 10;
    if (f.x > w + 10) f.x = -10;

    ctx.fillStyle = `rgba(240, 248, 255, ${f.alpha})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// Draw a miniature glowing Roman-numeral clock emblem
export function drawClockEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9e6';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Tick marks
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = Math.max(1, r * 0.08);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const inner = i % 3 === 0 ? r * 0.52 : r * 0.62;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
    ctx.stroke();
  }

  // Hands
  ctx.strokeStyle = '#1e293b';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.2, r * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(time * 0.3 - Math.PI / 2) * r * 0.42, Math.sin(time * 0.3 - Math.PI / 2) * r * 0.42);
  ctx.stroke();

  ctx.strokeStyle = '#c81e3a';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(time * 1.1 - Math.PI / 3) * r * 0.56, Math.sin(time * 1.1 - Math.PI / 3) * r * 0.56);
  ctx.stroke();

  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// High-craft stylized royal portrait of Santa Clock (original cartoon character)
export function drawSantaClockPortrait(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time = 0,
  wave = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle frost aura behind character
  const aura = ctx.createRadialGradient(0, -10, 12, 0, -10, 118);
  aura.addColorStop(0, 'rgba(232, 184, 75, 0.28)');
  aura.addColorStop(0.55, 'rgba(125, 211, 252, 0.16)');
  aura.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -10, 118, 0, Math.PI * 2);
  ctx.fill();

  // Flowing royal cape behind shoulders
  const capeSway = Math.sin(time * 2.1) * 5;
  ctx.fillStyle = '#8b1228';
  ctx.beginPath();
  ctx.moveTo(-48, 8);
  ctx.quadraticCurveTo(-84 + capeSway, 55, -72 + capeSway, 116);
  ctx.lineTo(72 + capeSway * 0.7, 116);
  ctx.quadraticCurveTo(82 + capeSway * 0.7, 52, 48, 8);
  ctx.closePath();
  ctx.fill();

  // Broad heroic shoulders / royal velvet coat
  const coatGrad = ctx.createLinearGradient(-56, 10, 56, 112);
  coatGrad.addColorStop(0, '#c81e3a');
  coatGrad.addColorStop(0.5, '#9f1239');
  coatGrad.addColorStop(1, '#1e3a5f'); // royal ice-blue lower accent
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-58, 112);
  ctx.quadraticCurveTo(-60, 26, -34, 14);
  ctx.lineTo(34, 14);
  ctx.quadraticCurveTo(60, 26, 58, 112);
  ctx.closePath();
  ctx.fill();

  // White royal fur lapels & center trim
  ctx.fillStyle = '#f1f5f9';
  drawRoundedRect(ctx, -11, 14, 22, 98, 8);
  ctx.fill();

  // Gold embroidered shoulder epaulets (snowflake motif)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 42, 22);
    ctx.fillStyle = '#e8b84b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 7, side * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Royal belt with golden buckle
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-53, 74, 106, 14);
  ctx.strokeStyle = '#e8b84b';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -13, 71, 26, 20, 4);
  ctx.stroke();

  // Pocket clock emblem on chest
  drawClockEmblem(ctx, 26, 46, 11, time);

  // Flowing ice-cyan & gold sash
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-36, 22);
  ctx.quadraticCurveTo(0, 56, 36, 76);
  ctx.stroke();

  // Waving royal arm (optional)
  if (wave) {
    const waveAng = -0.35 + Math.sin(time * 6.5) * 0.25;
    ctx.save();
    ctx.translate(48, 30);
    ctx.rotate(waveAng);
    ctx.fillStyle = '#b91c34';
    drawRoundedRect(ctx, -6, -42, 18, 48, 9);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, -8, -42, 22, 11, 5);
    ctx.fill();
    ctx.fillStyle = '#e2a378';
    ctx.beginPath();
    ctx.arc(3, -49, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Neck
  ctx.fillStyle = '#d49266';
  ctx.fillRect(-13, 0, 26, 22);

  // Heroic face shape (strong jawline, warm charismatic tone)
  const skinGrad = ctx.createLinearGradient(-26, -64, 26, 12);
  skinGrad.addColorStop(0, '#eab28a');
  skinGrad.addColorStop(1, '#d38d60');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.moveTo(-29, -46);
  ctx.quadraticCurveTo(-30, -8, -17, 6);
  ctx.quadraticCurveTo(0, 14, 17, 6);
  ctx.quadraticCurveTo(30, -8, 29, -46);
  ctx.quadraticCurveTo(28, -72, 0, -72);
  ctx.quadraticCurveTo(-28, -72, -29, -46);
  ctx.closePath();
  ctx.fill();

  // Ears
  ctx.fillStyle = '#d38d60';
  ctx.beginPath();
  ctx.ellipse(-30, -35, 6, 10, -0.1, 0, Math.PI * 2);
  ctx.ellipse(30, -35, 6, 10, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Swept royal dark hair with subtle frost silver streaks
  ctx.fillStyle = '#1e1b24';
  ctx.beginPath();
  ctx.moveTo(-31, -40);
  ctx.quadraticCurveTo(-38, -68, -12, -74);
  ctx.quadraticCurveTo(10, -78, 30, -64);
  ctx.quadraticCurveTo(38, -50, 31, -36);
  ctx.lineTo(25, -50);
  ctx.quadraticCurveTo(2, -62, -26, -50);
  ctx.closePath();
  ctx.fill();

  // Stylish Raja-Saab Santa Beard (full, sculpted, frost-tipped ivory & silver)
  const beardGrad = ctx.createLinearGradient(0, -18, 0, 28);
  beardGrad.addColorStop(0, '#334155');
  beardGrad.addColorStop(0.32, '#e2e8f0');
  beardGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = beardGrad;
  ctx.beginPath();
  ctx.moveTo(-29, -28);
  ctx.quadraticCurveTo(-32, 6, -14, 21);
  ctx.quadraticCurveTo(0, 32, 14, 21);
  ctx.quadraticCurveTo(32, 6, 29, -28);
  ctx.quadraticCurveTo(25, -14, 17, -6);
  ctx.quadraticCurveTo(0, 2, -17, -6);
  ctx.quadraticCurveTo(-25, -14, -29, -28);
  ctx.closePath();
  ctx.fill();

  // Sculpted stylish mustache curving upward slightly
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(-12, -21, -24, -10);
  ctx.quadraticCurveTo(-16, -2, -2, -9);
  ctx.quadraticCurveTo(12, -2, 24, -10);
  ctx.quadraticCurveTo(12, -21, 0, -16);
  ctx.closePath();
  ctx.fill();

  // Warm confident smile
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -9, 9.5, 0.15, Math.PI - 0.15);
  ctx.fill();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -9, 10, 0.12, Math.PI - 0.12);
  ctx.stroke();

  // Sculpted nose
  ctx.strokeStyle = '#b46f46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -39);
  ctx.quadraticCurveTo(4, -27, -2, -23);
  ctx.stroke();

  // Expressive charismatic eyes & strong arched brows
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(side * 12, -39, 5.8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b24';
    ctx.beginPath();
    ctx.arc(side * 12, -39, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(side * 12 + 1, -40.2, 1, 0, Math.PI * 2);
    ctx.fill();

    // Confident brow
    ctx.strokeStyle = '#1e1b24';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 5, -46);
    ctx.quadraticCurveTo(side * 12, -50, side * 19, -45);
    ctx.stroke();
  }

  // Royal crimson & gold-trimmed Santa crown hat
  const hatGrad = ctx.createLinearGradient(-34, -84, 34, -52);
  hatGrad.addColorStop(0, '#dc2626');
  hatGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = hatGrad;
  ctx.beginPath();
  ctx.moveTo(-33, -55);
  ctx.quadraticCurveTo(-22, -96, 18, -94);
  ctx.quadraticCurveTo(42, -88, 48, -60);
  ctx.quadraticCurveTo(28, -70, 14, -57);
  ctx.closePath();
  ctx.fill();

  // Fur trim band with subtle gold crown filigree
  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(ctx, -35, -62, 70, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath();
  ctx.moveTo(-18, -58);
  ctx.lineTo(-10, -70);
  ctx.lineTo(-2, -60);
  ctx.lineTo(0, -74);
  ctx.lineTo(2, -60);
  ctx.lineTo(10, -70);
  ctx.lineTo(18, -58);
  ctx.closePath();
  ctx.fill();

  // Frosty pom-pom
  ctx.fillStyle = '#f0f9ff';
  ctx.beginPath();
  ctx.arc(49, -59, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Frost sparkle highlight near collar
  const sparkle = 0.5 + 0.5 * Math.sin(time * 3.8);
  ctx.fillStyle = `rgba(186, 230, 253, ${0.4 + sparkle * 0.5})`;
  ctx.beginPath();
  ctx.arc(-44, 42, 2.8 + sparkle * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw a wrapped gift box or specific toy inside aura
export function drawGiftBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  giftType: GiftType,
  glow = true,
  time = 0
): void {
  ctx.save();
  ctx.translate(x, y);

  if (glow) {
    const pulse = 0.8 + 0.2 * Math.sin(time * 4);
    const g = ctx.createRadialGradient(0, 0, size * 0.15, 0, 0, size * 1.15);
    g.addColorStop(0, `rgba(232, 184, 75, ${0.45 * pulse})`);
    g.addColorStop(1, 'rgba(232, 184, 75, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  const boxColors: Record<GiftType, { body: string; ribbon: string; lid: string }> = {
    train: { body: '#b91c34', ribbon: '#e8b84b', lid: '#dc2626' },
    telescope: { body: '#1e3a8a', ribbon: '#7dd3fc', lid: '#2563eb' },
    musicbox: { body: '#0f766e', ribbon: '#f5d061', lid: '#14b8a6' },
  };
  const col = boxColors[giftType];

  // Box base
  ctx.fillStyle = col.body;
  drawRoundedRect(ctx, -size * 0.45, -size * 0.28, size * 0.9, size * 0.68, size * 0.08);
  ctx.fill();

  // Lid
  ctx.fillStyle = col.lid;
  drawRoundedRect(ctx, -size * 0.5, -size * 0.44, size, size * 0.22, size * 0.06);
  ctx.fill();

  // Ribbons
  ctx.fillStyle = col.ribbon;
  ctx.fillRect(-size * 0.09, -size * 0.44, size * 0.18, size * 0.84);
  ctx.fillRect(-size * 0.45, -size * 0.03, size * 0.9, size * 0.14);

  // Top bow
  ctx.strokeStyle = col.ribbon;
  ctx.lineWidth = Math.max(2.5, size * 0.1);
  ctx.beginPath();
  ctx.ellipse(-size * 0.16, -size * 0.5, size * 0.15, size * 0.09, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(size * 0.16, -size * 0.5, size * 0.15, size * 0.09, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

// Top-down Royal Clockwork Sleigh-Cruiser for the playable driving engine
export function drawRoyalVehicleTopDown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  steerAngle: number,
  speedNorm: number,
  boosting: boolean,
  braking: boolean,
  giftType: GiftType,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2); // vehicle artwork faces UP (-Y)

  // Soft ground shadow
  ctx.fillStyle = 'rgba(8, 18, 36, 0.38)';
  ctx.beginPath();
  ctx.ellipse(4, 5, 25, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Headlight beams forward
  const beamLen = boosting ? 205 : 155;
  for (const hx of [-13, 13]) {
    const beam = ctx.createLinearGradient(hx, -34, hx, -34 - beamLen);
    beam.addColorStop(0, 'rgba(255, 243, 196, 0.52)');
    beam.addColorStop(0.5, 'rgba(254, 240, 138, 0.16)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(hx - 6, -34);
    ctx.lineTo(hx - 34, -34 - beamLen);
    ctx.lineTo(hx + 34, -34 - beamLen);
    ctx.lineTo(hx + 6, -34);
    ctx.closePath();
    ctx.fill();
  }

  // Boost exhaust flame jet
  if (boosting) {
    const flick = 0.8 + Math.random() * 0.4;
    for (const ex of [-10, 10]) {
      const f = ctx.createLinearGradient(ex, 36, ex, 36 + 34 * flick);
      f.addColorStop(0, '#fef08a');
      f.addColorStop(0.45, '#7dd3fc');
      f.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.moveTo(ex - 6, 36);
      ctx.lineTo(ex, 36 + 38 * flick);
      ctx.lineTo(ex + 6, 36);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Golden side sleigh-runners (trim rails)
  ctx.strokeStyle = '#e8b84b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.quadraticCurveTo(-28, -40, -18, -44);
  ctx.moveTo(22, -26);
  ctx.quadraticCurveTo(28, -40, 18, -44);
  ctx.stroke();

  // Four wheels (front two pivot with steering!)
  const drawWheel = (wx: number, wy: number, rot: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(rot);
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -4.5, -9, 9, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#e8b84b';
    ctx.fillRect(-5, -2.5, 10, 5);
    ctx.restore();
  };
  drawWheel(-22, -18, steerAngle * 0.55);
  drawWheel(22, -18, steerAngle * 0.55);
  drawWheel(-23, 21, 0);
  drawWheel(23, 21, 0);

  // Main chassis body — ornate crimson & deep royal navy roadster
  const bodyGrad = ctx.createLinearGradient(-21, -38, 21, 38);
  bodyGrad.addColorStop(0, '#dc2626');
  bodyGrad.addColorStop(0.5, '#a11630');
  bodyGrad.addColorStop(1, '#6f0f24');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-16, -34);
  ctx.quadraticCurveTo(0, -42, 16, -34);
  ctx.lineTo(20, -12);
  ctx.lineTo(21, 28);
  ctx.quadraticCurveTo(0, 40, -21, 28);
  ctx.lineTo(-20, -12);
  ctx.closePath();
  ctx.fill();

  // Antique gold pinstripe border
  ctx.strokeStyle = '#e8b84b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Hood ivory stripe & miniature clock emblem on nose
  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(ctx, -5.5, -34, 11, 22, 4);
  ctx.fill();
  drawClockEmblem(ctx, 0, -24, 6.2, time);

  // Glowing golden headlights
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(-13, -34, 4.8, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(13, -34, 4.8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Windshield (frosted sky tint)
  const glassGrad = ctx.createLinearGradient(-15, -14, 15, -6);
  glassGrad.addColorStop(0, '#bae6fd');
  glassGrad.addColorStop(0.5, '#e0f2fe');
  glassGrad.addColorStop(1, '#7dd3fc');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(-15, -12);
  ctx.quadraticCurveTo(0, -17, 15, -12);
  ctx.lineTo(13, -5);
  ctx.quadraticCurveTo(0, -9, -13, -5);
  ctx.closePath();
  ctx.fill();

  // Interior dark velvet cabin
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -15, -6, 30, 24, 6);
  ctx.fill();

  // Gift cargo in the back seat (requested level gift glows softly!)
  drawGiftBox(ctx, 0, 14, 18, giftType, true, time);

  // Fluttering royal white-trimmed crimson scarf behind Santa Clock
  const sway = Math.sin(time * (6 + Math.abs(speedNorm) * 8)) * (2 + Math.abs(speedNorm) * 4);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.quadraticCurveTo(-8 + sway, 10, -4 + sway * 1.4, 18 + Math.abs(speedNorm) * 6);
  ctx.stroke();

  // Santa Clock visible seated at the wheel (top-down shoulders + iconic hat)
  ctx.fillStyle = '#f1f5f9'; // fur shoulders
  ctx.beginPath();
  ctx.ellipse(0, -1, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b91c34'; // hat crown
  ctx.beginPath();
  ctx.arc(0, -2, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8b84b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -2, 8.2, Math.PI * 0.1, Math.PI * 0.9);
  ctx.stroke();
  // Pom-pom
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(7, 3, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Rear tail lights / bright brake glow
  for (const tx of [-13, 13]) {
    ctx.fillStyle = braking ? '#ff2a4b' : '#991b1b';
    ctx.beginPath();
    ctx.ellipse(tx, 31, braking ? 5.5 : 3.8, braking ? 3.2 : 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (braking) {
      ctx.fillStyle = 'rgba(255, 65, 90, 0.42)';
      ctx.beginPath();
      ctx.arc(tx, 33, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// Side-view heroic Royal Christmas Vehicle for Intro Reveal & Delivery scenes
export function drawRoyalVehicleSide(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  giftType: GiftType,
  time: number,
  waveSanta = false,
  showGift = true
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * 3.5) * 1.6;

  // Snow shadow
  ctx.fillStyle = 'rgba(10, 22, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 44, 132, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // Rear glowing sleigh fin & golden spoiler
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath();
  ctx.moveTo(-112, -10);
  ctx.quadraticCurveTo(-136, -34, -124, -46);
  ctx.quadraticCurveTo(-104, -36, -92, -8);
  ctx.closePath();
  ctx.fill();

  // Santa Clock seated in open-top royal roadster
  drawSantaClockPortrait(ctx, -18, -50, 0.56, time, waveSanta);

  // Gift resting in back cargo velvet bed
  if (showGift) {
    drawGiftBox(ctx, -78, -24, 38, giftType, true, time);
  }

  // Body silhouette
  const g = ctx.createLinearGradient(-120, -18, 120, 32);
  g.addColorStop(0, '#8b1228');
  g.addColorStop(0.5, '#c81e3a');
  g.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-118, 18);
  ctx.lineTo(-108, -16);
  ctx.quadraticCurveTo(-70, -18, -42, -10);
  ctx.lineTo(14, -10);
  ctx.quadraticCurveTo(38, -26, 86, -12);
  ctx.quadraticCurveTo(124, -4, 126, 20);
  ctx.lineTo(118, 28);
  ctx.lineTo(-118, 28);
  ctx.closePath();
  ctx.fill();

  // Gold royal trim & runner bar
  ctx.strokeStyle = '#e8b84b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-114, 18);
  ctx.lineTo(120, 18);
  ctx.stroke();

  // Frosty curved windshield
  ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
  ctx.beginPath();
  ctx.moveTo(16, -10);
  ctx.lineTo(36, -42);
  ctx.lineTo(44, -42);
  ctx.lineTo(32, -10);
  ctx.closePath();
  ctx.fill();

  // Side clock emblem medallion
  drawClockEmblem(ctx, 20, 4, 15, time);

  // Headlight glow
  const hl = ctx.createRadialGradient(126, 4, 4, 148, 4, 65);
  hl.addColorStop(0, 'rgba(254, 249, 195, 0.9)');
  hl.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.arc(138, 4, 65, 0, Math.PI * 2);
  ctx.fill();

  // Wheels
  const drawSideWheel = (wx: number) => {
    ctx.save();
    ctx.translate(wx, 28);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8b84b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawSideWheel(-68);
  drawSideWheel(76);

  ctx.restore();
}

// Draw cozy boy or father character for story intro and gift delivery
export function drawFamilyCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  role: 'boy' | 'father',
  outfitColor: string,
  happy = false,
  talking = false,
  time = 0
): void {
  ctx.save();
  const jump = happy ? Math.abs(Math.sin(time * 6.5)) * 18 : 0;
  ctx.translate(x, y - jump);
  ctx.scale(scale, scale);

  const isBoy = role === 'boy';
  const bodyH = isBoy ? 52 : 82;
  const headY = isBoy ? -66 : -100;
  const headR = isBoy ? 22 : 25;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, jump + 4, isBoy ? 22 : 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -14, -22, 11, 26, 4);
  ctx.fill();
  drawRoundedRect(ctx, 3, -22, 11, 26, 4);
  ctx.fill();

  // Sweater / coat torso
  ctx.fillStyle = outfitColor;
  drawRoundedRect(ctx, isBoy ? -20 : -26, -bodyH, isBoy ? 40 : 52, bodyH - 14, 12);
  ctx.fill();

  // Cozy festive sweater stripe
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(isBoy ? -20 : -26, -bodyH + 18, isBoy ? 40 : 52, 6);
  ctx.fillStyle = '#e8b84b';
  ctx.fillRect(isBoy ? -20 : -26, -bodyH + 24, isBoy ? 40 : 52, 3);

  // Arms
  ctx.strokeStyle = outfitColor;
  ctx.lineWidth = isBoy ? 10 : 12;
  ctx.lineCap = 'round';
  const armRaise = happy ? -18 : 0;
  ctx.beginPath();
  ctx.moveTo(isBoy ? -18 : -24, -bodyH + 12);
  ctx.lineTo(isBoy ? -34 : -42, -bodyH + 26 + armRaise);
  ctx.moveTo(isBoy ? 18 : 24, -bodyH + 12);
  ctx.lineTo(isBoy ? 34 : 42, -bodyH + 26 + armRaise);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#e3a87d';
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#1f1b24';
  ctx.beginPath();
  ctx.arc(0, headY - 4, headR + 1, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();

  // Father gentle mustache
  if (!isBoy) {
    ctx.fillStyle = '#1f1b24';
    ctx.beginPath();
    ctx.ellipse(-6, headY + 9, 7, 3, -0.15, 0, Math.PI * 2);
    ctx.ellipse(6, headY + 9, 7, 3, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(-8, headY - 2, 2.7, 0, Math.PI * 2);
  ctx.arc(8, headY - 2, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(248, 113, 113, 0.35)';
  ctx.beginPath();
  ctx.arc(-13, headY + 5, 4, 0, Math.PI * 2);
  ctx.arc(13, headY + 5, 4, 0, Math.PI * 2);
  ctx.fill();

  // Mouth (animated when talking or happy)
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  if (talking && Math.sin(time * 14) > 0) {
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(0, headY + 12, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, headY + 8, happy ? 9 : 6, 0.18, Math.PI - 0.18);
    ctx.stroke();
  }

  ctx.restore();
}

// Draw Decorated Christmas Tree (used indoors, roadside, and at destination house)
export function drawDecoratedPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  decorated: boolean,
  time: number,
  topDown = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (topDown) {
    // Shadow
    ctx.fillStyle = 'rgba(8, 20, 38, 0.32)';
    ctx.beginPath();
    ctx.ellipse(6, 7, 32, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered pine canopy star-circles
    const layers = [
      { r: 32, c: '#0d4a35', s: '#dbeafe' },
      { r: 23, c: '#156045', s: '#e0f2fe' },
      { r: 14, c: '#1d7a58', s: '#f8fafc' },
    ];
    for (const l of layers) {
      ctx.fillStyle = l.c;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rad = i % 2 === 0 ? l.r : l.r * 0.7;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Snow dusting cap on north-west side
      ctx.fillStyle = l.s;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.arc(-l.r * 0.14, -l.r * 0.16, l.r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (decorated) {
      const colors = ['#facc15', '#ef4444', '#38bdf8', '#f472b6'];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const blink = 0.65 + 0.35 * Math.sin(time * 4 + i * 1.4);
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = blink;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 19, Math.sin(a) * 19, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Golden top star
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Upright tree (used in story room, delivery scene, and menu backdrop)
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-12, -16, 24, 24);

    const tiers = [
      { y: -12, w: 66, h: 68, c: '#0d4a35' },
      { y: -56, w: 52, h: 60, c: '#146246' },
      { y: -96, w: 38, h: 52, c: '#1c7c59' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.c;
      ctx.beginPath();
      ctx.moveTo(0, t.y - t.h);
      ctx.lineTo(-t.w, t.y);
      ctx.lineTo(t.w, t.y);
      ctx.closePath();
      ctx.fill();

      // Soft snow tips
      ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, t.y - t.h);
      ctx.lineTo(-t.w * 0.38, t.y - t.h * 0.56);
      ctx.lineTo(t.w * 0.38, t.y - t.h * 0.56);
      ctx.closePath();
      ctx.fill();
    }

    if (decorated) {
      const lights = [
        [-28, -28],
        [0, -24],
        [28, -28],
        [-22, -68],
        [10, -64],
        [22, -70],
        [-10, -104],
        [12, -102],
      ];
      const colors = ['#facc15', '#f87171', '#38bdf8', '#fb923c'];
      lights.forEach(([lx, ly], i) => {
        const pulse = 0.65 + 0.35 * Math.sin(time * 4.5 + i);
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(lx, ly, 4.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      // Glowing gold star topper
      drawStarShape(ctx, 0, -152, 13, 6, 5, '#fde047');
    }
  }

  ctx.restore();
}

export function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Draw top-down scenery prop on the driving canvas
export function drawSceneryProp(
  ctx: CanvasRenderingContext2D,
  prop: SceneryProp,
  time: number
): void {
  ctx.save();
  switch (prop.kind) {
    case 'pine':
      drawDecoratedPine(ctx, prop.x, prop.y, prop.scale, false, time, true);
      break;
    case 'decoratedTree':
      drawDecoratedPine(ctx, prop.x, prop.y, prop.scale * 1.08, true, time, true);
      break;
    case 'lantern': {
      ctx.translate(prop.x, prop.y);
      const glowColor =
        prop.variant === 1
          ? 'rgba(125, 211, 252, 0.36)'
          : prop.variant === 2
          ? 'rgba(110, 231, 183, 0.34)'
          : 'rgba(253, 224, 71, 0.38)';
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      g.addColorStop(0, glowColor);
      g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'candyBeacon': {
      ctx.translate(prop.x, prop.y);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      g.addColorStop(0, 'rgba(248, 113, 113, 0.35)');
      g.addColorStop(1, 'rgba(248, 113, 113, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'icePeak': {
      ctx.translate(prop.x, prop.y);
      ctx.scale(prop.scale, prop.scale);
      ctx.fillStyle = 'rgba(12, 34, 62, 0.32)';
      ctx.beginPath();
      ctx.ellipse(6, 8, 30, 26, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(26, 10);
      ctx.lineTo(4, 28);
      ctx.lineTo(-24, 14);
      ctx.lineTo(-18, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(-18, -14);
      ctx.lineTo(4, 6);
      ctx.lineTo(14, -8);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'waterfallPool': {
      ctx.translate(prop.x, prop.y);
      ctx.scale(prop.scale, prop.scale);
      const shimmer = 0.5 + 0.5 * Math.sin(time * 3 + prop.variant);
      const g = ctx.createLinearGradient(-50, -35, 50, 35);
      g.addColorStop(0, '#0ea5e9');
      g.addColorStop(0.5, '#7dd3fc');
      g.addColorStop(1, '#0284c7');
      ctx.fillStyle = g;
      drawRoundedRect(ctx, -46, -68, 92, 136, 28);
      ctx.fill();
      ctx.fillStyle = `rgba(240, 249, 255, ${0.38 + shimmer * 0.25})`;
      for (let i = -2; i <= 2; i++) {
        const yOff = ((time * 55 + i * 28) % 100) - 50;
        ctx.fillRect(-30 + i * 14, yOff, 5, 24);
      }
      // Ice foam crest
      ctx.fillStyle = 'rgba(240, 249, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, -52, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'snowRock': {
      ctx.translate(prop.x, prop.y);
      ctx.scale(prop.scale, prop.scale);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 17, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(-4, -5, 16, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cottage': {
      ctx.translate(prop.x, prop.y);
      ctx.scale(prop.scale, prop.scale);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      drawRoundedRect(ctx, -34, -22, 74, 54, 8);
      ctx.fill();
      ctx.fillStyle = prop.variant % 2 === 0 ? '#7f1d1d' : '#1e3a5f';
      drawRoundedRect(ctx, -38, -28, 76, 56, 8);
      ctx.fill();
      // Snow-covered pitched roof ridge
      ctx.fillStyle = '#f1f5f9';
      drawRoundedRect(ctx, -40, -30, 80, 28, 6);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-36, -2);
      ctx.lineTo(36, -2);
      ctx.stroke();
      // Warm glow lights around eaves
      const cols = ['#fde047', '#ef4444', '#38bdf8', '#fde047'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.arc(-27 + i * 18, 28, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'stall': {
      ctx.translate(prop.x, prop.y);
      ctx.fillStyle = '#b91c34';
      drawRoundedRect(ctx, -28, -16, 56, 32, 6);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      for (let i = -20; i <= 20; i += 14) {
        ctx.fillRect(i - 4, -16, 8, 32);
      }
      break;
    }
    case 'deer': {
      ctx.translate(prop.x, prop.y);
      const bob = Math.sin(time * 2.5 + prop.x * 0.01) * 2;
      ctx.translate(0, bob);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(prop.side * -11, -3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(prop.side * -12, -7);
      ctx.lineTo(prop.side * -16, -15);
      ctx.moveTo(prop.side * -10, -7);
      ctx.lineTo(prop.side * -8, -14);
      ctx.stroke();
      break;
    }
    case 'clockArch': {
      // Drawn over the road as a festive royal banner gate
      ctx.translate(prop.x, prop.y);
      ctx.rotate(prop.rotation);
      const span = 128 * prop.scale;
      ctx.strokeStyle = '#e8b84b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-span, 0);
      ctx.lineTo(span, 0);
      ctx.stroke();
      // Hanging colorful lights along arch
      const bulbColors = ['#fde047', '#ef4444', '#38bdf8', '#4ade80'];
      for (let i = -4; i <= 4; i++) {
        const bx = (i / 4.5) * span;
        const glow = 0.7 + 0.3 * Math.sin(time * 4 + i);
        ctx.fillStyle = bulbColors[(i + 8) % bulbColors.length];
        ctx.globalAlpha = glow;
        ctx.beginPath();
        ctx.arc(bx, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Pillars
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-span - 8, -9, 16, 18);
      ctx.fillRect(span - 8, -9, 16, 18);
      drawClockEmblem(ctx, 0, 0, 12, time);
      break;
    }
  }
  ctx.restore();
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: ObstacleItem,
  time: number
): void {
  ctx.save();
  ctx.translate(obs.x, obs.y);

  // Soft shadow
  ctx.fillStyle = 'rgba(10, 22, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 5, obs.radius, obs.radius * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (obs.kind) {
    case 'snowdrift': {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(0, 2, obs.radius, obs.radius * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(-4, -3, obs.radius * 0.7, obs.radius * 0.48, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'iceCrystal': {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + obs.phase;
        const r = i % 2 === 0 ? obs.radius : obs.radius * 0.6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(-3, -4, obs.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rock': {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, 0, obs.radius, obs.radius * 0.8, obs.angle * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(-4, -5, obs.radius * 0.65, obs.radius * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'snowman': {
      const wobble = Math.sin(time * 2.4 + obs.phase) * 0.08;
      ctx.rotate(wobble);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444'; // scarf ring
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -3, obs.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316'; // carrot nose
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(8, -10);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b'; // top hat
      ctx.beginPath();
      ctx.arc(-1, -4, obs.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rollingSnowball': {
      ctx.rotate(time * 4 + obs.phase);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 0.62, 0, Math.PI * 1.3);
      ctx.stroke();
      break;
    }
    case 'log': {
      ctx.rotate(obs.angle);
      ctx.fillStyle = '#5c3a21';
      drawRoundedRect(ctx, -obs.radius * 1.15, -obs.radius * 0.45, obs.radius * 2.3, obs.radius * 0.9, 8);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-obs.radius * 0.7, -obs.radius * 0.44, obs.radius * 1.4, obs.radius * 0.3);
      break;
    }
    case 'crate': {
      ctx.fillStyle = '#92400e';
      drawRoundedRect(ctx, -obs.radius * 0.85, -obs.radius * 0.85, obs.radius * 1.7, obs.radius * 1.7, 5);
      ctx.fill();
      ctx.strokeStyle = '#e8b84b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-obs.radius * 0.62, -obs.radius * 0.62, obs.radius * 1.24, obs.radius * 1.24);
      break;
    }
  }
  ctx.restore();
}

// Collectible Golden Clock-Star
export function drawClockStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  time: number
): void {
  const pulse = 0.85 + 0.15 * Math.sin(time * 4.5 + phase);
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3 + phase) * 3);
  ctx.scale(pulse, pulse);

  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  g.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
  g.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  drawStarShape(ctx, 0, 0, 14, 7, 5, '#e8b84b');
  drawStarShape(ctx, 0, 0, 9, 4.5, 5, '#fef9c3');
  ctx.restore();
}

// Draw destination Boy's Decorated Christmas House (top-down plaza view)
export function drawDestinationHouseTopDown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  houseColor: string,
  roofColor: string,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Warm welcoming arrival zone beacon circle on road
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.5);
  ctx.strokeStyle = `rgba(232, 184, 75, ${pulse})`;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 62, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const zoneGlow = ctx.createRadialGradient(0, 62, 12, 0, 62, 74);
  zoneGlow.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
  zoneGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = zoneGlow;
  ctx.beginPath();
  ctx.arc(0, 62, 74, 0, Math.PI * 2);
  ctx.fill();

  // Warm light spill from front porch
  const porchGlow = ctx.createRadialGradient(0, -10, 6, 0, 10, 125);
  porchGlow.addColorStop(0, 'rgba(254, 215, 130, 0.55)');
  porchGlow.addColorStop(1, 'rgba(254, 215, 130, 0)');
  ctx.fillStyle = porchGlow;
  ctx.beginPath();
  ctx.arc(0, 10, 125, 0, Math.PI * 2);
  ctx.fill();

  // House walls
  ctx.fillStyle = houseColor;
  drawRoundedRect(ctx, -92, -138, 184, 118, 12);
  ctx.fill();

  // Roof covered in winter snow
  ctx.fillStyle = roofColor;
  drawRoundedRect(ctx, -98, -144, 196, 86, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  drawRoundedRect(ctx, -92, -140, 184, 52, 10);
  ctx.fill();

  // Chimney
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(52, -134, 24, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(50, -136, 28, 7);

  // Twinkling Christmas string lights across eaves
  const bulbColors = ['#fde047', '#ef4444', '#38bdf8', '#4ade80'];
  for (let i = -80; i <= 80; i += 16) {
    ctx.fillStyle = bulbColors[(Math.abs(i / 16)) % bulbColors.length];
    ctx.globalAlpha = 0.72 + 0.28 * Math.sin(time * 5 + i);
    ctx.beginPath();
    ctx.arc(i, -56, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Decorated porch pine trees
  drawDecoratedPine(ctx, -78, -2, 0.72, true, time, true);
  drawDecoratedPine(ctx, 78, -2, 0.72, true, time, true);

  // Label banner on ground
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('DELIVERY HOME', 0, 66);

  ctx.restore();
}

// Fluffy storybook cloud bank used for cinematic transitions
export function drawCloudBank(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  coverage: number // 0 = open, 1 = fully covered
): void {
  if (coverage <= 0.01) return;
  ctx.save();
  const leftX = -w * 0.6 + coverage * (w * 0.78);
  const rightX = w * 1.6 - coverage * (w * 0.78);

  const drawPuffCluster = (cx: number) => {
    const puffs = [
      { ox: 0, oy: 0.15, r: 0.34 },
      { ox: 0.18, oy: 0.48, r: 0.38 },
      { ox: -0.14, oy: 0.56, r: 0.36 },
      { ox: 0.05, oy: 0.88, r: 0.4 },
      { ox: 0.24, oy: 0.12, r: 0.28 },
      { ox: -0.22, oy: 0.24, r: 0.32 },
      { ox: 0.18, oy: 0.84, r: 0.33 },
    ];
    const baseR = Math.max(w, h);
    ctx.fillStyle = 'rgba(203, 224, 248, 0.94)';
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(cx + p.ox * w * 0.42, p.oy * h + 16, p.r * baseR * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(248, 251, 255, 0.97)';
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(cx + p.ox * w * 0.42, p.oy * h, p.r * baseR * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawPuffCluster(leftX);
  drawPuffCluster(rightX);
  ctx.restore();
}
