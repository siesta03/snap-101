import { useEffect, useRef } from 'react';
import { useCameraStore } from '../../store';
import { type RenderSnapshot, ViewfinderRenderer } from './renderer';

function readCameraSnapshot(): RenderSnapshot {
  const state = useCameraStore.getState();
  return {
    sceneId: state.activeSceneId,
    settings: state.settings,
    ambientEv: state.ambientEv,
    ambientKelvin: state.ambientKelvin,
    subjectMotionSpeed: state.subjectMotionSpeed,
  };
}

export function ViewfinderCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return undefined;
    }

    const renderer = new ViewfinderRenderer();
    let latestSnapshot = readCameraSnapshot();
    let rafId = 0;
    let lastTimestamp = performance.now();
    let elapsedSeconds = 0;

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = motionQuery?.matches ?? false;

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
    };
    motionQuery?.addEventListener('change', handleMotionChange);

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(rect.width * dpr));
      const pixelHeight = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        renderer.resize(pixelWidth, pixelHeight);
      }
    };

    syncCanvasSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasSize();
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
      };
    });

    const tick = (now: number) => {
      const deltaSeconds = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsedSeconds += deltaSeconds;

      renderer.renderFrame(ctx, latestSnapshot, elapsedSeconds, reducedMotion);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      unsubscribe();
      resizeObserver?.disconnect();
      motionQuery?.removeEventListener('change', handleMotionChange);
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Live simulated camera viewfinder"
      role="img"
      className="block h-full w-full"
    />
  );
}
