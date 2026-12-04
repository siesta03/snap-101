import type { LessonVisualKind } from '../../../data';
import { ApertureBladesMotion } from './ApertureBladesMotion';
import { AstrophotographyMotion } from './AstrophotographyMotion';
import { ExposureTriangleMotion } from './ExposureTriangleMotion';
import { FocalCompressionMotion } from './FocalCompressionMotion';
import { HandheldShakeMotion } from './HandheldShakeMotion';
import { LessonMediaEmbed } from './LessonMediaEmbed';
import { LightingRatioMotion } from './LightingRatioMotion';
import { ShutterCurtainMotion } from './ShutterCurtainMotion';
import { WhiteBalanceMotion } from './WhiteBalanceMotion';

interface LessonMotionVisualProps {
  kind: LessonVisualKind;
  lessonTitle: string;
  videoUrl?: string;
}

export function LessonMotionVisual({
  kind,
  lessonTitle,
  videoUrl,
}: LessonMotionVisualProps) {
  let visual: React.ReactNode;

  switch (kind) {
    case 'exposure-triangle':
      visual = <ExposureTriangleMotion />;
      break;
    case 'aperture-blades':
      visual = <ApertureBladesMotion mode="aperture" />;
      break;
    case 'shutter-curtain':
      visual = <ShutterCurtainMotion mode="motion" />;
      break;
    case 'white-balance':
      visual = <WhiteBalanceMotion />;
      break;
    case 'focal-compression':
      visual = <FocalCompressionMotion />;
      break;
    case 'astrophotography-500':
      visual = <AstrophotographyMotion />;
      break;
    case 'daylight-shutter':
      visual = <ShutterCurtainMotion mode="daylight" />;
      break;
    case 'handheld-shake':
      visual = <HandheldShakeMotion />;
      break;
    case 'focus-planes':
      visual = <ApertureBladesMotion mode="focus-planes" />;
      break;
    case 'lighting-ratio':
      visual = <LightingRatioMotion />;
      break;
  }

  return (
    <div>
      {visual}
      {videoUrl ? (
        <LessonMediaEmbed videoUrl={videoUrl} lessonTitle={lessonTitle} />
      ) : null}
    </div>
  );
}
