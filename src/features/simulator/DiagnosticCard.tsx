import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import {
  calculateDepthOfField,
  calculateEquivalentFocalLength,
  calculateEvOffsetFromAmbient,
  calculateIsoNoise,
  calculateLensCompression,
  calculateMotionBlur,
  calculateWhiteBalanceTint,
  generateDiagnosticFeedback,
} from '../../engine';
import { useCameraStore } from '../../store';

function buildCoachingTip(params: {
  evOffset: number;
  cameraShakeWarning: boolean;
  iso: number;
  wbCastLabel: string;
  blurRadiusPx: number;
  equivalentFocalMm: number;
  perspectiveLabel: string;
}): string {
  const {
    evOffset,
    cameraShakeWarning,
    iso,
    wbCastLabel,
    blurRadiusPx,
    equivalentFocalMm,
    perspectiveLabel,
  } = params;

  if (evOffset <= -1.2) {
    return 'Scene is dark — widen your aperture (lower f-number), slow the shutter, or raise ISO to bring the EV meter back toward 0.0.';
  }
  if (evOffset >= 1.2) {
    return 'Highlights are clipping — speed up the shutter, stop down to a higher f-number, or lower ISO to recover detail.';
  }
  if (cameraShakeWarning) {
    return `Shutter is slower than the 1/${Math.round(equivalentFocalMm)}s handheld rule — increase shutter speed or stabilize the camera to keep the portrait crisp.`;
  }
  if (iso >= 3200) {
    return 'High ISO amplifies low-light brightness but introduces noticeable monochrome sensor grain — open your aperture to bring ISO down.';
  }
  if (wbCastLabel !== 'Neutral') {
    return `${wbCastLabel} detected — match Kelvin closer to the scene ambient light for neutral whites, or keep it intentionally for mood.`;
  }
  if (blurRadiusPx >= 18) {
    return `Wide aperture plus ${perspectiveLabel.toLowerCase()} creates creamy subject separation while keeping the portrait tack-sharp.`;
  }
  return 'Well-balanced exposure triangle — experiment with wide apertures for bokeh, slower shutters for motion trails, or longer focal lengths for compression.';
}

export function DiagnosticCard() {
  const settings = useCameraStore((state) => state.settings);
  const ambientEv = useCameraStore((state) => state.ambientEv);
  const ambientKelvin = useCameraStore((state) => state.ambientKelvin);
  const subjectMotionSpeed = useCameraStore(
    (state) => state.subjectMotionSpeed,
  );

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
  const motion = calculateMotionBlur(
    settings.shutterSeconds,
    subjectMotionSpeed,
    equivalentFocalMm,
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
  });

  const coachingTip = buildCoachingTip({
    evOffset,
    cameraShakeWarning: motion.cameraShakeWarning,
    iso: settings.iso,
    wbCastLabel: wbTint.castLabel,
    blurRadiusPx: dof.blurRadiusPx,
    equivalentFocalMm,
    perspectiveLabel: compression.perspectiveLabel,
  });

  const isWarning = diagnostic.tone === 'warning';

  return (
    <SurfaceCard
      className={`p-5 transition-colors duration-200 ${
        isWarning ? 'ring-1 ring-amber-300/80' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
              isWarning
                ? 'bg-amber-100 text-meter-amber'
                : 'bg-blue-50 text-accent'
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
              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300/80'
              : 'bg-blue-50 text-accent ring-1 ring-blue-200'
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
          <dt className="text-[11px] font-medium text-ink-muted">Bokeh Blur</dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {dof.label}{' '}
            <span className="font-mono font-normal text-ink-muted">
              ({dof.blurRadiusPx.toFixed(1)}px)
            </span>
          </dd>
        </div>

        <div className="rounded-2xl bg-panel px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-ink-muted">Motion</dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {motion.label}
          </dd>
        </div>

        <div className="rounded-2xl bg-panel px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-ink-muted">
            Perspective
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-ink">
            {compression.compressionRatio.toFixed(2)}×{' '}
            <span className="font-normal text-ink-muted">
              ({compression.horizontalFovDeg.toFixed(0)}°)
            </span>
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
