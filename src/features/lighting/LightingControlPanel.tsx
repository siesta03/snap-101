import {
  Compass,
  Contrast,
  FlaskConical,
  Gem,
  Layers,
  Lightbulb,
  MoveVertical,
  Palette,
  Power,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useId } from 'react';
import { SurfaceCard } from '../../components/ui';
import {
  LIGHTING_PRESETS,
  STUDIO_BACKDROP_SWATCHES,
  STUDIO_GEL_SWATCHES,
  STUDIO_SUBJECTS,
  type StudioBackdropSwatch,
} from '../../data';
import {
  calculateLightColorHex,
  isHighKeySilhouetteSetup,
  STUDIO_MAX_BACKDROP_BRIGHTNESS,
  STUDIO_MAX_DISTANCE_M,
  STUDIO_MAX_ELEVATION_DEG,
  STUDIO_MAX_POWER_STOPS,
  STUDIO_MIN_BACKDROP_BRIGHTNESS,
  STUDIO_MIN_DISTANCE_M,
  STUDIO_MIN_ELEVATION_DEG,
  STUDIO_MIN_POWER_STOPS,
  WHITE_BALANCE_MAX_K,
  WHITE_BALANCE_MIN_K,
} from '../../engine';
import { useLightingStore } from '../../store';
import type { StudioSubjectId } from '../../types/photography';

type SliderStyleVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

interface LightSliderRowProps {
  label: string;
  icon: ReactNode;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (nextValue: number) => void;
  disabled?: boolean;
  sliderClassName?: string;
}

function LightSliderRow({
  label,
  icon,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
  disabled = false,
  sliderClassName = '',
}: LightSliderRowProps) {
  const inputId = useId();
  const sliderStyle: SliderStyleVars = {
    '--attr-min': min,
    '--attr-max': max,
    '--control-value': value,
  };

  return (
    <div className="rounded-2xl bg-panel/85 px-4 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="inline-flex items-center gap-2 text-xs font-semibold text-ink"
        >
          <span className="text-accent">{icon}</span>
          <span>{label}</span>
        </label>
        <span className="min-w-[4.25rem] rounded-full bg-card px-2.5 py-0.5 text-center font-mono text-xs font-semibold text-ink ring-1 ring-slate-700/80">
          {valueText}
        </span>
      </div>

      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={`${label} ${valueText}`}
        style={sliderStyle}
        onChange={(event) => onChange(Number(event.target.value))}
        className={`snap-slider ${sliderClassName} disabled:cursor-not-allowed disabled:opacity-45`.trim()}
      />
    </div>
  );
}

function SubjectIcon({ subjectId }: { subjectId: StudioSubjectId }) {
  switch (subjectId) {
    case 'product':
      return <FlaskConical aria-hidden="true" className="h-3.5 w-3.5" />;
    case 'reflective':
      return <Gem aria-hidden="true" className="h-3.5 w-3.5" />;
    case 'bust':
      return <User aria-hidden="true" className="h-3.5 w-3.5" />;
  }
}

export function LightingControlPanel() {
  const lights = useLightingStore((state) => state.lights);
  const selectedLightId = useLightingStore((state) => state.selectedLightId);
  const activePresetId = useLightingStore((state) => state.activePresetId);
  const subjectId = useLightingStore((state) => state.subjectId);
  const backdrop = useLightingStore((state) => state.backdrop);

  const selectLight = useLightingStore((state) => state.selectLight);
  const toggleLight = useLightingStore((state) => state.toggleLight);
  const updateLight = useLightingStore((state) => state.updateLight);
  const setSubjectId = useLightingStore((state) => state.setSubjectId);
  const setBackdropColor = useLightingStore((state) => state.setBackdropColor);
  const setBackdropBrightness = useLightingStore(
    (state) => state.setBackdropBrightness,
  );
  const toggleSilhouetteMode = useLightingStore(
    (state) => state.toggleSilhouetteMode,
  );
  const applyPreset = useLightingStore((state) => state.applyPreset);
  const resetStudio = useLightingStore((state) => state.resetStudio);

  const customColorId = useId();

  const selectedLight =
    lights.find((light) => light.id === selectedLightId) ?? lights[0];
  const isSilhouetteActive = isHighKeySilhouetteSetup(lights, backdrop);

  const intensitySign = selectedLight.powerStops > 0 ? '+' : '';
  const softnessPct = Math.round(selectedLight.softness * 100);

  const handleSelectBackdropSwatch = (swatch: StudioBackdropSwatch) => {
    setBackdropColor(swatch.hex);
    if (swatch.id === 'deep-darkroom') {
      setBackdropBrightness(swatch.suggestedBrightness);
    } else if (backdrop.brightness < swatch.suggestedBrightness) {
      setBackdropBrightness(swatch.suggestedBrightness);
    }
  };

  return (
    <SurfaceCard className="space-y-5 p-5 sm:p-6">
      {/* Header + Reset */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal
            aria-hidden="true"
            className="h-5 w-5 text-accent"
          />
          <h2 className="text-base font-semibold text-ink">
            Studio Lighting Rig
          </h2>
        </div>

        <button
          type="button"
          onClick={resetStudio}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-700 bg-panel px-3.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-slate-800 hover:text-ink"
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* 3D Subject Switcher */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Layers aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>3D Studio Subject</span>
        </p>
        <div
          role="group"
          aria-label="Studio 3D subject"
          className="grid grid-cols-3 gap-1.5"
        >
          {STUDIO_SUBJECTS.map((subject) => {
            const active = subjectId === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSubjectId(subject.id)}
                className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                }`}
              >
                <SubjectIcon subjectId={subject.id} />
                <span className="truncate">{subject.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* One-Click Studio Presets (10 Presets) */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>Lighting Presets</span>
        </p>
        <div
          role="group"
          aria-label="Studio lighting presets"
          className="flex flex-wrap gap-1.5"
        >
          {LIGHTING_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => applyPreset(preset.id)}
                className={`min-h-8 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Backdrop Studio Panel */}
      <section
        aria-label="Backdrop Studio Panel"
        className="space-y-3 rounded-2xl border border-slate-700/75 bg-panel/75 p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Palette aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
            <span>Backdrop Studio</span>
          </p>

          <button
            type="button"
            aria-pressed={isSilhouetteActive}
            onClick={toggleSilhouetteMode}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              isSilhouetteActive
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-card text-ink ring-1 ring-slate-700 hover:bg-slate-800'
            }`}
          >
            <Contrast aria-hidden="true" className="h-3.5 w-3.5" />
            <span>
              {isSilhouetteActive
                ? 'Exit Silhouette'
                : 'Silhouette Quick Toggle'}
            </span>
          </button>
        </div>

        {/* Backdrop Swatches + Custom Color Picker */}
        <div
          role="group"
          aria-label="Backdrop color swatches"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STUDIO_BACKDROP_SWATCHES.map((swatch) => {
            const active =
              backdrop.colorHex.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectBackdropSwatch(swatch)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-card text-ink-muted ring-1 ring-slate-700/85 hover:bg-slate-800 hover:text-ink'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: swatch.hex }}
                  className="h-3 w-3 rounded-full ring-1 ring-white/25"
                />
                <span>{swatch.label}</span>
              </button>
            );
          })}

          <label
            htmlFor={customColorId}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-ink-muted ring-1 ring-slate-700/85 hover:bg-slate-800 hover:text-ink"
          >
            <input
              id={customColorId}
              type="color"
              aria-label="Custom backdrop color"
              value={backdrop.colorHex}
              onChange={(event) => setBackdropColor(event.target.value)}
              className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span>{backdrop.colorHex}</span>
          </label>
        </div>

        {/* Backdrop Brightness / Backlight Intensity */}
        <LightSliderRow
          label="Backdrop Brightness"
          icon={<Sun aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${backdrop.brightness.toFixed(1)}×`}
          min={STUDIO_MIN_BACKDROP_BRIGHTNESS}
          max={STUDIO_MAX_BACKDROP_BRIGHTNESS}
          step={0.1}
          value={backdrop.brightness}
          onChange={setBackdropBrightness}
        />
      </section>

      {/* 3-Light Selector Pills */}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Lightbulb aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
          <span>Select Light to Adjust</span>
        </p>
        <div
          role="group"
          aria-label="Studio lights"
          className="grid grid-cols-3 gap-2"
        >
          {lights.map((light) => {
            const isSelected = light.id === selectedLight.id;
            const lampColor = calculateLightColorHex(
              light.kelvin,
              light.gelColorHex,
            );
            return (
              <button
                key={light.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectLight(light.id)}
                className={`rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-accent bg-sky-500/15 ring-1 ring-accent/35'
                    : 'border-slate-700/75 bg-panel/80 hover:bg-slate-800/75'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: light.enabled ? lampColor : '#64748B',
                    }}
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-white/25"
                  />
                  <span className="font-mono text-[10px] font-semibold uppercase text-ink-muted">
                    {light.enabled ? 'On' : 'Off'}
                  </span>
                </div>
                <span className="mt-1 block truncate text-xs font-semibold text-ink">
                  {light.name.replace(' Light', '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Light Power & Parameter Sliders */}
      <div className="space-y-2.5 border-t border-slate-700/70 pt-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-ink">
            {selectedLight.name}
          </h3>
          <button
            type="button"
            aria-pressed={selectedLight.enabled}
            onClick={() => toggleLight(selectedLight.id)}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              selectedLight.enabled
                ? 'bg-accent text-white shadow-xs'
                : 'bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink'
            }`}
          >
            <Power aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{selectedLight.enabled ? 'Light On' : 'Light Off'}</span>
          </button>
        </div>

        <LightSliderRow
          label="Orbit Angle"
          icon={<Compass aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${selectedLight.angleDeg}°`}
          min={-180}
          max={180}
          step={5}
          value={selectedLight.angleDeg}
          disabled={!selectedLight.enabled}
          onChange={(angleDeg) => updateLight(selectedLight.id, { angleDeg })}
        />

        <LightSliderRow
          label="Height (Elevation)"
          icon={<MoveVertical aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${selectedLight.elevationDeg}°`}
          min={STUDIO_MIN_ELEVATION_DEG}
          max={STUDIO_MAX_ELEVATION_DEG}
          step={2}
          value={selectedLight.elevationDeg}
          disabled={!selectedLight.enabled}
          onChange={(elevationDeg) =>
            updateLight(selectedLight.id, { elevationDeg })
          }
        />

        <LightSliderRow
          label="Distance"
          icon={<Ruler aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${selectedLight.distanceM.toFixed(1)}m`}
          min={STUDIO_MIN_DISTANCE_M}
          max={STUDIO_MAX_DISTANCE_M}
          step={0.1}
          value={selectedLight.distanceM}
          disabled={!selectedLight.enabled}
          onChange={(distanceM) => updateLight(selectedLight.id, { distanceM })}
        />

        <LightSliderRow
          label="Intensity"
          icon={<Sun aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${intensitySign}${selectedLight.powerStops.toFixed(1)} EV`}
          min={STUDIO_MIN_POWER_STOPS}
          max={STUDIO_MAX_POWER_STOPS}
          step={0.2}
          value={selectedLight.powerStops}
          disabled={!selectedLight.enabled}
          onChange={(powerStops) =>
            updateLight(selectedLight.id, { powerStops })
          }
        />

        <LightSliderRow
          label="Softness"
          icon={<Sparkles aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${softnessPct}%`}
          min={0}
          max={100}
          step={5}
          value={softnessPct}
          disabled={!selectedLight.enabled}
          onChange={(pct) =>
            updateLight(selectedLight.id, { softness: pct / 100 })
          }
        />

        <LightSliderRow
          label="Color Temp (Kelvin)"
          icon={<Palette aria-hidden="true" className="h-3.5 w-3.5" />}
          valueText={`${selectedLight.kelvin}K`}
          min={WHITE_BALANCE_MIN_K}
          max={WHITE_BALANCE_MAX_K}
          step={100}
          value={selectedLight.kelvin}
          disabled={!selectedLight.enabled}
          sliderClassName="snap-slider-kelvin"
          onChange={(kelvin) => updateLight(selectedLight.id, { kelvin })}
        />

        {/* Color Gel Swatches */}
        <div className="rounded-2xl bg-panel/85 px-4 py-3">
          <p className="text-xs font-semibold text-ink">Color Gel</p>
          <div
            role="group"
            aria-label="Studio color gels"
            className="mt-2 flex flex-wrap gap-1.5"
          >
            {STUDIO_GEL_SWATCHES.map((gel) => {
              const active =
                selectedLight.gelColorHex.toUpperCase() ===
                gel.hex.toUpperCase();
              return (
                <button
                  key={gel.id}
                  type="button"
                  disabled={!selectedLight.enabled}
                  aria-pressed={active}
                  onClick={() =>
                    updateLight(selectedLight.id, { gelColorHex: gel.hex })
                  }
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-45 ${
                    active
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-card text-ink-muted ring-1 ring-slate-700/85 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: gel.hex }}
                    className="h-3 w-3 rounded-full ring-1 ring-white/25"
                  />
                  <span>{gel.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </SurfaceCard>
  );
}
