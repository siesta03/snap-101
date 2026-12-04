import type { CSSProperties } from 'react';
import { useId, useState } from 'react';
import type { LessonWidgetKind } from '../../data';
import {
  calculateBackgroundBlurPx,
  calculateEvOffsetFromAmbient,
  calculateExposureBrightness,
  calculateLensCompression,
  calculateMotionBlur,
  calculateWhiteBalanceTint,
  clamp,
  formatAperture,
  formatShutterSpeed,
  getDepthOfFieldLabel,
  getEvMeterReading,
  WHITE_BALANCE_MAX_K,
  WHITE_BALANCE_MIN_K,
} from '../../engine';

interface LessonMiniWidgetProps {
  kind: LessonWidgetKind;
}

type SliderVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

export function LessonMiniWidget({ kind }: LessonMiniWidgetProps) {
  switch (kind) {
    case 'exposure-triangle':
      return <ExposureMiniWidget />;
    case 'depth-of-field':
      return <DepthOfFieldMiniWidget />;
    case 'motion-shutter':
      return <MotionShutterMiniWidget />;
    case 'white-balance':
      return <WhiteBalanceMiniWidget />;
    case 'focal-compression':
      return <FocalCompressionMiniWidget />;
  }
}

const TRIANGLE_ISO_STOPS = [100, 200, 400, 800, 1600] as const;

function ExposureMiniWidget() {
  const [iso, setIso] = useState<number>(200);
  const [aperture, setAperture] = useState<number>(2.8);

  const evOffset = calculateEvOffsetFromAmbient(
    { aperture, shutterSeconds: 1 / 250, iso },
    10,
  );
  const meter = getEvMeterReading(evOffset);
  const brightness = calculateExposureBrightness(evOffset);
  const isBalanced = Math.abs(evOffset) <= 0.45;

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          Interactive Demo · Reciprocity (1/250s, EV 10)
        </p>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
            isBalanced
              ? 'bg-sky-500/20 text-sky-300'
              : 'bg-amber-500/20 text-amber-300'
          }`}
        >
          {meter.formatted}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] sm:items-center">
        <div
          style={{ filter: `brightness(${brightness.toFixed(2)})` }}
          className="relative flex h-24 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-700 via-amber-700/60 to-slate-800 ring-1 ring-white/10"
        >
          <span className="rounded-full bg-black/45 px-3 py-1 font-mono text-xs text-white">
            {formatAperture(aperture)} · ISO {iso}
          </span>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 font-mono text-[11px] text-slate-400">
              Aperture
            </span>
            {[2.0, 2.8, 4.0, 5.6].map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={aperture === f}
                onClick={() => setAperture(f)}
                className={`min-h-8 rounded-full px-2.5 font-mono text-xs transition-colors ${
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
            {TRIANGLE_ISO_STOPS.map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={iso === val}
                onClick={() => setIso(val)}
                className={`min-h-8 rounded-full px-2.5 font-mono text-xs transition-colors ${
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
      </div>
    </div>
  );
}

const DOF_DEMO_STOPS = [1.4, 2.8, 5.6, 11] as const;

function DepthOfFieldMiniWidget() {
  const [aperture, setAperture] = useState<number>(1.4);
  const blurPx = calculateBackgroundBlurPx(aperture, 50, 'full-frame');
  const dofLabel = getDepthOfFieldLabel(aperture);

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          Interactive Demo · Aperture Bokeh (50mm)
        </p>
        <span className="font-mono text-xs text-sky-300">
          {dofLabel} · {blurPx.toFixed(1)}px blur
        </span>
      </div>

      <div className="relative mb-3 flex h-24 items-center justify-center overflow-hidden rounded-2xl bg-darkroom-elevated ring-1 ring-white/10">
        {/* Background bokeh lights affected by aperture blur */}
        <div
          aria-hidden="true"
          style={{ filter: `blur(${(blurPx * 0.45).toFixed(1)}px)` }}
          className="pointer-events-none absolute inset-0 flex items-center justify-around px-6"
        >
          <span className="h-7 w-7 rounded-full bg-amber-300/80" />
          <span className="h-5 w-5 rounded-full bg-sky-300/75" />
          <span className="h-9 w-9 rounded-full bg-amber-200/75" />
          <span className="h-6 w-6 rounded-full bg-orange-300/75" />
          <span className="h-7 w-7 rounded-full bg-sky-200/80" />
        </div>
        {/* Foreground focus subject remains tack sharp */}
        <span className="relative z-10 rounded-full bg-darkroom/85 px-3.5 py-1 font-mono text-xs font-semibold text-white ring-1 ring-white/30">
          Sharp Subject ({formatAperture(aperture)})
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DOF_DEMO_STOPS.map((stop) => (
          <button
            key={stop}
            type="button"
            aria-pressed={aperture === stop}
            onClick={() => setAperture(stop)}
            className={`min-h-8 flex-1 rounded-full px-3 font-mono text-xs transition-colors ${
              aperture === stop
                ? 'bg-accent text-white'
                : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
            }`}
          >
            {formatAperture(stop)}
          </button>
        ))}
      </div>
    </div>
  );
}

const SHUTTER_DEMO_STOPS = [1 / 1000, 1 / 250, 1 / 60, 1 / 15, 1 / 4] as const;

function MotionShutterMiniWidget() {
  const [shutter, setShutter] = useState<number>(1 / 60);
  const motion = calculateMotionBlur(shutter, 6, 50);
  const trailWidthPercent = clamp(12 + motion.trailFactor * 72, 12, 84);

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          Interactive Demo · Motion Streak (50mm)
        </p>
        <span
          className={`font-mono text-xs ${
            motion.cameraShakeWarning ? 'text-amber-300' : 'text-sky-300'
          }`}
        >
          {motion.label}
          {motion.cameraShakeWarning ? ' · Shake Risk' : ''}
        </span>
      </div>

      <div className="relative mb-3 flex h-20 items-center overflow-hidden rounded-2xl bg-darkroom-elevated px-5 ring-1 ring-white/10">
        <div
          aria-hidden="true"
          style={{ width: `${trailWidthPercent}%` }}
          className="h-3 rounded-full bg-gradient-to-r from-transparent via-amber-400/70 to-amber-100 transition-[width] duration-200"
        />
        <span className="ml-auto shrink-0 font-mono text-[11px] text-slate-300">
          {motion.streakPx.toFixed(1)}px trail
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SHUTTER_DEMO_STOPS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={shutter === t}
            onClick={() => setShutter(t)}
            className={`min-h-8 flex-1 rounded-full px-2.5 font-mono text-xs transition-colors ${
              shutter === t
                ? 'bg-accent text-white'
                : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
            }`}
          >
            {formatShutterSpeed(t)}
          </button>
        ))}
      </div>
    </div>
  );
}

function WhiteBalanceMiniWidget() {
  const [kelvin, setKelvin] = useState<number>(5500);
  const inputId = useId();
  const tint = calculateWhiteBalanceTint(kelvin, 5500);

  const previewR = Math.round(clamp(tint.rgb.r * 212, 0, 255));
  const previewG = Math.round(clamp(tint.rgb.g * 212, 0, 255));
  const previewB = Math.round(clamp(tint.rgb.b * 212, 0, 255));

  const sliderStyle: SliderVars = {
    '--attr-min': WHITE_BALANCE_MIN_K,
    '--attr-max': WHITE_BALANCE_MAX_K,
    '--control-value': kelvin,
  };

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          Interactive Demo · Kelvin Shift vs 5500K Daylight
        </p>
        <span className="font-mono text-xs text-sky-300">
          {kelvin}K · {tint.castLabel}
        </span>
      </div>

      <div className="mb-3 flex items-center justify-between gap-4 rounded-2xl bg-darkroom-elevated p-3.5 ring-1 ring-white/10">
        <div
          style={{
            backgroundColor: `rgb(${previewR}, ${previewG}, ${previewB})`,
          }}
          className="h-12 w-24 shrink-0 rounded-xl ring-1 ring-white/25"
        />
        <div className="font-mono text-[11px] text-slate-300">
          <div>
            RGB Multipliers: R {tint.rgb.r.toFixed(2)} · G{' '}
            {tint.rgb.g.toFixed(2)} · B {tint.rgb.b.toFixed(2)}
          </div>
          <div className="mt-1 text-slate-400">
            Lower K cools blue · Higher K warms amber
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={inputId} className="visually-hidden">
          Lesson white balance Kelvin preview
        </label>
        <span className="font-mono text-[10px] text-slate-400">2500K</span>
        <input
          id={inputId}
          type="range"
          min={WHITE_BALANCE_MIN_K}
          max={WHITE_BALANCE_MAX_K}
          step={100}
          value={kelvin}
          aria-valuetext={`${kelvin} Kelvin (${tint.castLabel})`}
          style={sliderStyle}
          onChange={(event) => setKelvin(Number(event.target.value))}
          className="snap-slider snap-slider-kelvin"
        />
        <span className="font-mono text-[10px] text-slate-400">9000K</span>
      </div>
    </div>
  );
}

const FOCAL_DEMO_STOPS = [18, 35, 50, 85, 135] as const;

function FocalCompressionMiniWidget() {
  const [focalMm, setFocalMm] = useState<number>(50);
  const comp = calculateLensCompression(focalMm, 'full-frame');

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          Interactive Demo · Background Compression
        </p>
        <span className="font-mono text-xs text-sky-300">
          {comp.horizontalFovDeg.toFixed(0)}° FOV · {comp.perspectiveLabel}
        </span>
      </div>

      <div className="relative mb-3 flex h-24 items-center justify-center overflow-hidden rounded-2xl bg-darkroom-elevated ring-1 ring-white/10">
        {/* Distant background silhouette scaling smoothly by backgroundScale */}
        <div
          aria-hidden="true"
          style={{
            transform: `scale(${comp.backgroundScale.toFixed(2)})`,
          }}
          className="pointer-events-none absolute flex items-end gap-2 transition-transform duration-200"
        >
          <span className="h-10 w-5 rounded-t bg-slate-500/50" />
          <span className="h-14 w-6 rounded-t bg-amber-300/40" />
          <span className="h-12 w-5 rounded-t bg-slate-500/50" />
        </div>
        {/* Midground subject remains constant framing size */}
        <span className="relative z-10 rounded-full bg-darkroom/90 px-3.5 py-1 font-mono text-xs font-semibold text-white ring-1 ring-sky-400/50">
          Subject 1.0× · BG {comp.backgroundScale.toFixed(2)}×
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FOCAL_DEMO_STOPS.map((fl) => (
          <button
            key={fl}
            type="button"
            aria-pressed={focalMm === fl}
            onClick={() => setFocalMm(fl)}
            className={`min-h-8 flex-1 rounded-full px-2.5 font-mono text-xs transition-colors ${
              focalMm === fl
                ? 'bg-accent text-white'
                : 'bg-darkroom-elevated text-slate-300 hover:bg-white/10'
            }`}
          >
            {fl}mm
          </button>
        ))}
      </div>
    </div>
  );
}
