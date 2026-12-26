import { useEffect, useRef, useState } from 'react';
import {
  createSnowflakes,
  drawCloudBank,
  drawDecoratedPine,
  drawFamilyCharacter,
  drawGiftBox,
  drawRoyalVehicleSide,
  drawRoundedRect,
  updateAndDrawSnow,
} from './artwork';
import { gameAudio } from './audio';
import type { LevelDefinition } from './types';

interface StoryCanvasProps {
  level: LevelDefinition;
  snowIntensity: 'light' | 'medium' | 'heavy';
  onComplete: () => void;
}

type StoryPhase = 'DIALOGUE' | 'CLOUD_COVER' | 'CLOUD_PART' | 'SANTA_REVEAL';

export function StoryCanvas({ level, snowIntensity, onComplete }: StoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [phase, setPhase] = useState<StoryPhase>('DIALOGUE');
  const phaseRef = useRef<StoryPhase>('DIALOGUE');
  const lineIndexRef = useRef(0);
  const phaseTimerRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
    phaseTimerRef.current = 0;
  }, [phase]);

  useEffect(() => {
    lineIndexRef.current = lineIndex;
  }, [lineIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const snowCount = snowIntensity === 'light' ? 50 : snowIntensity === 'heavy' ? 150 : 95;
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
      phaseTimerRef.current += dt;

      const curPhase = phaseRef.current;
      const t = phaseTimerRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Determine whether to show the cozy house interior or Santa Clock royal mountain reveal
      const showSantaScene = curPhase === 'CLOUD_PART' || curPhase === 'SANTA_REVEAL';

      if (!showSantaScene) {
        // Warm cozy Christmas house living room interior
        const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
        wallGrad.addColorStop(0, '#2e1a1c');
        wallGrad.addColorStop(0.65, '#4c2623');
        wallGrad.addColorStop(1, '#311a14');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(0, 0, w, h);

        // Warm wooden floor
        const floorY = h * 0.7;
        const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
        floorGrad.addColorStop(0, '#5a321e');
        floorGrad.addColorStop(1, '#2b160c');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, floorY, w, h - floorY);
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 2;
        for (let py = floorY + 24; py < h; py += 28) {
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(w, py);
          ctx.stroke();
        }

        // Cozy patterned rug
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.ellipse(w * 0.5, floorY + 38, Math.min(340, w * 0.36), 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e8b84b';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Frosted arched window showing snowy winter night outside
        const winW = Math.min(250, w * 0.28);
        const winH = Math.min(220, h * 0.34);
        const winX = w * 0.5 - winW / 2;
        const winY = h * 0.14;
        ctx.save();
        drawRoundedRect(ctx, winX, winY, winW, winH, 16);
        ctx.clip();
        const nightSky = ctx.createLinearGradient(winX, winY, winX, winY + winH);
        nightSky.addColorStop(0, '#0a192f');
        nightSky.addColorStop(1, '#1e3a5f');
        ctx.fillStyle = nightSky;
        ctx.fillRect(winX, winY, winW, winH);
        // Moon
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(winX + winW * 0.72, winY + winH * 0.25, 18, 0, Math.PI * 2);
        ctx.fill();
        // Snow drifting past window
        for (let i = 0; i < 24; i++) {
          const sx = winX + ((i * 53 + elapsed * 14) % winW);
          const sy = winY + ((i * 41 + elapsed * (22 + (i % 5) * 6)) % winH);
          ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = '#8a5a3c';
        ctx.lineWidth = 8;
        drawRoundedRect(ctx, winX, winY, winW, winH, 16);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(w * 0.5, winY);
        ctx.lineTo(w * 0.5, winY + winH);
        ctx.moveTo(winX, winY + winH * 0.55);
        ctx.lineTo(winX + winW, winY + winH * 0.55);
        ctx.stroke();

        // Hanging Christmas fairy lights garland across top wall
        ctx.strokeStyle = '#1f4f38';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.08);
        ctx.quadraticCurveTo(w * 0.25, h * 0.14, w * 0.5, h * 0.08);
        ctx.quadraticCurveTo(w * 0.75, h * 0.14, w, h * 0.08);
        ctx.stroke();
        const bulbCols = ['#fde047', '#ef4444', '#38bdf8', '#4ade80'];
        for (let i = 1; i <= 11; i++) {
          const bx = (i / 12) * w;
          const by = h * 0.08 + Math.sin((i / 6) * Math.PI) * (h * 0.032) + 8;
          ctx.fillStyle = bulbCols[i % bulbCols.length];
          ctx.globalAlpha = 0.72 + 0.28 * Math.sin(elapsed * 4 + i);
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Warm crackling fireplace (right side)
        const fpX = Math.min(w * 0.8, w - 110);
        const fpW = Math.min(180, w * 0.22);
        const fpH = Math.min(185, h * 0.3);
        ctx.fillStyle = '#5c2c24';
        drawRoundedRect(ctx, fpX - fpW / 2, floorY - fpH, fpW, fpH, 8);
        ctx.fill();
        // Mantle
        ctx.fillStyle = '#8a5a3c';
        drawRoundedRect(ctx, fpX - fpW / 2 - 14, floorY - fpH - 10, fpW + 28, 16, 4);
        ctx.fill();
        // Hearth fire opening
        ctx.fillStyle = '#1c0f0a';
        drawRoundedRect(ctx, fpX - fpW * 0.34, floorY - fpH * 0.58, fpW * 0.68, fpH * 0.58, 18);
        ctx.fill();
        const fPulse = 0.85 + 0.15 * Math.sin(elapsed * 12);
        const fireGlow = ctx.createRadialGradient(fpX, floorY - 30, 8, fpX, floorY - 30, 175);
        fireGlow.addColorStop(0, `rgba(251, 146, 60, ${0.42 * fPulse})`);
        fireGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = fireGlow;
        ctx.beginPath();
        ctx.arc(fpX, floorY - 30, 175, 0, Math.PI * 2);
        ctx.fill();
        // Animated flames
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(fpX - 28, floorY - 8);
        ctx.quadraticCurveTo(fpX - 10, floorY - 70 * fPulse, fpX, floorY - 52);
        ctx.quadraticCurveTo(fpX + 12, floorY - 76 * fPulse, fpX + 28, floorY - 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(fpX - 14, floorY - 8);
        ctx.quadraticCurveTo(fpX, floorY - 50 * fPulse, fpX + 14, floorY - 8);
        ctx.closePath();
        ctx.fill();
        // Stockings hanging from mantle
        for (const ox of [-38, 0, 38]) {
          ctx.fillStyle = ox === 0 ? '#15803d' : '#dc2626';
          drawRoundedRect(ctx, fpX + ox - 9, floorY - fpH + 6, 18, 28, 6);
          ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(fpX + ox - 10, floorY - fpH + 4, 20, 7);
        }

        // Decorated Christmas tree (left side)
        const treeScale = Math.min(1.42, Math.max(0.85, h / 540));
        const treeX = Math.max(92, w * 0.18);
        drawDecoratedPine(ctx, treeX, floorY + 8, treeScale, true, elapsed, false);
        // Gift boxes resting beneath tree
        drawGiftBox(ctx, treeX - 42, floorY + 6, 30, 'train', false, elapsed);
        drawGiftBox(ctx, treeX + 34, floorY + 8, 28, 'musicbox', false, elapsed);

        // Father & young boy talking warmly in the center
        const currentLine = level.storyLines[Math.min(lineIndexRef.current, level.storyLines.length - 1)];
        const charScale = Math.min(1.18, Math.max(0.75, h / 650));
        drawFamilyCharacter(
          ctx,
          w * 0.43,
          floorY + 12,
          charScale,
          'father',
          level.fatherSweaterColor,
          false,
          currentLine?.speaker === 'father',
          elapsed
        );
        drawFamilyCharacter(
          ctx,
          w * 0.57,
          floorY + 18,
          charScale * 0.96,
          'boy',
          level.boyOutfitColor,
          false,
          currentLine?.speaker === 'boy',
          elapsed
        );

        // Floating wish-cloud showing the requested gift above the boy
        const wishAlpha = Math.min(1, t * 2);
        const wishX = w * 0.61;
        const wishY = floorY - 165 * charScale + Math.sin(elapsed * 2.5) * 5;
        ctx.save();
        ctx.globalAlpha = wishAlpha;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.beginPath();
        ctx.arc(wishX, wishY, 34, 0, Math.PI * 2);
        ctx.arc(wishX - 24, wishY + 8, 20, 0, Math.PI * 2);
        ctx.arc(wishX + 24, wishY + 8, 20, 0, Math.PI * 2);
        ctx.fill();
        drawGiftBox(ctx, wishX, wishY + 2, 34, level.giftType, true, elapsed);
        ctx.restore();
      } else {
        // Reveal scene: Royal Snowy Kingdom with Santa Clock ready to deliver!
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, level.skyTop);
        sky.addColorStop(0.58, level.skyBottom);
        sky.addColorStop(1, '#294c7a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Radiant moon & frost aura
        const rx = w * 0.5;
        const ry = h * 0.35;
        const aura = ctx.createRadialGradient(rx, ry, 25, rx, ry, Math.max(w, h) * 0.5);
        aura.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
        aura.addColorStop(0.45, 'rgba(125, 211, 252, 0.16)');
        aura.addColorStop(1, 'rgba(12, 26, 51, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(rx, ry, Math.max(w, h) * 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Snowy alpine terrain
        ctx.fillStyle = '#e2ecfa';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.7);
        ctx.quadraticCurveTo(w * 0.32, h * 0.62, w * 0.52, h * 0.68);
        ctx.quadraticCurveTo(w * 0.78, h * 0.74, w, h * 0.64);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Flanking decorated evergreens
        drawDecoratedPine(ctx, w * 0.14, h * 0.74, Math.min(1.25, h / 560), true, elapsed, false);
        drawDecoratedPine(ctx, w * 0.86, h * 0.75, Math.min(1.3, h / 540), true, elapsed, false);

        // Heroic Santa Clock in his Royal Sleigh-Cruiser
        const vehicleScale = Math.min(1.28, Math.max(0.7, w / 860));
        drawRoyalVehicleSide(
          ctx,
          w * 0.5,
          h * 0.58,
          vehicleScale,
          level.giftType,
          elapsed,
          true,
          true
        );

        // Snowfall
        updateAndDrawSnow(ctx, flakes, w, h, dt, elapsed, -8);
      }

      // Billowing cloud transition animation
      if (curPhase === 'CLOUD_COVER') {
        const cov = Math.min(1, t / 1.15);
        drawCloudBank(ctx, w, h, cov * cov * (3 - 2 * cov));
        if (t >= 1.25) {
          setPhase('CLOUD_PART');
        }
      } else if (curPhase === 'CLOUD_PART') {
        const cov = Math.max(0, 1 - t / 1.25);
        drawCloudBank(ctx, w, h, cov * cov * (3 - 2 * cov));
        if (t >= 1.3) {
          setPhase('SANTA_REVEAL');
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [level, snowIntensity]);

  const handleNext = () => {
    gameAudio.playClick();
    if (phase === 'DIALOGUE') {
      if (lineIndex < level.storyLines.length - 1) {
        setLineIndex((prev) => prev + 1);
      } else {
        setPhase('CLOUD_COVER');
      }
    } else if (phase === 'SANTA_REVEAL') {
      onComplete();
    }
  };

  const handleSkip = () => {
    gameAudio.playClick();
    onComplete();
  };

  const currentLine = level.storyLines[lineIndex] ?? level.storyLines[0];

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Top subtle level header + Skip button */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-4 sm:px-6 z-10">
        <div className="text-xs sm:text-sm font-medium text-amber-100/90 drop-shadow">
          <span>Level {level.id}</span>
          <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
          <span>{level.title}</span>
        </div>
        <button
          type="button"
          onClick={handleSkip}
          className="px-4 py-2 text-xs font-semibold text-amber-100 bg-slate-950/60 hover:bg-slate-900/80 border border-amber-300/30 rounded-lg backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Skip Intro
        </button>
      </div>

      {/* Story Dialogue Card */}
      {phase === 'DIALOGUE' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-2xl z-10 animate-panel-in">
          <div className="bg-[#121f36]/92 border border-amber-300/35 rounded-2xl p-5 sm:p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-4 mb-2">
              <div className="text-xs font-semibold text-amber-300 tracking-wide">
                {currentLine.name}
                <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
                <span className="text-slate-300 font-normal">Wish: {level.giftName}</span>
              </div>
              <div className="text-xs text-slate-400 tabular-nums">
                {lineIndex + 1} / {level.storyLines.length}
              </div>
            </div>
            <p className="text-base sm:text-lg text-slate-100 leading-relaxed mb-4">
              {currentLine.text}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {lineIndex < level.storyLines.length - 1 ? 'Continue' : 'Call Santa Clock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Santa Clock Reveal Card */}
      {phase === 'SANTA_REVEAL' && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-xl text-center z-10 animate-panel-in">
          <div className="bg-[#101e36]/88 border border-amber-300/40 rounded-2xl px-6 py-5 shadow-2xl backdrop-blur-md">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-200 tracking-wide mb-1">
              Santa Clock Is Ready
            </h2>
            <p className="text-sm text-slate-200 mb-4">
              Deliver the <span className="text-amber-300 font-semibold">{level.giftName}</span> to {level.boyName}&apos;s house.
            </p>
            <button
              type="button"
              onClick={handleNext}
              className="px-8 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              View Route Map
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
