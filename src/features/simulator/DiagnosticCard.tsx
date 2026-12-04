import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import { getSimulatorScene } from '../../data';
import {
  calculateAllPlaneBlurs,
  calculateCameraShake,
  calculateDepthOfField,
  calculateEquivalentFocalLength,
  calculateEvOffsetFromAmbient,
  calculateIsoNoise,
  calculateLensCompression,
  calculateMotionBlur,
  calculateStarTrails,
  calculateWhiteBalanceTint,
  generateDiagnosticFeedback,
} from '../../engine';
import { useCameraStore } from '../../store';
import { buildSimulatorCoachingTip } from './coaching';

export function DiagnosticCard() {
  const activeSceneId = useCameraStore((state) => state.activeSceneId);
  const settings = useCameraStore((state) => state.settings);
  const ambientEv = useCameraStore((state) => state.ambientEv);
  const ambientKelvin = useCameraStore((state) => state.ambientKelvin);
  const subjectMotionSpeed = useCameraStore(
    (state) => state.subjectMotionSpeed,
  );
  const stabilization = useCameraStore((state) => state.stabilization);
  const focusPlane = useCameraStore((state) => state.focusPlane);

  const scene = getSimulatorScene(activeSceneId);
  const evOffset = calculateEvOffsetFromAmbient(settings, ambientEv);
  const equivalentFocalMm = calculateEquivalentFocalLength(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const dof = calculateDepthOfField(
    settings.aperture,
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const planeBlurs = calculateAllPlaneBlurs(
    focusPlane,
    settings.aperture,
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const motion = calculateMotionBlur(
    settings.shutterSeconds,
    subjectMotionSpeed,
    equivalentFocalMm,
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
  const compression = calculateLensCompression(
    settings.focalLengthMm,
    settings.sensorFormat,
  );
  const wbTint = calculateWhiteBalanceTint(
    settings.whiteBalanceK,
    ambientKelvin,
  );
  const diagnostic = generateDiagnosticFeedback(settings, {
    ambientEv,
    ambientKelvin,
    subjectMotionSpeed,
    stabilization,
    focusPlane,
    isNightSky: scene.isNightSky,
  });

  const coachingTip = buildSimulatorCoachingTip({
    evOffset,
    cameraShakeWarning: shake.hasShake,
    starTrailWarning: starTrails.hasStarTrails,
    maxSharpAstroSec: starTrails.maxSharpShutterSeconds,
    iso: settings.iso,
    wbCastLabel: wbTint.castLabel,
    blurRadiusPx: dof.blurRadiusPx,
    equivalentFocalMm,
    perspectiveLabel: compression.perspectiveLabel,
    focusPlane,
  });

  const isWarning = diagnostic.tone === 'warning';
  const maxDefocusPx = Math.max(
    planeBlurs.foregroundBlurPx,
    planeBlurs.subjectBlurPx,
    planeBlurs.midgroundBlurPx,
    planeBlurs.backgroundBlurPx,
  );

  return (
    <SurfaceCard
      className={`p-5 transition-colors duration-200 ${
        isWarning ? 'ring-1 ring-amber-400/45' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
              isWarning
                ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30'
                : 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25'
            }`}
          >
            {isWarning ? (
              <AlertTriangle aria-hidden="true" className="h-4.5 w-4.5" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="h-4.5 w-4.5" />
            )}
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Live Optical Coaching
            </p>
            <p
              role="status"
              aria-live="polite"
              className="text-sm font-semibold text-ink"
            >
              {diagnostic.summary}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isWarning
              ? 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/35'
              : 'bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/30'
          }`}
        >
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
          <span>{isWarning ? 'Trade-Off Active' : 'Balanced'}</span>
        </span>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
        {coachingTip}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl bg-panel px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-ink-muted">
            Depth Blur
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {dof.label}{' '}
            <span className="font-mono font-normal text-ink-muted">
              ({maxDefocusPx.toFixed(1)}px)
            </span>
          </dd>
        </div>

        <div className="rounded-2xl bg-panel px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-ink-muted">
            {scene.isNightSky ? '500 Rule' : 'Motion'}
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {scene.isNightSky
              ? starTrails.hasStarTrails
                ? `Trails (${starTrails.starTrailLength.toFixed(0)}px)`
                : `Pinpoint (≤${starTrails.maxSharpShutterSeconds.toFixed(0)}s)`
              : motion.label}
          </dd>
        </div>

        <div className="rounded-2xl bg-panel px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-ink-muted">
            Stabilization
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {stabilization === 'tripod'
              ? 'Tripod (0px)'
              : shake.hasShake
                ? `Shake (${shake.cameraShakeBlurPx.toFixed(1)}px)`
                : 'Handheld OK'}
          </dd>
        </div>

        <div className="rounded-2xl bg-panel px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-ink-muted">ISO Grain</dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {noise.label}
          </dd>
        </div>
      </dl>
    </SurfaceCard>
  );
}
