import { Image as ImageIcon, Layers } from 'lucide-react';
import { useState } from 'react';
import type { PoseDisplayMode, PoseReference } from '../../types/photography';
import { PoseSilhouette } from './PoseSilhouette';

interface PoseMediaFrameProps {
  pose: PoseReference;
  displayMode: PoseDisplayMode;
  aspectClassName?: string;
  showSlotPathHint?: boolean;
}

function resolveAssetUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const base = import.meta.env.BASE_URL || '/';
  if (trimmed.startsWith('/')) {
    return `${base.replace(/\/$/, '')}${trimmed}`;
  }
  return `${base}${trimmed}`;
}

export function PoseMediaFrame({
  pose,
  displayMode,
  aspectClassName = 'aspect-[11/7]',
  showSlotPathHint = false,
}: PoseMediaFrameProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const hasPhotoUrl = Boolean(pose.photoUrl && pose.photoUrl.trim().length > 0);
  const resolvedPhotoUrl = hasPhotoUrl && pose.photoUrl
    ? resolveAssetUrl(pose.photoUrl)
    : undefined;
  const photoFailed = Boolean(resolvedPhotoUrl && failedUrl === resolvedPhotoUrl);
  const canDisplayPhoto = Boolean(resolvedPhotoUrl && !photoFailed);

  const wantsPhoto = displayMode === 'photo' || displayMode === 'overlay';
  const showPhotoSlotReadyBadge = wantsPhoto && !canDisplayPhoto;

  return (
    <div className={`relative w-full overflow-hidden bg-darkroom-elevated ${aspectClassName}`}>
      {wantsPhoto && canDisplayPhoto && resolvedPhotoUrl ? (
        <>
          <img
            src={resolvedPhotoUrl}
            alt={`${pose.title} — ${pose.environment === 'studio' ? 'Studio' : 'Outdoor'} pose reference`}
            style={{ objectPosition: pose.photoFocalPoint ?? 'center top' }}
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(resolvedPhotoUrl)}
            className="h-full w-full object-cover"
          />
          {displayMode === 'overlay' ? (
            <div
              data-testid="pose-overlay-layer"
              className="pointer-events-none absolute inset-0 bg-slate-950/28"
            >
              <PoseSilhouette silhouetteId={pose.silhouetteId} overlayMode />
            </div>
          ) : null}
        </>
      ) : (
        <PoseSilhouette silhouetteId={pose.silhouetteId} />
      )}

      {/* Subtle graceful badge when Photo or Overlay mode is active and photo has not been dropped in yet */}
      {showPhotoSlotReadyBadge ? (
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-darkroom/85 px-2.5 py-1 font-mono text-[10px] font-medium text-slate-200 ring-1 ring-white/15 backdrop-blur-sm">
          {displayMode === 'overlay' ? (
            <Layers aria-hidden="true" className="h-3 w-3 text-sky-400" />
          ) : (
            <ImageIcon aria-hidden="true" className="h-3 w-3 text-sky-400" />
          )}
          <span>
            Photo slot ready
            {showSlotPathHint ? ` · /images/poses/${pose.slug}.jpg` : ''}
          </span>
        </span>
      ) : null}
    </div>
  );
}
