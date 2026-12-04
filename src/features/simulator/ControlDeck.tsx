import {
  Aperture,
  Camera,
  Gauge,
  Hand,
  Minus,
  Plus,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Telescope,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useId } from 'react';
import { SurfaceCard } from '../../components/ui';
import { getSimulatorScene, SIMULATOR_SCENES } from '../../data';
import {
  APERTURE_STOPS,
  calculateCameraShake,
  calculateDepthOfField,
  calculateIsoNoise,
  calculateLensCompression,
  calculateMotionBlur,
  calculateStarTrails,
  calculateWhiteBalanceTint,
  FOCAL_LENGTH_STOPS_MM,
  formatAperture,
  formatShutterSpeed,
  ISO_STOPS,
  SHUTTER_SPEED_SECONDS,
  WHITE_BALANCE_MAX_K,
  WHITE_BALANCE_MIN_K,
  WHITE_BALANCE_PRESETS,
} from '../../engine';
import { useCameraStore } from '../../store';
import type { SensorFormat } from '../../types/photography';

type SliderStyleVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

interface StopSliderProps {
  label: string;
  icon: ReactNode;
  valueText: string;
  subBadge: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (nextValue: number) => void;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement: boolean;
  canIncrement: boolean;
  sliderClassName?: string;
}

function StopSlider({
  label,
  icon,
  valueText,
  subBadge,
  min,
  max,
  step = 1,
  value,
  onChange,
  onDecrement,
  onIncrement,
  canDecrement,
  canIncrement,
  sliderClassName = '',
}: StopSliderProps) {
  const inputId = useId();
  const sliderStyle: SliderStyleVars = {
    '--attr-min': min,
    '--attr-max': max,
    '--control-value': value,
  };

  return (
    <div className="rounded-2xl bg-panel/85 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="inline-flex items-center gap-2 text-xs font-semibold text-ink"
        >
          <span className="text-accent">{icon}</span>
          <span>{label}</span>
        </label>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-ink-muted">
            {subBadge}
          </span>
          <span className="min-w-[4.5rem] rounded-full bg-card px-2.5 py-0.5 text-center font-mono text-xs font-semibold text-ink ring-1 ring-slate-700/80">
            {valueText}
          </span>
        </div>
      </div>

      <div className="mt-1 flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={!canDecrement}
          onClick={onDecrement}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted ring-1 ring-slate-700/90 transition-colors hover:bg-slate-800 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus aria-hidden="true" className="h-3.5 w-3.5" />
        </button>

        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={`${label} ${valueText}`}
          style={sliderStyle}
          onChange={(event) => onChange(Number(event.target.value))}
          className={`snap-slider ${sliderClassName}`.trim()}
        />

        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={!canIncrement}
          onClick={onIncrement}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted ring-1 ring-slate-700/90 transition-colors hover:bg-slate-800 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const SENSOR_OPTIONS: readonly { id: SensorFormat; label: string }[] = [
  { id: 'full-frame', label: 'Full Frame' },
  { id: 'apsc-1.5', label: 'APS-C 1.5×' },
  { id: 'apsc-1.6', label: 'APS-C 1.6×' },
];

interface ControlDeckProps {
  onCaptureShot: () => void;
}

export function ControlDeck({ onCaptureShot }: ControlDeckProps) {
  const activeSceneId = useCameraStore((state) => state.activeSceneId);
  const settings = useCameraStore((state) => state.settings);
  const ambientKelvin = useCameraStore((state) => state.ambientKelvin);
  const subjectMotionSpeed = useCameraStore(
    (state) => state.subjectMotionSpeed,
  );
  const stabilization = useCameraStore((state) => state.stabilization);
  const activeWbPreset = useCameraStore(
    (state) => state.activeWhiteBalancePresetId,
  );

  const selectScene = useCameraStore((state) => state.selectScene);
  const setAperture = useCameraStore((state) => state.setAperture);
  const stepAperture = useCameraStore((state) => state.stepAperture);
  const setShutterSpeed = useCameraStore((state) => state.setShutterSpeed);
  const stepShutterSpeed = useCameraStore((state) => state.stepShutterSpeed);
  const setIso = useCameraStore((state) => state.setIso);
  const stepIso = useCameraStore((state) => state.stepIso);
  const setWhiteBalanceK = useCameraStore((state) => state.setWhiteBalanceK);
  const setWhiteBalancePreset = useCameraStore(
    (state) => state.setWhiteBalancePreset,
  );
  const setFocalLength = useCameraStore((state) => state.setFocalLength);
  const stepFocalLength = useCameraStore((state) => state.stepFocalLength);
  const setSensorFormat = useCameraStore((state) => state.setSensorFormat);
  const setStabilization = useCameraStore((state) => state.setStabilization);
  const resetToBalanced = useCameraStore((state) => state.resetToBalanced);

  const scene = getSimulatorScene(activeSceneId);

  const apertureIndex = Math.max(
    0,
    APERTURE_STOPS.indexOf(settings.aperture as (typeof APERTURE_STOPS)[number]),
  );
  const shutterIndex = Math.max(
    0,
    SHUTTER_SPEED_SECONDS.indexOf(
      settings.shutterSeconds as (typeof SHUTTER_SPEED_SECONDS)[number],
    ),
  );
  const isoIndex = Math.max(
    0,
    ISO_STOPS.indexOf(settings.iso as (typeof ISO_STOPS)[number]),
  );
  const focalIndex = Math.max(
    0,
    FOCAL_LENGTH_STOPS_MM.indexOf(
      settings.focalLengthMm as (typeof FOCAL_LENGTH_STOPS_MM)[number],
    ),
  );

  const dof = calculateDepthOfField(
    settings.aperture,
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const compression = calculateLensCompression(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const motion = calculateMotionBlur(
    settings.shutterSeconds,
    subjectMotionSpeed,
    compression.equivalentFocalMm,
    stabilization,
  );
  const shake = calculateCameraShake(
    settings.shutterSeconds,
    settings.focalLengthMm,
    settings.sensorFormat,
    stabilization,
  );
  const starTrails = calculateStarTrails(
    settings.shutterSeconds,
    settings.focalLengthMm,
    settings.sensorFormat,
    scene.isNightSky,
  );
  const noise = calculateIsoNoise(settings.iso);
  const wbTint = calculateWhiteBalanceTint(
    settings.whiteBalanceK,
    ambientKelvin,
  );

  const shutterSubBadge = shake.hasShake
    ? 'Shake risk'
    : scene.isNightSky
      ? starTrails.hasStarTrails
        ? 'Star trails'
        : 'Pinpoint stars'
      : motion.label;

  return (
    <SurfaceCard className="p-5 sm:p-6">
      {/* Header + Tactile Shutter Release & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal
            aria-hidden="true"
            className="h-5 w-5 text-accent"
          />
          <h2 className="text-base font-semibold text-ink">
            Camera Control Deck
          </h2>
        </div>

        <button
          type="button"
          onClick={resetToBalanced}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-700 bg-panel px-3.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-slate-800 hover:text-ink"
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Physical-Style Shutter Release Button */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-[1.25rem] border border-slate-700/75 bg-panel/85 p-3">
        <div>
          <p className="text-xs font-semibold text-ink">Shutter Release</p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Capture HUD-free photo · Press{' '}
            <kbd className="rounded bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink ring-1 ring-slate-700">
              Space
            </kbd>
          </p>
        </div>

        <button
          type="button"
          onClick={onCaptureShot}
          aria-label="Capture photo"
          className="group inline-flex min-h-12 items-center gap-2.5 rounded-full bg-card p-1.5 pr-4 text-xs font-semibold text-ink shadow-sm ring-1 ring-slate-600/80 transition-all hover:ring-accent active:scale-[0.98]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white shadow-inner ring-4 ring-sky-500/20 transition-colors group-hover:bg-accent-hover">
            <Camera aria-hidden="true" className="h-4 w-4" />
          </span>
          <span>Shoot</span>
        </button>
      </div>

      {/* 4-Scene Selector */}
      <div className="mt-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Camera aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>Scene</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          {SIMULATOR_SCENES.map((item) => {
            const isSelected = item.id === activeSceneId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectScene(item.id)}
                className={`min-h-12 rounded-2xl border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-accent bg-sky-500/15 text-ink ring-1 ring-accent/35'
                    : 'border-slate-700/75 bg-panel/80 text-ink-muted hover:bg-slate-800/70'
                }`}
              >
                <span className="block text-xs font-semibold text-ink">
                  {item.name}
                </span>
                <span className="mt-0.5 block font-mono text-[10px] text-ink-muted">
                  EV {item.ambientEv} · {item.ambientKelvin}K
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stabilization Mode (Handheld vs. Tripod) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-panel/85 px-4 py-2.5">
        <div>
          <span className="block text-xs font-semibold text-ink">
            Stabilization
          </span>
          <span className="block font-mono text-[10px] text-ink-muted">
            {stabilization === 'tripod'
              ? 'Zero camera shake'
              : `Safe ≥ 1/${Math.round(compression.equivalentFocalMm)}s`}
          </span>
        </div>

        <div
          role="group"
          aria-label="Camera stabilization mode"
          className="flex items-center gap-1 rounded-full bg-card/90 p-1 ring-1 ring-slate-700/80"
        >
          <button
            type="button"
            aria-pressed={stabilization === 'handheld'}
            onClick={() => setStabilization('handheld')}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              stabilization === 'handheld'
                ? 'bg-accent text-white shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Hand aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Handheld</span>
          </button>
          <button
            type="button"
            aria-pressed={stabilization === 'tripod'}
            onClick={() => setStabilization('tripod')}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              stabilization === 'tripod'
                ? 'bg-accent text-white shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Shield aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Tripod</span>
          </button>
        </div>
      </div>

      {/* Primary Exposure Triangle + Optics Controls */}
      <div className="mt-4 space-y-3">
        <StopSlider
          label="Aperture"
          icon={<Aperture aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={formatAperture(settings.aperture)}
          subBadge={dof.label}
          min={0}
          max={APERTURE_STOPS.length - 1}
          value={apertureIndex}
          onChange={(idx) => setAperture(APERTURE_STOPS[idx])}
          onDecrement={() => stepAperture(-1)}
          onIncrement={() => stepAperture(1)}
          canDecrement={apertureIndex > 0}
          canIncrement={apertureIndex < APERTURE_STOPS.length - 1}
        />

        <StopSlider
          label="Shutter Speed"
          icon={<Gauge aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={formatShutterSpeed(settings.shutterSeconds)}
          subBadge={shutterSubBadge}
          min={0}
          max={SHUTTER_SPEED_SECONDS.length - 1}
          value={shutterIndex}
          onChange={(idx) => setShutterSpeed(SHUTTER_SPEED_SECONDS[idx])}
          onDecrement={() => stepShutterSpeed(-1)}
          onIncrement={() => stepShutterSpeed(1)}
          canDecrement={shutterIndex > 0}
          canIncrement={shutterIndex < SHUTTER_SPEED_SECONDS.length - 1}
        />

        <StopSlider
          label="ISO"
          icon={<Sparkles aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`ISO ${settings.iso}`}
          subBadge={noise.label}
          min={0}
          max={ISO_STOPS.length - 1}
          value={isoIndex}
          onChange={(idx) => setIso(ISO_STOPS[idx])}
          onDecrement={() => stepIso(-1)}
          onIncrement={() => stepIso(1)}
          canDecrement={isoIndex > 0}
          canIncrement={isoIndex < ISO_STOPS.length - 1}
        />

        {/* White Balance (Presets + Kelvin Slider) */}
        <div className="space-y-2 rounded-2xl bg-panel/85 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
              <Sun aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>White Balance</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-ink-muted">
                {wbTint.castLabel}
              </span>
              <span className="min-w-[4.5rem] rounded-full bg-card px-2.5 py-0.5 text-center font-mono text-xs font-semibold text-ink ring-1 ring-slate-700/80">
                {settings.whiteBalanceK}K
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="White balance presets"
            className="flex flex-wrap gap-1.5 pt-0.5"
          >
            {WHITE_BALANCE_PRESETS.map((preset) => {
              const isSelected = activeWbPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setWhiteBalancePreset(preset.id)}
                  className={`min-h-8 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-card text-ink-muted ring-1 ring-slate-700/85 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <KelvinSlider
            kelvin={settings.whiteBalanceK}
            onChange={setWhiteBalanceK}
          />
        </div>

        {/* Focal Length + Stop Ticks + Sensor Format */}
        <div className="space-y-2.5">
          <StopSlider
            label="Focal Length"
            icon={<Telescope aria-hidden="true" className="h-3.5 w-3.5" />}
            valueText={`${settings.focalLengthMm}mm`}
            subBadge={compression.perspectiveLabel}
            min={0}
            max={FOCAL_LENGTH_STOPS_MM.length - 1}
            value={focalIndex}
            onChange={(idx) => setFocalLength(FOCAL_LENGTH_STOPS_MM[idx])}
            onDecrement={() => stepFocalLength(-1)}
            onIncrement={() => stepFocalLength(1)}
            canDecrement={focalIndex > 0}
            canIncrement={focalIndex < FOCAL_LENGTH_STOPS_MM.length - 1}
          />

          <div
            role="group"
            aria-label="Focal length quick stops"
            className="flex flex-wrap items-center justify-between gap-1.5 px-1"
          >
            {FOCAL_LENGTH_STOPS_MM.map((fl) => {
              const active = settings.focalLengthMm === fl;
              return (
                <button
                  key={fl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFocalLength(fl)}
                  className={`min-h-8 flex-1 rounded-full px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  {fl}mm
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-panel/85 px-4 py-2.5">
            <span className="text-xs font-semibold text-ink">
              Sensor Format
            </span>
            <div
              role="group"
              aria-label="Sensor format"
              className="flex items-center gap-1"
            >
              {SENSOR_OPTIONS.map((opt) => {
                const active = settings.sensorFormat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSensorFormat(opt.id)}
                    className={`min-h-8 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-card text-sky-300 shadow-xs ring-1 ring-sky-400/35'
                        : 'text-ink-muted hover:bg-slate-800/75 hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </SurfaceCard>
  );
}

interface KelvinSliderProps {
  kelvin: number;
  onChange: (kelvin: number) => void;
}

function KelvinSlider({ kelvin, onChange }: KelvinSliderProps) {
  const inputId = useId();
  const sliderStyle: SliderStyleVars = {
    '--attr-min': WHITE_BALANCE_MIN_K,
    '--attr-max': WHITE_BALANCE_MAX_K,
    '--control-value': kelvin,
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={inputId} className="visually-hidden">
        White Balance Kelvin
      </label>
      <span className="font-mono text-[10px] text-ink-muted">2500K</span>
      <input
        id={inputId}
        type="range"
        min={WHITE_BALANCE_MIN_K}
        max={WHITE_BALANCE_MAX_K}
        step={50}
        value={kelvin}
        aria-valuetext={`White Balance ${kelvin} Kelvin`}
        style={sliderStyle}
        onChange={(event) => onChange(Number(event.target.value))}
        className="snap-slider snap-slider-kelvin"
      />
      <span className="font-mono text-[10px] text-ink-muted">9000K</span>
    </div>
  );
}
