import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  calculateCameraShake,
  clamp,
  formatShutterSpeed,
} from '../../../engine';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

const FOCAL_OPTIONS = [24, 50, 85, 135] as const;
const SHAKE_SHUTTER_STOPS = [
  1 / 500,
  1 / 250,
  1 / 125,
  1 / 60,
  1 / 30,
  1 / 15,
  1 / 8,
  1 / 4,
] as const;

export function HandheldShakeMotion() {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [focalLengthMm, setFocalLengthMm] = useState<number>(85);
  const [stopIndex, setStopIndex] = useState<number>(5); // 1/15s
  const [jitterTick, setJitterTick] = useState<number>(0);

  const sliderId = useId();
  const rafRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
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
      elapsedRef.current += dtSec;

      setJitterTick(elapsedRef.current);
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

  const shutterSeconds = SHAKE_SHUTTER_STOPS[stopIndex];
  const handheld = calculateCameraShake(
    shutterSeconds,
    focalLengthMm,
    'full-frame',
    'handheld',
  );
  const tripod = calculateCameraShake(
    shutterSeconds,
    focalLengthMm,
    'full-frame',
    'tripod',
  );

  // Subtle multi-frequency hand tremor proportional to cameraShakeBlurPx
  const amp = handheld.hasShake
    ? clamp(handheld.cameraShakeBlurPx * 0.45, 0.8, 6.5)
    : 0;
  const jitterX =
    isPlaying && handheld.hasShake
      ? Math.sin(jitterTick * 9.2) * amp + Math.cos(jitterTick * 15.7) * (amp * 0.4)
      : handheld.hasShake
        ? amp * 0.45
        : 0;
  const jitterY =
    isPlaying && handheld.hasShake
      ? Math.cos(jitterTick * 11.4) * (amp * 0.7)
      : handheld.hasShake
        ? -amp * 0.3
        : 0;
  const handheldBlurPx = handheld.hasShake
    ? clamp(handheld.cameraShakeBlurPx * 0.32, 0.8, 6.2)
    : 0;

  const sliderStyle: SliderVars = {
    '--attr-min': 0,
    '--attr-max': SHAKE_SHUTTER_STOPS.length - 1,
    '--control-value': stopIndex,
  };

  return (
    <MotionVisualFrame
      eyebrow={`Live Motion Visual · Reciprocal Rule (Safe ≥ ${formatShutterSpeed(handheld.safeShutterSeconds)} at ${focalLengthMm}mm)`}
      badge={
        handheld.hasShake
          ? `Handheld Shake · ${handheld.stopsTooSlow.toFixed(1)} stops too slow`
          : `Handheld Safe · ${formatShutterSpeed(shutterSeconds)}`
      }
      badgeTone={handheld.hasShake ? 'warning' : 'success'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <>
          <div className="flex items-center gap-2.5">
            <label htmlFor={sliderId} className="visually-hidden">
              Scrub handheld comparison shutter speed
            </label>
            <span className="font-mono text-[10px] text-slate-400">1/500s</span>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={SHAKE_SHUTTER_STOPS.length - 1}
              step={1}
              value={stopIndex}
              aria-valuetext={`${formatShutterSpeed(shutterSeconds)} at ${focalLengthMm}mm, ${handheld.hasShake ? 'camera shake blur active' : 'sharp handheld'}`}
              style={sliderStyle}
              onChange={(event) => setStopIndex(Number(event.target.value))}
              className="snap-slider"
            />
            <span className="font-mono text-[10px] text-slate-400">1/4s</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Select lens focal length for Reciprocal Rule"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="font-mono text-[11px] text-slate-400">Lens:</span>
              {FOCAL_OPTIONS.map((fl) => (
                <button
                  key={fl}
                  type="button"
                  aria-pressed={focalLengthMm === fl}
                  onClick={() => setFocalLengthMm(fl)}
                  className={`min-h-8 rounded-full px-3 font-mono text-xs transition-colors ${
                    focalLengthMm === fl
                      ? 'bg-accent text-white'
                      : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {fl}mm
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] text-slate-300">
              Shutter:{' '}
              <strong className="text-white">
                {formatShutterSpeed(shutterSeconds)}
              </strong>{' '}
              · Min Safe:{' '}
              <strong className="text-sky-300">
                1/{Math.round(1 / handheld.safeShutterSeconds)}s
              </strong>
            </span>
          </div>
        </>
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {/* Left Pane: Handheld */}
        <div className="overflow-hidden rounded-xl bg-darkroom p-3 ring-1 ring-white/10">
          <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px]">
            <span className="font-semibold text-slate-200">HANDHELD</span>
            <span
              className={
                handheld.hasShake ? 'text-amber-300' : 'text-emerald-300'
              }
            >
              {handheld.hasShake
                ? `${handheld.cameraShakeBlurPx.toFixed(1)}px shake`
                : '0.0px sharp'}
            </span>
          </div>

          <div className="overflow-hidden rounded-lg bg-slate-950/90 ring-1 ring-white/10">
            <svg
              viewBox="0 0 220 108"
              className="h-28 w-full"
              role="img"
              aria-label={`Handheld viewfinder simulation: ${handheld.hasShake ? 'blurred by camera shake' : 'sharp'}`}
            >
              <g
                style={{
                  transform: `translate(${jitterX.toFixed(2)}px, ${jitterY.toFixed(2)}px)`,
                  filter:
                    handheldBlurPx > 0
                      ? `blur(${handheldBlurPx.toFixed(1)}px)`
                      : undefined,
                }}
              >
                <StaticCityScene />
              </g>
            </svg>
          </div>
        </div>

        {/* Right Pane: Tripod Locked */}
        <div className="overflow-hidden rounded-xl bg-darkroom p-3 ring-1 ring-emerald-400/25">
          <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px]">
            <span className="font-semibold text-slate-200">TRIPOD LOCKED</span>
            <span className="text-emerald-300">
              {tripod.cameraShakeBlurPx.toFixed(1)}px shake
            </span>
          </div>

          <div className="overflow-hidden rounded-lg bg-slate-950/90 ring-1 ring-white/10">
            <svg
              viewBox="0 0 220 108"
              className="h-28 w-full"
              role="img"
              aria-label="Tripod-mounted viewfinder simulation: rock-steady sharp"
            >
              <StaticCityScene />
            </svg>
          </div>
        </div>
      </div>
    </MotionVisualFrame>
  );
}

function StaticCityScene() {
  return (
    <>
      <rect x="0" y="0" width="220" height="108" fill="#0f172a" />
      <rect x="20" y="42" width="34" height="58" rx="2" fill="#1e293b" />
      <rect x="64" y="24" width="44" height="76" rx="2" fill="#273549" />
      <rect x="118" y="36" width="38" height="64" rx="2" fill="#1e293b" />
      <rect x="166" y="48" width="32" height="52" rx="2" fill="#273549" />

      {/* Crisp window grid & streetlamp details that immediately expose shake blur */}
      <g fill="#fbbf24" fillOpacity="0.85">
        <rect x="72" y="34" width="6" height="8" rx="1" />
        <rect x="83" y="34" width="6" height="8" rx="1" />
        <rect x="94" y="34" width="6" height="8" rx="1" />
        <rect x="72" y="48" width="6" height="8" rx="1" />
        <rect x="94" y="48" width="6" height="8" rx="1" />
        <rect x="128" y="46" width="6" height="8" rx="1" />
        <rect x="140" y="46" width="6" height="8" rx="1" />
      </g>

      {/* Streetlamp post */}
      <line
        x1="156"
        y1="30"
        x2="156"
        y2="98"
        stroke="#94a3b8"
        strokeWidth="2"
      />
      <circle cx="156" cy="28" r="5" fill="#fde68a" />
      <text
        x="110"
        y="92"
        textAnchor="middle"
        fill="#e2e8f0"
        fontSize="9"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        letterSpacing="1.6"
      >
        SHARP SIGNPOST
      </text>
    </>
  );
}
