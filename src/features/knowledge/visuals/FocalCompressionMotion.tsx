import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { calculateLensCompression, clamp } from '../../../engine';
import { MotionVisualFrame } from './MotionVisualFrame';
import { useReducedMotion } from './useReducedMotion';

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

const MIN_FOCAL_MM = 24;
const MAX_FOCAL_MM = 135;
const FOCAL_PRESETS = [24, 50, 85, 135] as const;

export function FocalCompressionMotion() {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [focalMm, setFocalMm] = useState<number>(50);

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

      setFocalMm((prev) => {
        const speedMmPerSec = 26;
        let next = prev + dirRef.current * speedMmPerSec * dtSec;
        if (next >= MAX_FOCAL_MM) {
          next = MAX_FOCAL_MM;
          dirRef.current = -1;
        } else if (next <= MIN_FOCAL_MM) {
          next = MIN_FOCAL_MM;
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

  const roundedFocal = Math.round(focalMm);
  const comp = calculateLensCompression(focalMm, 'full-frame');

  // Top-down camera distance visual: stepping back proportionally with focal length
  const normDist = clamp(
    (focalMm - MIN_FOCAL_MM) / (MAX_FOCAL_MM - MIN_FOCAL_MM),
    0,
    1,
  );
  const cameraY = 92 + normDist * 44; // 92 (close at 24mm) -> 136 (far at 135mm)
  const subjectY = 64;
  const bgY = 18;
  const halfFovRad = ((comp.horizontalFovDeg / 2) * Math.PI) / 180;
  const coneHalfWidthBg = clamp(
    Math.tan(halfFovRad) * (cameraY - bgY),
    14,
    76,
  );

  const sliderStyle: SliderVars = {
    '--attr-min': MIN_FOCAL_MM,
    '--attr-max': MAX_FOCAL_MM,
    '--control-value': roundedFocal,
  };

  const handleSelectFocal = (targetMm: number) => {
    setIsPlaying(false);
    setFocalMm(targetMm);
  };

  return (
    <MotionVisualFrame
      eyebrow="Live Motion Visual · Perspective Compression (24mm → 135mm)"
      badge={`${roundedFocal}mm · ${comp.horizontalFovDeg.toFixed(0)}° FOV · BG ${comp.backgroundScale.toFixed(2)}×`}
      badgeTone={roundedFocal >= 85 ? 'info' : 'success'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <>
          <div className="flex items-center gap-2.5">
            <label htmlFor={sliderId} className="visually-hidden">
              Scrub focal length from 24mm to 135mm
            </label>
            <span className="font-mono text-[10px] text-slate-400">24mm</span>
            <input
              id={sliderId}
              type="range"
              min={MIN_FOCAL_MM}
              max={MAX_FOCAL_MM}
              step={1}
              value={roundedFocal}
              aria-valuetext={`${roundedFocal} millimeters, ${comp.perspectiveLabel}, background scale ${comp.backgroundScale.toFixed(2)}x`}
              style={sliderStyle}
              onChange={(event) => handleSelectFocal(Number(event.target.value))}
              className="snap-slider"
            />
            <span className="font-mono text-[10px] text-slate-400">135mm</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FOCAL_PRESETS.map((fl) => {
              const active = Math.abs(roundedFocal - fl) <= 2;
              return (
                <button
                  key={fl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectFocal(fl)}
                  className={`min-h-8 flex-1 rounded-full px-2.5 font-mono text-xs transition-colors ${
                    active
                      ? 'bg-accent text-white'
                      : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {fl}mm
                </button>
              );
            })}
          </div>
        </>
      }
    >
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1.45fr)_11.5rem] sm:items-center">
        {/* Framed Viewfinder Preview: Fixed Subject, Magnifying Background */}
        <div className="relative overflow-hidden rounded-xl bg-slate-950 ring-1 ring-white/10">
          <svg
            viewBox="0 0 320 156"
            className="h-36 w-full sm:h-40"
            role="img"
            aria-label={`Viewfinder at ${roundedFocal}mm: subject remains 1.0x while background scales to ${comp.backgroundScale.toFixed(2)}x`}
          >
            {/* Sky backdrop */}
            <defs>
              <linearGradient id="focalSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f172a" />
                <stop offset="60%" stopColor="#1e3a5f" />
                <stop offset="100%" stopColor="#92400e" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="320" height="156" fill="url(#focalSky)" />

            {/* Distant Background Layer scaled by comp.backgroundScale */}
            <g
              style={{
                transformOrigin: '160px 104px',
                transform: `scale(${comp.backgroundScale.toFixed(3)})`,
              }}
            >
              {/* Setting sun */}
              <circle cx="212" cy="54" r="14" fill="#fcd34d" fillOpacity="0.82" />
              {/* Mountain peaks */}
              <polygon
                points="20,112 96,48 164,112"
                fill="#334155"
                fillOpacity="0.85"
              />
              <polygon
                points="126,112 204,40 284,112"
                fill="#475569"
                fillOpacity="0.82"
              />
              {/* City skyline towers */}
              <rect x="86" y="74" width="16" height="38" fill="#1e293b" />
              <rect x="108" y="64" width="18" height="48" fill="#334155" />
              <rect x="194" y="68" width="16" height="44" fill="#1e293b" />
              <rect x="216" y="60" width="18" height="52" fill="#334155" />
            </g>

            {/* Ground plane */}
            <rect x="0" y="108" width="320" height="48" fill="#111827" />

            {/* Midground Portrait Subject — Constant 1.0x Framing Height */}
            <g>
              <circle
                cx="160"
                cy="66"
                r="14"
                fill="#f8fafc"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <path
                d="M132,126 C132,96 144,86 160,86 C176,86 188,96 188,126 Z"
                fill="#e2e8f0"
                stroke="#38bdf8"
                strokeWidth="1.8"
              />
            </g>

            {/* Telemetry Pill Overlay */}
            <rect
              x="10"
              y="10"
              width="136"
              height="22"
              rx="11"
              fill="#0f172a"
              fillOpacity="0.78"
            />
            <text
              x="78"
              y="24"
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              {comp.perspectiveLabel}
            </text>

            <rect
              x="92"
              y="130"
              width="136"
              height="20"
              rx="10"
              fill="#0f172a"
              fillOpacity="0.82"
            />
            <text
              x="160"
              y="143"
              textAnchor="middle"
              fill="#7dd3fc"
              fontSize="9.5"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              Subject 1.0× · BG {comp.backgroundScale.toFixed(2)}×
            </text>
          </svg>
        </div>

        {/* Synchronized Top-Down Camera Distance & FOV Cone */}
        <div className="overflow-hidden rounded-xl bg-darkroom p-2.5 ring-1 ring-white/10">
          <svg
            viewBox="0 0 160 156"
            className="h-36 w-full sm:h-40"
            role="img"
            aria-label={`Top-down field of view cone showing ${comp.horizontalFovDeg.toFixed(0)} degrees at ${roundedFocal}mm`}
          >
            {/* Background plane line */}
            <line
              x1="12"
              y1={bgY}
              x2="148"
              y2={bgY}
              stroke="#fbbf24"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <text
              x="80"
              y="11"
              textAnchor="middle"
              fill="#fde68a"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              BACKGROUND
            </text>

            {/* FOV Cone from camera through subject to background */}
            <polygon
              points={`80,${cameraY} ${80 - coneHalfWidthBg},${bgY} ${80 + coneHalfWidthBg},${bgY}`}
              fill="#38bdf8"
              fillOpacity="0.2"
              stroke="#38bdf8"
              strokeWidth="1.2"
            />

            {/* Subject position */}
            <circle cx="80" cy={subjectY} r="7" fill="#e2e8f0" />
            <text
              x="104"
              y={subjectY + 3}
              fill="#cbd5e1"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              SUBJ
            </text>

            {/* Camera icon stepping back as focal length increases */}
            <rect
              x="68"
              y={cameraY - 6}
              width="24"
              height="13"
              rx="3"
              fill="#2563eb"
              stroke="#93c5fd"
              strokeWidth="1.2"
            />
            <text
              x="80"
              y={Math.min(151, cameraY + 16)}
              textAnchor="middle"
              fill="#93c5fd"
              fontSize="9"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              CAM ({roundedFocal}mm)
            </text>
          </svg>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
