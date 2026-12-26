import { useEffect, useRef } from 'react';
import {
  createSnowflakes,
  drawDecoratedPine,
  drawRoyalVehicleSide,
  drawRoundedRect,
  updateAndDrawSnow,
} from './artwork';

interface MenuBackdropCanvasProps {
  snowIntensity: 'light' | 'medium' | 'heavy';
}

export function MenuBackdropCanvas({ snowIntensity }: MenuBackdropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const snowCount = snowIntensity === 'light' ? 55 : snowIntensity === 'heavy' ? 170 : 110;
    let flakes = createSnowflakes(snowCount, w, h);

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

      // Royal winter midnight gradient sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#071426');
      sky.addColorStop(0.55, '#132a4f');
      sky.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197) % 1000) / 1000 * w;
        const sy = ((i * 131) % 480) / 1000 * h;
        const twinkle = 0.4 + 0.6 * Math.sin(elapsed * 2 + i * 1.7);
        ctx.fillStyle = `rgba(255, 250, 224, ${twinkle * 0.7})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing full winter moon
      const moonX = w * 0.76;
      const moonY = h * 0.21;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 160);
      moonGlow.addColorStop(0, 'rgba(254, 249, 195, 0.45)');
      moonGlow.addColorStop(0.5, 'rgba(186, 230, 253, 0.14)');
      moonGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 160, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 36, 0, Math.PI * 2);
      ctx.fill();

      // Subtle drifting winter clouds
      for (let c = 0; c < 4; c++) {
        const cx = ((c * 0.34 * w + elapsed * (8 + c * 3)) % (w + 320)) - 160;
        const cy = h * (0.14 + (c % 2) * 0.09);
        ctx.fillStyle = 'rgba(203, 224, 248, 0.1)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 110, 28, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 48, cy + 6, 65, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 56, cy + 6, 72, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far snowy mountain peaks
      const drawMountainRange = (baseY: number, amp: number, color: string, snowColor: string, speed: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        const step = Math.max(80, w / 8);
        for (let x = -step; x <= w + step; x += step) {
          const idx = Math.floor(x / step);
          const peakH = amp * (0.55 + 0.45 * Math.abs(Math.sin(idx * 1.9 + speed)));
          ctx.lineTo(x + step * 0.5, baseY - peakH);
          ctx.lineTo(x + step, baseY);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Snow caps
        ctx.fillStyle = snowColor;
        for (let x = -step; x <= w + step; x += step) {
          const idx = Math.floor(x / step);
          const peakH = amp * (0.55 + 0.45 * Math.abs(Math.sin(idx * 1.9 + speed)));
          ctx.beginPath();
          ctx.moveTo(x + step * 0.5, baseY - peakH);
          ctx.lineTo(x + step * 0.34, baseY - peakH * 0.65);
          ctx.lineTo(x + step * 0.5, baseY - peakH * 0.72);
          ctx.lineTo(x + step * 0.66, baseY - peakH * 0.62);
          ctx.closePath();
          ctx.fill();
        }
      };

      drawMountainRange(h * 0.74, h * 0.28, '#1b355c', 'rgba(226, 232, 240, 0.38)', 0.5);
      drawMountainRange(h * 0.8, h * 0.2, '#132847', 'rgba(241, 245, 249, 0.52)', 2.2);

      // Gentle snowy foreground hills & road ribbon
      ctx.fillStyle = '#d9e6f6';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.81);
      ctx.quadraticCurveTo(w * 0.25, h * 0.76, w * 0.52, h * 0.82);
      ctx.quadraticCurveTo(w * 0.82, h * 0.87, w, h * 0.79);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Foreground road
      const roadY = h * 0.88;
      ctx.fillStyle = '#2c415e';
      ctx.fillRect(0, roadY - 22, w, 46);
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
      ctx.lineWidth = 3;
      ctx.setLineDash([28, 22]);
      ctx.lineDashOffset = elapsed * 40;
      ctx.beginPath();
      ctx.moveTo(0, roadY);
      ctx.lineTo(w, roadY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Distant cozy glowing Christmas cottages along hillside
      const drawTinyHouse = (hx: number, hy: number, sc: number) => {
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(sc, sc);
        ctx.fillStyle = '#6f1d28';
        drawRoundedRect(ctx, -28, -22, 56, 36, 4);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-34, -20);
        ctx.lineTo(0, -44);
        ctx.lineTo(34, -20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(-16, -12, 11, 11);
        ctx.fillRect(5, -12, 11, 11);
        ctx.restore();
      };
      drawTinyHouse(w * 0.14, h * 0.8, 0.85);
      drawTinyHouse(w * 0.86, h * 0.81, 0.92);

      // Decorated evergreen trees framing edges
      drawDecoratedPine(ctx, w * 0.06, h * 0.84, Math.min(1.1, h / 680), true, elapsed, false);
      drawDecoratedPine(ctx, w * 0.93, h * 0.85, Math.min(1.15, h / 650), true, elapsed, false);

      // Santa Clock cruising gently across the mountain road (background ambiance)
      const carX = ((elapsed * 72) % (w + 460)) - 230;
      const carScale = Math.max(0.46, Math.min(0.68, w / 1600));
      drawRoyalVehicleSide(ctx, carX, roadY - 12, carScale, 'train', elapsed, true, true);

      // Soft atmospheric scrim so foreground title UI always reads with crisp contrast
      const scrim = ctx.createRadialGradient(w * 0.5, h * 0.45, 60, w * 0.5, h * 0.45, Math.max(w, h) * 0.65);
      scrim.addColorStop(0, 'rgba(7, 20, 38, 0.45)');
      scrim.addColorStop(1, 'rgba(7, 20, 38, 0.62)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      // Continuous gentle snowfall across entire screen
      updateAndDrawSnow(ctx, flakes, w, h, dt, elapsed, -6);

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [snowIntensity]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 h-full w-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
