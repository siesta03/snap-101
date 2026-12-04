import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  calculateEvOffsetFromAmbient,
  calculateExposureBrightness,
  calculateMotionBlur,
  clamp,
  formatAperture,
  formatShutterSpeed,
  getEvMeterReading,
} from '../../../engine';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

interface ShutterCurtainMotionProps {
  mode?: 'motion' | 'daylight';
}

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

const SHUTTER_DEMO_STOPS = [
  1 / 2000,
  1 / 1000,
  1 / 500,
  1 / 250,
  1 / 125,
  1 / 60,
  1 / 30,
  1 / 15,
  1 / 8,
] as const;

const DAYLIGHT_AMBIENT_EV = 15;

export function ShutterCurtainMotion({
  mode = 'motion',
}: ShutterCurtainMotionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [stopIndex, setStopIndex] = useState<number>(mode === 'daylight' ? 2 : 5);
  const [phase, setPhase] = useState<number>(0.35);
  const [daylightAperture, setDaylightAperture] = useState<number>(8.0);
  const [daylightIso, setDaylightIso] = useState<number>(100);

  const sliderId = useId();
  const rafRef = useRef<number | null>(null);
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

      setPhase((prev) => (prev + dtSec * 0.48) % 1);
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

  const shutterSeconds = SHUTTER_DEMO_STOPS[stopIndex];
  const motion = calculateMotionBlur(shutterSeconds, 7, 50);

  // Focal-plane curtain geometry: fast shutter = narrow slit, slow shutter = full open gate
  const normalizedSlowness = stopIndex / (SHUTTER_DEMO_STOPS.length - 1);
  const slitRatio = clamp(0.1 + normalizedSlowness * 0.9, 0.1, 1.0);
  const sensorHeight = 92;
  const slitHeight = slitRatio * sensorHeight;
  const travelRange = sensorHeight + slitHeight;
  const slitTop = clamp(phase * travelRange - slitHeight, 0, sensorHeight);
  const slitBottom = clamp(phase * travelRange, 0, sensorHeight);

  // Moving subject horizontal position across darkroom track
  const runnerX = 36 + phase * 226;
  const trailLen = clamp(motion.streakPx * 2.1, 0, 118);

  // Daylight EV 15 calculations
  const daylightEvOffset = calculateEvOffsetFromAmbient(
    {
      aperture: daylightAperture,
      shutterSeconds,
      iso: daylightIso,
    },
    DAYLIGHT_AMBIENT_EV,
  );
  const daylightMeter = getEvMeterReading(daylightEvOffset);
  const daylightBrightness = calculateExposureBrightness(daylightEvOffset);
  const isHighlightClipped = daylightEvOffset > 1.25;

  const sliderStyle: SliderVars = {
    '--attr-min': 0,
    '--attr-max': SHUTTER_DEMO_STOPS.length - 1,
    '--control-value': stopIndex,
  };

  return (
    <MotionVisualFrame
      eyebrow={
        mode === 'motion'
          ? 'Live Motion Visual · Focal-Plane Shutter Curtain & Action Freeze'
          : 'Live Motion Visual · Midday Sun (EV 15) Shutter & Highlight Control'
      }
      badge={
        mode === 'motion'
          ? `${formatShutterSpeed(shutterSeconds)} · ${motion.label} (${motion.streakPx.toFixed(1)}px)`
          : `${formatShutterSpeed(shutterSeconds)} · ${daylightMeter.formatted}${isHighlightClipped ? ' · Highlights Blown' : ''}`
      }
      badgeTone={
        mode === 'daylight'
          ? isHighlightClipped
            ? 'warning'
            : Math.abs(daylightEvOffset) <= 0.65
              ? 'success'
              : 'info'
          : motion.streakPx > 10
            ? 'warning'
            : 'info'
      }
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <>
          <div className="flex items-center gap-2.5">
            <label htmlFor={sliderId} className="visually-hidden">
              Scrub shutter speed
            </label>
            <span className="font-mono text-[10px] text-slate-400">1/2000s</span>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={SHUTTER_DEMO_STOPS.length - 1}
              step={1}
              value={stopIndex}
              aria-valuetext={`${formatShutterSpeed(shutterSeconds)}, ${motion.label}`}
              style={sliderStyle}
              onChange={(event) => setStopIndex(Number(event.target.value))}
              className="snap-slider"
            />
            <span className="font-mono text-[10px] text-slate-400">1/8s</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {([0, 2, 5, 7, 8] as const).map((idx) => {
                const t = SHUTTER_DEMO_STOPS[idx];
                const active = stopIndex === idx;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStopIndex(idx)}
                    className={`min-h-8 rounded-full px-2.5 font-mono text-xs transition-colors ${
                      active
                        ? 'bg-accent text-white'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {formatShutterSpeed(t)}
                  </button>
                );
              })}
            </div>

            {mode === 'daylight' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {([2.0, 8.0] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={daylightAperture === f}
                    onClick={() => setDaylightAperture(f)}
                    className={`min-h-8 rounded-full px-2.5 font-mono text-xs transition-colors ${
                      daylightAperture === f
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {formatAperture(f)}
                  </button>
                ))}
                {([100, 800] as const).map((isoVal) => (
                  <button
                    key={isoVal}
                    type="button"
                    aria-pressed={daylightIso === isoVal}
                    onClick={() => setDaylightIso(isoVal)}
                    className={`min-h-8 rounded-full px-2.5 font-mono text-xs transition-colors ${
                      daylightIso === isoVal
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    ISO {isoVal}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center">
        {/* Dual-Curtain Focal-Plane Shutter Gate */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 156 132"
            className="h-32 w-full max-w-[10.5rem]"
            role="img"
            aria-label={`Focal-plane shutter curtain slit at ${formatShutterSpeed(shutterSeconds)}`}
          >
            {/* Camera sensor housing */}
            <rect
              x="14"
              y="18"
              width="128"
              height={sensorHeight}
              rx="8"
              fill="#0f172a"
              stroke="#475569"
              strokeWidth="1.5"
            />

            {/* Illuminated sensor grid visible inside open slit */}
            <rect
              x="16"
              y={18 + slitTop}
              width="124"
              height={Math.max(2, slitBottom - slitTop)}
              fill="#2563eb"
              fillOpacity="0.45"
            />
            <line
              x1="16"
              y1={18 + slitTop}
              x2="140"
              y2={18 + slitTop}
              stroke="#38bdf8"
              strokeWidth="1.6"
            />
            <line
              x1="16"
              y1={18 + slitBottom}
              x2="140"
              y2={18 + slitBottom}
              stroke="#fbbf24"
              strokeWidth="1.6"
            />

            {/* 2nd Curtain (trailing from top) */}
            <rect
              x="15"
              y="18"
              width="126"
              height={Math.max(0, slitTop)}
              fill="#1f2429"
              stroke="#334155"
              strokeWidth="1"
            />
            {/* 1st Curtain (leading downward) */}
            <rect
              x="15"
              y={18 + slitBottom}
              width="126"
              height={Math.max(0, sensorHeight - slitBottom)}
              fill="#1f2429"
              stroke="#334155"
              strokeWidth="1"
            />

            <text
              x="78"
              y="12"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="9"
              fontFamily="var(--font-mono)"
            >
              SHUTTER GATE
            </text>
            <text
              x="78"
              y="124"
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              {slitRatio < 0.3
                ? 'Narrow high-speed slit'
                : slitRatio < 0.7
                  ? 'Medium curtain gap'
                  : 'Wide full-sensor hold'}
            </text>
          </svg>
        </div>

        {/* Moving Subject Freeze / Blur Preview */}
        <div
          style={
            mode === 'daylight'
              ? {
                  filter: `brightness(${clamp(daylightBrightness, 0.35, 2.35).toFixed(2)})`,
                }
              : undefined
          }
          className={`relative overflow-hidden rounded-xl p-3 ring-1 ring-white/10 ${
            mode === 'daylight'
              ? 'bg-gradient-to-b from-sky-700 via-sky-500/75 to-amber-200/35'
              : 'bg-darkroom/95'
          }`}
        >
          <svg
            viewBox="0 0 300 120"
            className="h-32 w-full"
            role="img"
            aria-label={`Moving runner preview at ${formatShutterSpeed(shutterSeconds)}: ${motion.label}`}
          >
            {/* Sun disc in daylight mode */}
            {mode === 'daylight' && (
              <circle
                cx="256"
                cy="26"
                r="14"
                fill="#fef08a"
                fillOpacity="0.92"
              />
            )}

            {/* Track horizon */}
            <line
              x1="12"
              y1="92"
              x2="288"
              y2="92"
              stroke={mode === 'daylight' ? '#e2e8f0' : '#475569'}
              strokeWidth="1.5"
            />

            {/* Directional motion blur streak & trailing ghosts */}
            {trailLen > 2 && (
              <g>
                <rect
                  x={Math.max(12, runnerX - trailLen)}
                  y="44"
                  width={trailLen}
                  height="34"
                  rx="14"
                  fill={mode === 'daylight' ? '#ffffff' : '#fbbf24'}
                  fillOpacity={clamp(0.15 + motion.trailFactor * 0.42, 0.15, 0.55)}
                />
                {[0.28, 0.55, 0.8].map((step) => {
                  const gx = runnerX - trailLen * step;
                  if (gx < 14) return null;
                  return (
                    <g key={step} opacity={0.45 * (1 - step)}>
                      <circle cx={gx} cy="48" r="7" fill="#f8fafc" />
                      <line
                        x1={gx}
                        y1="56"
                        x2={gx - 6}
                        y2="78"
                        stroke="#f8fafc"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Lead moving runner figure */}
            <g
              style={{
                filter:
                  motion.streakPx > 4
                    ? `blur(${clamp(motion.streakPx * 0.14, 0, 4).toFixed(1)}px)`
                    : undefined,
              }}
            >
              <circle cx={runnerX + 4} cy="48" r="7.5" fill="#f8fafc" />
              <line
                x1={runnerX + 2}
                y1="56"
                x2={runnerX - 4}
                y2="76"
                stroke="#f8fafc"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <line
                x1={runnerX - 4}
                y1="76"
                x2={runnerX + 9}
                y2="90"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <line
                x1={runnerX - 4}
                y1="76"
                x2={runnerX - 14}
                y2="89"
                stroke="#94a3b8"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>

            {/* Telemetry label */}
            <text
              x="16"
              y="18"
              fill={mode === 'daylight' ? '#0f172a' : '#cbd5e1'}
              fontSize="10"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {mode === 'daylight'
                ? `EV 15 SUN · ${formatAperture(daylightAperture)} · ISO ${daylightIso}`
                : `${motion.label.toUpperCase()} · ${motion.streakPx.toFixed(1)}px TRAIL`}
            </text>
            <text
              x="16"
              y="112"
              fill={mode === 'daylight' ? '#0f172a' : '#94a3b8'}
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              {mode === 'daylight'
                ? isHighlightClipped
                  ? 'Warning: Bright sky & highlights clipping! Drop ISO to 100 or speed up shutter.'
                  : 'Balanced highlights—clouds and fast runner stay crisp.'
                : motion.streakPx <= 3
                  ? 'Fast shutter freezes moving subject crisply.'
                  : 'Slow shutter records subject movement as directional blur.'}
            </text>
          </svg>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
