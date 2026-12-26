import { useRef, useState, type PointerEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Flame,
  Octagon,
  Volume2,
} from 'lucide-react';
import type { DrivingInput } from '../game/types';

type HoldKey = 'forward' | 'reverse' | 'left' | 'right' | 'brake' | 'boost' | 'horn';

interface TouchControlsProps {
  inputRef: React.MutableRefObject<DrivingInput>;
  boostEnergy: number;
  isBoosting: boolean;
}

const JOYSTICK_RADIUS = 44;
const DOUBLE_TAP_MS = 320;
const BOOST_BURST_MS = 1600;

export function TouchControls({ inputRef, boostEnergy, isBoosting }: TouchControlsProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  const triggerDoubleTapBoost = () => {
    const now = performance.now();
    if (now - lastTapTimeRef.current <= DOUBLE_TAP_MS) {
      inputRef.current.boostBurstUntil = now + BOOST_BURST_MS;
      lastTapTimeRef.current = 0;
    } else {
      lastTapTimeRef.current = now;
    }
  };

  const updateStickFromEvent = (e: PointerEvent<HTMLDivElement>) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(JOYSTICK_RADIUS, dist);
    const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;

    const nx = Math.cos(angle) * clampedDist;
    const ny = Math.sin(angle) * clampedDist;
    setKnobOffset({ x: nx, y: ny });

    const normX = nx / JOYSTICK_RADIUS;
    const deadzone = 0.08;
    const steer = Math.abs(normX) < deadzone ? 0 : normX;
    inputRef.current.steer = Math.max(-1, Math.min(1, steer));
    inputRef.current.left = steer < -0.22;
    inputRef.current.right = steer > 0.22;
  };

  const releaseStick = () => {
    activePointerId.current = null;
    setJoystickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.steer = 0;
    inputRef.current.left = false;
    inputRef.current.right = false;
  };

  const onStickDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    triggerDoubleTapBoost();
    activePointerId.current = e.pointerId;
    setJoystickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    updateStickFromEvent(e);
  };

  const onStickMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromEvent(e);
  };

  const onStickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    releaseStick();
  };

  const bindHold = (key: HoldKey, allowDoubleTapBoost = false) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (allowDoubleTapBoost) {
        triggerDoubleTapBoost();
      }
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
      inputRef.current[key] = true;
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      inputRef.current[key] = false;
    },
    onLostPointerCapture: () => {
      inputRef.current[key] = false;
    },
  });

  const baseBtn =
    'touch-control flex flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-95 transition-transform cursor-pointer select-none';

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5 sm:px-6 sm:pb-6 pointer-events-none">
      {/* Left Cluster: Horn + Smooth Analog Joystick */}
      <div className="flex flex-col items-start gap-2.5 pointer-events-auto">
        <button
          type="button"
          aria-label="Horn"
          {...bindHold('horn')}
          className={`${baseBtn} h-11 w-24 bg-[#162742]/88 border-amber-300/40 text-amber-200 hover:bg-[#1e3558] active:bg-amber-400 active:text-slate-950`}
        >
          <span className="flex items-center gap-1.5 text-xs font-bold">
            <Volume2 className="h-4 w-4" />
            Horn
          </span>
        </button>

        <div
          ref={stickRef}
          role="slider"
          aria-label="Steering joystick"
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={Math.round((knobOffset.x / JOYSTICK_RADIUS) * 100)}
          onPointerDown={onStickDown}
          onPointerMove={onStickMove}
          onPointerUp={onStickUp}
          onPointerCancel={releaseStick}
          onLostPointerCapture={releaseStick}
          className={`touch-control relative flex items-center justify-center h-[118px] w-[118px] sm:h-[126px] sm:w-[126px] rounded-full border-2 shadow-xl cursor-grab active:cursor-grabbing ${
            joystickActive
              ? 'bg-[#132949]/88 border-amber-300/80'
              : 'bg-[#0e1e36]/82 border-amber-300/40'
          }`}
        >
          {/* Subtle guide ring & horizontal steering ticks */}
          <div className="absolute inset-4 rounded-full border border-dashed border-amber-200/20 pointer-events-none" />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-2.5 h-0.5 bg-amber-300/45 rounded-full pointer-events-none" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2.5 h-0.5 bg-amber-300/45 rounded-full pointer-events-none" />

          {/* Draggable thumb knob */}
          <div
            className={`pointer-events-none h-12 w-12 sm:h-13 sm:w-13 rounded-full border-2 shadow-lg flex items-center justify-center transition-colors ${
              isBoosting
                ? 'bg-amber-400 border-amber-100'
                : joystickActive
                ? 'bg-amber-300/95 border-amber-100'
                : 'bg-[#9f1239] border-amber-300/80'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          >
            <div className="h-3.5 w-3.5 rounded-full bg-amber-100/80" />
          </div>
        </div>
      </div>

      {/* Right Cluster: Boost, Brake, Reverse & Forward (double-tap Drive or Joystick for Boost!) */}
      <div className="flex items-end gap-2.5 pointer-events-auto">
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            aria-label="Boost"
            {...bindHold('boost')}
            className={`${baseBtn} relative overflow-hidden h-14 w-16 sm:h-16 sm:w-[68px] ${
              isBoosting
                ? 'bg-amber-400 border-amber-200 text-slate-950'
                : 'bg-[#162742]/88 border-sky-300/40 text-sky-200'
            }`}
          >
            <div
              className="absolute bottom-0 left-0 right-0 bg-amber-300/25 transition-[height] duration-75"
              style={{ height: `${Math.round(boostEnergy * 100)}%` }}
            />
            <Flame className="h-5 w-5 relative z-10" />
            <span className="text-[10px] font-bold relative z-10 mt-0.5">Boost</span>
          </button>

          <button
            type="button"
            aria-label="Brake"
            {...bindHold('brake')}
            className={`${baseBtn} h-14 w-16 sm:h-16 sm:w-[68px] bg-[#4c1322]/88 border-rose-300/40 text-rose-100 active:bg-rose-500 active:text-white`}
          >
            <Octagon className="h-5 w-5" />
            <span className="text-[10px] font-semibold mt-0.5">Brake</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            aria-label="Forward"
            {...bindHold('forward', true)}
            className={`${baseBtn} h-20 w-18 sm:h-22 sm:w-20 bg-[#9f1239]/90 border-amber-300/60 text-amber-50 active:bg-amber-400 active:text-slate-950`}
          >
            <ArrowUp className="h-7 w-7" />
            <span className="text-[11px] font-bold mt-0.5">Drive</span>
          </button>

          <button
            type="button"
            aria-label="Reverse"
            {...bindHold('reverse')}
            className={`${baseBtn} h-14 w-18 sm:h-14 sm:w-20 bg-[#12223b]/88 border-slate-200/30 text-slate-200 active:bg-slate-300 active:text-slate-950`}
          >
            <ArrowDown className="h-5 w-5" />
            <span className="text-[10px] font-semibold">Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
