import { getSimulatorScene, type SimulatorSceneId } from '../../data';
import {
  calculateAllPlaneBlurs,
  calculateCameraShake,
  calculateEquivalentFocalLength,
  calculateEvOffsetFromAmbient,
  calculateExposureBrightness,
  calculateIsoNoise,
  calculateLensCompression,
  calculateMotionBlur,
  calculateStarTrails,
  calculateWhiteBalanceTint,
  clamp,
} from '../../engine';
import type {
  CameraSettings,
  FocusPlane,
  StabilizationMode,
} from '../../types/photography';

export interface RenderSnapshot {
  sceneId: SimulatorSceneId;
  settings: CameraSettings;
  ambientEv: number;
  ambientKelvin: number;
  subjectMotionSpeed: number;
  stabilization: StabilizationMode;
  focusPlane: FocusPlane;
}

interface BokehPoint {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
}

interface StarSpec {
  x: number;
  y: number;
  radius: number;
  color: string;
  brightness: number;
  phase: number;
}

interface BuildingSpec {
  x: number;
  width: number;
  height: number;
  shade: string;
  windowSeed: number;
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateBokehPoints(
  seed: number,
  count: number,
  palette: readonly string[],
  yMin: number,
  yMax: number,
): BokehPoint[] {
  const rand = createSeededRandom(seed);
  const points: BokehPoint[] = [];

  for (let i = 0; i < count; i += 1) {
    points.push({
      x: -0.2 + rand() * 1.4,
      y: yMin + rand() * (yMax - yMin),
      radius: 3 + rand() * 11,
      color: palette[Math.floor(rand() * palette.length)],
      alpha: 0.35 + rand() * 0.5,
    });
  }

  return points;
}

function generateSkyline(
  seed: number,
  count: number,
  shades: readonly string[],
): BuildingSpec[] {
  const rand = createSeededRandom(seed);
  const buildings: BuildingSpec[] = [];
  let cursor = -0.25;

  for (let i = 0; i < count; i += 1) {
    const width = 0.045 + rand() * 0.075;
    const height = 0.14 + rand() * 0.34;
    buildings.push({
      x: cursor,
      width,
      height,
      shade: shades[Math.floor(rand() * shades.length)],
      windowSeed: Math.floor(rand() * 10000),
    });
    cursor += width * (0.82 + rand() * 0.25);
  }

  return buildings;
}

function generateStarField(seed: number, count: number): StarSpec[] {
  const rand = createSeededRandom(seed);
  const colors = ['#FFFFFF', '#E0F2FE', '#FEF3C7', '#BAE6FD', '#FFFBEB'];
  const stars: StarSpec[] = [];

  for (let i = 0; i < count; i += 1) {
    // Cluster ~40% of stars slightly closer to the diagonal Milky Way arc
    const inBand = i < count * 0.42;
    const x = -0.15 + rand() * 1.3;
    const bandCenterY = 0.56 - x * 0.44;
    const y = inBand
      ? clamp(bandCenterY + (rand() - 0.5) * 0.24, -0.05, 0.7)
      : -0.05 + rand() * 0.72;

    stars.push({
      x,
      y,
      radius: inBand ? 0.8 + rand() * 1.7 : 0.9 + rand() * 2.1,
      color: colors[Math.floor(rand() * colors.length)],
      brightness: 0.45 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
    });
  }

  return stars;
}

const GOLDEN_BOKEH = generateBokehPoints(
  101,
  38,
  ['#FEF3C7', '#FDE68A', '#FDBA74', '#FFFBEB'],
  0.12,
  0.62,
);

const NIGHT_BOKEH = generateBokehPoints(
  202,
  54,
  ['#FDE68A', '#F59E0B', '#BAE6FD', '#FEF3C7', '#FB7185', '#E2E8F0'],
  0.14,
  0.66,
);

const GOLDEN_BUILDINGS = generateSkyline(303, 24, [
  '#4B5563',
  '#57534E',
  '#64748B',
  '#475569',
]);

const NIGHT_BUILDINGS = generateSkyline(404, 26, [
  '#0F172A',
  '#111827',
  '#1E293B',
  '#172033',
]);

const ASTRO_STARS = generateStarField(707, 190);

function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function buildMonochromeNoiseTile(size = 128): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return canvas;
  }

  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;
  const rand = createSeededRandom(9001);

  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(rand() * 256);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export class ViewfinderRenderer {
  private bgCanvas: HTMLCanvasElement;
  private bgSmallCanvas: HTMLCanvasElement;
  private movingRawCanvas: HTMLCanvasElement;
  private movingBlurCanvas: HTMLCanvasElement;
  private subjectCanvas: HTMLCanvasElement;
  private fgCanvas: HTMLCanvasElement;
  private sceneCanvas: HTMLCanvasElement;
  private noiseTile: HTMLCanvasElement;
  private bgUsesHalfRes = false;

  private bgCacheKey = '';
  private subjectCacheKey = '';
  private fgCacheKey = '';
  private width = 1;
  private height = 1;
  private halfWidth = 1;
  private halfHeight = 1;
  private cachedNoisePatternCtx: CanvasRenderingContext2D | null = null;
  private cachedNoisePattern: CanvasPattern | null = null;

  constructor() {
    this.bgCanvas = createOffscreenCanvas(1, 1);
    this.bgSmallCanvas = createOffscreenCanvas(1, 1);
    this.movingRawCanvas = createOffscreenCanvas(1, 1);
    this.movingBlurCanvas = createOffscreenCanvas(1, 1);
    this.subjectCanvas = createOffscreenCanvas(1, 1);
    this.fgCanvas = createOffscreenCanvas(1, 1);
    this.sceneCanvas = createOffscreenCanvas(1, 1);
    this.noiseTile = buildMonochromeNoiseTile(128);
  }

  resize(width: number, height: number): void {
    const safeW = Math.max(1, Math.round(width));
    const safeH = Math.max(1, Math.round(height));
    if (safeW === this.width && safeH === this.height) {
      return;
    }

    this.width = safeW;
    this.height = safeH;
    this.halfWidth = Math.max(1, Math.round(safeW * 0.5));
    this.halfHeight = Math.max(1, Math.round(safeH * 0.5));
    this.bgCanvas.width = safeW;
    this.bgCanvas.height = safeH;
    this.bgSmallCanvas.width = this.halfWidth;
    this.bgSmallCanvas.height = this.halfHeight;
    this.movingRawCanvas.width = this.halfWidth;
    this.movingRawCanvas.height = this.halfHeight;
    this.movingBlurCanvas.width = this.halfWidth;
    this.movingBlurCanvas.height = this.halfHeight;
    this.subjectCanvas.width = safeW;
    this.subjectCanvas.height = safeH;
    this.fgCanvas.width = safeW;
    this.fgCanvas.height = safeH;
    this.sceneCanvas.width = safeW;
    this.sceneCanvas.height = safeH;
    this.bgCacheKey = '';
    this.subjectCacheKey = '';
    this.fgCacheKey = '';
  }

  dispose(): void {
    this.bgCanvas.width = 0;
    this.bgCanvas.height = 0;
    this.bgSmallCanvas.width = 0;
    this.bgSmallCanvas.height = 0;
    this.movingRawCanvas.width = 0;
    this.movingRawCanvas.height = 0;
    this.movingBlurCanvas.width = 0;
    this.movingBlurCanvas.height = 0;
    this.subjectCanvas.width = 0;
    this.subjectCanvas.height = 0;
    this.fgCanvas.width = 0;
    this.fgCanvas.height = 0;
    this.sceneCanvas.width = 0;
    this.sceneCanvas.height = 0;
    this.noiseTile.width = 0;
    this.noiseTile.height = 0;
    this.cachedNoisePatternCtx = null;
    this.cachedNoisePattern = null;
  }

  renderFrame(
    targetCtx: CanvasRenderingContext2D,
    snapshot: RenderSnapshot,
    elapsedSeconds: number,
    reducedMotion: boolean,
  ): void {
    const w = this.width;
    const h = this.height;
    if (w <= 1 || h <= 1) {
      return;
    }

    const {
      sceneId,
      settings,
      ambientEv,
      ambientKelvin,
      subjectMotionSpeed,
      stabilization,
      focusPlane,
    } = snapshot;

    const sceneConfig = getSimulatorScene(sceneId);
    const planeBlurs = calculateAllPlaneBlurs(
      focusPlane,
      settings.aperture,
      settings.focalLengthMm,
      settings.sensorFormat,
    );
    const compression = calculateLensCompression(
      settings.focalLengthMm,
      settings.sensorFormat,
    );
    const equivalentFocalMm = calculateEquivalentFocalLength(
      settings.focalLengthMm,
      settings.sensorFormat,
    );
    const motion = calculateMotionBlur(
      settings.shutterSeconds,
      subjectMotionSpeed,
      equivalentFocalMm,
      stabilization,
    );
    const shake = calculateCameraShake(
      settings.shutterSeconds,
      settings.focalLengthMm,
      settings.sensorFormat,
      stabilization,
    );
    const starTrails = calculateStarTrails(
      settings.shutterSeconds,
      settings.focalLengthMm,
      settings.sensorFormat,
      sceneConfig.isNightSky,
    );
    const evOffset = calculateEvOffsetFromAmbient(settings, ambientEv);
    const exposureBrightness = calculateExposureBrightness(evOffset);
    const wbTint = calculateWhiteBalanceTint(
      settings.whiteBalanceK,
      ambientKelvin,
    );
    const isoNoise = calculateIsoNoise(settings.iso);
    const scaleFactor = w / 900;

    // 1. Rebuild cached Background Plane (blur + focal compression + star trail length)
    const nextBgKey = `${sceneId}|${w}x${h}|${planeBlurs.backgroundBlurPx.toFixed(2)}|${compression.backgroundScale.toFixed(3)}|${starTrails.starTrailLength.toFixed(1)}`;
    if (nextBgKey !== this.bgCacheKey) {
      this.renderBackgroundPlane(
        sceneId,
        planeBlurs.backgroundBlurPx,
        compression.backgroundScale,
        starTrails.starTrailLength,
      );
      this.bgCacheKey = nextBgKey;
    }

    // 2. Rebuild cached Midground Subject Plane (blurred proportionally when focus is elsewhere)
    const nextSubjectKey = `${sceneId}|${w}x${h}|${planeBlurs.subjectBlurPx.toFixed(2)}`;
    if (nextSubjectKey !== this.subjectCacheKey) {
      this.renderSubjectPlane(sceneId, planeBlurs.subjectBlurPx);
      this.subjectCacheKey = nextSubjectKey;
    }

    // 3. Rebuild cached Foreground Plane (scaled by foregroundScale + foregroundBlurPx)
    const nextFgKey = `${sceneId}|${w}x${h}|${planeBlurs.foregroundBlurPx.toFixed(2)}|${compression.foregroundScale.toFixed(3)}`;
    if (nextFgKey !== this.fgCacheKey) {
      this.renderForegroundPlane(
        sceneId,
        planeBlurs.foregroundBlurPx,
        compression.foregroundScale,
      );
      this.fgCacheKey = nextFgKey;
    }

    // 4. Composite all depth planes + dynamic moving element onto sceneCanvas
    const sceneCtx = this.sceneCanvas.getContext('2d');
    if (!sceneCtx) {
      return;
    }

    sceneCtx.save();
    sceneCtx.clearRect(0, 0, w, h);

    // Plane 1: Distant Background (half-res cached when heavily blurred for 4x faster slider scrubbing)
    if (this.bgUsesHalfRes) {
      sceneCtx.drawImage(this.bgSmallCanvas, 0, 0, w, h);
    } else {
      sceneCtx.drawImage(this.bgCanvas, 0, 0);
    }

    // Subtle live twinkling highlights on Night Sky stars when pinpoint (zero star trail)
    if (
      sceneId === 'night-sky-astro' &&
      !reducedMotion &&
      starTrails.starTrailLength === 0 &&
      planeBlurs.backgroundBlurPx < 2
    ) {
      this.renderAstroTwinkleOverlay(
        sceneCtx,
        w,
        h,
        compression.backgroundScale,
        elapsedSeconds,
      );
    }

    // Plane 1.5: Middle-distance street lane (passing cyclist / city car / boardwalk runner)
    // Drawn unfiltered to a compact half-res sprite buffer and blurred ONCE when defocused
    // (avoids per-stroke full-canvas Gaussian blur overhead across motion-trail ghosts).
    const animationTime = reducedMotion ? 2.4 : elapsedSeconds;
    if (sceneId !== 'night-sky-astro') {
      const horizonY = h * 0.62;
      const movingBlur = planeBlurs.midgroundBlurPx * scaleFactor;

      if (movingBlur > 0.35) {
        const rawCtx = this.movingRawCanvas.getContext('2d');
        const blurCtx = this.movingBlurCanvas.getContext('2d');
        if (rawCtx && blurCtx) {
          const hw = this.halfWidth;
          const hh = this.halfHeight;
          rawCtx.save();
          rawCtx.clearRect(0, 0, hw, hh);
          rawCtx.scale(hw / w, hh / h);
          rawCtx.translate(w * 0.48, horizonY);
          rawCtx.scale(compression.midgroundScale, compression.midgroundScale);
          rawCtx.translate(-w * 0.48, -horizonY);
          this.renderMovingPlane(
            rawCtx,
            sceneId,
            animationTime,
            motion.streakPx,
            motion.trailFactor,
          );
          rawCtx.restore();

          blurCtx.save();
          blurCtx.clearRect(0, 0, hw, hh);
          blurCtx.filter = `blur(${(movingBlur * 0.5).toFixed(2)}px)`;
          blurCtx.drawImage(this.movingRawCanvas, 0, 0);
          blurCtx.restore();

          sceneCtx.drawImage(this.movingBlurCanvas, 0, 0, w, h);
        }
      } else {
        sceneCtx.save();
        sceneCtx.translate(w * 0.48, horizonY);
        sceneCtx.scale(compression.midgroundScale, compression.midgroundScale);
        sceneCtx.translate(-w * 0.48, -horizonY);
        this.renderMovingPlane(
          sceneCtx,
          sceneId,
          animationTime,
          motion.streakPx,
          motion.trailFactor,
        );
        sceneCtx.restore();
      }
    }

    // Plane 2: Midground Subject (Portrait / Alpine Ridge / Sunlit Subject)
    sceneCtx.drawImage(this.subjectCanvas, 0, 0);

    // Plane 3: Near Foreground (Foliage / Railing / Pine & Tent / Palm Frond)
    sceneCtx.drawImage(this.fgCanvas, 0, 0);
    sceneCtx.restore();

    // 5. Post-Pass onto visible canvas: Exposure + Handheld Shake Smear + WB Tint + ISO Grain
    targetCtx.save();
    targetCtx.clearRect(0, 0, w, h);
    targetCtx.fillStyle = '#090B0E';
    targetCtx.fillRect(0, 0, w, h);

    const { r, g, b } = wbTint.rgb;
    const peak = Math.max(r, g, b, 0.001);
    const totalBrightness = clamp(exposureBrightness * peak, 0.04, 4.6);

    // Skip expensive full-canvas CSS brightness filter pass when exposure is neutral (~1.0x)
    if (Math.abs(totalBrightness - 1) >= 0.015) {
      targetCtx.filter = `brightness(${totalBrightness.toFixed(3)})`;
    } else {
      targetCtx.filter = 'none';
    }

    if (shake.hasShake && shake.cameraShakeBlurPx > 0) {
      this.drawWithHandheldShakeSmear(
        targetCtx,
        shake.cameraShakeBlurPx * scaleFactor,
        elapsedSeconds,
        reducedMotion,
      );
    } else {
      targetCtx.drawImage(this.sceneCanvas, 0, 0);
    }

    targetCtx.filter = 'none';

    // Exact per-channel white balance RGB ratio multiplication (skipped if neutral)
    const tintR = Math.round(clamp(r / peak, 0, 1) * 255);
    const tintG = Math.round(clamp(g / peak, 0, 1) * 255);
    const tintB = Math.round(clamp(b / peak, 0, 1) * 255);
    if (tintR < 254 || tintG < 254 || tintB < 254) {
      targetCtx.globalCompositeOperation = 'multiply';
      targetCtx.fillStyle = `rgb(${tintR}, ${tintG}, ${tintB})`;
      targetCtx.fillRect(0, 0, w, h);
      targetCtx.globalCompositeOperation = 'source-over';
    }

    // Soft filmic highlight blowout for strong overexposure (> +1.0 EV)
    if (evOffset > 1.0) {
      const bloomAlpha = clamp((evOffset - 1.0) * 0.22, 0, 0.94);
      targetCtx.fillStyle = `rgba(255, 255, 255, ${bloomAlpha.toFixed(3)})`;
      targetCtx.fillRect(0, 0, w, h);
    }

    // Real-time monochrome ISO sensor grain above ISO 800
    if (settings.iso > 800 && isoNoise.noiseAlpha > 0) {
      this.renderIsoGrainPass(
        targetCtx,
        isoNoise.noiseAlpha,
        elapsedSeconds,
        reducedMotion,
      );
    }

    targetCtx.restore();
  }

  private drawWithHandheldShakeSmear(
    targetCtx: CanvasRenderingContext2D,
    shakePx: number,
    elapsedSeconds: number,
    reducedMotion: boolean,
  ): void {
    // Live hand-tremor jitter + multi-sample directional smear baked cleanly into the frame
    const jitterX = reducedMotion
      ? 0
      : Math.sin(elapsedSeconds * 29.3) * Math.min(shakePx * 0.35, 3.2);
    const jitterY = reducedMotion
      ? 0
      : Math.cos(elapsedSeconds * 21.7) * Math.min(shakePx * 0.28, 2.5);

    const samples = 7;
    const smearAngle = 0.42; // realistic diagonal handheld pitch/roll arc
    const dxStep = (Math.cos(smearAngle) * shakePx * 1.45) / samples;
    const dyStep = (Math.sin(smearAngle) * shakePx * 1.45) / samples;

    // Overscan slightly so edge jitter never reveals black bars
    const pad = Math.ceil(shakePx * 1.8) + 4;
    const drawW = this.width + pad * 2;
    const drawH = this.height + pad * 2;

    targetCtx.save();
    for (let i = 0; i < samples; i += 1) {
      const centered = i - (samples - 1) / 2;
      const ox = -pad + jitterX + centered * dxStep;
      const oy = -pad + jitterY + centered * dyStep;
      targetCtx.globalAlpha = i === 0 ? 1 : 1 / (i + 1);
      targetCtx.drawImage(this.sceneCanvas, ox, oy, drawW, drawH);
    }
    targetCtx.restore();
  }

  private renderBackgroundPlane(
    sceneId: SimulatorSceneId,
    blurPx: number,
    backgroundScale: number,
    starTrailLength: number,
  ): void {
    const fullScaleFactor = this.width / 900;
    const fullBlur = blurPx * fullScaleFactor;
    const useHalf = fullBlur >= 3;
    this.bgUsesHalfRes = useHalf;

    const targetCanvas = useHalf ? this.bgSmallCanvas : this.bgCanvas;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const w = targetCanvas.width;
    const h = targetCanvas.height;
    const scaleFactor = w / 900;
    const effectiveBlur = blurPx * scaleFactor;
    const horizonY = sceneId === 'night-sky-astro' ? h * 0.68 : h * 0.62;

    // Base unblurred backdrop fill so canvas borders never bleed transparent under CSS blur
    ctx.save();
    ctx.filter = 'none';
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (sceneId === 'golden-hour-street') {
      baseGrad.addColorStop(0, '#2B4C7E');
      baseGrad.addColorStop(0.42, '#C88D68');
      baseGrad.addColorStop(0.62, '#F6C278');
      baseGrad.addColorStop(0.63, '#4B4A4E');
      baseGrad.addColorStop(1, '#2D2E33');
    } else if (sceneId === 'night-city-bokeh') {
      baseGrad.addColorStop(0, '#09101B');
      baseGrad.addColorStop(0.45, '#132033');
      baseGrad.addColorStop(0.62, '#1F2F45');
      baseGrad.addColorStop(0.63, '#171B22');
      baseGrad.addColorStop(1, '#0F1319');
    } else if (sceneId === 'night-sky-astro') {
      baseGrad.addColorStop(0, '#030711');
      baseGrad.addColorStop(0.42, '#081224');
      baseGrad.addColorStop(0.72, '#11223A');
      baseGrad.addColorStop(1, '#080D16');
    } else {
      // Bright Daylight Beach / Plaza
      baseGrad.addColorStop(0, '#0284C7');
      baseGrad.addColorStop(0.36, '#38BDF8');
      baseGrad.addColorStop(0.56, '#BAE6FD');
      baseGrad.addColorStop(0.62, '#0EA5E9');
      baseGrad.addColorStop(0.72, '#E2D5BE');
      baseGrad.addColorStop(1, '#CBD5E1');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    if (effectiveBlur > 0.25) {
      ctx.filter = `blur(${effectiveBlur.toFixed(2)}px)`;
    }

    ctx.translate(w * 0.48, horizonY);
    ctx.scale(backgroundScale, backgroundScale);
    ctx.translate(-w * 0.48, -horizonY);

    if (sceneId === 'golden-hour-street') {
      this.drawGoldenHourBackground(ctx, w, h, horizonY, blurPx, scaleFactor);
    } else if (sceneId === 'night-city-bokeh') {
      this.drawNightCityBackground(ctx, w, h, horizonY, blurPx, scaleFactor);
    } else if (sceneId === 'night-sky-astro') {
      this.drawNightSkyBackground(
        ctx,
        w,
        h,
        blurPx,
        starTrailLength,
        scaleFactor,
      );
    } else {
      this.drawBrightDaylightBackground(
        ctx,
        w,
        h,
        horizonY,
        blurPx,
        scaleFactor,
      );
    }

    ctx.restore();
  }

  private drawGoldenHourBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    blurPx: number,
    scaleFactor: number,
  ): void {
    const sunX = w * 0.34;
    const sunY = horizonY - h * 0.14;
    const sunHalo = ctx.createRadialGradient(
      sunX,
      sunY,
      w * 0.015,
      sunX,
      sunY,
      w * 0.34,
    );
    sunHalo.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
    sunHalo.addColorStop(0.18, 'rgba(253, 224, 130, 0.72)');
    sunHalo.addColorStop(0.5, 'rgba(251, 146, 60, 0.28)');
    sunHalo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(-w * 0.3, -h * 0.3, w * 1.6, h * 1.3);

    ctx.fillStyle = '#5D6677';
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, horizonY);
    ctx.quadraticCurveTo(
      w * 0.05,
      horizonY - h * 0.16,
      w * 0.35,
      horizonY - h * 0.07,
    );
    ctx.quadraticCurveTo(
      w * 0.72,
      horizonY - h * 0.2,
      w * 1.35,
      horizonY - h * 0.05,
    );
    ctx.lineTo(w * 1.35, horizonY);
    ctx.closePath();
    ctx.fill();

    for (const b of GOLDEN_BUILDINGS) {
      const bx = b.x * w;
      const bw = b.width * w;
      const bh = b.height * h * 0.72;
      const by = horizonY - bh;

      ctx.fillStyle = b.shade;
      ctx.fillRect(bx, by, bw, bh);

      ctx.fillStyle = 'rgba(253, 211, 128, 0.45)';
      ctx.fillRect(bx, by, Math.max(1.5, 2.5 * scaleFactor), bh);
    }

    const trees = [
      { x: 0.06, y: 0.48, r: 0.12, c: '#334E3C' },
      { x: 0.18, y: 0.51, r: 0.095, c: '#3F5E46' },
      { x: 0.84, y: 0.47, r: 0.125, c: '#2E4738' },
      { x: 0.96, y: 0.5, r: 0.11, c: '#3B5642' },
    ];
    for (const tree of trees) {
      ctx.fillStyle = '#3B342E';
      ctx.fillRect(
        tree.x * w - 4 * scaleFactor,
        tree.y * h,
        8 * scaleFactor,
        horizonY - tree.y * h + h * 0.03,
      );
      ctx.fillStyle = tree.c;
      ctx.beginPath();
      ctx.arc(tree.x * w, tree.y * h, tree.r * w, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#3F4047';
    ctx.fillRect(-w * 0.35, horizonY, w * 1.7, h * 0.65);

    const roadGlow = ctx.createLinearGradient(0, horizonY, 0, h);
    roadGlow.addColorStop(0, 'rgba(251, 191, 110, 0.38)');
    roadGlow.addColorStop(0.55, 'rgba(180, 130, 88, 0.12)');
    roadGlow.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
    ctx.fillStyle = roadGlow;
    ctx.fillRect(-w * 0.35, horizonY, w * 1.7, h * 0.65);

    // Subtle mid-street lane stripe & foreground sidewalk curb separating portrait from street lane
    ctx.strokeStyle = 'rgba(253, 224, 152, 0.28)';
    ctx.lineWidth = 2.2 * scaleFactor;
    ctx.setLineDash([28 * scaleFactor, 24 * scaleFactor]);
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, horizonY + h * 0.11);
    ctx.lineTo(w * 1.35, horizonY + h * 0.11);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#52525B';
    ctx.fillRect(-w * 0.35, horizonY + h * 0.18, w * 1.7, h * 0.28);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.22)';
    ctx.fillRect(-w * 0.35, horizonY + h * 0.18, w * 1.7, 3 * scaleFactor);

    const lamps = [0.15, 0.3, 0.44, 0.72, 0.88];
    for (const lx of lamps) {
      const px = lx * w;
      const topY = horizonY - h * 0.22;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5 * scaleFactor;
      ctx.beginPath();
      ctx.moveTo(px, horizonY + h * 0.04);
      ctx.lineTo(px, topY);
      ctx.stroke();

      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(px, topY, (4.5 + blurPx * 0.22) * scaleFactor, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const orb of GOLDEN_BOKEH) {
      const r = (orb.radius * 0.55 + blurPx * 0.42) * scaleFactor;
      ctx.fillStyle = orb.color;
      ctx.globalAlpha = orb.alpha * (blurPx > 6 ? 0.62 : 0.35);
      ctx.beginPath();
      ctx.arc(orb.x * w, orb.y * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawNightCityBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    blurPx: number,
    scaleFactor: number,
  ): void {
    for (const b of NIGHT_BUILDINGS) {
      const bx = b.x * w;
      const bw = b.width * w;
      const bh = b.height * h * 0.92;
      const by = horizonY - bh;

      ctx.fillStyle = b.shade;
      ctx.fillRect(bx, by, bw, bh);

      const rand = createSeededRandom(b.windowSeed);
      const cols = Math.max(2, Math.floor(bw / (11 * scaleFactor)));
      const rows = Math.max(3, Math.floor(bh / (14 * scaleFactor)));
      const padX = bw / (cols + 1);
      const padY = bh / (rows + 1);

      for (let r = 1; r <= rows; r += 1) {
        for (let c = 1; c <= cols; c += 1) {
          if (rand() > 0.58) {
            continue;
          }
          ctx.fillStyle = rand() > 0.35 ? '#FDE68A' : '#BAE6FD';
          ctx.globalAlpha = 0.45 + rand() * 0.45;
          ctx.fillRect(
            bx + c * padX - 2.5 * scaleFactor,
            by + r * padY - 2 * scaleFactor,
            4.5 * scaleFactor,
            5.5 * scaleFactor,
          );
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = '#11161F';
    ctx.fillRect(-w * 0.35, horizonY, w * 1.7, h * 0.65);

    // Subtle wet-asphalt mid-street lane stripe & near sidewalk curb separating portrait from traffic
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 2.2 * scaleFactor;
    ctx.setLineDash([30 * scaleFactor, 26 * scaleFactor]);
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, horizonY + h * 0.11);
    ctx.lineTo(w * 1.35, horizonY + h * 0.11);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#1A212E';
    ctx.fillRect(-w * 0.35, horizonY + h * 0.185, w * 1.7, h * 0.28);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(-w * 0.35, horizonY + h * 0.185, w * 1.7, 3 * scaleFactor);

    for (const orb of NIGHT_BOKEH) {
      const baseR = orb.radius * 0.45;
      const apertureBloom = blurPx * 0.55;
      const radius = (baseR + apertureBloom) * scaleFactor;
      const cx = orb.x * w;
      const cy = orb.y * h;

      ctx.globalAlpha = orb.alpha * (blurPx > 8 ? 0.72 : 0.85);
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      if (blurPx >= 8) {
        ctx.strokeStyle = orb.color;
        ctx.lineWidth = 1.2 * scaleFactor;
        ctx.globalAlpha = orb.alpha * 0.35;
        ctx.stroke();
      }

      if (orb.y > 0.42) {
        const reflY = horizonY + (horizonY - cy) * 0.75 + h * 0.04;
        ctx.globalAlpha = orb.alpha * 0.18;
        ctx.fillStyle = orb.color;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          reflY,
          radius * 0.85,
          radius * 2.1,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawNightSkyBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    blurPx: number,
    starTrailLength: number,
    scaleFactor: number,
  ): void {
    // Diagonal Milky Way galactic band (calibrated slate-blue + warm cosmic core dust)
    ctx.save();
    ctx.translate(w * 0.5, h * 0.36);
    ctx.rotate(-0.46);

    const outerBand = ctx.createRadialGradient(0, 0, w * 0.04, 0, 0, w * 0.68);
    outerBand.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
    outerBand.addColorStop(0.32, 'rgba(125, 211, 252, 0.15)');
    outerBand.addColorStop(0.62, 'rgba(56, 189, 248, 0.06)');
    outerBand.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = outerBand;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.75, h * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm galactic core cloud near lower-left of band
    const coreGlow = ctx.createRadialGradient(
      -w * 0.14,
      h * 0.01,
      w * 0.01,
      -w * 0.14,
      h * 0.01,
      w * 0.28,
    );
    coreGlow.addColorStop(0, 'rgba(254, 243, 199, 0.28)');
    coreGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.12)');
    coreGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.ellipse(-w * 0.14, h * 0.01, w * 0.3, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dark cosmic dust rift along Milky Way spine
    ctx.fillStyle = 'rgba(3, 7, 17, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-w * 0.04, 0, w * 0.44, h * 0.028, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle alpine horizon airglow
    const airglow = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.76);
    airglow.addColorStop(0, 'rgba(56, 189, 248, 0)');
    airglow.addColorStop(1, 'rgba(148, 163, 184, 0.16)');
    ctx.fillStyle = airglow;
    ctx.fillRect(-w * 0.35, h * 0.42, w * 1.7, h * 0.45);

    // Seeded star field — pinpoint below 500 Rule, streaked arcs above 500 Rule!
    const trailPx = starTrailLength * scaleFactor;
    const poleX = w * 0.12;
    const poleY = -h * 0.28;

    for (const star of ASTRO_STARS) {
      const sx = star.x * w;
      const sy = star.y * h;
      const starR = (star.radius + blurPx * 0.14) * scaleFactor;

      ctx.globalAlpha = star.brightness;
      if (trailPx >= 1.2) {
        // Compute tangent vector around celestial pole for realistic curved star trail
        const dx = sx - poleX;
        const dy = sy - poleY;
        const dist = Math.max(Math.hypot(dx, dy), 1);
        const tx = -dy / dist;
        const ty = dx / dist;

        const ex = sx + tx * trailPx;
        const ey = sy + ty * trailPx;

        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, star.color);
        grad.addColorStop(1, 'rgba(226, 232, 240, 0.22)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.2, starR * 1.25);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else {
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(sx, sy, starR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private renderAstroTwinkleOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    backgroundScale: number,
    elapsedSeconds: number,
  ): void {
    const horizonY = h * 0.68;
    const s = w / 900;

    ctx.save();
    ctx.translate(w * 0.48, horizonY);
    ctx.scale(backgroundScale, backgroundScale);
    ctx.translate(-w * 0.48, -horizonY);

    // Twinkle brightest subset of stars gently
    for (let i = 0; i < 28; i += 1) {
      const star = ASTRO_STARS[i * 5];
      if (!star) continue;
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSeconds * 3.1 + star.phase);
      ctx.globalAlpha = pulse * 0.55;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, (star.radius + 1.4) * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBrightDaylightBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    horizonY: number,
    blurPx: number,
    scaleFactor: number,
  ): void {
    // Dazzling midday sun disc & bright sky flare
    const sunX = w * 0.26;
    const sunY = h * 0.17;
    const sunGrad = ctx.createRadialGradient(
      sunX,
      sunY,
      w * 0.015,
      sunX,
      sunY,
      w * 0.28,
    );
    sunGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    sunGrad.addColorStop(0.24, 'rgba(254, 249, 195, 0.85)');
    sunGrad.addColorStop(0.6, 'rgba(186, 230, 253, 0.28)');
    sunGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(-w * 0.3, -h * 0.2, w * 1.6, h * 1.0);

    // Crisp bright white cumulus clouds
    const clouds = [
      { x: 0.16, y: 0.3, r: 0.075 },
      { x: 0.23, y: 0.28, r: 0.09 },
      { x: 0.3, y: 0.31, r: 0.065 },
      { x: 0.62, y: 0.24, r: 0.085 },
      { x: 0.71, y: 0.22, r: 0.1 },
      { x: 0.8, y: 0.26, r: 0.07 },
    ];
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    for (const c of clouds) {
      ctx.beginPath();
      ctx.arc(c.x * w, c.y * h, c.r * w, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparkling coastal ocean band
    const seaGrad = ctx.createLinearGradient(0, horizonY - h * 0.04, 0, horizonY + h * 0.12);
    seaGrad.addColorStop(0, '#0369A1');
    seaGrad.addColorStop(0.6, '#0EA5E9');
    seaGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-w * 0.35, horizonY - h * 0.04, w * 1.7, h * 0.18);

    // White sunlit coastal promenade architecture on distant left & right
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(w * 0.04, horizonY - h * 0.16, w * 0.15, h * 0.13);
    ctx.fillRect(w * 0.82, horizonY - h * 0.18, w * 0.16, h * 0.15);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(w * 0.04, horizonY - h * 0.16, w * 0.03, h * 0.13);
    ctx.fillRect(w * 0.82, horizonY - h * 0.18, w * 0.03, h * 0.15);

    // Sunlit specular ocean glints (turn into bright bokeh sparkle orbs when wide open!)
    const rand = createSeededRandom(808);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 34; i += 1) {
      const gx = (-0.1 + rand() * 1.2) * w;
      const gy = horizonY - h * 0.02 + rand() * h * 0.11;
      const gr = (2.5 + rand() * 4.5 + blurPx * 0.3) * scaleFactor;
      ctx.globalAlpha = 0.55 + rand() * 0.4;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Bright limestone beachfront plaza promenade
    const plazaGrad = ctx.createLinearGradient(0, horizonY + h * 0.11, 0, h);
    plazaGrad.addColorStop(0, '#F1ECE1');
    plazaGrad.addColorStop(0.5, '#E5DDD0');
    plazaGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = plazaGrad;
    ctx.fillRect(-w * 0.35, horizonY + h * 0.11, w * 1.7, h * 0.45);
  }

  private renderSubjectPlane(
    sceneId: SimulatorSceneId,
    subjectBlurPx: number,
  ): void {
    const ctx = this.subjectCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const w = this.width;
    const h = this.height;
    const s = w / 900;
    const effectiveBlur = subjectBlurPx * s;

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (effectiveBlur > 0.25) {
      ctx.filter = `blur(${effectiveBlur.toFixed(2)}px)`;
    }

    if (sceneId === 'night-sky-astro') {
      // Distant alpine mountain ridge silhouette (Midground Subject Plane for Astro!)
      const mtnGrad = ctx.createLinearGradient(0, h * 0.46, 0, h * 0.85);
      mtnGrad.addColorStop(0, '#132033');
      mtnGrad.addColorStop(1, '#070C14');
      ctx.fillStyle = mtnGrad;
      ctx.beginPath();
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.68);
      ctx.lineTo(w * 0.14, h * 0.6);
      ctx.lineTo(w * 0.28, h * 0.66);
      ctx.lineTo(w * 0.46, h * 0.53);
      ctx.lineTo(w * 0.57, h * 0.58);
      ctx.lineTo(w * 0.72, h * 0.48);
      ctx.lineTo(w * 0.86, h * 0.59);
      ctx.lineTo(w + 20, h * 0.55);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
      ctx.fill();

      // Subtle starlight alpine snow-ridge highlight along peaks
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.26)';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.6);
      ctx.lineTo(w * 0.46, h * 0.53);
      ctx.lineTo(w * 0.57, h * 0.58);
      ctx.lineTo(w * 0.72, h * 0.48);
      ctx.lineTo(w * 0.86, h * 0.59);
      ctx.stroke();

      ctx.restore();
      return;
    }

    // Portrait / Coastal Plaza Subject anchored on right rule-of-thirds vertical line
    const cx = w * 0.67;
    const baseY = h * 1.01;
    const isDaylight = sceneId === 'daylight-beach-plaza';
    const isGolden = sceneId === 'golden-hour-street';

    const rimColor = isDaylight
      ? 'rgba(255, 255, 255, 0.92)'
      : isGolden
        ? 'rgba(253, 214, 128, 0.88)'
        : 'rgba(186, 230, 253, 0.72)';
    const warmFillRim = isDaylight
      ? 'rgba(186, 230, 253, 0.75)'
      : isGolden
        ? 'rgba(251, 146, 60, 0.45)'
        : 'rgba(245, 158, 11, 0.68)';

    // Torso / Jacket / Sunlit Linen Shirt
    const coatGrad = ctx.createLinearGradient(
      cx - 110 * s,
      baseY - 260 * s,
      cx + 110 * s,
      baseY,
    );
    if (isDaylight) {
      coatGrad.addColorStop(0, '#F8FAFC');
      coatGrad.addColorStop(0.55, '#E2E8F0');
      coatGrad.addColorStop(1, '#94A3B8');
    } else if (isGolden) {
      coatGrad.addColorStop(0, '#334155');
      coatGrad.addColorStop(0.55, '#1E293B');
      coatGrad.addColorStop(1, '#0F172A');
    } else {
      coatGrad.addColorStop(0, '#1E293B');
      coatGrad.addColorStop(0.6, '#111827');
      coatGrad.addColorStop(1, '#090D16');
    }

    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 118 * s, baseY);
    ctx.quadraticCurveTo(
      cx - 108 * s,
      baseY - 150 * s,
      cx - 54 * s,
      baseY - 188 * s,
    );
    ctx.lineTo(cx + 58 * s, baseY - 186 * s);
    ctx.quadraticCurveTo(
      cx + 114 * s,
      baseY - 148 * s,
      cx + 124 * s,
      baseY,
    );
    ctx.closePath();
    ctx.fill();

    // Collar detail
    ctx.strokeStyle = isDaylight
      ? 'rgba(71, 85, 105, 0.25)'
      : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 32 * s, baseY - 186 * s);
    ctx.lineTo(cx - 4 * s, baseY - 116 * s);
    ctx.lineTo(cx + 28 * s, baseY - 186 * s);
    ctx.stroke();

    // Camera strap
    ctx.strokeStyle = isDaylight
      ? '#2563EB'
      : isGolden
        ? '#92400E'
        : '#475569';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 56 * s, baseY - 184 * s);
    ctx.quadraticCurveTo(
      cx - 8 * s,
      baseY - 92 * s,
      cx + 62 * s,
      baseY - 22 * s,
    );
    ctx.stroke();

    // Neck
    ctx.fillStyle = isDaylight ? '#D6A17E' : isGolden ? '#C99674' : '#9B755D';
    ctx.beginPath();
    ctx.roundRect(cx - 21 * s, baseY - 224 * s, 42 * s, 46 * s, 10 * s);
    ctx.fill();

    // Head
    const headGrad = ctx.createRadialGradient(
      cx - 18 * s,
      baseY - 278 * s,
      10 * s,
      cx + 6 * s,
      baseY - 266 * s,
      72 * s,
    );
    if (isDaylight) {
      headGrad.addColorStop(0, '#F3C7A6');
      headGrad.addColorStop(0.65, '#D49A74');
      headGrad.addColorStop(1, '#9E6848');
    } else if (isGolden) {
      headGrad.addColorStop(0, '#E8B894');
      headGrad.addColorStop(0.65, '#C48B68');
      headGrad.addColorStop(1, '#8C5B3E');
    } else {
      headGrad.addColorStop(0, '#B98C72');
      headGrad.addColorStop(0.65, '#7D5B49');
      headGrad.addColorStop(1, '#4A3429');
    }

    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(
      cx - 2 * s,
      baseY - 272 * s,
      46 * s,
      56 * s,
      -0.04,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Eye catchlight (or sunglasses in Bright Daylight Beach!)
    if (isDaylight) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(cx - 38 * s, baseY - 284 * s, 26 * s, 13 * s, 5 * s);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.fillRect(cx - 34 * s, baseY - 282 * s, 10 * s, 3 * s);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(
        cx - 22 * s,
        baseY - 276 * s,
        3.6 * s,
        2.6 * s,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 23.2 * s, baseY - 277 * s, 1.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair contour
    ctx.fillStyle = isDaylight ? '#332924' : isGolden ? '#27201C' : '#11131A';
    ctx.beginPath();
    ctx.moveTo(cx - 42 * s, baseY - 294 * s);
    ctx.quadraticCurveTo(
      cx - 46 * s,
      baseY - 344 * s,
      cx + 6 * s,
      baseY - 338 * s,
    );
    ctx.quadraticCurveTo(
      cx + 56 * s,
      baseY - 330 * s,
      cx + 49 * s,
      baseY - 268 * s,
    );
    ctx.quadraticCurveTo(
      cx + 46 * s,
      baseY - 230 * s,
      cx + 22 * s,
      baseY - 230 * s,
    );
    ctx.quadraticCurveTo(
      cx + 26 * s,
      baseY - 276 * s,
      cx + 6 * s,
      baseY - 298 * s,
    );
    ctx.quadraticCurveTo(
      cx - 16 * s,
      baseY - 306 * s,
      cx - 42 * s,
      baseY - 294 * s,
    );
    ctx.closePath();
    ctx.fill();

    // Sun hat brim accent in Bright Daylight Plaza
    if (isDaylight) {
      ctx.fillStyle = '#E7D5B8';
      ctx.beginPath();
      ctx.ellipse(
        cx + 2 * s,
        baseY - 318 * s,
        74 * s,
        14 * s,
        -0.06,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.fillStyle = '#D6C09E';
      ctx.beginPath();
      ctx.ellipse(
        cx + 2 * s,
        baseY - 332 * s,
        42 * s,
        18 * s,
        -0.06,
        Math.PI,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Crisp rim-light contour
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 115 * s, baseY - 12 * s);
    ctx.quadraticCurveTo(
      cx - 104 * s,
      baseY - 148 * s,
      cx - 54 * s,
      baseY - 187 * s,
    );
    ctx.stroke();

    ctx.strokeStyle = warmFillRim;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 58 * s, baseY - 186 * s);
    ctx.quadraticCurveTo(
      cx + 106 * s,
      baseY - 150 * s,
      cx + 118 * s,
      baseY - 30 * s,
    );
    ctx.stroke();

    ctx.restore();
  }

  private renderForegroundPlane(
    sceneId: SimulatorSceneId,
    fgBlurPx: number,
    foregroundScale: number,
  ): void {
    const ctx = this.fgCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const w = this.width;
    const h = this.height;
    const s = w / 900;
    const effectiveBlur = fgBlurPx * s;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    if (effectiveBlur > 0.25) {
      ctx.filter = `blur(${effectiveBlur.toFixed(2)}px)`;
    }

    ctx.translate(w * 0.14, h * 0.86);
    ctx.scale(foregroundScale, foregroundScale);
    ctx.translate(-w * 0.14, -h * 0.86);

    if (sceneId === 'night-sky-astro') {
      // Foreground dark alpine hillock + pine tree silhouette + faintly glowing camper tent!
      ctx.fillStyle = '#04070D';
      ctx.beginPath();
      ctx.moveTo(-40, h + 20);
      ctx.quadraticCurveTo(w * 0.18, h * 0.72, w * 0.56, h * 0.88);
      ctx.lineTo(w + 40, h * 0.94);
      ctx.lineTo(w + 40, h + 20);
      ctx.closePath();
      ctx.fill();

      // Pine tree silhouettes on left
      const drawPine = (px: number, baseY: number, height: number) => {
        ctx.fillStyle = '#050A12';
        for (let tier = 0; tier < 4; tier += 1) {
          const ty = baseY - height * (0.28 + tier * 0.2);
          const halfW = height * (0.34 - tier * 0.065);
          ctx.beginPath();
          ctx.moveTo(px, ty - height * 0.26);
          ctx.lineTo(px - halfW, ty);
          ctx.lineTo(px + halfW, ty);
          ctx.closePath();
          ctx.fill();
        }
      };
      drawPine(w * 0.06, h * 0.96, h * 0.44);
      drawPine(w * 0.14, h * 0.96, h * 0.34);

      // Faintly glowing warm amber backcountry camper tent at (0.27, 0.82)
      const tx = w * 0.27;
      const ty = h * 0.85;
      const tentGlow = ctx.createRadialGradient(
        tx,
        ty - 14 * s,
        4 * s,
        tx,
        ty - 10 * s,
        92 * s,
      );
      tentGlow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      tentGlow.addColorStop(0.45, 'rgba(245, 158, 11, 0.16)');
      tentGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = tentGlow;
      ctx.beginPath();
      ctx.arc(tx, ty - 10 * s, 92 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(tx - 46 * s, ty);
      ctx.quadraticCurveTo(tx, ty - 68 * s, tx + 48 * s, ty);
      ctx.closePath();
      ctx.fill();

      // Warm lit inner vestibule
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(tx - 16 * s, ty);
      ctx.quadraticCurveTo(tx + 2 * s, ty - 42 * s, tx + 16 * s, ty);
      ctx.closePath();
      ctx.fill();
    } else if (sceneId === 'daylight-beach-plaza') {
      // Sunlit tropical palm fronds & coastal stone edge framing lower-left foreground
      ctx.fillStyle = '#14532D';
      const leaves = [
        { x: 0.02, y: 0.92, rx: 95, ry: 20, rot: -0.42 },
        { x: 0.06, y: 0.82, rx: 108, ry: 22, rot: -0.72 },
        { x: 0.13, y: 0.88, rx: 98, ry: 20, rot: -0.2 },
        { x: 0.18, y: 0.96, rx: 92, ry: 18, rot: 0.05 },
      ];
      for (const leaf of leaves) {
        ctx.save();
        ctx.translate(leaf.x * w, leaf.y * h);
        ctx.rotate(leaf.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.rx * s, leaf.ry * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Bright sunlit stone bollard post in near lower-left
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(w * 0.06, h * 0.72, 54 * s, h * 0.32, 14 * s);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(w * 0.06, h * 0.72, 16 * s, h * 0.32);
    } else if (sceneId === 'golden-hour-street') {
      // Warm backlit foliage branch framing lower-left foreground
      ctx.strokeStyle = '#2A251F';
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(-20, h * 0.96);
      ctx.quadraticCurveTo(w * 0.1, h * 0.78, w * 0.24, h * 0.68);
      ctx.stroke();

      const foliage = [
        { x: 0.07, y: 0.84, r: 34, c: '#2F4F3A' },
        { x: 0.14, y: 0.76, r: 38, c: '#3D6346' },
        { x: 0.21, y: 0.71, r: 30, c: '#4E7A52' },
        { x: 0.16, y: 0.88, r: 32, c: '#284231' },
      ];
      for (const f of foliage) {
        ctx.fillStyle = f.c;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.r * s, 0, Math.PI * 2);
        ctx.fill();
        // Warm golden leaf rim highlight
        ctx.strokeStyle = 'rgba(253, 224, 130, 0.45)';
        ctx.lineWidth = 2 * s;
        ctx.stroke();
      }
    } else {
      // Night City: Frosted glass railing with wet highlights in lower-left foreground
      ctx.fillStyle = 'rgba(30, 41, 59, 0.62)';
      ctx.beginPath();
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.66);
      ctx.lineTo(w * 0.28, h * 0.8);
      ctx.lineTo(w * 0.28, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(-20, h * 0.66);
      ctx.lineTo(w * 0.28, h * 0.8);
      ctx.stroke();

      // Glowing rain droplets on foreground glass
      const drops = [
        { x: 0.08, y: 0.78, r: 5, c: '#FDE68A' },
        { x: 0.15, y: 0.84, r: 6.5, c: '#BAE6FD' },
        { x: 0.21, y: 0.88, r: 5.5, c: '#F59E0B' },
      ];
      for (const d of drops) {
        ctx.fillStyle = d.c;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private renderMovingPlane(
    ctx: CanvasRenderingContext2D,
    sceneId: SimulatorSceneId,
    elapsedSeconds: number,
    streakPx: number,
    trailFactor: number,
  ): void {
    const w = this.width;
    const h = this.height;
    const s = w / 900;

    if (sceneId === 'daylight-beach-plaza') {
      // Rolling white-capped ocean surf + passing boardwalk runner
      const waveY = h * 0.71;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = (3.5 + trailFactor * 5) * s;
      const waveShift = (elapsedSeconds * 38) % 90;
      for (let row = 0; row < 2; row += 1) {
        ctx.globalAlpha = row === 0 ? 0.8 : 0.45;
        ctx.beginPath();
        for (let px = -40; px <= w + 40; px += 45) {
          const yOff =
            waveY +
            row * 14 * s +
            Math.sin((px + waveShift) * 0.025 + row) * 3.5 * s;
          if (px === -40) ctx.moveTo(px, yOff);
          else ctx.lineTo(px, yOff);
        }
        ctx.stroke();
      }
      ctx.restore();

      const cycleDuration = 4.6;
      const progress = (elapsedSeconds % cycleDuration) / cycleDuration;
      const x = (-0.12 + progress * 1.24) * w;
      const groundY = h * 0.785;
      const runnerScale = s * 0.92;
      const streakLength = streakPx * 1.45 * s;
      const samples =
        streakPx < 1.2 ? 0 : Math.min(10, Math.max(3, Math.round(streakPx * 0.28)));

      for (let i = samples; i >= 1; i -= 1) {
        const ratio = i / (samples + 1);
        const ghostX = x - ratio * streakLength;
        const alpha = (1 - ratio) * clamp(0.18 + trailFactor * 0.34, 0.12, 0.45);
        this.drawRunner(
          ctx,
          ghostX,
          groundY,
          runnerScale,
          elapsedSeconds * 11 - ratio * 1.4,
          alpha,
        );
      }
      this.drawRunner(
        ctx,
        x,
        groundY,
        runnerScale,
        elapsedSeconds * 11,
        streakPx > 14 ? 0.82 : 1,
      );
      return;
    }

    const cycleDuration = sceneId === 'golden-hour-street' ? 5.6 : 4.2;
    const progress = (elapsedSeconds % cycleDuration) / cycleDuration;
    const x = (-0.22 + progress * 1.44) * w;
    const laneY = h * 0.755;
    const streakLength = streakPx * 1.45 * s;

    if (sceneId === 'golden-hour-street') {
      const wheelAngle = elapsedSeconds * 9.5;
      const cyclistScale = s * 0.86;
      const samples =
        streakPx < 1.2
          ? 0
          : Math.min(10, Math.max(3, Math.round(streakPx * 0.28)));

      for (let i = samples; i >= 1; i -= 1) {
        const ratio = i / (samples + 1);
        const ghostX = x - ratio * streakLength;
        const alpha =
          (1 - ratio) * clamp(0.18 + trailFactor * 0.34, 0.12, 0.45);
        this.drawCyclist(
          ctx,
          ghostX,
          laneY,
          cyclistScale,
          wheelAngle - ratio * 1.4,
          alpha,
        );
      }

      const mainAlpha = streakPx > 14 ? 0.82 : 1;
      this.drawCyclist(
        ctx,
        x,
        laneY,
        cyclistScale,
        wheelAngle,
        mainAlpha,
        trailFactor,
      );
    } else {
      // Scale passing city car to realistic middle-distance sedan proportions relative to cyclist & portrait
      const carScale = s * 1.36;
      if (streakPx >= 1.2) {
        this.drawNightLightTrails(
          ctx,
          x,
          laneY,
          carScale,
          streakLength,
          trailFactor,
        );
      }
      const samples =
        streakPx < 1.2
          ? 0
          : Math.min(9, Math.max(3, Math.round(streakPx * 0.22)));
      for (let i = samples; i >= 1; i -= 1) {
        const ratio = i / (samples + 1);
        const ghostX = x - ratio * streakLength;
        const alpha = (1 - ratio) * clamp(0.16 + trailFactor * 0.3, 0.1, 0.4);
        this.drawNightCar(ctx, ghostX, laneY, carScale, alpha);
      }
      this.drawNightCar(ctx, x, laneY, carScale, streakPx > 14 ? 0.84 : 1);
    }
  }

  private drawRunner(
    ctx: CanvasRenderingContext2D,
    cx: number,
    groundY: number,
    s: number,
    stridePhase: number,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, groundY);

    const swing = Math.sin(stridePhase) * 20 * s;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 26 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs striding
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -34 * s);
    ctx.lineTo(swing, -2 * s);
    ctx.moveTo(0, -34 * s);
    ctx.lineTo(-swing, -4 * s);
    ctx.stroke();

    // Torso (bright technical blue jersey)
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.moveTo(0, -34 * s);
    ctx.lineTo(8 * s, -62 * s);
    ctx.stroke();

    // Arms pumping
    ctx.strokeStyle = '#D49A74';
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(6 * s, -56 * s);
    ctx.lineTo(6 * s - swing * 0.7, -40 * s);
    ctx.moveTo(6 * s, -56 * s);
    ctx.lineTo(6 * s + swing * 0.7, -42 * s);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(12 * s, -74 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawCyclist(
    ctx: CanvasRenderingContext2D,
    cx: number,
    groundY: number,
    s: number,
    wheelAngle: number,
    alpha: number,
    wheelBlurFactor = 0,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, groundY);

    const wheelR = 23 * s;
    const rearX = -30 * s;
    const frontX = 32 * s;
    const wheelY = -wheelR;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 52 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const wx of [rearX, frontX]) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle =
        wheelBlurFactor > 0.35
          ? 'rgba(226, 232, 240, 0.42)'
          : 'rgba(241, 245, 249, 0.78)';
      ctx.lineWidth = (wheelBlurFactor > 0.35 ? 2.4 : 1.2) * s;
      const spokeCount = wheelBlurFactor > 0.45 ? 10 : 6;
      for (let k = 0; k < spokeCount; k += 1) {
        const a = wheelAngle + (k * Math.PI) / (spokeCount / 2);
        ctx.beginPath();
        ctx.moveTo(wx, wheelY);
        ctx.lineTo(
          wx + Math.cos(a) * (wheelR - 2 * s),
          wheelY + Math.sin(a) * (wheelR - 2 * s),
        );
        ctx.stroke();
      }
    }

    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 3.4 * s;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(rearX, wheelY);
    ctx.lineTo(-4 * s, wheelY - 3 * s);
    ctx.lineTo(14 * s, wheelY - 28 * s);
    ctx.lineTo(-14 * s, wheelY - 26 * s);
    ctx.closePath();
    ctx.moveTo(14 * s, wheelY - 28 * s);
    ctx.lineTo(frontX, wheelY);
    ctx.moveTo(14 * s, wheelY - 28 * s);
    ctx.lineTo(22 * s, wheelY - 37 * s);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14 * s, wheelY - 32 * s);
    ctx.lineTo(4 * s, wheelY - 56 * s);
    ctx.stroke();
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(2 * s, wheelY - 52 * s);
    ctx.lineTo(21 * s, wheelY - 37 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14 * s, wheelY - 32 * s);
    ctx.lineTo(-2 * s, wheelY - 12 * s);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(10 * s, wheelY - 66 * s, 9.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(10 * s, wheelY - 68 * s, 9.5 * s, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawNightLightTrails(
    ctx: CanvasRenderingContext2D,
    cx: number,
    groundY: number,
    s: number,
    streakLength: number,
    trailFactor: number,
  ): void {
    const tailLen = Math.max(18 * s, streakLength * 1.35);
    const tailX = cx - 54 * s;
    const headX = cx + 56 * s;
    const lightY = groundY - 22 * s;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const redGrad = ctx.createLinearGradient(
      tailX - tailLen,
      lightY,
      tailX,
      lightY,
    );
    redGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    redGrad.addColorStop(
      1,
      `rgba(248, 113, 113, ${(0.35 + trailFactor * 0.55).toFixed(2)})`,
    );
    ctx.strokeStyle = redGrad;
    ctx.lineWidth = (4.5 + trailFactor * 3) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX - tailLen, lightY);
    ctx.lineTo(tailX, lightY);
    ctx.stroke();

    const headGrad = ctx.createLinearGradient(
      headX - tailLen * 0.9,
      lightY + 2 * s,
      headX,
      lightY + 2 * s,
    );
    headGrad.addColorStop(0, 'rgba(254, 243, 199, 0)');
    headGrad.addColorStop(
      1,
      `rgba(255, 251, 235, ${(0.35 + trailFactor * 0.5).toFixed(2)})`,
    );
    ctx.strokeStyle = headGrad;
    ctx.lineWidth = (4 + trailFactor * 2.5) * s;
    ctx.beginPath();
    ctx.moveTo(headX - tailLen * 0.9, lightY + 2 * s);
    ctx.lineTo(headX, lightY + 2 * s);
    ctx.stroke();

    ctx.restore();
  }

  private drawNightCar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    groundY: number,
    s: number,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, groundY);

    const beam = ctx.createLinearGradient(56 * s, -20 * s, 165 * s, -4 * s);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.36)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(56 * s, -22 * s);
    ctx.lineTo(165 * s, -34 * s);
    ctx.lineTo(165 * s, 4 * s);
    ctx.lineTo(56 * s, -12 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-58 * s, -12 * s);
    ctx.lineTo(-54 * s, -30 * s);
    ctx.lineTo(-26 * s, -34 * s);
    ctx.lineTo(-10 * s, -48 * s);
    ctx.lineTo(24 * s, -48 * s);
    ctx.lineTo(40 * s, -33 * s);
    ctx.lineTo(60 * s, -28 * s);
    ctx.lineTo(60 * s, -12 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-20 * s, -33 * s);
    ctx.lineTo(-8 * s, -44 * s);
    ctx.lineTo(20 * s, -44 * s);
    ctx.lineTo(32 * s, -33 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090D16';
    for (const wx of [-34 * s, 34 * s]) {
      ctx.beginPath();
      ctx.arc(wx, -11 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.arc(wx, -11 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090D16';
    }

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(57 * s, -21 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.arc(-55 * s, -22 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderIsoGrainPass(
    ctx: CanvasRenderingContext2D,
    noiseAlpha: number,
    elapsedSeconds: number,
    reducedMotion: boolean,
  ): void {
    if (this.cachedNoisePatternCtx !== ctx || !this.cachedNoisePattern) {
      this.cachedNoisePattern = ctx.createPattern(this.noiseTile, 'repeat');
      this.cachedNoisePatternCtx = ctx;
    }
    const pattern = this.cachedNoisePattern;
    if (!pattern) {
      return;
    }

    const jitterX = reducedMotion
      ? 0
      : Math.floor((Math.sin(elapsedSeconds * 137.5) * 0.5 + 0.5) * 128);
    const jitterY = reducedMotion
      ? 0
      : Math.floor((Math.cos(elapsedSeconds * 97.3) * 0.5 + 0.5) * 128);

    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = clamp(noiseAlpha, 0, 0.55);
    ctx.translate(-jitterX, -jitterY);
    ctx.fillStyle = pattern;
    ctx.fillRect(jitterX, jitterY, this.width + 128, this.height + 128);
    ctx.restore();
  }
}
