import { Eye, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCaptureStore } from '../../store';

type AriaNotifyDocument = Document & {
  ariaNotify?: (message: string, options?: { priority?: string }) => void;
};

function supportsPopoverApi(): boolean {
  return (
    typeof HTMLElement !== 'undefined' &&
    typeof HTMLElement.prototype.showPopover === 'function' &&
    typeof HTMLElement.prototype.hidePopover === 'function'
  );
}

export function CaptureToast() {
  const toastRef = useRef<HTMLDivElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const shots = useCaptureStore((state) => state.shots);
  const toastShotId = useCaptureStore((state) => state.toastShotId);
  const previewShotId = useCaptureStore((state) => state.previewShotId);
  const openPreview = useCaptureStore((state) => state.openPreview);
  const dismissToast = useCaptureStore((state) => state.dismissToast);

  const toastShot =
    toastShotId && !previewShotId
      ? (shots.find((shot) => shot.id === toastShotId) ?? null)
      : null;

  const announcement = toastShot
    ? `Shot ${toastShot.shotNumber} captured. Actions available.`
    : '';

  const hasAriaNotify =
    typeof document !== 'undefined' &&
    typeof (document as AriaNotifyDocument).ariaNotify === 'function';

  // Synchronize manual popover top-layer state (and call ariaNotify when natively supported)
  useEffect(() => {
    const el = toastRef.current;
    if (!el) {
      return;
    }

    const canPopover = supportsPopoverApi();
    if (canPopover) {
      el.setAttribute('popover', 'manual');
    }

    if (toastShot) {
      if (canPopover) {
        try {
          if (!el.matches(':popover-open')) {
            el.showPopover();
          }
        } catch {
          // Ignore if already open
        }
      }

      const doc = document as AriaNotifyDocument;
      if (typeof doc.ariaNotify === 'function') {
        doc.ariaNotify(
          `Shot ${toastShot.shotNumber} captured. Actions available.`,
          { priority: 'normal' },
        );
      }
    } else if (canPopover) {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Ignore if already closed
      }
    }
  }, [toastShot]);

  // Auto-dismiss after 5.5s, pausing while pointer or keyboard focus is inside the toast
  useEffect(() => {
    if (!toastShot || isPaused) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [toastShot, isPaused, dismissToast]);

  return (
    <div role="region" aria-label="Capture notifications">
      {!hasAriaNotify ? (
        <div aria-live="polite" className="visually-hidden">
          {announcement}
        </div>
      ) : null}

      <div
        ref={toastRef}
        data-toast-open={toastShot ? 'true' : 'false'}
        onFocus={() => setIsPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsPaused(false);
          }
        }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="snap-toast-popover"
      >
        {toastShot ? (
          <div className="soft-card-shadow flex max-w-sm items-center gap-3 rounded-2xl border border-slate-700/85 bg-card/95 p-3 text-ink backdrop-blur-md">
            <img
              src={toastShot.dataUrl}
              alt=""
              className="h-11 w-16 shrink-0 rounded-lg bg-darkroom object-cover ring-1 ring-black/10"
            />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink">
                Shot #{toastShot.shotNumber} saved
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {toastShot.sceneName} · {toastShot.evFormatted}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openPreview(toastShot.id)}
              className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-white hover:bg-accent-hover"
            >
              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Preview Last Shot</span>
            </button>

            <button
              type="button"
              aria-label="Dismiss capture notification"
              onClick={dismissToast}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-panel text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
