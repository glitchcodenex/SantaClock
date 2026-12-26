import { useEffect, useRef } from 'react';
import {
  createSnowflakes,
  drawClockStar,
  drawDestinationHouseTopDown,
  drawObstacle,
  drawRoundedRect,
  drawRoyalVehicleTopDown,
  drawSceneryProp,
  updateAndDrawSnow,
} from './artwork';
import { gameAudio } from './audio';
import { findNearestRoadSample } from './levels';
import type {
  DrivingInput,
  HudSnapshot,
  LevelDefinition,
  LevelResult,
  ObstacleItem,
  SurfaceType,
} from './types';

interface DrivingCanvasProps {
  level: LevelDefinition;
  paused: boolean;
  restartKey: number;
  snowIntensity: 'light' | 'medium' | 'heavy';
  inputRef: React.MutableRefObject<DrivingInput>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onStageChange: (stageIndex: number, stageName: string) => void;
  onReachedDestination: (result: LevelResult) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

interface TireMark {
  x: number;
  y: number;
  alpha: number;
  color: string;
}

interface HornRing {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export function DrivingCanvas({
  level,
  paused,
  restartKey,
  snowIntensity,
  inputRef,
  onHudUpdate,
  onStageChange,
  onReachedDestination,
}: DrivingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const callbacksRef = useRef({ onHudUpdate, onStageChange, onReachedDestination });
  callbacksRef.current = { onHudUpdate, onStageChange, onReachedDestination };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const snowCount = snowIntensity === 'light' ? 50 : snowIntensity === 'heavy' ? 160 : 100;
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

    // Clone mutable level entities for fresh run
    const obstacles: ObstacleItem[] = level.obstacles.map((o) => ({ ...o }));
    const collectibles = level.collectibles.map((c) => ({ ...c, collected: false }));

    // Vehicle physics state
    const car = {
      x: level.start.x,
      y: level.start.y,
      angle: level.start.angle, // facing UP (-PI/2)
      vx: 0,
      vy: 0,
      speed: 0,
      steerVisual: 0,
      boostEnergy: 1.0,
      isBoosting: false,
      braking: false,
      surface: level.samples[0].surface as SurfaceType,
      roadHintIndex: 0,
      hornCooldown: 0,
      bumpCooldown: 0,
      bumps: 0,
      starsCollected: 0,
      elapsedSeconds: 0,
      lastStageIndex: 0,
      finished: false,
    };

    const particles: Particle[] = [];
    const tireMarks: TireMark[] = [];
    const hornRings: HornRing[] = [];
    let shakeTime = 0;
    let shakeMag = 0;
    let camX = car.x;
    let camY = car.y - 120;
    let hudTimer = 0;
    let animTime = 0;
    let tireTimer = 0;
    let hornHeldPrev = false;
    let boostStartedPrev = false;

    // Precompute minimap bounds once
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

    // Trigger initial stage announcement
    callbacksRef.current.onStageChange(0, level.stages[0].name);
    gameAudio.setDrivingState(true);

    // Helper: spawn puff of particles
    const spawnBurst = (
      bx: number,
      by: number,
      count: number,
      color: string,
      speedMin: number,
      speedMax: number,
      rBase = 3.5
    ) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: rBase + Math.random() * 2.5,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
        });
      }
    };

    let lastTime = performance.now();

    const drawRoadRibbon = (viewTop: number, viewBottom: number) => {
      const samples = level.samples;
      // Draw only segments overlapping the visible viewport
      let startIdx = 0;
      let endIdx = samples.length - 1;
      for (let i = 0; i < samples.length; i++) {
        if (samples[i].y < viewBottom + 360) {
          startIdx = Math.max(0, i - 3);
          break;
        }
      }
      for (let i = startIdx; i < samples.length; i++) {
        if (samples[i].y < viewTop - 360) {
          endIdx = Math.min(samples.length - 1, i + 3);
          break;
        }
      }

      // Draw chasm / icy river under bridge segments first
      for (let i = startIdx; i < endIdx; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        if (a.surface !== 'bridge' && b.surface !== 'bridge') continue;
        const pad = 260;
        ctx.fillStyle = level.biome === 'forest' ? '#0e4157' : '#0c2747';
        ctx.beginPath();
        ctx.moveTo(a.x - a.nx * (a.halfWidth + pad), a.y - a.ny * (a.halfWidth + pad));
        ctx.lineTo(a.x + a.nx * (a.halfWidth + pad), a.y + a.ny * (a.halfWidth + pad));
        ctx.lineTo(b.x + b.nx * (b.halfWidth + pad), b.y + b.ny * (b.halfWidth + pad));
        ctx.lineTo(b.x - b.nx * (b.halfWidth + pad), b.y - b.ny * (b.halfWidth + pad));
        ctx.closePath();
        ctx.fill();

        // Subtle shimmering water lines under bridge
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
        ctx.lineWidth = 2;
        const flowOffset = ((animTime * 45 + i * 19) % 120) - 60;
        ctx.beginPath();
        ctx.moveTo(a.x - a.nx * (a.halfWidth + 140) + flowOffset, a.y - a.ny * (a.halfWidth + 140));
        ctx.lineTo(a.x - a.nx * (a.halfWidth + 70) + flowOffset, a.y - a.ny * (a.halfWidth + 70));
        ctx.moveTo(a.x + a.nx * (a.halfWidth + 70) + flowOffset, a.y + a.ny * (a.halfWidth + 70));
        ctx.lineTo(a.x + a.nx * (a.halfWidth + 140) + flowOffset, a.y + a.ny * (a.halfWidth + 140));
        ctx.stroke();
      }

      // Draw each road quad according to its surface type
      for (let i = startIdx; i < endIdx; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const edgeExtra = a.surface === 'bridge' ? 14 : 18;

        // Outer road shoulder / snow bank / timber rail edge
        ctx.fillStyle =
          a.surface === 'bridge'
            ? '#5c3a21'
            : a.surface === 'ice'
            ? '#7dd3fc'
            : a.surface === 'cobble'
            ? '#f1f5f9'
            : level.roadEdgeColor;
        ctx.beginPath();
        ctx.moveTo(a.x - a.nx * (a.halfWidth + edgeExtra), a.y - a.ny * (a.halfWidth + edgeExtra));
        ctx.lineTo(a.x + a.nx * (a.halfWidth + edgeExtra), a.y + a.ny * (a.halfWidth + edgeExtra));
        ctx.lineTo(b.x + b.nx * (b.halfWidth + edgeExtra), b.y + b.ny * (b.halfWidth + edgeExtra));
        ctx.lineTo(b.x - b.nx * (b.halfWidth + edgeExtra), b.y - b.ny * (b.halfWidth + edgeExtra));
        ctx.closePath();
        ctx.fill();

        // Main road surface
        const mainColor =
          a.surface === 'ice'
            ? '#bae6fd'
            : a.surface === 'bridge'
            ? i % 2 === 0
              ? '#8f5f38'
              : '#7d502d'
            : a.surface === 'cobble'
            ? i % 2 === 0
              ? '#94a3b8'
              : '#8596aa'
            : a.surface === 'forest'
            ? '#c9ded4'
            : level.roadColor;

        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(a.x - a.nx * a.halfWidth, a.y - a.ny * a.halfWidth);
        ctx.lineTo(a.x + a.nx * a.halfWidth, a.y + a.ny * a.halfWidth);
        ctx.lineTo(b.x + b.nx * b.halfWidth, b.y + b.ny * b.halfWidth);
        ctx.lineTo(b.x - b.nx * b.halfWidth, b.y - b.ny * b.halfWidth);
        ctx.closePath();
        ctx.fill();

        // Surface detail accents
        if (a.surface === 'bridge') {
          // Snow-dusted plank seams & sturdy wood rails
          ctx.strokeStyle = 'rgba(241, 245, 249, 0.36)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(a.x - a.nx * (a.halfWidth - 6), a.y - a.ny * (a.halfWidth - 6));
          ctx.lineTo(a.x + a.nx * (a.halfWidth - 6), a.y + a.ny * (a.halfWidth - 6));
          ctx.stroke();

          ctx.strokeStyle = '#e8b84b';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(a.x - a.nx * (a.halfWidth + 10), a.y - a.ny * (a.halfWidth + 10));
          ctx.lineTo(b.x - b.nx * (b.halfWidth + 10), b.y - b.ny * (b.halfWidth + 10));
          ctx.moveTo(a.x + a.nx * (a.halfWidth + 10), a.y + a.ny * (a.halfWidth + 10));
          ctx.lineTo(b.x + b.nx * (b.halfWidth + 10), b.y + b.ny * (b.halfWidth + 10));
          ctx.stroke();
        } else if (a.surface === 'ice' && i % 3 === 0) {
          // Glossy ice highlight streaks
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(a.x - a.nx * (a.halfWidth * 0.55), a.y - a.ny * (a.halfWidth * 0.55));
          ctx.lineTo(b.x - b.nx * (b.halfWidth * 0.2), b.y - b.ny * (b.halfWidth * 0.2));
          ctx.stroke();
        }

        // Subtle golden centerline dashes
        if (i % 2 === 0) {
          ctx.strokeStyle =
            a.surface === 'ice'
              ? 'rgba(14, 116, 144, 0.35)'
              : a.surface === 'bridge'
              ? 'rgba(254, 240, 138, 0.48)'
              : 'rgba(100, 116, 139, 0.35)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    };

    const drawMiniMap = () => {
      const mapW = w < 640 ? 70 : 88;
      const mapH = w < 640 ? 118 : 148;
      const mx = w - mapW - 14;
      const my = w < 640 ? 64 : 74;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 22, 42, 0.72)';
      ctx.strokeStyle = 'rgba(232, 184, 75, 0.42)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, mx, my, mapW, mapH, 12);
      ctx.fill();
      ctx.stroke();

      const spanX = Math.max(280, maxX - minX);
      const spanY = Math.max(600, maxY - minY);
      const pad = 12;
      const s = Math.min((mapW - pad * 2) / spanX, (mapH - pad * 2) / spanY);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;

      const toM = (wx: number, wy: number) => ({
        x: mx + mapW / 2 + (wx - midX) * s,
        y: my + mapH / 2 + (wy - midY) * s,
      });

      // Route path
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < level.samples.length; i += 4) {
        const pt = toM(level.samples[i].x, level.samples[i].y);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Completed path highlight
      ctx.strokeStyle = '#e8b84b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= car.roadHintIndex; i += 3) {
        const pt = toM(level.samples[i].x, level.samples[i].y);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      // Destination dot
      const dPt = toM(level.destination.x, level.destination.y);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(dPt.x, dPt.y, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Player dot
      const pPt = toM(car.x, car.y);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pPt.x, pPt.y, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current && !car.finished) {
        animTime += dt;
        car.elapsedSeconds += dt;
        const inp = inputRef.current;

        // Horn button trigger (edge triggered + cooldown)
        if (car.hornCooldown > 0) car.hornCooldown -= dt;
        if (inp.horn && !hornHeldPrev && car.hornCooldown <= 0) {
          gameAudio.playHorn();
          car.hornCooldown = 0.5;
          hornRings.push({
            x: car.x + Math.cos(car.angle) * 34,
            y: car.y + Math.sin(car.angle) * 34,
            r: 12,
            alpha: 0.9,
          });
          spawnBurst(
            car.x + Math.cos(car.angle) * 36,
            car.y + Math.sin(car.angle) * 36,
            8,
            '#fde047',
            45,
            110,
            2.6
          );
        }
        hornHeldPrev = inp.horn;

        // Boost management
        const wantsBoost = inp.boost && car.boostEnergy > 0.08 && !inp.brake;
        if (wantsBoost) {
          if (!boostStartedPrev) {
            gameAudio.playBoost();
          }
          car.isBoosting = true;
          car.boostEnergy = Math.max(0, car.boostEnergy - dt * 0.42);
        } else {
          car.isBoosting = false;
          car.boostEnergy = Math.min(1, car.boostEnergy + dt * 0.22);
        }
        boostStartedPrev = wantsBoost;

        // Physics tuning per surface
        const isIce = car.surface === 'ice';
        const maxFwd = car.isBoosting ? 560 : 370;
        const maxRev = -180;
        const accel = car.isBoosting ? 640 : 390;
        const brakeDecel = isIce ? 420 : 680;
        const drag = isIce ? 0.55 : 1.15;

        // Throttle / Brake
        car.braking = inp.brake;
        let throttle = 0;
        if (inp.forward || car.isBoosting) throttle += 1;
        if (inp.reverse) throttle -= 1;

        if (inp.brake) {
          if (Math.abs(car.speed) < 12) {
            car.speed = 0;
          } else {
            car.speed -= Math.sign(car.speed) * brakeDecel * dt;
          }
        } else if (throttle !== 0) {
          car.speed += throttle * accel * dt;
        } else {
          car.speed *= Math.max(0, 1 - drag * dt);
          if (Math.abs(car.speed) < 6) car.speed = 0;
        }

        if (car.speed > maxFwd) car.speed += (maxFwd - car.speed) * Math.min(1, dt * 6);
        if (car.speed < maxRev) car.speed = maxRev;

        // Responsive steering (works even gently when stationary so player feels immediate visual feedback)
        const steerDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        car.steerVisual += (steerDir - car.steerVisual) * Math.min(1, dt * 12);
        const speedFactor = Math.min(1, Math.abs(car.speed) / 140);
        const reverseFlip = car.speed < -5 ? -1 : 1;
        const turnRate = (isIce ? 2.55 : 2.9) * (0.18 + 0.82 * speedFactor);
        if (Math.abs(car.speed) > 4 || steerDir !== 0) {
          car.angle += steerDir * turnRate * reverseFlip * dt;
        }

        // Convert speed to velocity with realistic icy lateral grip / snow grip
        const desiredVx = Math.cos(car.angle) * car.speed;
        const desiredVy = Math.sin(car.angle) * car.speed;
        const grip = isIce ? 2.6 : car.braking ? 7.5 : 8.2;
        car.vx += (desiredVx - car.vx) * Math.min(1, grip * dt);
        car.vy += (desiredVy - car.vy) * Math.min(1, grip * dt);

        car.x += car.vx * dt;
        car.y += car.vy * dt;

        // Nearest road sample for boundary enforcement & stage progression
        const nearest = findNearestRoadSample(level, car.x, car.y, car.roadHintIndex);
        car.roadHintIndex = nearest.index;
        car.surface = nearest.sample.surface;

        // Keep car smoothly within road corridor (soft bounce off snowbanks or wooden bridge rails)
        const maxLateral = nearest.sample.halfWidth - 18;
        if (Math.abs(nearest.lateralDist) > maxLateral) {
          const sign = Math.sign(nearest.lateralDist);
          const overflow = Math.abs(nearest.lateralDist) - maxLateral;
          car.x -= nearest.sample.nx * sign * overflow;
          car.y -= nearest.sample.ny * sign * overflow;
          car.speed *= car.surface === 'bridge' ? 0.72 : 0.84;
          car.vx *= 0.8;
          car.vy *= 0.8;
          if (car.bumpCooldown <= 0 && Math.abs(car.speed) > 65) {
            car.bumpCooldown = 0.25;
            shakeTime = 0.14;
            shakeMag = 4;
            spawnBurst(
              car.x + nearest.sample.nx * sign * 16,
              car.y + nearest.sample.ny * sign * 16,
              5,
              car.surface === 'bridge' ? '#fde047' : '#f8fafc',
              30,
              90,
              3
            );
          }
        }

        // Prevent driving backward past the start gate
        if (car.y > level.start.y + 40) {
          car.y = level.start.y + 40;
          car.speed = Math.max(0, car.speed);
        }

        // Stage change notification
        const curStageIdx = nearest.sample.stageIndex;
        if (curStageIdx > car.lastStageIndex) {
          car.lastStageIndex = curStageIdx;
          const st = level.stages[curStageIdx];
          if (st) {
            gameAudio.playStageAdvance();
            callbacksRef.current.onStageChange(st.index, st.name);
          }
        }

        // Update moving rolling snowball obstacles & check obstacle collisions
        if (car.bumpCooldown > 0) car.bumpCooldown -= dt;
        const carRadius = 21;
        for (const obs of obstacles) {
          if (obs.kind === 'rollingSnowball' && obs.swayRange && obs.swaySpeed) {
            const sway = Math.sin(animTime * obs.swaySpeed + obs.phase) * obs.swayRange;
            obs.x = obs.baseX + obs.nx * sway;
            obs.y = obs.baseY + obs.ny * sway;
          }

          const dx = car.x - obs.x;
          const dy = car.y - obs.y;
          const minDist = carRadius + obs.radius;
          const d2 = dx * dx + dy * dy;
          if (d2 < minDist * minDist && d2 > 0.001) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const push = minDist - d + 2;
            car.x += nx * push;
            car.y += ny * push;
            car.speed *= -0.25;
            car.vx = nx * 95;
            car.vy = ny * 95;

            if (car.bumpCooldown <= 0) {
              car.bumpCooldown = 0.45;
              car.bumps += 1;
              gameAudio.playBump();
              shakeTime = 0.22;
              shakeMag = 7;
              spawnBurst(obs.x, obs.y, 12, '#e2e8f0', 45, 140, 3.8);
            }
          }
        }

        // Collect golden clock-stars
        for (const star of collectibles) {
          if (star.collected) continue;
          const dx = car.x - star.x;
          const dy = car.y - star.y;
          if (dx * dx + dy * dy < (carRadius + star.radius + 8) ** 2) {
            star.collected = true;
            car.starsCollected += 1;
            car.boostEnergy = Math.min(1, car.boostEnergy + 0.25);
            gameAudio.playStarCollect();
            spawnBurst(star.x, star.y, 14, '#fef08a', 60, 170, 3.4);
          }
        }

        // Tire tracks & boost exhaust particles
        tireTimer += dt;
        if (Math.abs(car.speed) > 30 && tireTimer > 0.04) {
          tireTimer = 0;
          const perpX = -Math.sin(car.angle);
          const perpY = Math.cos(car.angle);
          const rearX = car.x - Math.cos(car.angle) * 20;
          const rearY = car.y - Math.sin(car.angle) * 20;
          const markColor =
            car.surface === 'ice'
              ? 'rgba(255, 255, 255, 0.42)'
              : car.surface === 'bridge'
              ? 'rgba(42, 24, 12, 0.26)'
              : 'rgba(100, 116, 139, 0.24)';
          tireMarks.push(
            { x: rearX + perpX * 19, y: rearY + perpY * 19, alpha: 0.75, color: markColor },
            { x: rearX - perpX * 19, y: rearY - perpY * 19, alpha: 0.75, color: markColor }
          );
          if (tireMarks.length > 180) {
            tireMarks.splice(0, tireMarks.length - 180);
          }

          if (car.isBoosting) {
            particles.push({
              x: rearX - Math.cos(car.angle) * 14 + (Math.random() - 0.5) * 14,
              y: rearY - Math.sin(car.angle) * 14 + (Math.random() - 0.5) * 14,
              vx: -Math.cos(car.angle) * 80 + (Math.random() - 0.5) * 40,
              vy: -Math.sin(car.angle) * 80 + (Math.random() - 0.5) * 40,
              r: 4 + Math.random() * 3,
              life: 0.35,
              maxLife: 0.35,
              color: Math.random() > 0.5 ? '#fde047' : '#7dd3fc',
            });
          }
        }

        // Update particles, tire marks & horn rings
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
        for (let i = tireMarks.length - 1; i >= 0; i--) {
          tireMarks[i].alpha -= dt * 0.14;
          if (tireMarks[i].alpha <= 0) tireMarks.splice(i, 1);
        }
        for (let i = hornRings.length - 1; i >= 0; i--) {
          const hr = hornRings[i];
          hr.r += dt * 210;
          hr.alpha -= dt * 1.6;
          if (hr.alpha <= 0) hornRings.splice(i, 1);
        }

        // Smooth camera tracking with gentle look-ahead
        const lookAhead = 120 + Math.min(75, Math.abs(car.speed) * 0.18);
        const targetCamX = car.x + Math.cos(car.angle) * lookAhead * 0.35;
        const targetCamY = car.y + Math.sin(car.angle) * lookAhead * 0.72 - 32;
        camX += (targetCamX - camX) * Math.min(1, dt * 6.5);
        camY += (targetCamY - camY) * Math.min(1, dt * 6.5);

        if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

        // Engine audio sync
        gameAudio.updateEngine(car.speed / 370, car.isBoosting, car.surface === 'bridge', dt);

        // Check destination arrival plaza (Boy's House)
        const distToHome = Math.hypot(car.x - level.destination.x, car.y - (level.destination.y + 62));
        if (distToHome < 95) {
          car.finished = true;
          gameAudio.setDrivingState(false);
          callbacksRef.current.onReachedDestination({
            levelId: level.id,
            elapsedSeconds: car.elapsedSeconds,
            starsCollected: car.starsCollected,
            totalStars: collectibles.length,
            bumps: car.bumps,
          });
        }

        // Throttled HUD updates to React (15Hz max for silky frame rates)
        hudTimer += dt;
        if (hudTimer >= 0.065) {
          hudTimer = 0;
          const progress = Math.max(0, Math.min(1, nearest.sample.dist / (level.roadLength || 1)));
          const distLeft = Math.max(0, Math.round((level.roadLength - nearest.sample.dist) / 10));
          callbacksRef.current.onHudUpdate({
            speedKmh: Math.round(Math.abs(car.speed) * 0.24),
            progress,
            stageIndex: curStageIdx,
            stageName: level.stages[curStageIdx]?.name ?? level.stages[0].name,
            boostEnergy: car.boostEnergy,
            isBoosting: car.isBoosting,
            starsCollected: car.starsCollected,
            totalStars: collectibles.length,
            elapsedSeconds: car.elapsedSeconds,
            surface: car.surface,
            distanceLeftMeters: distLeft,
          });
        }
      } else {
        gameAudio.updateEngine(0, false, false, dt);
      }

      // === RENDER WORLD ===
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = level.terrainColor;
      ctx.fillRect(0, 0, w, h);

      // Subtle camera shake offset
      const sx = shakeTime > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
      const sy = shakeTime > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

      // Responsive zoom so mobile & wide desktop see comfortable road width
      const zoom = Math.max(0.72, Math.min(1.06, w / 860));

      ctx.save();
      ctx.translate(w / 2 + sx, h * 0.56 + sy);
      ctx.scale(zoom, zoom);
      ctx.translate(-camX, -camY);

      const viewHalfH = (h / zoom) * 0.85;
      const viewTop = camY - viewHalfH;
      const viewBottom = camY + viewHalfH;

      // Subtle snow ground texture patches
      ctx.fillStyle = level.terrainAltColor;
      const tileSize = 260;
      const startGX = Math.floor((camX - w / zoom) / tileSize) * tileSize;
      const endGX = camX + w / zoom + tileSize;
      const startGY = Math.floor((viewTop - tileSize) / tileSize) * tileSize;
      const endGY = viewBottom + tileSize;
      for (let gx = startGX; gx <= endGX; gx += tileSize) {
        for (let gy = startGY; gy <= endGY; gy += tileSize) {
          if (Math.abs((gx * 13 + gy * 7) % 3) === 0) {
            ctx.beginPath();
            ctx.ellipse(gx + 100, gy + 110, 96, 62, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw winding road ribbon
      drawRoadRibbon(viewTop, viewBottom);

      // Start Gate snow banner
      ctx.save();
      ctx.translate(level.start.x, level.start.y + 42);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ROYAL START', 0, 0);
      ctx.restore();

      // Tire marks
      for (const tm of tireMarks) {
        ctx.fillStyle = tm.color;
        ctx.globalAlpha = tm.alpha;
        ctx.beginPath();
        ctx.arc(tm.x, tm.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Destination Boy's House
      drawDestinationHouseTopDown(
        ctx,
        level.destination.x,
        level.destination.y,
        level.houseColor,
        level.roofColor,
        animTime
      );

      // Background scenery props (under arches)
      for (const prop of level.props) {
        if (prop.kind === 'clockArch') continue;
        if (prop.y < viewTop - 220 || prop.y > viewBottom + 220) continue;
        drawSceneryProp(ctx, prop, animTime);
      }

      // Golden clock-star collectibles
      for (const star of collectibles) {
        if (star.collected || star.y < viewTop - 80 || star.y > viewBottom + 80) continue;
        drawClockStar(ctx, star.x, star.y, star.phase, animTime);
      }

      // Road obstacles
      for (const obs of obstacles) {
        if (obs.y < viewTop - 100 || obs.y > viewBottom + 100) continue;
        drawObstacle(ctx, obs, animTime);
      }

      // Horn visual rings
      for (const hr of hornRings) {
        ctx.strokeStyle = `rgba(253, 224, 71, ${hr.alpha})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(hr.x, hr.y, hr.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Santa Clock's Royal Vehicle
      drawRoyalVehicleTopDown(
        ctx,
        car.x,
        car.y,
        car.angle,
        car.steerVisual,
        car.speed / 370,
        car.isBoosting,
        car.braking,
        level.giftType,
        animTime
      );

      // Particles (snow puffs, sparks, golden stars)
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Overhead festive clock arches (drawn above the vehicle!)
      for (const prop of level.props) {
        if (prop.kind !== 'clockArch') continue;
        if (prop.y < viewTop - 200 || prop.y > viewBottom + 200) continue;
        drawSceneryProp(ctx, prop, animTime);
      }

      ctx.restore();

      // Continuous snowfall in screen space (never interferes with touch controls)
      updateAndDrawSnow(
        ctx,
        flakes,
        w,
        h,
        pausedRef.current ? 0 : dt,
        animTime,
        -car.vx * 0.04
      );

      // Mini-map indicator in corner
      drawMiniMap();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gameAudio.setDrivingState(false);
    };
  }, [level, restartKey, snowIntensity, inputRef]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 h-full w-full block touch-none"
      aria-label={`Playing ${level.title}`}
    />
  );
}
