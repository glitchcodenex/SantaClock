import { useEffect, useRef } from 'react';
import { drawSantaClockPortrait } from '../game/artwork';

interface SantaCrestProps {
  size?: number;
}

export function SantaCrest({ size = 128 }: SantaCrestProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Royal emblem circle backdrop
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.45;
      const bg = ctx.createRadialGradient(cx, cy - r * 0.2, 6, cx, cy, r);
      bg.addColorStop(0, '#274675');
      bg.addColorStop(1, '#0c1c38');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Clip character cleanly inside crest
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
      ctx.clip();
      drawSantaClockPortrait(ctx, cx, cy + size * 0.08, size / 215, t, false);
      ctx.restore();

      // Antique gold filigree ring
      ctx.strokeStyle = '#e8b84b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 249, 195, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
      ctx.stroke();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block mx-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
      aria-label="Santa Clock royal emblem"
    />
  );
}
