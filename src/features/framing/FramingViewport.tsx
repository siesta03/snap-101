import { CheckCircle2, Move } from 'lucide-react';
import { type RefObject, useRef, useState } from 'react';
import type { FramingSceneId } from '../../data';
import {
  calculateFramingBounds,
  projectSourcePointToViewport,
  type FramingTransform,
  type NormalizedPoint,
} from '../../engine';
import type { CompositionGuideType } from '../../types/photography';
import {
  resolveViewportAspect,
  type AiFramingAnalysisResult,
  type FramingAspectOption,
} from './aiFraming';
import { CompositionOverlays } from './CompositionOverlays';
import { SampleSceneArt } from './SampleSceneArt';

interface FramingViewportProps {
  sceneId: FramingSceneId;
  uploadedPhotoUrl: string | null;
  uploadedPhotoName: string | null;
  sourceAspect: number;
  aspectRatio: FramingAspectOption;
  guide: CompositionGuideType;
  flipSpiralH: boolean;
  flipSpiralV: boolean;
  zoom: number;
  panX: number;
  panY: number;
  challengeTargetPoint?: NormalizedPoint;
  challengePassed?: boolean;
  aiAnalysis?: AiFramingAnalysisResult | null;
  showAiOverlay?: boolean;
  isComparingBefore?: boolean;
  sourceContainerRef?: RefObject<HTMLDivElement | null>;
  onPanDelta: (deltaXFraction: number, deltaYFraction: number) => void;
  onZoomDelta: (deltaZoom: number) => void;
  onDropImageFile: (file: File) => void;
}

export function FramingViewport({
  sceneId,
  uploadedPhotoUrl,
  uploadedPhotoName,
  sourceAspect,
  aspectRatio,
  guide,
  flipSpiralH,
  flipSpiralV,
  zoom,
  panX,
  panY,
  challengeTargetPoint,
  challengePassed = false,
  aiAnalysis = null,
  showAiOverlay = false,
  isComparingBefore = false,
  sourceContainerRef,
  onPanDelta,
  onZoomDelta,
  onDropImageFile,
}: FramingViewportProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
    frameWidth: number;
    frameHeight: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isFileHover, setIsFileHover] = useState(false);

  const viewportAspect = resolveViewportAspect(aspectRatio, sourceAspect);
  const bounds = calculateFramingBounds(zoom, sourceAspect, viewportAspect);

  const activeTransform: FramingTransform = {
    zoom,
    panX,
    panY,
    sourceAspect,
    viewportAspect,
  };

  // Project AI detected subject box & suggested crop box into current viewport coordinates
  const projectedAiBoxes =
    aiAnalysis && showAiOverlay && !isComparingBefore
      ? (() => {
          const sb = aiAnalysis.subject.box;
          const subjTL = projectSourcePointToViewport(
            { x: sb.x, y: sb.y },
            activeTransform,
          );
          const subjBR = projectSourcePointToViewport(
            { x: sb.x + sb.width, y: sb.y + sb.height },
            activeTransform,
          );

          const cr = aiAnalysis.suggestedCrop.sourceCropRect;
          const cropTL = projectSourcePointToViewport(
            { x: cr.x, y: cr.y },
            activeTransform,
          );
          const cropBR = projectSourcePointToViewport(
            { x: cr.x + cr.width, y: cr.y + cr.height },
            activeTransform,
          );

          const focal = projectSourcePointToViewport(
            aiAnalysis.subject.focalPoint,
            activeTransform,
          );

          return {
            subject: {
              left: subjTL.x * 100,
              top: subjTL.y * 100,
              width: Math.max(2, (subjBR.x - subjTL.x) * 100),
              height: Math.max(2, (subjBR.y - subjTL.y) * 100),
            },
            crop: {
              left: cropTL.x * 100,
              top: cropTL.y * 100,
              width: Math.max(4, (cropBR.x - cropTL.x) * 100),
              height: Math.max(4, (cropBR.y - cropTL.y) * 100),
            },
            focal: {
              left: focal.x * 100,
              top: focal.y * 100,
            },
          };
        })()
      : null;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    const frame = frameRef.current;
    if (!frame) {
      return;
    }
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      frameWidth: rect.width,
      frameHeight: rect.height,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const dx = (event.clientX - drag.lastX) / drag.frameWidth;
    const dy = (event.clientY - drag.lastY) / drag.frameHeight;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    onPanDelta(dx, dy);
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === event.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.05 : 0.02;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        onPanDelta(-step, 0);
        break;
      case 'ArrowRight':
        event.preventDefault();
        onPanDelta(step, 0);
        break;
      case 'ArrowUp':
        event.preventDefault();
        onPanDelta(0, -step);
        break;
      case 'ArrowDown':
        event.preventDefault();
        onPanDelta(0, step);
        break;
      case '+':
      case '=':
        event.preventDefault();
        onZoomDelta(0.1);
        break;
      case '-':
      case '_':
        event.preventDefault();
        onZoomDelta(-0.1);
        break;
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    onZoomDelta(event.deltaY < 0 ? 0.1 : -0.1);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsFileHover(false);
    const file = event.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      onDropImageFile(file);
    }
  };

  // Constrain tall portrait crop boxes neatly inside the neutral darkroom bezel
  const isTallAspect = viewportAspect < 1;
  const aspectHudLabel = aspectRatio === 'original' ? 'Original' : aspectRatio;

  return (
    <div className="overflow-hidden rounded-[2rem] bg-darkroom text-slate-100 ring-1 ring-white/12 shadow-xl">
      {/* Neutral darkroom matte surrounding the active aspect-ratio viewfinder */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsFileHover(true);
        }}
        onDragLeave={() => setIsFileHover(false)}
        onDrop={handleDrop}
        className={`relative flex min-h-[14rem] items-center justify-center bg-darkroom-elevated p-3 sm:min-h-[20rem] sm:p-5 lg:min-h-[26rem] lg:p-6 ${
          isFileHover ? 'ring-2 ring-inset ring-sky-400' : ''
        }`}
      >
        <div
          ref={frameRef}
          tabIndex={0}
          role="application"
          aria-label="Interactive framing viewfinder. Drag or press arrow keys to pan, and use plus or minus keys to zoom."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          style={{
            aspectRatio: `${viewportAspect}`,
            touchAction: 'none',
          }}
          className={`relative overflow-hidden rounded-xl bg-black shadow-2xl ring-1 ring-white/20 select-none ${
            isTallAspect
              ? 'h-[15rem] max-w-full sm:h-[21rem] lg:h-[26rem]'
              : 'w-full max-w-full'
          } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          {/* Math-synchronized pan/zoom source layer */}
          <div
            ref={sourceContainerRef}
            style={{
              left: `${(50 + panX * 100).toFixed(3)}%`,
              top: `${(50 + panY * 100).toFixed(3)}%`,
              width: `${(bounds.renderedWidthRatio * 100).toFixed(3)}%`,
              height: `${(bounds.renderedHeightRatio * 100).toFixed(3)}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute"
          >
            {uploadedPhotoUrl ? (
              <img
                src={uploadedPhotoUrl}
                alt={uploadedPhotoName ?? 'Uploaded local photo preview'}
                draggable={false}
                className="h-full w-full object-cover"
              />
            ) : (
              <SampleSceneArt sceneId={sceneId} />
            )}
          </div>

          {/* Toggleable composition guide SVG */}
          <CompositionOverlays
            guide={guide}
            flipSpiralH={flipSpiralH}
            flipSpiralV={flipSpiralV}
          />

          {/* Toggleable AI Detected Subject Box + Suggested Crop Frame */}
          {projectedAiBoxes && aiAnalysis ? (
            <div
              data-testid="ai-framing-overlay"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              {/* Dashed AI Suggested Crop Frame */}
              <div
                style={{
                  left: `${projectedAiBoxes.crop.left.toFixed(2)}%`,
                  top: `${projectedAiBoxes.crop.top.toFixed(2)}%`,
                  width: `${projectedAiBoxes.crop.width.toFixed(2)}%`,
                  height: `${projectedAiBoxes.crop.height.toFixed(2)}%`,
                }}
                className="absolute rounded-md border-2 border-dashed border-sky-400/95 bg-sky-400/5 shadow-[0_0_0_1px_rgba(15,23,42,0.45)]"
              >
                <span className="absolute top-1.5 left-1.5 rounded bg-sky-600/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                  AI Crop
                </span>
              </div>

              {/* Dashed Detected Subject Bounding Box */}
              <div
                style={{
                  left: `${projectedAiBoxes.subject.left.toFixed(2)}%`,
                  top: `${projectedAiBoxes.subject.top.toFixed(2)}%`,
                  width: `${projectedAiBoxes.subject.width.toFixed(2)}%`,
                  height: `${projectedAiBoxes.subject.height.toFixed(2)}%`,
                }}
                className="absolute rounded-md border-2 border-dashed border-amber-300/95 bg-amber-300/5"
              >
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-amber-500/95 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-950">
                  {aiAnalysis.subject.label}
                </span>
              </div>

              {/* Focal Point / Eye Anchor Crosshair */}
              <span
                style={{
                  left: `${projectedAiBoxes.focal.left.toFixed(2)}%`,
                  top: `${projectedAiBoxes.focal.top.toFixed(2)}%`,
                }}
                className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-300 bg-emerald-400/60 shadow-xs"
              />
            </div>
          ) : null}

          {/* Subtle target anchor beacon during built-in Composition Challenges */}
          {!uploadedPhotoUrl && challengeTargetPoint ? (
            <span
              aria-hidden="true"
              style={{
                left: `${(challengeTargetPoint.x * 100).toFixed(2)}%`,
                top: `${(challengeTargetPoint.y * 100).toFixed(2)}%`,
              }}
              className={`pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors ${
                challengePassed
                  ? 'border-emerald-400 bg-emerald-400/25'
                  : 'border-amber-300 bg-amber-300/15'
              }`}
            />
          ) : null}

          {/* Before/After Hold Comparison Indicator */}
          {isComparingBefore ? (
            <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/95 px-3 py-1 font-mono text-[11px] font-semibold text-slate-950 shadow-sm">
              BEFORE · Original Framing
            </span>
          ) : null}

          {/* Top-right live pass chip */}
          {!uploadedPhotoUrl && challengePassed ? (
            <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-3 py-1 font-mono text-[11px] font-semibold text-white shadow-sm">
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Challenge Passed</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Calibrated darkroom bottom HUD strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/10 bg-darkroom px-5 py-3 font-mono text-xs text-slate-200">
        <span className="inline-flex items-center gap-2 text-slate-300">
          <Move aria-hidden="true" className="h-3.5 w-3.5 text-sky-400" />
          <span>Drag or use arrow keys to pan</span>
        </span>
        <div className="flex items-center gap-4">
          <span>Aspect {aspectHudLabel}</span>
          <span>Zoom {zoom.toFixed(2)}×</span>
        </div>
      </div>
    </div>
  );
}
