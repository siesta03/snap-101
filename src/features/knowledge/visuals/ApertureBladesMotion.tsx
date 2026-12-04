import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  APERTURE_STOPS,
  calculateAllPlaneBlurs,
  calculateBackgroundBlurPx,
  clamp,
  formatAperture,
  getDepthOfFieldLabel,
} from '../../../engine';
import type { FocusPlane } from '../../../types/photography';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

interface ApertureBladesMotionProps {
  mode?: 'aperture' | 'focus-planes';
}

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

const QUICK_APERTURE_STOPS = [1.4, 2.8, 5.6, 11, 22] as const;
const FOCUS_PLANES: readonly FocusPlane[] = [
  'foreground',
  'subject',
  'midground',
  'background',
];
const FOCUS_PLANE_LABELS: Record<FocusPlane, string> = {
  foreground: 'Foreground',
  subject: 'Subject',
  midground: 'Midground',
  background: 'Background',
};
const BLADE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

export function ApertureBladesMotion({
  mode = 'aperture',
}: ApertureBladesMotionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [stopFloat, setStopFloat] = useState<number>(mode === 'focus-planes' ? 0 : 1);
  const [focusPlane, setFocusPlane] = useState<FocusPlane>('foreground');
  const [planePhase, setPlanePhase] = useState<number>(0);

  const sliderId = useId();
  const clipId = useId();
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const directionRef = useRef<number>(1);
  const phaseRef = useRef<number>(0);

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

      if (mode === 'aperture') {
        setStopFloat((prev) => {
          const speed = 1.65; // stops per second
          let next = prev + directionRef.current * speed * dtSec;
          const maxIndex = APERTURE_STOPS.length - 1;
          if (next >= maxIndex) {
            next = maxIndex;
            directionRef.current = -1;
          } else if (next <= 0) {
            next = 0;
            directionRef.current = 1;
          }
          return next;
        });
      } else {
        phaseRef.current =
          (phaseRef.current + dtSec * 0.45) % FOCUS_PLANES.length;
        const planeIdx = Math.floor(phaseRef.current) % FOCUS_PLANES.length;
        setPlanePhase(phaseRef.current);
        setFocusPlane(FOCUS_PLANES[planeIdx]);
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
  }, [isPlaying, mode]);

  const snappedIndex = clamp(
    Math.round(stopFloat),
    0,
    APERTURE_STOPS.length - 1,
  );
  const aperture = APERTURE_STOPS[snappedIndex];

  // Smooth continuous f-number for fluid blade motion while animating
  const lowIdx = Math.floor(clamp(stopFloat, 0, APERTURE_STOPS.length - 1));
  const highIdx = Math.min(lowIdx + 1, APERTURE_STOPS.length - 1);
  const frac = clamp(stopFloat - lowIdx, 0, 1);
  const smoothAperture =
    APERTURE_STOPS[lowIdx] *
    Math.pow(APERTURE_STOPS[highIdx] / APERTURE_STOPS[lowIdx], frac);

  const openRatio = clamp(
    Math.log2(22 / smoothAperture) / Math.log2(22 / 1.4),
    0.08,
    1,
  );
  const innerRadius = 11 + openRatio * 43;
  const halfOctEdge = innerRadius * 0.4142;

  const bgBlurPx = calculateBackgroundBlurPx(aperture, 50, 'full-frame');
  const dofLabel = getDepthOfFieldLabel(aperture);
  const planeBlurs = calculateAllPlaneBlurs(focusPlane, aperture, 50, 'full-frame');

  const focusXMap: Record<FocusPlane, number> = {
    foreground: 96,
    subject: 162,
    midground: 228,
    background: 294,
  };
  const convergeX = mode === 'aperture' ? 196 : focusXMap[focusPlane];
  const rayHalfSpread = 6 + openRatio * 34;

  const sliderStyle: SliderVars = {
    '--attr-min': 0,
    '--attr-max': APERTURE_STOPS.length - 1,
    '--control-value': snappedIndex,
  };

  const handleScrub = (nextIndex: number) => {
    setIsPlaying(false);
    setStopFloat(nextIndex);
  };

  const handleSelectFocusPlane = (plane: FocusPlane) => {
    setIsPlaying(false);
    setFocusPlane(plane);
    phaseRef.current = FOCUS_PLANES.indexOf(plane);
    setPlanePhase(phaseRef.current);
  };

  return (
    <MotionVisualFrame
      eyebrow={
        mode === 'aperture'
          ? 'Live Motion Visual · Iris Diaphragm & Ray Diagram (50mm)'
          : 'Live Motion Visual · Multi-Plane Selective Focus (50mm)'
      }
      badge={
        mode === 'aperture'
          ? `${formatAperture(aperture)} · ${dofLabel} (${bgBlurPx.toFixed(1)}px blur)`
          : `Focus: ${FOCUS_PLANE_LABELS[focusPlane]} · ${formatAperture(aperture)}`
      }
      badgeTone={aperture <= 2.8 ? 'info' : 'success'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        mode === 'aperture' ? (
          <>
            <div className="flex items-center gap-2.5">
              <label htmlFor={sliderId} className="visually-hidden">
                Scrub aperture f-stop
              </label>
              <span className="font-mono text-[10px] text-slate-400">f/1.4</span>
              <input
                id={sliderId}
                type="range"
                min={0}
                max={APERTURE_STOPS.length - 1}
                step={1}
                value={snappedIndex}
                aria-valuetext={`${formatAperture(aperture)}, ${dofLabel} depth of field`}
                style={sliderStyle}
                onChange={(event) => handleScrub(Number(event.target.value))}
                className="snap-slider"
              />
              <span className="font-mono text-[10px] text-slate-400">f/22</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_APERTURE_STOPS.map((stop) => {
                const idx = APERTURE_STOPS.indexOf(stop);
                const active = aperture === stop;
                return (
                  <button
                    key={stop}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleScrub(idx)}
                    className={`min-h-8 flex-1 rounded-full px-2.5 font-mono text-xs transition-colors ${
                      active
                        ? 'bg-accent text-white'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {formatAperture(stop)}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Select active focus plane"
              className="flex flex-wrap gap-1.5"
            >
              {FOCUS_PLANES.map((plane) => {
                const active = focusPlane === plane;
                return (
                  <button
                    key={plane}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectFocusPlane(plane)}
                    className={`min-h-8 rounded-full px-3 font-mono text-xs transition-colors ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {FOCUS_PLANE_LABELS[plane]}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Select selective focus aperture"
              className="flex items-center gap-1.5"
            >
              <span className="font-mono text-[11px] text-slate-400">
                Aperture:
              </span>
              {([1.4, 2.8, 8.0] as const).map((stop) => {
                const idx = APERTURE_STOPS.indexOf(stop);
                const active = aperture === stop;
                return (
                  <button
                    key={stop}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStopFloat(idx)}
                    className={`min-h-8 rounded-full px-2.5 font-mono text-xs transition-colors ${
                      active
                        ? 'bg-accent text-white'
                        : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {formatAperture(stop)}
                  </button>
                );
              })}
            </div>
          </div>
        )
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-[11.5rem_minmax(0,1fr)] sm:items-center">
        {/* 8-Blade Mechanical Lens Diaphragm */}
        <div className="flex flex-col items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="h-36 w-36 sm:h-40 sm:w-40"
            role="img"
            aria-label={`Camera lens iris diaphragm at ${formatAperture(aperture)}`}
          >
            <defs>
              <clipPath id={clipId}>
                <circle cx="90" cy="90" r="68" />
              </clipPath>
            </defs>

            {/* Outer anodized lens housing */}
            <circle
              cx="90"
              cy="90"
              r="82"
              fill="#141618"
              stroke="#334155"
              strokeWidth="2"
            />
            <circle
              cx="90"
              cy="90"
              r="73"
              fill="none"
              stroke="#475569"
              strokeDasharray="3 4"
              strokeWidth="1"
            />

            {/* Luminous optical glass behind diaphragm */}
            <circle
              cx="90"
              cy="90"
              r="68"
              fill="#0f172a"
            />
            <circle
              cx="90"
              cy="90"
              r={Math.max(10, innerRadius)}
              fill="#1e3a8a"
              fillOpacity={0.35 + openRatio * 0.4}
            />

            {/* 8 precision overlapping blades forming exact octagonal opening */}
            <g clipPath={`url(#${clipId})`}>
              {BLADE_ANGLES.map((deg) => (
                <g key={deg} transform={`rotate(${deg} 90 90)`}>
                  <polygon
                    points={`0,0 180,0 180,${90 - innerRadius} ${90 - halfOctEdge},${90 - innerRadius} 0,${90 - innerRadius - 42}`}
                    fill="#1f2429"
                    stroke="#475569"
                    strokeWidth="1.2"
                  />
                  <line
                    x1={90 - halfOctEdge}
                    y1={90 - innerRadius}
                    x2={90 + halfOctEdge}
                    y2={90 - innerRadius}
                    stroke="#94a3b8"
                    strokeWidth="1.2"
                    strokeOpacity="0.55"
                  />
                </g>
              ))}
            </g>

            {/* Center aperture readout */}
            <text
              x="90"
              y="94"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="14"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {formatAperture(aperture)}
            </text>
          </svg>
        </div>

        {/* Synchronized Optical Ray & Depth Plane Diagram */}
        <div className="overflow-hidden rounded-xl bg-darkroom/90 p-3 ring-1 ring-white/10">
          <svg
            viewBox="0 0 340 156"
            className="h-36 w-full sm:h-40"
            role="img"
            aria-label={
              mode === 'aperture'
                ? `Optical ray diagram showing ${dofLabel} depth of field and ${bgBlurPx.toFixed(1)} pixels background bokeh blur`
                : `Three-plane depth diagram focused on ${FOCUS_PLANE_LABELS[focusPlane]}`
            }
          >
            {/* Optical axis */}
            <line
              x1="28"
              y1="78"
              x2="324"
              y2="78"
              stroke="#475569"
              strokeDasharray="4 4"
              strokeWidth="1"
            />

            {/* Lens element barrel on left */}
            <ellipse
              cx="36"
              cy="78"
              rx="8"
              ry="48"
              fill="#1e293b"
              stroke="#60a5fa"
              strokeWidth="1.5"
            />
            {/* Active iris opening slit inside lens */}
            <line
              x1="36"
              y1={78 - rayHalfSpread}
              x2="36"
              y2={78 + rayHalfSpread}
              stroke="#38bdf8"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Converging and diverging light cone */}
            <polygon
              points={`36,${78 - rayHalfSpread} ${convergeX},78 36,${78 + rayHalfSpread}`}
              fill="#38bdf8"
              fillOpacity="0.16"
            />
            <polygon
              points={`${convergeX},78 320,${78 - rayHalfSpread * ((320 - convergeX) / Math.max(40, convergeX - 36))} 320,${78 + rayHalfSpread * ((320 - convergeX) / Math.max(40, convergeX - 36))}`}
              fill="#fbbf24"
              fillOpacity="0.12"
            />
            <line
              x1="36"
              y1={78 - rayHalfSpread}
              x2="320"
              y2={
                78 +
                rayHalfSpread *
                  ((320 - convergeX) / Math.max(40, convergeX - 36))
              }
              stroke="#38bdf8"
              strokeWidth="1.4"
              strokeOpacity="0.85"
            />
            <line
              x1="36"
              y1={78 + rayHalfSpread}
              x2="320"
              y2={
                78 -
                rayHalfSpread *
                  ((320 - convergeX) / Math.max(40, convergeX - 36))
              }
              stroke="#38bdf8"
              strokeWidth="1.4"
              strokeOpacity="0.85"
            />

            {mode === 'aperture' ? (
              <>
                {/* Sharp Subject focal plane */}
                <line
                  x1="196"
                  y1="20"
                  x2="196"
                  y2="136"
                  stroke="#22c55e"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <circle cx="196" cy="78" r="7" fill="#22c55e" />
                <text
                  x="196"
                  y="14"
                  textAnchor="middle"
                  fill="#86efac"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  FOCUS PLANE
                </text>

                {/* Background Bokeh Plane */}
                <line
                  x1="288"
                  y1="20"
                  x2="288"
                  y2="136"
                  stroke="#f59e0b"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  strokeOpacity="0.65"
                />
                <g
                  style={{
                    filter: `blur(${(bgBlurPx * 0.24).toFixed(1)}px)`,
                  }}
                >
                  <circle
                    cx="288"
                    cy="52"
                    r={5 + openRatio * 10}
                    fill="#fbbf24"
                    fillOpacity="0.72"
                  />
                  <circle
                    cx="296"
                    cy="80"
                    r={4 + openRatio * 8}
                    fill="#38bdf8"
                    fillOpacity="0.68"
                  />
                  <circle
                    cx="284"
                    cy="108"
                    r={5 + openRatio * 9}
                    fill="#fb923c"
                    fillOpacity="0.7"
                  />
                </g>
                <text
                  x="288"
                  y="14"
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  BOKEH ({bgBlurPx.toFixed(0)}px)
                </text>
              </>
            ) : (
              <>
                {(
                  [
                    {
                      plane: 'foreground' as const,
                      x: 96,
                      label: 'FG',
                      blur: planeBlurs.foregroundBlurPx,
                      color: '#34d399',
                    },
                    {
                      plane: 'subject' as const,
                      x: 162,
                      label: 'SUBJ',
                      blur: planeBlurs.subjectBlurPx,
                      color: '#60a5fa',
                    },
                    {
                      plane: 'midground' as const,
                      x: 228,
                      label: 'MID',
                      blur: planeBlurs.midgroundBlurPx,
                      color: '#38bdf8',
                    },
                    {
                      plane: 'background' as const,
                      x: 294,
                      label: 'BG',
                      blur: planeBlurs.backgroundBlurPx,
                      color: '#fbbf24',
                    },
                  ] as const
                ).map((item) => {
                  const isFocused = focusPlane === item.plane;
                  const pulse =
                    isFocused && isPlaying
                      ? 1 + Math.sin(planePhase * Math.PI * 2) * 0.04
                      : 1;
                  return (
                    <g
                      key={item.plane}
                      onClick={() => handleSelectFocusPlane(item.plane)}
                      className="cursor-pointer"
                    >
                      <line
                        x1={item.x}
                        y1="22"
                        x2={item.x}
                        y2="132"
                        stroke={isFocused ? '#22c55e' : '#64748b'}
                        strokeWidth={isFocused ? 1.8 : 1}
                        strokeDasharray="3 3"
                      />
                      <g
                        style={{
                          filter:
                            item.blur > 0.2
                              ? `blur(${(item.blur * 0.2).toFixed(1)}px)`
                              : undefined,
                        }}
                      >
                        <rect
                          x={item.x - 14}
                          y="56"
                          width="28"
                          height="44"
                          rx="8"
                          fill={item.color}
                          fillOpacity={isFocused ? 0.9 : 0.55}
                        />
                      </g>
                      {isFocused && (
                        <rect
                          x={item.x - 19 * pulse}
                          y={50}
                          width={38 * pulse}
                          height="56"
                          rx="6"
                          fill="none"
                          stroke="#22c55e"
                          strokeWidth="2"
                        />
                      )}
                      <text
                        x={item.x}
                        y="15"
                        textAnchor="middle"
                        fill={isFocused ? '#86efac' : '#94a3b8'}
                        fontSize="9.5"
                        fontWeight={isFocused ? '700' : '500'}
                        fontFamily="var(--font-mono)"
                      >
                        {item.label} · {item.blur.toFixed(0)}px
                      </text>
                    </g>
                  );
                })}
              </>
            )}

            {/* Bottom caption */}
            <text
              x="176"
              y="150"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              {mode === 'aperture'
                ? 'Wider iris -> steeper ray cone -> larger blur discs off focus plane'
                : 'Click any plane above or below to pull focus & watch blur shift'}
            </text>
          </svg>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
