import { Lightbulb } from 'lucide-react';
import { useState } from 'react';
import { SurfaceCard } from '../../components/ui';
import { detectStudioLightingPattern } from '../../engine';
import { useLightingStore } from '../../store';
import { LightingControlPanel } from './LightingControlPanel';
import { StudioFloorplan2D } from './StudioFloorplan2D';
import { StudioScene3D } from './StudioScene3D';

export function LightingView() {
  const [cameraResetCounter, setCameraResetCounter] = useState(0);
  const lights = useLightingStore((state) => state.lights);
  const backdrop = useLightingStore((state) => state.backdrop);
  const detectedPattern = detectStudioLightingPattern(lights, backdrop);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Module 3 · Real-Time 3D Studio
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          3D Studio Lighting Visualizer
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Position Key, Fill, and Rim lights in 3D space, switch portrait,
          product, and reflective chrome subjects, and dial bright or colored
          cyclorama backdrops for silhouettes and editorial moods.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.38fr)_minmax(20rem,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(21rem,1fr)]">
        {/* Left: Sticky 3D WebGL Studio + Synchronized 2D Top-Down Diagram & Pattern Readout */}
        <div className="sticky-stage-scroll contents lg:sticky lg:top-[5.25rem] lg:-mx-1 lg:block lg:max-h-[calc(100dvh-6.25rem)] lg:space-y-4 lg:overflow-y-auto lg:px-1 lg:pb-2">
          <div className="sticky top-2 z-20 -mx-4 bg-canvas/95 px-4 py-1.5 backdrop-blur-sm md:top-[5.25rem] lg:static lg:z-auto lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <StudioScene3D
              resetCounter={cameraResetCounter}
              onResetCamera={() => setCameraResetCounter((n) => n + 1)}
              patternName={detectedPattern.name}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-[17.5rem_minmax(0,1fr)] md:items-stretch">
            <StudioFloorplan2D />

            <SurfaceCard className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                  <Lightbulb aria-hidden="true" className="h-4 w-4" />
                  <span>Detected Studio Pattern</span>
                </div>
                <h2
                  role="status"
                  aria-live="polite"
                  className="mt-2 text-lg font-semibold tracking-tight text-ink"
                >
                  {detectedPattern.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {detectedPattern.description}
                </p>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-4 sm:grid-cols-4">
                {lights.map((light) => (
                  <div
                    key={light.id}
                    className="rounded-xl bg-panel px-2.5 py-2 text-center"
                  >
                    <dt className="truncate text-[10px] font-semibold uppercase text-ink-muted">
                      {light.role}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                      {light.enabled ? `${light.angleDeg}°` : 'Off'}
                    </dd>
                  </div>
                ))}
                <div className="rounded-xl bg-panel px-2.5 py-2 text-center">
                  <dt className="truncate text-[10px] font-semibold uppercase text-ink-muted">
                    Backdrop
                  </dt>
                  <dd className="mt-0.5 inline-flex items-center justify-center gap-1 font-mono text-xs font-semibold text-ink">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: backdrop.colorHex }}
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
                    />
                    <span>{backdrop.brightness.toFixed(1)}×</span>
                  </dd>
                </div>
              </dl>
            </SurfaceCard>
          </div>
        </div>

        {/* Right: Soft UI Subject, Backdrop, Presets & Movable Light Inspector */}
        <LightingControlPanel />
      </div>
    </div>
  );
}

export default LightingView;
