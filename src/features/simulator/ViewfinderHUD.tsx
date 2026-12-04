import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { getSimulatorScene } from '../../data';
import {
  calculateCameraShake,
  calculateEquivalentFocalLength,
  calculateEvOffsetFromAmbient,
  calculateHorizontalFovDeg,
  calculateStarTrails,
  EV_METER_LIMIT,
  formatAperture,
  formatShutterSpeed,
  getEvMeterReading,
} from '../../engine';
import { useCameraStore } from '../../store';
import type { FocusPlane } from '../../types/photography';

const METER_TICKS = [-3, -2, -1, 0, 1, 2, 3] as const;

const FOCUS_PLANE_LABELS: Record<FocusPlane, string> = {
  foreground: 'Foreground',
  subject: 'Subject',
  midground: 'Midground',
  background: 'Background',
};

interface ViewfinderHUDProps {
  shutterFlashActive?: boolean;
}

export function ViewfinderHUD({
  shutterFlashActive = false,
}: ViewfinderHUDProps) {
  const [showGrid, setShowGrid] = useState(true);

  const activeSceneId = useCameraStore((state) => state.activeSceneId);
  const settings = useCameraStore((state) => state.settings);
  const ambientEv = useCameraStore((state) => state.ambientEv);
  const stabilization = useCameraStore((state) => state.stabilization);
  const focusPlane = useCameraStore((state) => state.focusPlane);
  const focusPoint = useCameraStore((state) => state.focusPoint);
  const focusLockId = useCameraStore((state) => state.focusLockId);

  const scene = getSimulatorScene(activeSceneId);
  const equivalentFocalMm = calculateEquivalentFocalLength(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const horizontalFov = calculateHorizontalFovDeg(equivalentFocalMm);
  const evOffset = calculateEvOffsetFromAmbient(settings, ambientEv);
  const meter = getEvMeterReading(evOffset);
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

  const needlePercent =
    ((meter.clampedEv + EV_METER_LIMIT) / (EV_METER_LIMIT * 2)) * 100;
  const isMeterBalanced = Math.abs(meter.evOffset) <= 0.45;

  return (
    <>
      {/* Rule-of-Thirds overlay */}
      {showGrid ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 300 200"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line
            x1="100"
            y1="0"
            x2="100"
            y2="200"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="0.75"
          />
          <line
            x1="200"
            y1="0"
            x2="200"
            y2="200"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="0.75"
          />
          <line
            x1="0"
            y1="66.67"
            x2="300"
            y2="66.67"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="0.75"
          />
          <line
            x1="0"
            y1="133.33"
            x2="300"
            y2="133.33"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="0.75"
          />
        </svg>
      ) : null}

      {/* Animated Camera AF Focus Box Reticle (locks green on tap or zone select) */}
      <div
        key={focusLockId}
        aria-hidden="true"
        style={{
          left: `${(focusPoint.x * 100).toFixed(1)}%`,
          top: `${(focusPoint.y * 100).toFixed(1)}%`,
          transform: 'translate(-50%, -50%)',
        }}
        className="af-reticle-box pointer-events-none absolute h-12 w-12 rounded-md border-2 border-emerald-400 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
      >
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400" />
        <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
          AF · {FOCUS_PLANE_LABELS[focusPlane]}
        </span>
      </div>

      {/* Brief shutter blackout/flash curtain on photo capture */}
      {shutterFlashActive ? (
        <div
          aria-hidden="true"
          className="shutter-curtain-flash pointer-events-none absolute inset-0 z-20 bg-black"
        />
      ) : null}

      {/* Top translucent HUD status bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-darkroom/75 px-3 py-1 font-mono text-[11px] font-medium text-slate-100 ring-1 ring-white/15 backdrop-blur-md">
            {scene.name} · EV {scene.ambientEv}
          </span>

          {stabilization === 'tripod' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300 ring-1 ring-sky-400/40 backdrop-blur-md">
              <Shield aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Tripod Locked</span>
            </span>
          ) : shake.hasShake ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/25 px-3 py-1 font-mono text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/45 backdrop-blur-md">
              <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Shake Risk</span>
            </span>
          ) : null}

          {starTrails.hasStarTrails ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/25 px-3 py-1 font-mono text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/45 backdrop-blur-md">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Star Trails (500 Rule)</span>
            </span>
          ) : null}
        </div>

        <button
          type="button"
          aria-pressed={showGrid}
          onClick={() => setShowGrid((prev) => !prev)}
          className={`pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-medium backdrop-blur-md transition-colors ${
            showGrid
              ? 'bg-accent/90 text-white ring-1 ring-white/25'
              : 'bg-darkroom/75 text-slate-200 ring-1 ring-white/15 hover:bg-darkroom/90'
          }`}
        >
          <Grid3x3 aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Grid</span>
        </button>
      </div>

      {/* Bottom translucent viewfinder overlay: Live EV Meter + Active Readout */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-4 pb-3 pt-8 font-mono text-xs text-slate-100">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          {/* Active Settings Readout */}
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] sm:text-xs">
            <span className="rounded bg-white/15 px-1.5 py-0.5 font-semibold text-white">
              {settings.mode}
            </span>
            <span>{formatShutterSpeed(settings.shutterSeconds)}</span>
            <span>{formatAperture(settings.aperture)}</span>
            <span>ISO {settings.iso}</span>
            <span>{settings.whiteBalanceK}K</span>
            <span>
              {settings.focalLengthMm}mm
              <span className="ml-1 text-slate-300/80">
                ({horizontalFov.toFixed(0)}°)
              </span>
            </span>
          </div>

          {/* Live -3 ... 0 ... +3 EV Exposure Meter Bar */}
          <div
            role="meter"
            aria-label="Exposure meter"
            aria-valuemin={-EV_METER_LIMIT}
            aria-valuemax={EV_METER_LIMIT}
            aria-valuenow={Number(meter.clampedEv.toFixed(1))}
            aria-valuetext={meter.formatted}
            className="flex items-center gap-2.5 self-start sm:self-auto"
          >
            <div className="flex items-center gap-1">
              <ChevronLeft
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${
                  meter.underflow ? 'text-amber-400' : 'text-white/25'
                }`}
              />
              <div className="relative w-36 pt-3">
                <div className="relative h-1.5 rounded-full bg-white/20">
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-white/60"
                  />
                  <span
                    aria-hidden="true"
                    style={{ left: `${needlePercent}%` }}
                    className={`absolute top-1/2 h-3.5 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left] duration-150 ${
                      isMeterBalanced
                        ? 'bg-sky-400 ring-2 ring-white/80'
                        : 'bg-amber-400 ring-2 ring-amber-200/80'
                    }`}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[9px] leading-none text-slate-300/85">
                  {METER_TICKS.map((tick) => (
                    <span
                      key={tick}
                      className={tick === 0 ? 'font-bold text-white' : ''}
                    >
                      {tick > 0 ? `+${tick}` : tick}
                    </span>
                  ))}
                </div>
              </div>
              <ChevronRight
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${
                  meter.overflow ? 'text-amber-400' : 'text-white/25'
                }`}
              />
            </div>

            <span
              className={`min-w-[4.25rem] text-right text-xs font-semibold ${
                isMeterBalanced ? 'text-sky-300' : 'text-amber-400'
              }`}
            >
              {meter.formatted}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
