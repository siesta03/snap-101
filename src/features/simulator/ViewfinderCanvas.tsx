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
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return undefined;
    }

    const renderer = new ViewfinderRenderer();
    rendererRef.current = renderer;
    let latestSnapshot = readCameraSnapshot();
    let rafId = 0;
    let lastTimestamp = performance.now();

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
        stabilization: state.stabilization,
        focusPlane: state.focusPlane,
      };
    });

    const tick = (now: number) => {
      const deltaSeconds = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsedRef.current += deltaSeconds;

      renderer.renderFrame(
        ctx,
        latestSnapshot,
        elapsedRef.current,
        reducedMotion,
      );
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      unsubscribe();
      resizeObserver?.disconnect();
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
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      aria-label="Live simulated camera viewfinder. Click anywhere to tap-to-focus on foreground, main subject, midground street traffic, or background."
      role="img"
      className="block h-full w-full cursor-crosshair"
    />
  );
}
