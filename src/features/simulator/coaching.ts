import type { FocusPlane } from '../../types/photography';

export interface SimulatorCoachingInput {
  evOffset: number;
  cameraShakeWarning: boolean;
  starTrailWarning: boolean;
  maxSharpAstroSec: number;
  iso: number;
  wbCastLabel: string;
  blurRadiusPx: number;
  equivalentFocalMm: number;
  perspectiveLabel: string;
  focusPlane: FocusPlane;
}

export function buildSimulatorCoachingTip(
  params: SimulatorCoachingInput,
): string {
  const {
    evOffset,
    cameraShakeWarning,
    starTrailWarning,
    maxSharpAstroSec,
    iso,
    wbCastLabel,
    blurRadiusPx,
    equivalentFocalMm,
    perspectiveLabel,
    focusPlane,
  } = params;

  if (cameraShakeWarning) {
    return `Shutter is slower than the 1/${Math.round(equivalentFocalMm)}s Reciprocal Rule — switch to Tripod or increase shutter speed to eliminate handheld shake blur.`;
  }
  if (starTrailWarning) {
    return `Exposure exceeds the 500 Rule (${maxSharpAstroSec.toFixed(0)}s max at ${Math.round(equivalentFocalMm)}mm) — shorten shutter speed or choose a wider lens to keep stars pinpoint.`;
  }
  if (evOffset <= -1.2) {
    return 'Scene is dark — widen your aperture (lower f-number), slow the shutter on a tripod, or raise ISO to bring the EV meter back toward 0.0.';
  }
  if (evOffset >= 1.2) {
    return 'Highlights are blowing out — speed up the shutter, stop down to a higher f-number, or lower ISO to recover sky and highlight detail.';
  }
  if (iso >= 6400) {
    return 'High ISO boosts low-light brightness at the cost of visible monochrome sensor grain — widen aperture or lengthen shutter on a tripod to lower ISO.';
  }
  if (wbCastLabel !== 'Neutral') {
    return `${wbCastLabel} detected — match Kelvin closer to the scene ambient light for neutral whites, or keep it intentionally for mood.`;
  }
  if (focusPlane === 'midground') {
    return 'Focus locked on the middle street plane — the passing car, cyclist, or runner stays optically sharp (pair with 1/500s+ shutter to freeze motion) while the close portrait and far skyline soften.';
  }
  if (focusPlane !== 'subject') {
    return `Focus locked on ${focusPlane} — planes farther from the focus distance blur proportionally to aperture opening.`;
  }
  if (blurRadiusPx >= 18) {
    return `Wide aperture plus ${perspectiveLabel.toLowerCase()} creates creamy subject separation while keeping the focal plane tack-sharp.`;
  }
  return 'Well-balanced exposure triangle — tap anywhere in the frame to rack focus, switch scenes, or press Space to capture a shot.';
}
