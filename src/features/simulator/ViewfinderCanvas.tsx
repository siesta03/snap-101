import { type Ref, useEffect, useImperativeHandle, useRef } from 'react';
import { getSimulatorScene } from '../../data';
import { resolveFocusPlaneFromPoint } from '../../engine';
import { useCameraStore } from '../../store';
import { type RenderSnapshot, ViewfinderRenderer } from './renderer';

export interface ViewfinderCanvasHandle {
  captureCleanPng: () => string | null;
}

interface ViewfinderCanvasProps {
  ref?: Ref<ViewfinderCanvasHandle>;
}

function readCameraSnapshot(): RenderSnapshot {
  const state = useCameraStore.getState();
  return {
    sceneId: state.activeSceneId,
    settings: state.settings,
    ambientEv: state.ambientEv,
    ambientKelvin: state.ambientKelvin,
    subjectMotionSpeed: state.subjectMotionSpeed,
    stabilization: state.stabilization,
    focusPlane: state.focusPlane,
  };
}

export function ViewfinderCanvas({ ref }: ViewfinderCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ViewfinderRenderer | null>(null);
  const elapsedRef = useRef(0);

  useImperativeHandle(
    ref,
    () => ({
      captureCleanPng: () => {
        const canvas = canvasRef.current;
        if (!canvas) {
          return null;
        }
        const ctx = canvas.getContext('2d');
        if (ctx && rendererRef.current) {
          // Ensure the snapshot captures the exact latest state cleanly without HUD
          rendererRef.current.renderFrame(
            ctx,
            readCameraSnapshot(),
            elapsedRef.current,
            true,
          );
        }
        try {
          return canvas.toDataURL('image/png');
        } catch {
          return null;
        }
      },
    }),
    [],
  );

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      return undefined;
    }

    const renderer = new ViewfinderRenderer();
    rendererRef.current = renderer;
    let latestSnapshot = readCameraSnapshot();
    let rafId = 0;
    let lastTimestamp = performance.now();
    let isSkippedByVisibility = false;
    let isTabHidden =
      typeof document !== 'undefined' && document.visibilityState === 'hidden';
    let needsSingleStaticDraw = true;

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = motionQuery?.matches ?? false;

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      // Cap backing buffer at 1.5x DPR and 1080px max width for crisp 60 FPS on HiDPI displays
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rawWidth = Math.max(1, Math.round(rect.width * dpr));
      const rawHeight = Math.max(1, Math.round(rect.height * dpr));
      const scaleClamp = rawWidth > 1080 ? 1080 / rawWidth : 1;
      const pixelWidth = Math.max(1, Math.round(rawWidth * scaleClamp));
      const pixelHeight = Math.max(1, Math.round(rawHeight * scaleClamp));

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        renderer.resize(pixelWidth, pixelHeight);
        needsSingleStaticDraw = true;
      }
    };

    const isLoopAllowed = () => !isSkippedByVisibility && !isTabHidden;

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isLoopAllowed()) {
        return;
      }

      const deltaSeconds = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsedRef.current += deltaSeconds;

      renderer.renderFrame(
        ctx,
        latestSnapshot,
        elapsedRef.current,
        reducedMotion,
      );
      needsSingleStaticDraw = false;

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleFrame = () => {
      if (!isLoopAllowed()) {
        return;
      }
      if (rafId === 0) {
        lastTimestamp = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      needsSingleStaticDraw = true;
      if (reducedMotion) {
        stopLoop();
        scheduleFrame();
      } else {
        scheduleFrame();
      }
    };
    motionQuery?.addEventListener('change', handleMotionChange);

    const handleVisibilityChange = () => {
      isTabHidden = document.visibilityState === 'hidden';
      if (isTabHidden) {
        stopLoop();
      } else {
        scheduleFrame();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Pause canvas loop automatically when scrolled off-screen (contentvisibilityautostatechange + IO fallback)
    const supportsContentVisibility =
      typeof document !== 'undefined' &&
      'contentVisibility' in document.documentElement.style;

    const handleContentVisibilityChange = (event: Event) => {
      const skipped = Boolean((event as Event & { skipped?: boolean }).skipped);
      isSkippedByVisibility = skipped;
      if (skipped) {
        stopLoop();
      } else {
        scheduleFrame();
      }
    };

    let intersectionObserver: IntersectionObserver | null = null;
    if (container) {
      if (supportsContentVisibility) {
        container.addEventListener(
          'contentvisibilityautostatechange',
          handleContentVisibilityChange,
        );
      } else if (typeof IntersectionObserver !== 'undefined') {
        intersectionObserver = new IntersectionObserver(
          (entries) => {
            const visible = entries.some((entry) => entry.isIntersecting);
            isSkippedByVisibility = !visible;
            if (visible) {
              scheduleFrame();
            } else {
              stopLoop();
            }
          },
          { rootMargin: '200px' },
        );
        intersectionObserver.observe(container);
      }
    }

    syncCanvasSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasSize();
            if (needsSingleStaticDraw) {
              scheduleFrame();
            }
          })
        : null;
    resizeObserver?.observe(canvas);

    // Subscribe directly to Zustand without triggering React re-renders at 60 FPS
    const unsubscribe = useCameraStore.subscribe((state) => {
      latestSnapshot = {
        sceneId: state.activeSceneId,
        settings: state.settings,
        ambientEv: state.ambientEv,
        ambientKelvin: state.ambientKelvin,
        subjectMotionSpeed: state.subjectMotionSpeed,
        stabilization: state.stabilization,
        focusPlane: state.focusPlane,
      };
      needsSingleStaticDraw = true;
      scheduleFrame();
    });

    scheduleFrame();

    return () => {
      stopLoop();
      unsubscribe();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      container?.removeEventListener(
        'contentvisibilityautostatechange',
        handleContentVisibilityChange,
      );
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery?.removeEventListener('change', handleMotionChange);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const state = useCameraStore.getState();
    const scene = getSimulatorScene(state.activeSceneId);
    const plane = resolveFocusPlaneFromPoint({ x, y }, scene.focusLayout);
    state.setFocusAtPoint({ x, y }, plane);
  };

  return (
    <div ref={containerRef} className="heavy-viewport-container h-full w-full">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        aria-label="Live simulated camera viewfinder. Click anywhere to tap-to-focus on foreground, main subject, midground street traffic, or background."
        role="img"
        className="block h-full w-full cursor-crosshair"
      />
    </div>
  );
}
