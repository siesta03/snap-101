import {
  CheckCircle2,
  FlipHorizontal2,
  FlipVertical2,
  Grid3x3,
  ImagePlus,
  Minus,
  Plus,
  Ratio,
  RotateCcw,
  ShieldCheck,
  Target,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { SurfaceCard } from '../../components/ui';
import {
  FRAMING_SCENES,
  getFramingScene,
  type FramingSceneDefinition,
  type FramingSceneId,
} from '../../data';
import {
  clamp,
  clampPanOffsets,
  FRAMING_MAX_ZOOM,
  FRAMING_MIN_ZOOM,
  scoreCompositionChallenge,
} from '../../engine';
import type {
  AspectRatioPreset,
  CompositionGuideType,
} from '../../types/photography';
import { AiFramingCard } from './AiFramingCard';
import {
  analyzeImageForFraming,
  rasterizeSourceToCanvas,
  recomputeAiFramingForViewport,
  resolveViewportAspect,
  type DetectedSubject,
  type FramingAspectOption,
} from './aiFraming';
import { FramingViewport } from './FramingViewport';

const ASPECT_RATIOS: readonly AspectRatioPreset[] = [
  '3:2',
  '4:5',
  '16:9',
  '1:1',
  '9:16',
];

interface GuideOption {
  id: CompositionGuideType;
  label: string;
}

const GUIDE_OPTIONS: readonly GuideOption[] = [
  { id: 'rule-of-thirds', label: 'Rule of Thirds' },
  { id: 'fibonacci-spiral', label: 'Golden Spiral' },
  { id: 'diagonal-triangles', label: 'Diagonal Leading Lines' },
  { id: 'center-symmetry', label: 'Center Symmetry' },
  { id: 'portrait-headroom', label: 'Portrait Headroom' },
  { id: 'none', label: 'None' },
];

interface LocalUploadedPhoto {
  url: string;
  name: string;
  aspect: number;
}

interface CropSnapshot {
  zoom: number;
  panX: number;
  panY: number;
  aspectRatio: FramingAspectOption;
}

type SliderStyleVars = CSSProperties & {
  '--attr-min': number;
  '--attr-max': number;
  '--control-value': number;
};

function buildSceneFallbackHint(scene: FramingSceneDefinition): DetectedSubject {
  const { challenge } = scene;
  const isPortrait =
    challenge.mode === 'portrait-power-point' ||
    challenge.subjectHeadTopY !== undefined;

  return {
    type: isPortrait ? 'portrait' : 'saliency',
    label: isPortrait ? 'Portrait Subject' : 'Scene Focal Point',
    confidence: 0.84,
    box: isPortrait
      ? {
          x: clamp(challenge.subjectFocalPoint.x - 0.08, 0.04, 0.8),
          y: clamp((challenge.subjectHeadTopY ?? 0.32) + 0.03, 0.04, 0.72),
          width: 0.16,
          height: 0.22,
        }
      : {
          x: clamp(challenge.subjectFocalPoint.x - 0.16, 0.05, 0.65),
          y: clamp(challenge.subjectFocalPoint.y - 0.16, 0.05, 0.65),
          width: 0.32,
          height: 0.32,
        },
    focalPoint: challenge.subjectFocalPoint,
    headTopY: challenge.subjectHeadTopY,
    gazeDirection: challenge.gazeDirection ?? 'center',
    engine: 'canvas-saliency',
  };
}

export function FramingView() {
  const initialScene = FRAMING_SCENES[0];
  const [sceneId, setSceneId] = useState<FramingSceneId>(initialScene.id);
  const [guide, setGuide] = useState<CompositionGuideType>(
    initialScene.challenge.recommendedGuide,
  );
  const [aspectRatio, setAspectRatio] = useState<FramingAspectOption>(
    initialScene.initialAspectRatio,
  );
  const [zoom, setZoom] = useState<number>(initialScene.initialZoom);
  const [panX, setPanX] = useState<number>(initialScene.initialPanX);
  const [panY, setPanY] = useState<number>(initialScene.initialPanY);
  const [flipSpiralH, setFlipSpiralH] = useState(false);
  const [flipSpiralV, setFlipSpiralV] = useState(false);
  const [uploadedPhoto, setUploadedPhoto] = useState<LocalUploadedPhoto | null>(
    null,
  );

  // Client-side AI Best Framing state
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiStageLabel, setAiStageLabel] = useState('');
  const [aiSubject, setAiSubject] = useState<DetectedSubject | null>(null);
  const [aiEngineNote, setAiEngineNote] = useState('');
  const [showAiOverlay, setShowAiOverlay] = useState(true);
  const [beforeCrop, setBeforeCrop] = useState<CropSnapshot | null>(null);
  const [isComparingBefore, setIsComparingBefore] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedUrlRef = useRef<string | null>(null);
  const sourceContainerRef = useRef<HTMLDivElement | null>(null);
  const animRafRef = useRef<number | null>(null);
  const analysisRunIdRef = useRef(0);
  const zoomSliderId = useId();
  const scoreProgressId = useId();

  const cancelCropAnimation = () => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  };

  // Revoke any active object URL & cancel pending animations on unmount
  useEffect(() => {
    return () => {
      if (uploadedUrlRef.current) {
        URL.revokeObjectURL(uploadedUrlRef.current);
      }
      if (animRafRef.current !== null) {
        window.cancelAnimationFrame(animRafRef.current);
      }
    };
  }, []);

  const clearAiAnalysis = () => {
    analysisRunIdRef.current += 1;
    cancelCropAnimation();
    setIsAnalyzingAi(false);
    setAiStageLabel('');
    setAiSubject(null);
    setAiEngineNote('');
    setBeforeCrop(null);
    setIsComparingBefore(false);
  };

  const activeScene = getFramingScene(sceneId);
  const sourceAspect = uploadedPhoto?.aspect ?? activeScene.sourceAspect;

  const displayAspectRatio =
    isComparingBefore && beforeCrop ? beforeCrop.aspectRatio : aspectRatio;
  const displayZoom = isComparingBefore && beforeCrop ? beforeCrop.zoom : zoom;
  const displayPanX = isComparingBefore && beforeCrop ? beforeCrop.panX : panX;
  const displayPanY = isComparingBefore && beforeCrop ? beforeCrop.panY : panY;

  const viewportAspect = resolveViewportAspect(
    displayAspectRatio,
    sourceAspect,
  );
  const activeViewportAspect = resolveViewportAspect(aspectRatio, sourceAspect);

  const clamped = clampPanOffsets(
    displayPanX,
    displayPanY,
    displayZoom,
    sourceAspect,
    viewportAspect,
  );
  const activeClamped = clampPanOffsets(
    panX,
    panY,
    zoom,
    sourceAspect,
    activeViewportAspect,
  );

  // Derive live AI framing analysis synchronously so aspect ratio or pan/zoom updates re-score at 0 latency
  const aiAnalysis = aiSubject
    ? recomputeAiFramingForViewport(
        aiSubject,
        {
          zoom,
          panX: activeClamped.panX,
          panY: activeClamped.panY,
          sourceAspect,
          viewportAspect: activeViewportAspect,
        },
        aiEngineNote,
      )
    : null;

  const challengeScore = uploadedPhoto
    ? null
    : scoreCompositionChallenge(activeScene.challenge, {
        zoom: displayZoom,
        panX: clamped.panX,
        panY: clamped.panY,
        sourceAspect,
        viewportAspect,
      });

  const handleSelectScene = (nextSceneId: FramingSceneId) => {
    const nextScene = getFramingScene(nextSceneId);
    if (uploadedUrlRef.current) {
      URL.revokeObjectURL(uploadedUrlRef.current);
      uploadedUrlRef.current = null;
    }
    clearAiAnalysis();
    setUploadedPhoto(null);
    setSceneId(nextScene.id);
    setGuide(nextScene.challenge.recommendedGuide);
    setAspectRatio(nextScene.initialAspectRatio);
    setZoom(nextScene.initialZoom);
    setPanX(nextScene.initialPanX);
    setPanY(nextScene.initialPanY);
    setFlipSpiralH(false);
    setFlipSpiralV(false);
  };

  const handleLocalFile = (file: File) => {
    if (uploadedUrlRef.current) {
      URL.revokeObjectURL(uploadedUrlRef.current);
    }
    clearAiAnalysis();
    const objectUrl = URL.createObjectURL(file);
    uploadedUrlRef.current = objectUrl;
    setUploadedPhoto({ url: objectUrl, name: file.name, aspect: 1.5 });
    setZoom(1.1);
    setPanX(0);
    setPanY(0);

    // Measure natural dimensions locally so pan clamping matches the photo's real aspect ratio
    const probe = new Image();
    probe.onload = () => {
      if (
        uploadedUrlRef.current === objectUrl &&
        probe.naturalWidth > 0 &&
        probe.naturalHeight > 0
      ) {
        const naturalAspect = probe.naturalWidth / probe.naturalHeight;
        setUploadedPhoto((prev) =>
          prev && prev.url === objectUrl
            ? { ...prev, aspect: naturalAspect }
            : prev,
        );
      }
    };
    probe.src = objectUrl;
  };

  const handleClearUpload = () => {
    if (uploadedUrlRef.current) {
      URL.revokeObjectURL(uploadedUrlRef.current);
      uploadedUrlRef.current = null;
    }
    clearAiAnalysis();
    setUploadedPhoto(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setAspectRatio(activeScene.initialAspectRatio);
    setZoom(activeScene.initialZoom);
    setPanX(activeScene.initialPanX);
    setPanY(activeScene.initialPanY);
  };

  const handlePanDelta = (dx: number, dy: number) => {
    cancelCropAnimation();
    setIsComparingBefore(false);
    const next = clampPanOffsets(
      activeClamped.panX + dx,
      activeClamped.panY + dy,
      zoom,
      sourceAspect,
      activeViewportAspect,
    );
    setPanX(next.panX);
    setPanY(next.panY);
  };

  const handleSetZoom = (nextZoomValue: number) => {
    cancelCropAnimation();
    setIsComparingBefore(false);
    const safeZoom = clamp(nextZoomValue, FRAMING_MIN_ZOOM, FRAMING_MAX_ZOOM);
    const next = clampPanOffsets(
      activeClamped.panX,
      activeClamped.panY,
      safeZoom,
      sourceAspect,
      activeViewportAspect,
    );
    setZoom(safeZoom);
    setPanX(next.panX);
    setPanY(next.panY);
  };

  const handleSelectAspectRatio = (nextRatio: FramingAspectOption) => {
    cancelCropAnimation();
    setIsComparingBefore(false);
    setAspectRatio(nextRatio);
  };

  const handleResetCrop = () => {
    cancelCropAnimation();
    setIsComparingBefore(false);
    setBeforeCrop(null);
    if (uploadedPhoto) {
      setZoom(1.1);
      setPanX(0);
      setPanY(0);
    } else {
      setZoom(activeScene.initialZoom);
      setPanX(activeScene.initialPanX);
      setPanY(activeScene.initialPanY);
    }
  };

  const handleAnalyzeBestFraming = async () => {
    const runId = analysisRunIdRef.current + 1;
    analysisRunIdRef.current = runId;
    setIsAnalyzingAi(true);
    setAiStageLabel('Preparing local image pixels...');

    try {
      const container = sourceContainerRef.current;
      const sourceElement =
        container?.querySelector('img') ?? container?.querySelector('svg') ?? null;

      const canvas = await rasterizeSourceToCanvas(sourceElement);
      if (analysisRunIdRef.current !== runId) {
        return;
      }

      const result = await analyzeImageForFraming(
        canvas,
        {
          zoom,
          panX: activeClamped.panX,
          panY: activeClamped.panY,
          sourceAspect,
          viewportAspect: activeViewportAspect,
        },
        {
          fallbackSubjectHint: uploadedPhoto
            ? undefined
            : buildSceneFallbackHint(activeScene),
          onStageChange: (label) => {
            if (analysisRunIdRef.current === runId) {
              setAiStageLabel(label);
            }
          },
        },
      );

      if (analysisRunIdRef.current !== runId) {
        return;
      }

      setAiSubject(result.subject);
      setAiEngineNote(result.engineNote);
      setShowAiOverlay(true);
    } finally {
      if (analysisRunIdRef.current === runId) {
        setIsAnalyzingAi(false);
        setAiStageLabel('');
      }
    }
  };

  const handleApplyAiFraming = () => {
    if (!aiAnalysis) {
      return;
    }

    cancelCropAnimation();
    setIsComparingBefore(false);

    // Preserve user's pre-apply framing for Hold: Before / After
    setBeforeCrop({
      zoom,
      panX: activeClamped.panX,
      panY: activeClamped.panY,
      aspectRatio,
    });

    const targetZoom = aiAnalysis.suggestedCrop.zoom;
    const targetPanX = aiAnalysis.suggestedCrop.panX;
    const targetPanY = aiAnalysis.suggestedCrop.panY;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof window.requestAnimationFrame !== 'function') {
      setZoom(targetZoom);
      setPanX(targetPanX);
      setPanY(targetPanY);
      return;
    }

    const startZoom = zoom;
    const startPanX = activeClamped.panX;
    const startPanY = activeClamped.panY;
    const durationMs = 320;
    let startTime: number | null = null;

    const step = (now: number) => {
      if (startTime === null) {
        startTime = now;
      }
      const t = clamp((now - startTime) / durationMs, 0, 1);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setZoom(startZoom + (targetZoom - startZoom) * eased);
      setPanX(startPanX + (targetPanX - startPanX) * eased);
      setPanY(startPanY + (targetPanY - startPanY) * eased);

      if (t < 1) {
        animRafRef.current = window.requestAnimationFrame(step);
      } else {
        animRafRef.current = null;
      }
    };

    animRafRef.current = window.requestAnimationFrame(step);
  };

  const zoomSliderStyle: SliderStyleVars = {
    '--attr-min': FRAMING_MIN_ZOOM,
    '--attr-max': FRAMING_MAX_ZOOM,
    '--control-value': displayZoom,
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Module 2 · Composition Sandbox
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Framing &amp; Composition
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Pan and zoom inside a neutral darkroom viewfinder, toggle classic
          composition guides, test your own photos locally, or run client-side
          AI framing analysis.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.42fr)_minmax(20rem,1fr)] lg:items-start lg:gap-6">
        {/* Left: Sticky Darkroom Framing Viewfinder + Live Challenge Score Card */}
        <div className="sticky-stage-scroll contents lg:sticky lg:top-[5.25rem] lg:-mx-1 lg:block lg:max-h-[calc(100dvh-6.25rem)] lg:space-y-4 lg:overflow-y-auto lg:px-1 lg:pb-2">
          <div className="sticky top-2 z-20 -mx-4 bg-canvas/95 px-4 py-1.5 backdrop-blur-sm md:top-[5.25rem] lg:static lg:z-auto lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <FramingViewport
              sceneId={sceneId}
              uploadedPhotoUrl={uploadedPhoto?.url ?? null}
              uploadedPhotoName={uploadedPhoto?.name ?? null}
              sourceAspect={sourceAspect}
              aspectRatio={displayAspectRatio}
              guide={guide}
              flipSpiralH={flipSpiralH}
              flipSpiralV={flipSpiralV}
              zoom={displayZoom}
              panX={clamped.panX}
              panY={clamped.panY}
              challengeTargetPoint={
                uploadedPhoto ? undefined : activeScene.challenge.targetPoint
              }
              challengePassed={challengeScore?.passed ?? false}
              aiAnalysis={aiAnalysis}
              showAiOverlay={showAiOverlay}
              isComparingBefore={isComparingBefore}
              sourceContainerRef={sourceContainerRef}
              onPanDelta={handlePanDelta}
              onZoomDelta={(delta) => handleSetZoom(zoom + delta)}
              onDropImageFile={handleLocalFile}
            />
          </div>

          {/* Live Composition Challenge Scoring Card */}
          {challengeScore ? (
            <SurfaceCard
              className={`p-5 ${
                challengeScore.passed ? 'ring-1 ring-emerald-400/50' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-300">
                    <Target aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Live Challenge · {activeScene.challenge.title}</span>
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {activeScene.challenge.instruction}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <label htmlFor={scoreProgressId} className="visually-hidden">
                    Composition challenge score
                  </label>
                  <p
                    role="status"
                    aria-live="polite"
                    className={`font-mono text-lg font-bold ${
                      challengeScore.passed
                        ? 'text-emerald-400'
                        : 'text-sky-300'
                    }`}
                  >
                    {challengeScore.totalScore} / 100
                  </p>
                  <p className="text-[11px] font-semibold text-ink-muted">
                    {challengeScore.passed ? 'Passed' : 'Target: 80+'}
                  </p>
                </div>
              </div>

              <progress
                id={scoreProgressId}
                value={challengeScore.totalScore}
                max={100}
                className="snap-progress mt-3"
              />

              <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {challengeScore.breakdown.map((item) => (
                  <li
                    key={item.label}
                    className="rounded-2xl bg-panel px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {item.label}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          item.status === 'good'
                            ? 'text-emerald-400'
                            : item.status === 'close'
                              ? 'text-sky-300'
                              : 'text-amber-400'
                        }`}
                      >
                        {item.points}/{item.maxPoints}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                      {item.hint}
                    </p>
                  </li>
                ))}
              </ul>
            </SurfaceCard>
          ) : (
            <SurfaceCard
              variant="panel"
              className="flex items-center justify-between gap-3 p-4"
            >
              <div className="flex items-center gap-2.5 text-xs text-ink-muted">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-4.5 w-4.5 shrink-0 text-emerald-400"
                />
                <span>
                  Previewing local file{' '}
                  <strong className="font-semibold text-ink">
                    {uploadedPhoto?.name}
                  </strong>{' '}
                  directly in your browser — never uploaded to any server.
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearUpload}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-semibold text-ink-muted ring-1 ring-slate-700 hover:bg-slate-800 hover:text-ink"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </SurfaceCard>
          )}
        </div>

        {/* Right: Soft UI Controls Panel */}
        <SurfaceCard className="space-y-5 p-5 sm:p-6">
          {/* Header + Reset Crop */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
            <h2 className="text-base font-semibold text-ink">
              Framing Controls
            </h2>
            <button
              type="button"
              onClick={handleResetCrop}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-700 bg-panel px-3.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-slate-800 hover:text-ink"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Reset Crop</span>
            </button>
          </div>

          {/* Client-Side AI Framing Assistant */}
          <AiFramingCard
            aspectRatio={aspectRatio}
            onSelectAspectRatio={handleSelectAspectRatio}
            isAnalyzing={isAnalyzingAi}
            stageLabel={aiStageLabel}
            analysis={aiAnalysis}
            showAiOverlay={showAiOverlay}
            onToggleAiOverlay={() => setShowAiOverlay((prev) => !prev)}
            onAnalyze={() => {
              void handleAnalyzeBestFraming();
            }}
            onApplyAiFraming={handleApplyAiFraming}
            canCompareBeforeAfter={beforeCrop !== null}
            isComparingBefore={isComparingBefore}
            onStartCompareBefore={() => {
              if (beforeCrop) {
                setIsComparingBefore(true);
              }
            }}
            onEndCompareBefore={() => setIsComparingBefore(false)}
          />

          {/* Client-Side Local Photo Upload */}
          <div className="rounded-2xl border border-dashed border-slate-600 bg-panel/70 p-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload local photo for framing practice"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  handleLocalFile(file);
                }
              }}
              className="sr-only"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Test Your Own Photo
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  100% local via browser preview — never uploaded.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold text-sky-300 shadow-xs ring-1 ring-sky-400/35 transition-colors hover:bg-sky-500/15"
              >
                <ImagePlus aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Upload Photo</span>
              </button>
            </div>
          </div>

          {/* 3 Interactive Composition Challenges / Sample Scenes */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Target aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Composition Challenges</span>
            </p>
            <div className="space-y-2">
              {FRAMING_SCENES.map((scene) => {
                const isSelected = !uploadedPhoto && scene.id === sceneId;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectScene(scene.id)}
                    className={`w-full rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-accent bg-sky-500/15 ring-1 ring-accent/35'
                        : 'border-slate-700/75 bg-panel/80 hover:bg-slate-800/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {scene.challenge.title}
                      </span>
                      {isSelected && challengeScore?.passed ? (
                        <CheckCircle2
                          aria-hidden="true"
                          className="h-4 w-4 text-emerald-400"
                        />
                      ) : null}
                    </div>
                    <span className="mt-0.5 block text-[11px] text-ink-muted">
                      {scene.name} · {scene.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggleable Composition Overlays */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Grid3x3 aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Composition Overlay</span>
            </p>
            <div
              role="group"
              aria-label="Composition guide overlays"
              className="flex flex-wrap gap-1.5"
            >
              {GUIDE_OPTIONS.map((option) => {
                const active = guide === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGuide(option.id)}
                    className={`min-h-8 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-accent text-white shadow-xs'
                        : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {guide === 'fibonacci-spiral' ? (
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={flipSpiralH}
                  onClick={() => setFlipSpiralH((prev) => !prev)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    flipSpiralH
                      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/35'
                      : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  <FlipHorizontal2 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Flip Horizontal</span>
                </button>
                <button
                  type="button"
                  aria-pressed={flipSpiralV}
                  onClick={() => setFlipSpiralV((prev) => !prev)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    flipSpiralV
                      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/35'
                      : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                  }`}
                >
                  <FlipVertical2 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Flip Vertical</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* Aspect Ratio Switcher */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Ratio aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Aspect Ratio</span>
            </p>
            <div
              role="group"
              aria-label="Aspect ratio presets"
              className="flex flex-wrap gap-1.5"
            >
              {ASPECT_RATIOS.map((ratio) => {
                const active = aspectRatio === ratio;
                return (
                  <button
                    key={ratio}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectAspectRatio(ratio)}
                    className={`min-h-8 flex-1 rounded-full px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                      active
                        ? 'bg-accent text-white shadow-xs'
                        : 'bg-panel text-ink-muted ring-1 ring-slate-700/75 hover:bg-slate-800 hover:text-ink'
                    }`}
                  >
                    {ratio}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zoom Slider */}
          <div className="rounded-2xl bg-panel/85 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={zoomSliderId}
                className="inline-flex items-center gap-2 text-xs font-semibold text-ink"
              >
                <ZoomIn aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                <span>Crop Zoom</span>
              </label>
              <span className="rounded-full bg-card px-2.5 py-0.5 font-mono text-xs font-semibold text-ink ring-1 ring-slate-700/80">
                {displayZoom.toFixed(2)}×
              </span>
            </div>

            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                aria-label="Zoom out"
                disabled={displayZoom <= FRAMING_MIN_ZOOM}
                onClick={() => handleSetZoom(zoom - 0.15)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted ring-1 ring-slate-700/90 hover:bg-slate-800 hover:text-ink disabled:opacity-40"
              >
                <Minus aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
              <input
                id={zoomSliderId}
                type="range"
                min={FRAMING_MIN_ZOOM}
                max={FRAMING_MAX_ZOOM}
                step={0.05}
                value={displayZoom}
                aria-valuetext={`Zoom ${displayZoom.toFixed(2)}x`}
                style={zoomSliderStyle}
                onChange={(event) => handleSetZoom(Number(event.target.value))}
                className="snap-slider"
              />
              <button
                type="button"
                aria-label="Zoom in"
                disabled={displayZoom >= FRAMING_MAX_ZOOM}
                onClick={() => handleSetZoom(zoom + 0.15)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted ring-1 ring-slate-700/90 hover:bg-slate-800 hover:text-ink disabled:opacity-40"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
