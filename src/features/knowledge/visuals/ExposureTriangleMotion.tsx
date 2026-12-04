import { useEffect, useRef, useState } from 'react';
import {
  calculateEvOffsetFromAmbient,
  calculateExposureBrightness,
  clamp,
  formatAperture,
  getEvMeterReading,
} from '../../../engine';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

const RECIPROCAL_STEPS = [
  { aperture: 2.0, iso: 100 },
  { aperture: 2.8, iso: 200 },
  { aperture: 4.0, iso: 400 },
  { aperture: 5.6, iso: 800 },
] as const;

const APERTURE_CHOICES = [2.0, 2.8, 4.0, 5.6] as const;
const ISO_CHOICES = [100, 200, 400, 800, 1600] as const;

export function ExposureTriangleMotion() {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [aperture, setAperture] = useState<number>(2.8);
  const [iso, setIso] = useState<number>(200);

  const stepIdxRef = useRef<number>(1);
  const rafRef = useRef<number | null>(null);
  const accumRef = useRef<number>(0);
  const lastTimeRef = useRef<number | null>(null);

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
      accumRef.current += dtSec;

      if (accumRef.current >= 1.5) {
        accumRef.current = 0;
        stepIdxRef.current = (stepIdxRef.current + 1) % RECIPROCAL_STEPS.length;
        const pair = RECIPROCAL_STEPS[stepIdxRef.current];
        setAperture(pair.aperture);
        setIso(pair.iso);
      }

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

  const evOffset = calculateEvOffsetFromAmbient(
    { aperture, shutterSeconds: 1 / 250, iso },
    10,
  );
  const meter = getEvMeterReading(evOffset);
  const brightness = calculateExposureBrightness(evOffset);
  const isBalanced = Math.abs(evOffset) <= 0.45;
  const meterMarkerPct = clamp(((meter.clampedEv + 3) / 6) * 100, 4, 96);

  const handleSelectAperture = (nextAperture: number) => {
    setIsPlaying(false);
    setAperture(nextAperture);
  };

  const handleSelectIso = (nextIso: number) => {
    setIsPlaying(false);
    setIso(nextIso);
  };

  return (
    <MotionVisualFrame
      eyebrow="Live Motion Visual · Reciprocity Trade-Offs (1/250s · EV 10)"
      badge={`${meter.formatted} · ${isBalanced ? 'Balanced' : evOffset > 0 ? 'Bright' : 'Dark'}`}
      badgeTone={isBalanced ? 'success' : 'warning'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 font-mono text-[11px] text-slate-400">
              Aperture
            </span>
            {APERTURE_CHOICES.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={aperture === f}
                onClick={() => handleSelectAperture(f)}
                className={`min-h-8 rounded-full px-3 font-mono text-xs transition-colors ${
                  aperture === f
                    ? 'bg-accent text-white'
                    : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                }`}
              >
                {formatAperture(f)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 font-mono text-[11px] text-slate-400">
              ISO
            </span>
            {ISO_CHOICES.map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={iso === val}
                onClick={() => handleSelectIso(val)}
                className={`min-h-8 rounded-full px-3 font-mono text-xs transition-colors ${
                  iso === val
                    ? 'bg-accent text-white'
                    : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:items-center">
        {/* Calibrated Exposure Frame Preview */}
        <div
          style={{ filter: `brightness(${brightness.toFixed(2)})` }}
          className="relative flex h-28 flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-700 via-amber-700/60 to-slate-800 ring-1 ring-white/15 transition-[filter] duration-200"
        >
          <span className="rounded-full bg-black/50 px-3.5 py-1 font-mono text-xs font-semibold text-white">
            {formatAperture(aperture)} · 1/250s · ISO {iso}
          </span>
          <span className="mt-2 font-mono text-[10px] text-slate-200">
            {isBalanced
              ? 'Equal stops traded — luminance stays locked'
              : 'Offset stops — rebalance with the opposite dial'}
          </span>
        </div>

        {/* Live EV Scale Gauge */}
        <div className="rounded-xl bg-darkroom p-3.5 ring-1 ring-white/10">
          <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
            <span>-3 EV</span>
            <span className="font-semibold text-slate-200">0.0 EV</span>
            <span>+3 EV</span>
          </div>
          <div className="relative mt-2.5 h-3 rounded-full bg-slate-800">
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 h-3 w-0.5 -translate-x-1/2 bg-slate-400"
            />
            <span
              aria-hidden="true"
              style={{ left: `${meterMarkerPct.toFixed(1)}%` }}
              className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-[left] duration-200 ${
                isBalanced ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </div>
          <p className="mt-3 font-mono text-[11px] text-slate-300">
            Auto-cycles equal-exposure pairs; click any f-stop or ISO to break &
            rebalance reciprocity.
          </p>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
