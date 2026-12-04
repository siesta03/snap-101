import { useCallback, useEffect, useRef, useState } from 'react';
import { DarkroomViewport } from '../../components/ui';
import { getSimulatorScene } from '../../data';
import {
  calculateCameraShake,
  calculateDepthOfField,
  calculateEquivalentFocalLength,
  calculateEvOffsetFromAmbient,
  calculateLensCompression,
  calculateStarTrails,
  calculateWhiteBalanceTint,
  generateDiagnosticFeedback,
  getEvMeterReading,
} from '../../engine';
import { useCameraStore, useCaptureStore } from '../../store';
import { CaptureFilmstrip } from './CaptureFilmstrip';
import { CaptureToast } from './CaptureToast';
import { buildSimulatorCoachingTip } from './coaching';
import { ControlDeck } from './ControlDeck';
import { DiagnosticCard } from './DiagnosticCard';
import { FocusZoneBar } from './FocusZoneBar';
import { ShotPreviewModal } from './ShotPreviewModal';
import {
  ViewfinderCanvas,
  type ViewfinderCanvasHandle,
} from './ViewfinderCanvas';
import { ViewfinderHUD } from './ViewfinderHUD';

// Minimal fallback pixel for headless jsdom environments where Canvas 2D is unimplemented
const FALLBACK_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export function SimulatorView() {
  const canvasHandleRef = useRef<ViewfinderCanvasHandle | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const [shutterFlashActive, setShutterFlashActive] = useState(false);

  const handleCaptureShot = useCallback(() => {
    const state = useCameraStore.getState();
    const scene = getSimulatorScene(state.activeSceneId);

    // Trigger brief shutter curtain blackout/flash feedback
    setShutterFlashActive(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setShutterFlashActive(false);
      flashTimerRef.current = null;
    }, 210);

    const dataUrl =
      canvasHandleRef.current?.captureCleanPng() || FALLBACK_DATA_URL;

    const evOffset = calculateEvOffsetFromAmbient(
      state.settings,
      state.ambientEv,
    );
    const meter = getEvMeterReading(evOffset);
    const equivalentFocalMm = calculateEquivalentFocalLength(
      state.settings.focalLengthMm,
      state.settings.sensorFormat,
    );
    const dof = calculateDepthOfField(
      state.settings.aperture,
      state.settings.focalLengthMm,
      state.settings.sensorFormat,
    );
    const shake = calculateCameraShake(
      state.settings.shutterSeconds,
      state.settings.focalLengthMm,
      state.settings.sensorFormat,
      state.stabilization,
    );
    const starTrails = calculateStarTrails(
      state.settings.shutterSeconds,
      state.settings.focalLengthMm,
      state.settings.sensorFormat,
      scene.isNightSky,
    );
    const compression = calculateLensCompression(
      state.settings.focalLengthMm,
      state.settings.sensorFormat,
    );
    const wbTint = calculateWhiteBalanceTint(
      state.settings.whiteBalanceK,
      state.ambientKelvin,
    );
    const diagnostic = generateDiagnosticFeedback(state.settings, {
      ambientEv: state.ambientEv,
      ambientKelvin: state.ambientKelvin,
      subjectMotionSpeed: state.subjectMotionSpeed,
      stabilization: state.stabilization,
      focusPlane: state.focusPlane,
      isNightSky: scene.isNightSky,
    });
    const coachingTip = buildSimulatorCoachingTip({
      evOffset,
      cameraShakeWarning: shake.hasShake,
      starTrailWarning: starTrails.hasStarTrails,
      maxSharpAstroSec: starTrails.maxSharpShutterSeconds,
      iso: state.settings.iso,
      wbCastLabel: wbTint.castLabel,
      blurRadiusPx: dof.blurRadiusPx,
      equivalentFocalMm,
      perspectiveLabel: compression.perspectiveLabel,
      focusPlane: state.focusPlane,
    });

    useCaptureStore.getState().addShot({
      dataUrl,
      sceneId: scene.id,
      sceneName: scene.name,
      settings: { ...state.settings },
      equivalentFocalMm,
      stabilization: state.stabilization,
      focusPlane: state.focusPlane,
      focusZoneLabel: scene.planeLabels[state.focusPlane],
      evFormatted: meter.formatted,
      diagnosticSummary: diagnostic.summary,
      diagnosticTone: diagnostic.tone,
      coachingTip,
    });
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  // Spacebar physical shutter shortcut (safely ignores inputs, buttons, and open modals)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') {
        return;
      }
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (useCaptureStore.getState().previewShotId !== null) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.isContentEditable)
      ) {
        return;
      }

      event.preventDefault();
      handleCaptureShot();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCaptureShot]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Module 1 · Optical Viewfinder
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Camera Settings Simulator
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.42fr)_minmax(21rem,1fr)] lg:items-start lg:gap-6">
        <div className="sticky-stage-scroll contents lg:sticky lg:top-[5.25rem] lg:-mx-1 lg:block lg:max-h-[calc(100dvh-6.25rem)] lg:space-y-4 lg:overflow-y-auto lg:px-1 lg:pb-2">
          <div className="sticky top-2 z-20 -mx-4 bg-canvas/95 px-4 py-1.5 backdrop-blur-sm md:top-[5.25rem] lg:static lg:z-auto lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <DarkroomViewport>
              <ViewfinderCanvas ref={canvasHandleRef} />
              <ViewfinderHUD shutterFlashActive={shutterFlashActive} />
            </DarkroomViewport>
          </div>

          <FocusZoneBar />
          <DiagnosticCard />
          <CaptureFilmstrip />
        </div>

        <ControlDeck onCaptureShot={handleCaptureShot} />
      </div>

      <CaptureToast />
      <ShotPreviewModal />
    </div>
  );
}
