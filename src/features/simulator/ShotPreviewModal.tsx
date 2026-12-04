import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { formatAperture, formatShutterSpeed } from '../../engine';
import { useCaptureStore } from '../../store';

function supportsClosedBy(): boolean {
  return (
    typeof HTMLDialogElement !== 'undefined' &&
    'closedBy' in HTMLDialogElement.prototype
  );
}

export function ShotPreviewModal() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const shots = useCaptureStore((state) => state.shots);
  const previewShotId = useCaptureStore((state) => state.previewShotId);
  const openPreview = useCaptureStore((state) => state.openPreview);
  const closePreview = useCaptureStore((state) => state.closePreview);

  const shotIndex = previewShotId
    ? shots.findIndex((item) => item.id === previewShotId)
    : -1;
  const activeShot = shotIndex >= 0 ? shots[shotIndex] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }

    dialog.setAttribute('closedby', 'any');

    if (activeShot) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }

    return undefined;
  }, [activeShot]);

  // Native close event sync + Safari light-dismiss fallback when closedby is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }

    const handleClose = () => {
      dialog.returnValue = '';
      if (useCaptureStore.getState().previewShotId !== null) {
        closePreview();
      }
    };

    dialog.addEventListener('close', handleClose);

    if (supportsClosedBy()) {
      return () => {
        dialog.removeEventListener('close', handleClose);
      };
    }

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event) && dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
          closePreview();
        }
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [closePreview]);

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog?.removeAttribute('open');
      closePreview();
    }
  };

  const prevShot = shotIndex > 0 ? shots[shotIndex - 1] : null;
  const nextShot =
    shotIndex >= 0 && shotIndex < shots.length - 1 ? shots[shotIndex + 1] : null;

  const downloadFilename = activeShot
    ? `snap101-shot-${activeShot.shotNumber}-${activeShot.sceneId}.png`
    : 'snap101-shot.png';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="snap-modal-dialog"
    >
      {activeShot ? (
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[2rem] border border-slate-700/80 bg-card p-5 text-ink shadow-2xl sm:p-6">
          {/* Modal Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                Captured Frame #{activeShot.shotNumber} · {activeShot.capturedAt}
              </p>
              <h1
                id={titleId}
                className="mt-0.5 text-lg font-semibold tracking-tight text-ink sm:text-xl"
              >
                {activeShot.sceneName}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {shots.length > 1 ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Newer shot"
                    disabled={!prevShot}
                    onClick={() => prevShot && openPreview(prevShot.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink disabled:opacity-40"
                  >
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Older shot"
                    disabled={!nextShot}
                    onClick={() => nextShot && openPreview(nextShot.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink disabled:opacity-40"
                  >
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <a
                href={activeShot.dataUrl}
                download={downloadFilename}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-accent-hover"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </a>

              <button
                type="button"
                autoFocus
                aria-label="Close photo preview"
                onClick={handleCloseClick}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 transition-colors hover:bg-slate-800 hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Neutral Calibrated Darkroom Photo Preview */}
          <div className="mt-4 overflow-hidden rounded-[1.5rem] bg-darkroom p-3 ring-1 ring-black/15">
            <div className="aspect-[3/2] w-full overflow-hidden rounded-xl bg-darkroom-elevated">
              <img
                src={activeShot.dataUrl}
                alt={`Captured preview #${activeShot.shotNumber} — ${activeShot.sceneName}`}
                className="h-full w-full object-contain"
              />
            </div>
          </div>

          {/* Virtual EXIF Metadata Readout */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Scene
              </dt>
              <dd className="mt-0.5 truncate text-xs font-semibold text-ink">
                {activeShot.sceneName}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Focal Length
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                {activeShot.settings.focalLengthMm}mm
                {activeShot.equivalentFocalMm !==
                activeShot.settings.focalLengthMm
                  ? ` (${Math.round(activeShot.equivalentFocalMm)}mm eq)`
                  : ''}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Aperture
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                {formatAperture(activeShot.settings.aperture)}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Shutter
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                {formatShutterSpeed(activeShot.settings.shutterSeconds)}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                ISO
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                ISO {activeShot.settings.iso}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                White Balance
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
                {activeShot.settings.whiteBalanceK}K
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Stabilization
              </dt>
              <dd className="mt-0.5 text-xs font-semibold capitalize text-ink">
                {activeShot.stabilization}
              </dd>
            </div>
            <div className="rounded-2xl bg-panel px-3.5 py-2.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Focus Zone
              </dt>
              <dd className="mt-0.5 truncate text-xs font-semibold capitalize text-ink">
                {activeShot.focusPlane} · {activeShot.focusZoneLabel}
              </dd>
            </div>
          </dl>

          {/* Diagnostic Critique */}
          <div
            className={`mt-4 rounded-2xl border p-4 ${
              activeShot.diagnosticTone === 'warning'
                ? 'border-amber-400/35 bg-amber-500/12'
                : 'border-sky-400/30 bg-sky-500/10'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              {activeShot.diagnosticTone === 'warning' ? (
                <AlertTriangle
                  aria-hidden="true"
                  className="h-4 w-4 text-meter-amber"
                />
              ) : (
                <CheckCircle2
                  aria-hidden="true"
                  className="h-4 w-4 text-accent"
                />
              )}
              <span>Diagnostic Critique ({activeShot.evFormatted})</span>
            </div>
            <p className="mt-1 text-xs font-medium text-ink">
              {activeShot.diagnosticSummary}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {activeShot.coachingTip}
            </p>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
