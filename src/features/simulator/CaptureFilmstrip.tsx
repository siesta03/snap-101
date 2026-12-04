import { Film, Trash2 } from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import { formatAperture, formatShutterSpeed } from '../../engine';
import { MAX_SESSION_CAPTURES, useCaptureStore } from '../../store';

export function CaptureFilmstrip() {
  const shots = useCaptureStore((state) => state.shots);
  const openPreview = useCaptureStore((state) => state.openPreview);
  const clearShots = useCaptureStore((state) => state.clearShots);

  return (
    <SurfaceCard className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Film aria-hidden="true" className="h-4 w-4 text-accent" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
            Session Filmstrip
          </h2>
          <span className="rounded-full bg-panel px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted">
            {shots.length} / {MAX_SESSION_CAPTURES}
          </span>
        </div>

        {shots.length > 0 ? (
          <button
            type="button"
            onClick={clearShots}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-panel px-3 py-1 text-[11px] font-semibold text-ink-muted ring-1 ring-slate-700/80 transition-colors hover:bg-slate-800 hover:text-ink"
          >
            <Trash2 aria-hidden="true" className="h-3 w-3" />
            <span>Clear</span>
          </button>
        ) : null}
      </div>

      {shots.length === 0 ? (
        <p className="mt-2.5 text-xs text-ink-muted">
          No captures yet — press <strong>Shoot</strong> or hit{' '}
          <kbd className="rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink ring-1 ring-slate-700">
            Space
          </kbd>{' '}
          to save up to {MAX_SESSION_CAPTURES} HUD-free frames in this session.
        </p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {shots.map((shot) => (
            <li key={shot.id}>
              <button
                type="button"
                onClick={() => openPreview(shot.id)}
                aria-label={`Preview Shot ${shot.shotNumber}: ${shot.sceneName}`}
                className="group block w-full overflow-hidden rounded-2xl bg-darkroom p-1.5 text-left ring-1 ring-black/15 transition-transform hover:-translate-y-0.5"
              >
                <div className="relative aspect-[3/2] w-full overflow-hidden rounded-xl bg-darkroom-elevated">
                  <img
                    src={shot.dataUrl}
                    alt={`Captured frame ${shot.shotNumber} of ${shot.sceneName}`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                    #{shot.shotNumber}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1 px-1 font-mono text-[10px] text-slate-300">
                  <span>{formatAperture(shot.settings.aperture)}</span>
                  <span>{formatShutterSpeed(shot.settings.shutterSeconds)}</span>
                  <span>{shot.settings.iso}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </SurfaceCard>
  );
}
