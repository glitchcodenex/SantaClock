import { useEffect, useRef } from 'react';
import { drawGiftBox, drawRoundedRect, drawStarShape } from './artwork';
import type { LevelDefinition } from './types';

interface LevelMapCanvasProps {
  level: LevelDefinition;
}

export function LevelMapCanvas({ level }: LevelMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    // Precompute road bounding box
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const s of level.samples) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }

    let lastTime = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Biome-specific royal winter map background
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (level.biome === 'mountain') {
        bg.addColorStop(0, '#0f2544');
        bg.addColorStop(0.5, '#193761');
        bg.addColorStop(1, '#102440');
      } else if (level.biome === 'valley') {
        bg.addColorStop(0, '#132142');
        bg.addColorStop(0.5, '#1d325c');
        bg.addColorStop(1, '#122442');
      } else {
        bg.addColorStop(0, '#0c2620');
        bg.addColorStop(0.5, '#143c32');
        bg.addColorStop(1, '#0b221c');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle map contour grid lines
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 40; gy < h; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Compute clean transform so route fits vertically with generous margins
      const padX = Math.max(66, w * 0.16);
      const padY = Math.max(48, h * 0.12);
      const spanX = Math.max(280, maxX - minX);
      const spanY = Math.max(600, maxY - minY);
      const scale = Math.min((w - padX * 2) / spanX, (h - padY * 2) / spanY);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;

      const toMap = (wx: number, wy: number) => ({
        x: w / 2 + (wx - midX) * scale,
        y: h / 2 + (wy - midY) * scale,
      });

      // Decorative biome contours (mountains / glacier lake / forest groves)
      if (level.biome === 'mountain') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
        for (const [ox, oy, r] of [
          [0.18, 0.35, 62],
          [0.82, 0.28, 70],
          [0.78, 0.72, 58],
          [0.2, 0.78, 52],
        ]) {
          ctx.beginPath();
          ctx.moveTo(w * ox - r, h * oy + r * 0.55);
          ctx.lineTo(w * ox, h * oy - r * 0.7);
          ctx.lineTo(w * ox + r, h * oy + r * 0.55);
          ctx.closePath();
          ctx.fill();
        }
      } else if (level.biome === 'valley') {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.12)';
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.48, w * 0.34, h * 0.18, -0.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.1)';
        for (const [ox, oy, r] of [
          [0.16, 0.26, 48],
          [0.22, 0.62, 56],
          [0.82, 0.36, 52],
          [0.78, 0.72, 60],
        ]) {
          ctx.beginPath();
          ctx.arc(w * ox, h * oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw outer road ribbon
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      level.samples.forEach((s, i) => {
        const p = toMap(s.x, s.y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Stage-colored segments along the route
      for (const stage of level.stages) {
        const sStart = Math.floor(stage.startFrac * (level.samples.length - 1));
        const sEnd = Math.floor(stage.endFrac * (level.samples.length - 1));
        ctx.strokeStyle = stage.accentColor;
        ctx.lineWidth = 10;
        ctx.beginPath();
        for (let i = sStart; i <= sEnd; i++) {
          const p = toMap(level.samples[i].x, level.samples[i].y);
          if (i === sStart) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Dashed golden path centerline
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 9]);
      ctx.lineDashOffset = -elapsed * 18;
      ctx.beginPath();
      level.samples.forEach((s, i) => {
        const p = toMap(s.x, s.y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Stage checkpoint pins & readable labels
      level.stages.forEach((stage, idx) => {
        const sampleIdx = Math.floor((stage.startFrac + 0.08) * (level.samples.length - 1));
        const s = level.samples[sampleIdx];
        const p = toMap(s.x, s.y);
        const side = p.x > w * 0.5 ? -1 : 1;

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = stage.accentColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), p.x, p.y + 0.5);

        // Clean label pointing slightly outward
        const labelX = Math.max(88, Math.min(w - 88, p.x + side * 86));
        ctx.textAlign = side === 1 ? 'left' : 'right';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`Stage ${idx + 1}: ${stage.shortName}`, labelX - side * 52, p.y - 1);
      });

      // Start marker
      const startPt = toMap(level.start.x, level.start.y);
      ctx.fillStyle = '#e8b84b';
      drawRoundedRect(ctx, startPt.x - 28, startPt.y + 10, 56, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('START', startPt.x, startPt.y + 20);

      // Destination house icon + gift preview
      const destPt = toMap(level.destination.x, level.destination.y);
      const destGlow = ctx.createRadialGradient(destPt.x, destPt.y, 6, destPt.x, destPt.y, 38);
      destGlow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      destGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = destGlow;
      ctx.beginPath();
      ctx.arc(destPt.x, destPt.y, 38, 0, Math.PI * 2);
      ctx.fill();

      drawGiftBox(ctx, destPt.x, destPt.y - 2, 26, level.giftType, false, elapsed);
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(`${level.boyName}'s House`, destPt.x, destPt.y - 26);

      // Animated miniature Santa Clock marker traveling the route preview
      const previewFrac = (elapsed * 0.16) % 1;
      const previewIdx = Math.floor(previewFrac * (level.samples.length - 1));
      const ps = level.samples[previewIdx];
      const mp = toMap(ps.x, ps.y);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      drawStarShape(ctx, mp.x, mp.y, 4.2, 2, 5, '#fffbeb');

      // Decorative compass rose top-right
      ctx.save();
      ctx.translate(w - 34, 34);
      ctx.strokeStyle = 'rgba(232, 184, 75, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e8b84b';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(4, 2);
      ctx.lineTo(0, -1);
      ctx.lineTo(-4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', 0, -21);
      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [level]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full rounded-xl border border-amber-300/25 block"
      aria-label={`Route map for ${level.title}`}
    />
  );
}
