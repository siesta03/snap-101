import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  ASTRO_500_RULE_CONSTANT,
  calculateStarTrails,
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

interface StarSeed {
  radius: number;
  angle: number;
  size: number;
  alpha: number;
  tint: string;
}

const ASTRO_FOCAL_OPTIONS = [18, 24, 35, 50] as const;
const MIN_EXPOSURE_SEC = 4;
const MAX_EXPOSURE_SEC = 40;

const STAR_TINTS = ['#f8fafc', '#e0f2fe', '#fef3c7', '#bae6fd'] as const;

// Deterministic celestial starfield around an off-frame pole
const STAR_SEEDS: readonly StarSeed[] = Array.from({ length: 84 }, (_, idx) => {
  const s1 = Math.sin(idx * 12.9898) * 43758.5453;
  const s2 = Math.sin(idx * 78.233 + 1.4) * 24634.6345;
  const s3 = Math.sin(idx * 39.425 + 3.1) * 18423.1294;
  const r1 = s1 - Math.floor(s1);
  const r2 = s2 - Math.floor(s2);
  const r3 = s3 - Math.floor(s3);
  return {
    radius: 38 + r1 * 390,
    angle: -0.35 + r2 * 2.1,
    size: 0.9 + r3 * 1.6,
    alpha: 0.45 + r3 * 0.55,
    tint: STAR_TINTS[idx % STAR_TINTS.length],
  };
});

function drawNightSkyCanvas(
  canvas: HTMLCanvasElement,
  exposureSec: number,
  focalLengthMm: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  const width = canvas.width;
  const height = canvas.height;
  const trails = calculateStarTrails(
    exposureSec,
    focalLengthMm,
    'full-frame',
    true,
  );

  // Deep calibrated astro night gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#070b14');
  skyGrad.addColorStop(0.65, '#0f172a');
  skyGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle diagonal Milky Way band
  ctx.save();
  ctx.translate(width * 0.56, height * 0.42);
  ctx.rotate(-0.46);
  const bandGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, width * 0.45);
  bandGrad.addColorStop(0, 'rgba(148, 197, 255, 0.22)');
  bandGrad.addColorStop(0.55, 'rgba(100, 116, 139, 0.11)');
  bandGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bandGrad;
  ctx.scale(1.6, 0.48);
  ctx.beginPath();
  ctx.arc(0, 0, width * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // North celestial pole slightly above upper-left corner for graceful curved arcs
  const poleX = width * 0.18;
  const poleY = -28;
  const arcRadians = trails.hasStarTrails
    ? clamp(trails.starTrailLength / 150, 0.014, 0.34)
    : 0;

  for (const star of STAR_SEEDS) {
    ctx.strokeStyle = star.tint;
    ctx.fillStyle = star.tint;
    ctx.globalAlpha = star.alpha;

    if (trails.hasStarTrails) {
      ctx.lineWidth = star.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(poleX, poleY, star.radius, star.angle, star.angle + arcRadians);
      ctx.stroke();
    } else {
      const sx = poleX + Math.cos(star.angle) * star.radius;
      const sy = poleY + Math.sin(star.angle) * star.radius;
      if (sx >= 0 && sx <= width && sy >= 0 && sy <= height * 0.85) {
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Alpine mountain silhouette
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.78);
  ctx.lineTo(width * 0.18, height * 0.64);
  ctx.lineTo(width * 0.34, height * 0.74);
  ctx.lineTo(width * 0.54, height * 0.58);
  ctx.lineTo(width * 0.75, height * 0.72);
  ctx.lineTo(width * 0.9, height * 0.62);
  ctx.lineTo(width, height * 0.76);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Warm camper tent glow in lower-left foreground
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(width * 0.12, height * 0.92);
  ctx.lineTo(width * 0.16, height * 0.83);
  ctx.lineTo(width * 0.2, height * 0.92);
  ctx.closePath();
  ctx.fill();
}

export function AstrophotographyMotion() {
  const prefersReducedMotion = useReducedMotion();
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion);
  const [focalLengthMm, setFocalLengthMm] = useState<number>(24);
  const [exposureSec, setExposureSec] = useState<number>(15);

  const sliderId = useId();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const dirRef = useRef<number>(1);
  const exposureRef = useRef<number>(exposureSec);
  const focalRef = useRef<number>(focalLengthMm);

  useEffect(() => {
    exposureRef.current = exposureSec;
    focalRef.current = focalLengthMm;
    if (canvasRef.current) {
      drawNightSkyCanvas(canvasRef.current, exposureSec, focalLengthMm);
    }
  }, [exposureSec, focalLengthMm]);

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

      const speedSecPerSec = 7.5;
      let next = exposureRef.current + dirRef.current * speedSecPerSec * dtSec;
      if (next >= MAX_EXPOSURE_SEC) {
        next = MAX_EXPOSURE_SEC;
        dirRef.current = -1;
      } else if (next <= MIN_EXPOSURE_SEC) {
        next = MIN_EXPOSURE_SEC;
        dirRef.current = 1;
      }
      exposureRef.current = next;

      if (canvasRef.current) {
        drawNightSkyCanvas(canvasRef.current, next, focalRef.current);
      }
      setExposureSec(Math.round(next));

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

  const trails = calculateStarTrails(
    exposureSec,
    focalLengthMm,
    'full-frame',
    true,
  );
  const limitPercent = clamp(
    ((trails.maxSharpShutterSeconds - MIN_EXPOSURE_SEC) /
      (MAX_EXPOSURE_SEC - MIN_EXPOSURE_SEC)) *
      100,
    5,
    95,
  );

  const sliderStyle: SliderVars = {
    '--attr-min': MIN_EXPOSURE_SEC,
    '--attr-max': MAX_EXPOSURE_SEC,
    '--control-value': exposureSec,
  };

  const handleScrubExposure = (nextSec: number) => {
    setIsPlaying(false);
    exposureRef.current = nextSec;
    setExposureSec(nextSec);
  };

  return (
    <MotionVisualFrame
      eyebrow={`Live Motion Visual · Astrophotography 500 Rule (${ASTRO_500_RULE_CONSTANT} ÷ ${focalLengthMm}mm = ${trails.maxSharpShutterSeconds.toFixed(1)}s max)`}
      badge={
        trails.hasStarTrails
          ? `${formatShutterSpeed(exposureSec)} · Star Trails (${trails.starTrailLength.toFixed(0)}px)`
          : `${formatShutterSpeed(exposureSec)} · Pinpoint Stars`
      }
      badgeTone={trails.hasStarTrails ? 'warning' : 'success'}
      isPlaying={isPlaying}
      onTogglePlay={() => setIsPlaying((prev) => !prev)}
      controls={
        <>
          <div className="space-y-1">
            <div className="relative flex items-center gap-2.5">
              <label htmlFor={sliderId} className="visually-hidden">
                Scrub night sky exposure time in seconds
              </label>
              <span className="font-mono text-[10px] text-slate-400">4s</span>
              <div className="relative flex-1">
                <input
                  id={sliderId}
                  type="range"
                  min={MIN_EXPOSURE_SEC}
                  max={MAX_EXPOSURE_SEC}
                  step={1}
                  value={exposureSec}
                  aria-valuetext={`${exposureSec} seconds at ${focalLengthMm}mm, ${trails.hasStarTrails ? 'star trails visible' : 'pinpoint stars'}`}
                  style={sliderStyle}
                  onChange={(event) =>
                    handleScrubExposure(Number(event.target.value))
                  }
                  className="snap-slider"
                />
                {/* 500 Rule threshold tick indicator */}
                <span
                  aria-hidden="true"
                  style={{ left: `${limitPercent.toFixed(1)}%` }}
                  className="pointer-events-none absolute top-1.5 h-3 w-0.5 -translate-x-1/2 rounded-full bg-amber-400"
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400">40s</span>
            </div>
            <p className="text-right font-mono text-[10px] text-amber-300/90">
              500 Rule Limit at {focalLengthMm}mm: ≤{' '}
              {trails.maxSharpShutterSeconds.toFixed(1)}s
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Select astrophotography lens focal length"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="font-mono text-[11px] text-slate-400">Lens:</span>
              {ASTRO_FOCAL_OPTIONS.map((fl) => (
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
              Tripod · Infinity Focus
            </span>
          </div>
        </>
      }
    >
      <div className="relative h-44 w-full sm:h-48">
        <canvas
          ref={canvasRef}
          width={640}
          height={240}
          role="img"
          aria-label={`Animated night sky preview at ${exposureSec} seconds on ${focalLengthMm}mm lens: ${trails.hasStarTrails ? 'stars streaked into trails' : 'pinpoint stars'}`}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur-xs">
            {focalLengthMm}mm · {exposureSec}s
          </span>
          <span
            className={`rounded-full bg-black/65 px-2.5 py-0.5 font-mono text-[11px] font-semibold backdrop-blur-xs ${
              trails.hasStarTrails ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {trails.hasStarTrails
              ? 'Earth rotation streaking stars'
              : 'Sharp pinpoint starfield'}
          </span>
        </div>
      </div>
    </MotionVisualFrame>
  );
}
