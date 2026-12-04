import { Aperture, Gauge, RotateCcw, SlidersHorizontal, Sun } from 'lucide-react';
import {
  DarkroomViewport,
  DiagnosticPill,
  SurfaceCard,
} from '../../components/ui';
import {
  calculateEquivalentFocalLength,
  calculateHorizontalFovDeg,
  formatAperture,
  formatShutterSpeed,
} from '../../engine';
import { useCameraStore } from '../../store';

export function SimulatorView() {
  const settings = useCameraStore((state) => state.settings);
  const resetToBaseline = useCameraStore((state) => state.resetToBaseline);

  const equivalentFocalMm = calculateEquivalentFocalLength(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const horizontalFov = calculateHorizontalFovDeg(equivalentFocalMm);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Module 1 · Optical Viewfinder
          </p>
          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Camera Settings Simulator
          </h1>
        </div>
        <DiagnosticPill tone="balanced">
          Balanced exposure · Shallow depth of field · Motion frozen · Minimal
          noise
        </DiagnosticPill>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,1fr)] lg:items-start">
        <DarkroomViewport
          hudBar={
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex flex-wrap items-center gap-4">
                <span className="rounded bg-white/10 px-2 py-0.5 font-semibold text-white">
                  {settings.mode}
                </span>
                <span>{formatShutterSpeed(settings.shutterSeconds)}</span>
                <span>{formatAperture(settings.aperture)}</span>
                <span>ISO {settings.iso}</span>
                <span>{settings.whiteBalanceK}K</span>
                <span>
                  {settings.focalLengthMm}mm
                  <span className="ml-1 text-slate-400">
                    ({horizontalFov.toFixed(0)}° FOV)
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2 text-amber-400">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  Meter
                </span>
                <span className="font-semibold">0.0 EV</span>
              </div>
            </div>
          }
        >
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 border border-white/10"
            >
              <div className="absolute left-1/3 top-0 h-full w-px bg-white/8" />
              <div className="absolute left-2/3 top-0 h-full w-px bg-white/8" />
              <div className="absolute left-0 top-1/3 h-px w-full bg-white/8" />
              <div className="absolute left-0 top-2/3 h-px w-full bg-white/8" />
              <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25" />
            </div>

            <div className="relative z-10 max-w-sm space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
                Calibrated Darkroom Stage
              </p>
              <p className="text-sm text-slate-200">
                Color-neutral viewport ready for layered optical simulation
                plates, live histogram, and 60 FPS motion blur rendering.
              </p>
            </div>
          </div>
        </DarkroomViewport>

        <SurfaceCard className="p-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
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
              onClick={resetToBaseline}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-panel px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-panel p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Aperture aria-hidden="true" className="h-3.5 w-3.5" />
                Aperture
              </dt>
              <dd className="mt-1.5 font-mono text-lg font-semibold text-ink">
                {formatAperture(settings.aperture)}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Gauge aria-hidden="true" className="h-3.5 w-3.5" />
                Shutter Speed
              </dt>
              <dd className="mt-1.5 font-mono text-lg font-semibold text-ink">
                {formatShutterSpeed(settings.shutterSeconds)}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel p-4">
              <dt className="text-xs font-medium text-ink-muted">ISO</dt>
              <dd className="mt-1.5 font-mono text-lg font-semibold text-ink">
                {settings.iso}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Sun aria-hidden="true" className="h-3.5 w-3.5" />
                White Balance
              </dt>
              <dd className="mt-1.5 font-mono text-lg font-semibold text-ink">
                {settings.whiteBalanceK}K
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-xs leading-relaxed text-ink-muted">
            Interactive stop dials, scenario presets, sensor crop toggle, and
            live canvas effects connect directly to{' '}
            <code className="rounded bg-panel px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
              src/engine/
            </code>{' '}
            and{' '}
            <code className="rounded bg-panel px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
              src/store/
            </code>
            .
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
