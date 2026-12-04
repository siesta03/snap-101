import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  calculateLightColorHex,
  calculateSpotBeamParams,
  clamp,
  detectStudioLightingPattern,
  normalizeAngleDeg,
} from '../../../engine';
import type { StudioLight } from '../../../types/photography';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

type LightQuality = 'soft' | 'hard';

const PATTERN_PRESETS = [
  { label: 'Butterfly 0°', angle: 0 },
  { label: 'Loop 30°', angle: 30 },
  { label: 'Rembrandt 45°', angle: 45 },
  { label: 'Split 90°', angle: 90 },
  { label: 'Rim 145°', angle: 145 },
] as const;

export function LightingRatioMotion() {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [angleDeg, setAngleDeg] = useState<number>(45);
  const [quality, setQuality] = useState<LightQuality>('soft');

  const sliderId = useId();
  const shadowBlurId = useId();
  const faceClipId = useId();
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

      setAngleDeg((prev) => {
        const speedDegPerSec = 28;
        let next = prev + dirRef.current * speedDegPerSec * dtSec;
        if (next >= 150) {
          next = 150;
          dirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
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

  const normalizedAngle = normalizeAngleDeg(angleDeg);
  const absAngle = Math.abs(normalizedAngle);
  const isRimRegion = absAngle >= 120;
  const elevationDeg = absAngle >= 72 && absAngle <= 112 ? 12 : 36;
  const softness = quality === 'soft' ? 0.85 : 0.14;
  const beam = calculateSpotBeamParams(softness);
  const lampHex = calculateLightColorHex(5500);

  // Use pure engine pattern detection
  const virtualLights: StudioLight[] = isRimRegion
    ? [
        {
          id: 'rim',
          name: 'Rim Light',
          role: 'rim',
          enabled: true,
          angleDeg: normalizedAngle,
          elevationDeg: 36,
          distanceM: 1.9,
          powerStops: 1.2,
          softness,
          kelvin: 5500,
          modifier: quality === 'soft' ? 'softbox' : 'bare',
          gelColorHex: '#FFFFFF',
        },
      ]
    : [
        {
          id: 'key',
          name: 'Key Light',
          role: 'key',
          enabled: true,
          angleDeg: normalizedAngle,
          elevationDeg,
          distanceM: 2.0,
          powerStops: 0.8,
          softness,
          kelvin: 5500,
          modifier: quality === 'soft' ? 'softbox' : 'bare',
          gelColorHex: '#FFFFFF',
        },
      ];

  const detected = detectStudioLightingPattern(virtualLights);

  // Top-down orbit coordinates (0° = bottom camera front, +90° = right, 180° = top behind subject)
  const cx = 86;
  const cy = 78;
  const orbitR = 54;
  const azRad = (normalizedAngle * Math.PI) / 180;
  const lampX = cx + Math.sin(azRad) * orbitR;
  const lampY = cy + Math.cos(azRad) * orbitR;

  // Shadow geometry on stylized portrait bust (center 100, 76)
  const sign = normalizedAngle >= 0 ? 1 : -1;
  const wrapRatio = clamp(absAngle / 145, 0, 1);
  // Shadow edge shifts across face from far edge (0°) -> center (90°) -> full silhouette (145°)
  const shadowTerminatorX =
    sign >= 0
      ? 48 + (1 - clamp(absAngle / 135, 0, 1)) * 22 + clamp((absAngle - 35) / 100, 0, 1) * 78
      : 152 - (1 - clamp(absAngle / 135, 0, 1)) * 22 - clamp((absAngle - 35) / 100, 0, 1) * 78;
  const shadowBlurStd = quality === 'soft' ? 9.5 : 1.1;
  const isRembrandtZone = absAngle > 38 && absAngle <= 65;

  const sliderStyle: SliderVars = {
    '--attr-min': 0,
    '--attr-max': 150,
    '--control-value': Math.round(angleDeg),
  };

  const handleSelectAngle = (targetDeg: number) => {
    setIsPlaying(false);
    setAngleDeg(targetDeg);
  };

  return (
    <MotionVisualFrame
      eyebrow="Live Motion Visual · Light Orbit, Shadow Wrap & Soft vs. Hard Falloff"
      badge={`${detected.name} · ${Math.round(angleDeg)}° · ${quality === 'soft' ? 'Softbox' : 'Hard Bare'}`}
      badgeTone={isRimRegion ? 'warning' : 'info'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <>
          <div className="flex items-center gap-2.5">
            <label htmlFor={sliderId} className="visually-hidden">
              Scrub studio light orbit angle
            </label>
            <span className="font-mono text-[10px] text-slate-400">0° Front</span>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={150}
              step={1}
              value={Math.round(angleDeg)}
              aria-valuetext={`${Math.round(angleDeg)} degrees, ${detected.name}, ${quality} light`}
              style={sliderStyle}
              onChange={(event) => handleSelectAngle(Number(event.target.value))}
              className="snap-slider"
            />
            <span className="font-mono text-[10px] text-slate-400">150° Rim</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {PATTERN_PRESETS.map((preset) => {
                const active = Math.abs(Math.round(angleDeg) - preset.angle) <= 4;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectAngle(preset.angle)}
                    className={`min-h-8 rounded-full px-2.5 font-mono text-[11px] transition-colors ${
                      active
                        ? 'bg-accent text-white'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Toggle hard or soft light modifier"
              className="inline-flex rounded-full bg-darkroom-elevated p-0.5 ring-1 ring-white/15"
            >
              <button
                type="button"
                aria-pressed={quality === 'soft'}
                onClick={() => setQuality('soft')}
                className={`min-h-7 rounded-full px-3 font-mono text-[11px] transition-colors ${
                  quality === 'soft'
                    ? 'bg-sky-500 font-semibold text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Softbox
              </button>
              <button
                type="button"
                aria-pressed={quality === 'hard'}
                onClick={() => setQuality('hard')}
                className={`min-h-7 rounded-full px-3 font-mono text-[11px] transition-colors ${
                  quality === 'hard'
                    ? 'bg-amber-400 font-semibold text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Hard Bare
              </button>
            </div>
          </div>
        </>
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-[11.5rem_minmax(0,1fr)] sm:items-center">
        {/* Left: Top-Down Orbit Floorplan */}
        <div className="overflow-hidden rounded-xl bg-darkroom p-2.5 ring-1 ring-white/10">
          <svg
            viewBox="0 0 172 156"
            className="h-36 w-full sm:h-40"
            role="img"
            aria-label={`Top-down light orbit diagram at ${Math.round(angleDeg)} degrees`}
          >
            {/* Orbit guide circle */}
            <circle
              cx={cx}
              cy={cy}
              r={orbitR}
              fill="none"
              stroke="#334155"
              strokeDasharray="3 4"
              strokeWidth="1.2"
            />

            {/* Softness-scaled light beam aimed at subject */}
            <polygon
              points={`${lampX},${lampY} ${cx - Math.cos(azRad) * (16 * beam.softboxScale)},${cy + Math.sin(azRad) * (16 * beam.softboxScale)} ${cx + Math.cos(azRad) * (16 * beam.softboxScale)},${cy - Math.sin(azRad) * (16 * beam.softboxScale)}`}
              fill={lampHex}
              fillOpacity={quality === 'soft' ? 0.22 : 0.34}
            />

            {/* Centered Subject Head */}
            <circle
              cx={cx}
              cy={cy}
              r="12"
              fill="#cbd5e1"
              stroke="#64748b"
              strokeWidth="1.5"
            />
            {/* Nose direction indicator toward camera (bottom) */}
            <polygon
              points={`${cx - 3},${cy + 11} ${cx + 3},${cy + 11} ${cx},${cy + 16}`}
              fill="#e2e8f0"
            />

            {/* Orbiting Light Modifier */}
            <circle
              cx={lampX}
              cy={lampY}
              r={quality === 'soft' ? 10 : 6}
              fill={quality === 'soft' ? '#38bdf8' : '#fbbf24'}
              stroke="#ffffff"
              strokeWidth="1.8"
            />

            {/* Camera icon at bottom */}
            <rect
              x={cx - 10}
              y="138"
              width="20"
              height="10"
              rx="2.5"
              fill="#2563eb"
            />
            <text
              x={cx}
              y="14"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              TOP-DOWN ORBIT
            </text>
          </svg>
        </div>

        {/* Right: Stylized Portrait Shadow Wrap Preview */}
        <div className="overflow-hidden rounded-xl bg-darkroom p-3 ring-1 ring-white/10">
          <div className="grid gap-3 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center">
            <svg
              viewBox="0 0 200 156"
              className="mx-auto h-36 w-40"
              role="img"
              aria-label={`Portrait lighting shadow preview showing ${detected.name} with ${quality} shadow transition`}
            >
              <defs>
                <clipPath id={faceClipId}>
                  <ellipse cx="100" cy="74" rx="44" ry="56" />
                </clipPath>
                <filter
                  id={shadowBlurId}
                  x="-35%"
                  y="-35%"
                  width="170%"
                  height="170%"
                >
                  <feGaussianBlur stdDeviation={shadowBlurStd} />
                </filter>
              </defs>

              {/* Dark studio cyclorama */}
              <rect x="0" y="0" width="200" height="156" rx="10" fill="#121417" />

              {/* Shoulders silhouette */}
              <path
                d="M44,156 C48,128 70,122 100,122 C130,122 152,128 156,156 Z"
                fill={isRimRegion ? '#1e293b' : '#475569'}
              />

              {/* Rim Halo Glow when light moves behind subject */}
              {absAngle >= 105 && (
                <ellipse
                  cx={100 + sign * 6}
                  cy="74"
                  rx="48"
                  ry="59"
                  fill="none"
                  stroke="#fde68a"
                  strokeWidth={quality === 'soft' ? 6 : 3.5}
                  strokeOpacity={clamp((absAngle - 105) / 40, 0.25, 0.92)}
                  filter={`url(#${shadowBlurId})`}
                />
              )}

              {/* Lit Portrait Face Base */}
              <ellipse
                cx="100"
                cy="74"
                rx="44"
                ry="56"
                fill={isRimRegion ? '#334155' : '#e2e8f0'}
              />

              {/* Dynamic Directional Shadow Overlay */}
              <g clipPath={`url(#${faceClipId})`}>
                {absAngle <= 15 ? (
                  /* Butterfly nose & chin shadow */
                  <g filter={`url(#${shadowBlurId})`}>
                    <ellipse
                      cx="100"
                      cy="93"
                      rx="10"
                      ry="5"
                      fill="#0f172a"
                      fillOpacity="0.65"
                    />
                    <ellipse
                      cx="100"
                      cy="126"
                      rx="36"
                      ry="14"
                      fill="#0f172a"
                      fillOpacity="0.58"
                    />
                  </g>
                ) : (
                  <g filter={`url(#${shadowBlurId})`}>
                    <rect
                      x={sign >= 0 ? 40 : shadowTerminatorX}
                      y="10"
                      width={
                        sign >= 0
                          ? clamp(shadowTerminatorX - 40, 8, 120)
                          : clamp(160 - shadowTerminatorX, 8, 120)
                      }
                      height="136"
                      fill="#0f172a"
                      fillOpacity={0.62 + wrapRatio * 0.26}
                    />
                  </g>
                )}

                {/* Classic Rembrandt inverted cheek highlight triangle */}
                {isRembrandtZone && (
                  <polygon
                    points={
                      sign >= 0
                        ? '71,78 88,78 78,95'
                        : '129,78 112,78 122,95'
                    }
                    fill="#f8fafc"
                    fillOpacity="0.82"
                    filter={`url(#${shadowBlurId})`}
                  />
                )}

                {/* Subtle Facial Feature Landmarks */}
                <ellipse cx="83" cy="68" rx="4" ry="2.4" fill="#1e293b" />
                <ellipse cx="117" cy="68" rx="4" ry="2.4" fill="#1e293b" />
                <path
                  d="M100,66 L98,84 L103,85"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  d="M90,101 Q100,106 110,101"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            </svg>

            <div className="space-y-2 text-xs">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                {detected.name}
              </p>
              <p className="leading-relaxed text-slate-300">
                {detected.description}
              </p>
              <p className="rounded-xl bg-darkroom-elevated px-3 py-2 font-mono text-[11px] text-slate-300 ring-1 ring-white/10">
                Edge Transition:{' '}
                <strong className="text-white">
                  {quality === 'soft'
                    ? 'Gradual Soft Wrap (Large Modifier)'
                    : 'Crisp Hard Terminator (Small Bare Source)'}
                </strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
