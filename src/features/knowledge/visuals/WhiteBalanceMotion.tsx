import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  calculateWhiteBalanceTint,
  clamp,
  WHITE_BALANCE_MAX_K,
  WHITE_BALANCE_MIN_K,
} from '../../../engine';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

const KELVIN_STOPS = [3200, 4500, 5500, 7500, 9000] as const;

export function WhiteBalanceMotion() {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [kelvin, setKelvin] = useState<number>(5500);

  const sliderId = useId();
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const dirRef = useRef<number>(1);

  useEffect(() => {
    if (!isPlaying) {
      lastTimeRef.current = null;
      return;
    }

    const animate = (timestamp: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const dtSec = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;

      setKelvin((prev) => {
        const speedKPerSec = 1100;
        let next = prev + dirRef.current * speedKPerSec * dtSec;
        if (next >= WHITE_BALANCE_MAX_K) {
          next = WHITE_BALANCE_MAX_K;
          dirRef.current = -1;
        } else if (next <= WHITE_BALANCE_MIN_K) {
          next = WHITE_BALANCE_MIN_K;
          dirRef.current = 1;
        }
        return next;
      });

      rafRef.current = window.requestAnimationFrame(animate);
    };

    rafRef.current = window.requestAnimationFrame(animate);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      lastTimeRef.current = null;
    };
  }, [isPlaying]);

  const snappedK = Math.round(kelvin / 100) * 100;
  const tint = calculateWhiteBalanceTint(snappedK, 5500);
  const previewR = Math.round(clamp(tint.rgb.r * 218, 0, 255));
  const previewG = Math.round(clamp(tint.rgb.g * 218, 0, 255));
  const previewB = Math.round(clamp(tint.rgb.b * 218, 0, 255));

  const sliderStyle: SliderVars = {
    '--attr-min': WHITE_BALANCE_MIN_K,
    '--attr-max': WHITE_BALANCE_MAX_K,
    '--control-value': snappedK,
  };

  const handleSelectKelvin = (nextK: number) => {
    setIsPlaying(false);
    setKelvin(nextK);
  };

  return (
    <MotionVisualFrame
      eyebrow="Live Motion Visual · Camera Kelvin Shift vs. 5500K Daylight"
      badge={`${snappedK}K · ${tint.castLabel}`}
      badgeTone={Math.abs(snappedK - 5500) <= 500 ? 'success' : 'info'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <>
          <div className="flex items-center gap-2.5">
            <label htmlFor={sliderId} className="visually-hidden">
              Scrub camera white balance Kelvin
            </label>
            <span className="font-mono text-[10px] text-slate-400">2500K</span>
            <input
              id={sliderId}
              type="range"
              min={WHITE_BALANCE_MIN_K}
              max={WHITE_BALANCE_MAX_K}
              step={100}
              value={snappedK}
              aria-valuetext={`${snappedK} Kelvin, ${tint.castLabel}`}
              style={sliderStyle}
              onChange={(event) => handleSelectKelvin(Number(event.target.value))}
              className="snap-slider snap-slider-kelvin"
            />
            <span className="font-mono text-[10px] text-slate-400">9000K</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {KELVIN_STOPS.map((k) => {
              const active = Math.abs(snappedK - k) <= 150;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectKelvin(k)}
                  className={`min-h-8 flex-1 rounded-full px-2.5 font-mono text-xs transition-colors ${
                    active
                      ? 'bg-accent text-white'
                      : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {k}K
                </button>
              );
            })}
          </div>
        </>
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] sm:items-center">
        <div
          style={{
            backgroundColor: `rgb(${previewR}, ${previewG}, ${previewB})`,
          }}
          className="flex h-24 flex-col items-center justify-center rounded-xl ring-1 ring-white/25"
        >
          <span className="rounded-full bg-black/55 px-3 py-1 font-mono text-xs font-semibold text-white">
            Neutral Grey Card · {snappedK}K
          </span>
        </div>

        <div className="space-y-1.5 rounded-xl bg-darkroom p-3.5 font-mono text-xs text-slate-300 ring-1 ring-white/10">
          <div>
            RGB Multipliers: R {tint.rgb.r.toFixed(2)} · G{' '}
            {tint.rgb.g.toFixed(2)} · B {tint.rgb.b.toFixed(2)}
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Ambient light is fixed at 5500K. Lower camera K cools blue; higher
            camera K adds warm amber.
          </p>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
