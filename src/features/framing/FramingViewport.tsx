import { CheckCircle2, Move } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FramingSceneId } from '../../data';
import {
  calculateFramingBounds,
  getAspectRatioNumeric,
  type NormalizedPoint,
} from '../../engine';
import type {
  AspectRatioPreset,
  CompositionGuideType,
} from '../../types/photography';
import { CompositionOverlays } from './CompositionOverlays';
import { SampleSceneArt } from './SampleSceneArt';

interface FramingViewportProps {
  sceneId: FramingSceneId;
  uploadedPhotoUrl: string | null;
  uploadedPhotoName: string | null;
  sourceAspect: number;
  aspectRatio: AspectRatioPreset;
  guide: CompositionGuideType;
  flipSpiralH: boolean;
  flipSpiralV: boolean;
  zoom: number;
  panX: number;
  panY: number;
  challengeTargetPoint?: NormalizedPoint;
  challengePassed?: boolean;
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
  onPanDelta,
  onZoomDelta,
  onDropImageFile,
}: FramingViewportProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isFileHover, setIsFileHover] = useState(false);

  const viewportAspect = getAspectRatioNumeric(aspectRatio);
  const bounds = calculateFramingBounds(zoom, sourceAspect, viewportAspect);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const frame = frameRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !frame) {
      return;
    }

    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const dx = (event.clientX - drag.lastX) / rect.width;
    const dy = (event.clientY - drag.lastY) / rect.height;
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

  return (
    <div className="overflow-hidden rounded-[2rem] bg-darkroom text-slate-100 ring-1 ring-black/15 shadow-lg">
      {/* Neutral darkroom matte surrounding the active aspect-ratio viewfinder */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsFileHover(true);
        }}
        onDragLeave={() => setIsFileHover(false)}
        onDrop={handleDrop}
        className={`relative flex min-h-[18rem] items-center justify-center bg-darkroom-elevated p-4 sm:min-h-[26rem] sm:p-6 ${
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
            isTallAspect ? 'h-[26rem] max-w-full' : 'w-full max-w-full'
          } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          {/* Math-synchronized pan/zoom source layer */}
          <div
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
          <span>Aspect {aspectRatio}</span>
          <span>Zoom {zoom.toFixed(2)}×</span>
        </div>
      </div>
    </div>
  );
}
