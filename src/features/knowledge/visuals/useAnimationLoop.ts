import { useEffect, useRef } from 'react';

/**
 * Shared frame-paced requestAnimationFrame hook for Knowledge Hub interactive visuals.
 * - Paces React state updates cleanly to `targetFps` (default 30 FPS) to avoid excessive
 *   main-thread reconciliation while preserving smooth, jitter-free visual motion.
 * - Automatically pauses whenever the browser tab is hidden (`visibilitychange`).
 */
export function useAnimationLoop(
  isPlaying: boolean,
  onStep: (dtSec: number) => void,
  targetFps = 30,
): void {
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    let rafId = 0;
    let lastEmitMs: number | null = null;
    const minIntervalMs = targetFps > 0 ? 1000 / targetFps : 0;

    const stop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastEmitMs = null;
    };

    const tick = (timestamp: number) => {
      rafId = 0;
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        lastEmitMs = null;
        return;
      }

      if (lastEmitMs === null) {
        lastEmitMs = timestamp;
      } else {
        const elapsedMs = timestamp - lastEmitMs;
        if (elapsedMs >= minIntervalMs) {
          const dtSec = Math.min(elapsedMs / 1000, 0.08);
          lastEmitMs = timestamp;
          onStepRef.current(dtSec);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (
        rafId === 0 &&
        (typeof document === 'undefined' ||
          document.visibilityState !== 'hidden')
      ) {
        lastEmitMs = null;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stop();
      } else {
        start();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    start();

    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isPlaying, targetFps]);
}
