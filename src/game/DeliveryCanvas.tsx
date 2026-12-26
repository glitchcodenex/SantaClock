import { useEffect, useRef } from 'react';
import {
  createSnowflakes,
  drawDecoratedPine,
  drawFamilyCharacter,
  drawGiftBox,
  drawRoyalVehicleSide,
  drawRoundedRect,
  updateAndDrawSnow,
} from './artwork';
import { gameAudio } from './audio';
import type { LevelDefinition } from './types';

interface DeliveryCanvasProps {
  level: LevelDefinition;
  snowIntensity: 'light' | 'medium' | 'heavy';
  onAnimationDone: () => void;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export function DeliveryCanvas({ level, snowIntensity, onAnimationDone }: DeliveryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneCalledRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    doneCalledRef.current = false;
    gameAudio.playGiftDelivery();

    let rafId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const snowCount = snowIntensity === 'light' ? 50 : snowIntensity === 'heavy' ? 160 : 100;
    let flakes = createSnowflakes(snowCount, w, h);
    const confetti: Confetti[] = [];
    let confettiSpawned = false;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      flakes = createSnowflakes(snowCount, w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Winter twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, level.skyTop);
      sky.addColorStop(0.65, level.skyBottom);
      sky.addColorStop(1, '#264774');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (let i = 0; i < 32; i++) {
        const sx = ((i * 211) % 1000) / 1000 * w;
        const sy = ((i * 113) % 450) / 1000 * h;
        ctx.fillStyle = `rgba(255, 250, 224, ${0.4 + 0.5 * Math.sin(elapsed * 2.5 + i)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snowy ground
      const groundY = h * 0.68;
      ctx.fillStyle = '#e5eef9';
      ctx.fillRect(0, groundY, w, h - groundY);

      // Cozy decorated family house on the right
      const houseX = Math.min(w * 0.72, w - 130);
      const houseScale = Math.min(1.1, Math.max(0.72, w / 920));
      ctx.save();
      ctx.translate(houseX, groundY);
      ctx.scale(houseScale, houseScale);

      // Warm house porch glow
      const glow = ctx.createRadialGradient(0, -60, 12, 0, -40, 220);
      glow.addColorStop(0, 'rgba(254, 215, 130, 0.55)');
      glow.addColorStop(1, 'rgba(254, 215, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -40, 220, 0, Math.PI * 2);
      ctx.fill();

      // Walls
      ctx.fillStyle = level.houseColor;
      drawRoundedRect(ctx, -120, -155, 240, 155, 10);
      ctx.fill();

      // Snow-covered pitched roof
      ctx.fillStyle = level.roofColor;
      ctx.beginPath();
      ctx.moveTo(-142, -150);
      ctx.lineTo(0, -242);
      ctx.lineTo(142, -150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-142, -150);
      ctx.lineTo(0, -242);
      ctx.lineTo(142, -150);
      ctx.lineTo(122, -142);
      ctx.lineTo(0, -216);
      ctx.lineTo(-122, -142);
      ctx.closePath();
      ctx.fill();

      // Doorway
      ctx.fillStyle = '#3f2011';
      drawRoundedRect(ctx, -28, -90, 56, 90, 6);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(16, -42, 4, 0, Math.PI * 2);
      ctx.fill();

      // Warm lit windows
      for (const wx of [-88, 48]) {
        ctx.fillStyle = '#fde68a';
        drawRoundedRect(ctx, wx, -108, 40, 44, 5);
        ctx.fill();
        ctx.strokeStyle = '#5c2d1b';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Colorful blinking roof string lights
      const bulbCols = ['#fde047', '#ef4444', '#38bdf8', '#4ade80'];
      for (let i = -110; i <= 110; i += 22) {
        ctx.fillStyle = bulbCols[Math.abs(i / 22) % bulbCols.length];
        ctx.globalAlpha = 0.72 + 0.28 * Math.sin(elapsed * 5 + i);
        ctx.beginPath();
        ctx.arc(i, -146, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Decorated evergreen trees
      drawDecoratedPine(ctx, w * 0.1, groundY + 6, Math.min(1.15, h / 600), true, elapsed, false);
      drawDecoratedPine(ctx, Math.min(w * 0.92, w - 36), groundY + 10, Math.min(1.1, h / 620), true, elapsed, false);

      // Phase timings:
      // 0..1.4s: Santa drives in smoothly
      // 1.4..2.8s: Gift box arcs with golden sparkles into Boy's hands
      // 2.8s+: Boy jumps with joy + confetti burst -> trigger completion screen at 3.8s
      const driveT = Math.min(1, elapsed / 1.4);
      const easedDrive = 1 - Math.pow(1 - driveT, 3);
      const vehicleTargetX = Math.max(125, w * 0.29);
      const vehicleX = -180 + (vehicleTargetX + 180) * easedDrive;
      const vehicleScale = Math.min(1.05, Math.max(0.62, w / 960));

      const giftArcT = Math.max(0, Math.min(1, (elapsed - 1.35) / 1.15));
      const giftDelivered = elapsed >= 2.5;

      drawRoyalVehicleSide(
        ctx,
        vehicleX,
        groundY - 2,
        vehicleScale,
        level.giftType,
        elapsed,
        elapsed > 1.35,
        elapsed < 1.35
      );

      // Boy and Father welcoming Santa Clock
      const charScale = Math.min(1.02, Math.max(0.7, h / 680));
      const boyX = Math.max(vehicleTargetX + 135, w * 0.56);
      const fatherX = Math.min(houseX - 24, boyX + 86);

      drawFamilyCharacter(
        ctx,
        fatherX,
        groundY + 16,
        charScale,
        'father',
        level.fatherSweaterColor,
        giftDelivered,
        false,
        elapsed
      );
      drawFamilyCharacter(
        ctx,
        boyX,
        groundY + 20,
        charScale,
        'boy',
        level.boyOutfitColor,
        giftDelivered,
        false,
        elapsed
      );

      // Gift flying smoothly in a golden arc from vehicle to boy
      if (elapsed >= 1.35 && elapsed < 2.5) {
        const startX = vehicleX - 58 * vehicleScale;
        const startY = groundY - 28 * vehicleScale;
        const endX = boyX;
        const endY = groundY - 40 * charScale;
        const gx = startX + (endX - startX) * giftArcT;
        const gy =
          startY + (endY - startY) * giftArcT - Math.sin(giftArcT * Math.PI) * Math.min(145, h * 0.22);
        drawGiftBox(ctx, gx, gy, 36, level.giftType, true, elapsed);
      } else if (giftDelivered) {
        const jump = Math.abs(Math.sin(elapsed * 6.5)) * 18;
        drawGiftBox(ctx, boyX, groundY - 24 * charScale - jump, 32, level.giftType, true, elapsed);
      }

      // Celebratory golden confetti burst upon gift delivery
      if (giftDelivered && !confettiSpawned) {
        confettiSpawned = true;
        gameAudio.playLevelComplete();
        const colors = ['#e8b84b', '#dc2626', '#38bdf8', '#4ade80', '#fef08a'];
        for (let i = 0; i < 65; i++) {
          const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
          const spd = 120 + Math.random() * 260;
          confetti.push({
            x: boyX,
            y: groundY - 56,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            color: colors[i % colors.length],
            size: 4 + Math.random() * 5,
            life: 2.5 + Math.random() * 1.4,
          });
        }
      }

      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life -= dt;
        if (c.life <= 0) {
          confetti.splice(i, 1);
          continue;
        }
        c.vy += 280 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        ctx.fillStyle = c.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
        ctx.fillRect(c.x, c.y, c.size, c.size * 0.7);
      }
      ctx.globalAlpha = 1;

      updateAndDrawSnow(ctx, flakes, w, h, dt, elapsed, -5);

      if (elapsed >= 3.6 && !doneCalledRef.current) {
        doneCalledRef.current = true;
        onAnimationDone();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [level, snowIntensity, onAnimationDone]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute top-6 left-1/2 -translate-x-1/2 text-center pointer-events-none">
        <p className="font-display text-2xl sm:text-3xl font-bold text-amber-200 drop-shadow-lg">
          Delivering {level.giftName}
        </p>
        <p className="text-sm text-slate-100/90 drop-shadow">
          to {level.boyName}&apos;s Home
        </p>
      </div>
    </div>
  );
}
