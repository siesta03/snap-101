import type { SimulatorSceneId } from '../../data';
import {
  calculateBackgroundBlurPx,
  calculateEquivalentFocalLength,
  calculateEvOffsetFromAmbient,
  calculateExposureBrightness,
  calculateIsoNoise,
  calculateLensCompression,
  calculateMotionBlur,
  calculateWhiteBalanceTint,
  clamp,
} from '../../engine';
import type { CameraSettings } from '../../types/photography';

export interface RenderSnapshot {
  sceneId: SimulatorSceneId;
  settings: CameraSettings;
  ambientEv: number;
  ambientKelvin: number;
  subjectMotionSpeed: number;
}

interface BokehPoint {
  x: number; // normalized -0.25 .. 1.25
  y: number; // normalized 0.05 .. 0.68
  radius: number; // base px at 900px width
  color: string;
  alpha: number;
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
    // High-contrast monochrome film-style grain centered at mid-gray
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
  private subjectCanvas: HTMLCanvasElement;
  private sceneCanvas: HTMLCanvasElement;
  private noiseTile: HTMLCanvasElement;

  private bgCacheKey = '';
  private subjectCacheKey = '';
  private width = 1;
  private height = 1;

  constructor() {
    this.bgCanvas = createOffscreenCanvas(1, 1);
    this.subjectCanvas = createOffscreenCanvas(1, 1);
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
    this.bgCanvas.width = safeW;
    this.bgCanvas.height = safeH;
    this.subjectCanvas.width = safeW;
    this.subjectCanvas.height = safeH;
    this.sceneCanvas.width = safeW;
    this.sceneCanvas.height = safeH;
    this.bgCacheKey = '';
    this.subjectCacheKey = '';
  }

  dispose(): void {
    this.bgCanvas.width = 0;
    this.bgCanvas.height = 0;
    this.subjectCanvas.width = 0;
    this.subjectCanvas.height = 0;
    this.sceneCanvas.width = 0;
    this.sceneCanvas.height = 0;
    this.noiseTile.width = 0;
    this.noiseTile.height = 0;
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

    const { sceneId, settings, ambientEv, ambientKelvin, subjectMotionSpeed } =
      snapshot;

    const blurPx = calculateBackgroundBlurPx(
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
    );
    const evOffset = calculateEvOffsetFromAmbient(settings, ambientEv);
    const exposureBrightness = calculateExposureBrightness(evOffset);
    const wbTint = calculateWhiteBalanceTint(
      settings.whiteBalanceK,
      ambientKelvin,
    );
    const isoNoise = calculateIsoNoise(settings.iso);

    // 1. Rebuild cached blurred + focal-compressed background plane only when needed
    const nextBgKey = `${sceneId}|${w}x${h}|${blurPx.toFixed(2)}|${compression.backgroundScale.toFixed(3)}`;
    if (nextBgKey !== this.bgCacheKey) {
      this.renderBackgroundPlane(
        sceneId,
        blurPx,
        compression.backgroundScale,
      );
      this.bgCacheKey = nextBgKey;
    }

    // 2. Rebuild cached sharp midground portrait subject plane only when needed
    const nextSubjectKey = `${sceneId}|${w}x${h}|${compression.foregroundScale.toFixed(3)}`;
    if (nextSubjectKey !== this.subjectCacheKey) {
      this.renderSubjectPlane(sceneId, compression.foregroundScale);
      this.subjectCacheKey = nextSubjectKey;
    }

    // 3. Composite all 3 depth planes onto offscreen scene buffer
    const sceneCtx = this.sceneCanvas.getContext('2d');
    if (!sceneCtx) {
      return;
    }

    sceneCtx.save();
    sceneCtx.clearRect(0, 0, w, h);

    // Plane 1: Distant Background
    sceneCtx.drawImage(this.bgCanvas, 0, 0);

    // Plane 3: Continuously Moving Element (street lane behind foreground portrait)
    const animationTime = reducedMotion ? 2.4 : elapsedSeconds;
    this.renderMovingPlane(
      sceneCtx,
      sceneId,
      animationTime,
      motion.streakPx,
      motion.trailFactor,
    );

    // Plane 2: Sharp Midground Portrait Subject
    sceneCtx.drawImage(this.subjectCanvas, 0, 0);
    sceneCtx.restore();

    // 4. Post-Pass onto visible canvas: Exposure brightness + Kelvin RGB tint + ISO grain
    targetCtx.save();
    targetCtx.clearRect(0, 0, w, h);
    targetCtx.fillStyle = '#090B0E';
    targetCtx.fillRect(0, 0, w, h);

    // Subtle handheld micro-shake cue when violating 1/f reciprocal rule
    let shakeX = 0;
    let shakeY = 0;
    if (motion.cameraShakeWarning && !reducedMotion) {
      const shakeAmp = clamp(Math.log2(settings.shutterSeconds * equivalentFocalMm + 1) * 0.85, 0.3, 2.2);
      shakeX = Math.sin(elapsedSeconds * 31.4) * shakeAmp;
      shakeY = Math.cos(elapsedSeconds * 23.7) * shakeAmp * 0.7;
    }

    const { r, g, b } = wbTint.rgb;
    const peak = Math.max(r, g, b, 0.001);
    const totalBrightness = clamp(exposureBrightness * peak, 0.04, 4.2);

    targetCtx.filter = `brightness(${totalBrightness.toFixed(3)})`;
    targetCtx.drawImage(this.sceneCanvas, shakeX, shakeY);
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

    // Soft filmic highlight bloom for strong overexposure (> +1.1 EV)
    if (evOffset > 1.1) {
      const bloomAlpha = clamp((evOffset - 1.1) * 0.16, 0, 0.72);
      targetCtx.fillStyle = `rgba(255, 255, 255, ${bloomAlpha.toFixed(3)})`;
      targetCtx.fillRect(0, 0, w, h);
    }

    // Real-time monochrome ISO sensor grain above ISO 800
    if (settings.iso > 800 && isoNoise.noiseAlpha > 0) {
      this.renderIsoGrainPass(targetCtx, isoNoise.noiseAlpha, elapsedSeconds, reducedMotion);
    }

    targetCtx.restore();
  }

  private renderBackgroundPlane(
    sceneId: SimulatorSceneId,
    blurPx: number,
    backgroundScale: number,
  ): void {
    const ctx = this.bgCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const w = this.width;
    const h = this.height;
    const scaleFactor = w / 900;
    const effectiveBlur = blurPx * scaleFactor;
    const horizonY = h * 0.62;

    // Base sky & street fill (unblurred safety edge behind filtered pass so canvas borders never bleed)
    ctx.save();
    ctx.filter = 'none';
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (sceneId === 'golden-hour-street') {
      baseGrad.addColorStop(0, '#2B4C7E');
      baseGrad.addColorStop(0.42, '#C88D68');
      baseGrad.addColorStop(0.62, '#F6C278');
      baseGrad.addColorStop(0.63, '#4B4A4E');
      baseGrad.addColorStop(1, '#2D2E33');
    } else {
      baseGrad.addColorStop(0, '#09101B');
      baseGrad.addColorStop(0.45, '#132033');
      baseGrad.addColorStop(0.62, '#1F2F45');
      baseGrad.addColorStop(0.63, '#171B22');
      baseGrad.addColorStop(1, '#0F1319');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Apply aperture blur & focal-length compression scaling anchored at horizon center
    if (effectiveBlur > 0.25) {
      ctx.filter = `blur(${effectiveBlur.toFixed(2)}px)`;
    }

    ctx.translate(w * 0.48, horizonY);
    ctx.scale(backgroundScale, backgroundScale);
    ctx.translate(-w * 0.48, -horizonY);

    if (sceneId === 'golden-hour-street') {
      this.drawGoldenHourBackground(ctx, w, h, horizonY, blurPx, scaleFactor);
    } else {
      this.drawNightCityBackground(ctx, w, h, horizonY, blurPx, scaleFactor);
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
    // Low golden setting sun glow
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

    // Distant ridge silhouette
    ctx.fillStyle = '#5D6677';
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, horizonY);
    ctx.quadraticCurveTo(w * 0.05, horizonY - h * 0.16, w * 0.35, horizonY - h * 0.07);
    ctx.quadraticCurveTo(w * 0.72, horizonY - h * 0.2, w * 1.35, horizonY - h * 0.05);
    ctx.lineTo(w * 1.35, horizonY);
    ctx.closePath();
    ctx.fill();

    // City skyline silhouettes with warm golden rim edges
    for (const b of GOLDEN_BUILDINGS) {
      const bx = b.x * w;
      const bw = b.width * w;
      const bh = b.height * h * 0.72;
      const by = horizonY - bh;

      ctx.fillStyle = b.shade;
      ctx.fillRect(bx, by, bw, bh);

      // Sun-facing rim edge
      ctx.fillStyle = 'rgba(253, 211, 128, 0.45)';
      ctx.fillRect(bx, by, Math.max(1.5, 2.5 * scaleFactor), bh);
    }

    // Boulevard tree canopies flanking left and right
    const trees = [
      { x: 0.06, y: 0.48, r: 0.12, c: '#334E3C' },
      { x: 0.18, y: 0.51, r: 0.095, c: '#3F5E46' },
      { x: 0.84, y: 0.47, r: 0.125, c: '#2E4738' },
      { x: 0.96, y: 0.5, r: 0.11, c: '#3B5642' },
    ];
    for (const tree of trees) {
      ctx.fillStyle = '#3B342E';
      ctx.fillRect(tree.x * w - 4 * scaleFactor, tree.y * h, 8 * scaleFactor, horizonY - tree.y * h + h * 0.03);
      ctx.fillStyle = tree.c;
      ctx.beginPath();
      ctx.arc(tree.x * w, tree.y * h, tree.r * w, 0, Math.PI * 2);
      ctx.fill();
    }

    // Perspective street avenue & warm golden sunlit lane markings
    ctx.fillStyle = '#3F4047';
    ctx.fillRect(-w * 0.35, horizonY, w * 1.7, h * 0.65);

    const roadGlow = ctx.createLinearGradient(0, horizonY, 0, h);
    roadGlow.addColorStop(0, 'rgba(251, 191, 110, 0.38)');
    roadGlow.addColorStop(0.55, 'rgba(180, 130, 88, 0.12)');
    roadGlow.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
    ctx.fillStyle = roadGlow;
    ctx.fillRect(-w * 0.35, horizonY, w * 1.7, h * 0.65);

    // Boulevard streetlamp posts & glowing bulbs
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

    // Specular sunlit bokeh orbs (scale subtly with aperture blur)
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
    // Distant skyline towers with lit office windows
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

    // Wet dark asphalt street with soft light reflections
    ctx.fillStyle = '#11161F';
    ctx.fillRect(-w * 0.35, horizonY, w * 1.7, h * 0.65);

    // Luminous specular city bokeh circles (pinpoint at f/16, creamy discs at f/1.4)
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

      // Subtle optical bokeh rim highlight at wide apertures
      if (blurPx >= 8) {
        ctx.strokeStyle = orb.color;
        ctx.lineWidth = 1.2 * scaleFactor;
        ctx.globalAlpha = orb.alpha * 0.35;
        ctx.stroke();
      }

      // Soft vertical wet-asphalt reflection underneath lights near horizon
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

  private renderSubjectPlane(
    sceneId: SimulatorSceneId,
    foregroundScale: number,
  ): void {
    const ctx = this.subjectCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const w = this.width;
    const h = this.height;
    const s = w / 900;

    ctx.clearRect(0, 0, w, h);

    // Subtle foreground curb / railing edge anchored at bottom-right (scales with foregroundScale)
    ctx.save();
    ctx.translate(w * 0.92, h * 0.95);
    ctx.scale(foregroundScale, foregroundScale);
    ctx.translate(-w * 0.92, -h * 0.95);
    ctx.fillStyle =
      sceneId === 'golden-hour-street'
        ? 'rgba(30, 41, 59, 0.32)'
        : 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.moveTo(w * 0.78, h);
    ctx.lineTo(w * 1.04, h * 0.84);
    ctx.lineTo(w * 1.04, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Sharp midground portrait subject anchored near the right rule-of-thirds line
    const cx = w * 0.67;
    const baseY = h * 1.01;
    const rimColor =
      sceneId === 'golden-hour-street'
        ? 'rgba(253, 214, 128, 0.88)'
        : 'rgba(186, 230, 253, 0.72)';
    const warmFillRim =
      sceneId === 'golden-hour-street'
        ? 'rgba(251, 146, 60, 0.45)'
        : 'rgba(245, 158, 11, 0.68)';

    ctx.save();

    // Coat / torso silhouette
    const coatGrad = ctx.createLinearGradient(
      cx - 110 * s,
      baseY - 260 * s,
      cx + 110 * s,
      baseY,
    );
    if (sceneId === 'golden-hour-street') {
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
    ctx.quadraticCurveTo(cx - 108 * s, baseY - 150 * s, cx - 54 * s, baseY - 188 * s);
    ctx.lineTo(cx + 58 * s, baseY - 186 * s);
    ctx.quadraticCurveTo(cx + 114 * s, baseY - 148 * s, cx + 124 * s, baseY);
    ctx.closePath();
    ctx.fill();

    // Coat lapel / collar detail
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 32 * s, baseY - 186 * s);
    ctx.lineTo(cx - 4 * s, baseY - 116 * s);
    ctx.lineTo(cx + 28 * s, baseY - 186 * s);
    ctx.stroke();

    // Camera strap accent across shoulder
    ctx.strokeStyle = sceneId === 'golden-hour-street' ? '#92400E' : '#475569';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 56 * s, baseY - 184 * s);
    ctx.quadraticCurveTo(cx - 8 * s, baseY - 92 * s, cx + 62 * s, baseY - 22 * s);
    ctx.stroke();

    // Neck
    ctx.fillStyle = sceneId === 'golden-hour-street' ? '#C99674' : '#9B755D';
    ctx.beginPath();
    ctx.roundRect(cx - 21 * s, baseY - 224 * s, 42 * s, 46 * s, 10 * s);
    ctx.fill();

    // Head (3/4 portrait profile facing softly left into the open frame)
    const headGrad = ctx.createRadialGradient(
      cx - 18 * s,
      baseY - 278 * s,
      10 * s,
      cx + 6 * s,
      baseY - 266 * s,
      72 * s,
    );
    if (sceneId === 'golden-hour-street') {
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
    ctx.ellipse(cx - 2 * s, baseY - 272 * s, 46 * s, 56 * s, -0.04, 0, Math.PI * 2);
    ctx.fill();

    // Subtle facial feature hints (brow, eye catchlight, nose bridge) to reinforce tack-sharp focus
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(cx - 22 * s, baseY - 276 * s, 3.6 * s, 2.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 23.2 * s, baseY - 277 * s, 1.1 * s, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted hair silhouette
    ctx.fillStyle = sceneId === 'golden-hour-street' ? '#27201C' : '#11131A';
    ctx.beginPath();
    ctx.moveTo(cx - 42 * s, baseY - 294 * s);
    ctx.quadraticCurveTo(cx - 46 * s, baseY - 344 * s, cx + 6 * s, baseY - 338 * s);
    ctx.quadraticCurveTo(cx + 56 * s, baseY - 330 * s, cx + 49 * s, baseY - 268 * s);
    ctx.quadraticCurveTo(cx + 46 * s, baseY - 230 * s, cx + 22 * s, baseY - 230 * s);
    ctx.quadraticCurveTo(cx + 26 * s, baseY - 276 * s, cx + 6 * s, baseY - 298 * s);
    ctx.quadraticCurveTo(cx - 16 * s, baseY - 306 * s, cx - 42 * s, baseY - 294 * s);
    ctx.closePath();
    ctx.fill();

    // Directional crisp rim-light edge along left contour of subject
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 115 * s, baseY - 12 * s);
    ctx.quadraticCurveTo(cx - 104 * s, baseY - 148 * s, cx - 54 * s, baseY - 187 * s);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 40 * s, baseY - 302 * s);
    ctx.quadraticCurveTo(cx - 50 * s, baseY - 270 * s, cx - 32 * s, baseY - 234 * s);
    ctx.stroke();

    // Subtle secondary rim highlight on opposite shoulder
    ctx.strokeStyle = warmFillRim;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 58 * s, baseY - 186 * s);
    ctx.quadraticCurveTo(cx + 106 * s, baseY - 150 * s, cx + 118 * s, baseY - 30 * s);
    ctx.stroke();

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

    // Smooth continuous left-to-right loop across the boulevard lane
    const cycleDuration = sceneId === 'golden-hour-street' ? 5.6 : 4.2;
    const progress = (elapsedSeconds % cycleDuration) / cycleDuration;
    const x = (-0.18 + progress * 1.36) * w;
    const laneY = h * 0.78;
    const streakLength = streakPx * 1.45 * s;

    if (sceneId === 'golden-hour-street') {
      const wheelAngle = elapsedSeconds * 9.5;
      const samples =
        streakPx < 1.2 ? 0 : Math.min(18, Math.max(4, Math.round(streakPx * 0.4)));

      for (let i = samples; i >= 1; i -= 1) {
        const ratio = i / (samples + 1);
        const ghostX = x - ratio * streakLength;
        const alpha = (1 - ratio) * clamp(0.18 + trailFactor * 0.34, 0.12, 0.45);
        this.drawCyclist(ctx, ghostX, laneY, s, wheelAngle - ratio * 1.4, alpha);
      }

      // Primary sharp (or softened under extreme trail) cyclist body
      const mainAlpha = streakPx > 14 ? 0.82 : 1;
      this.drawCyclist(ctx, x, laneY, s, wheelAngle, mainAlpha, trailFactor);
    } else {
      // Night City Bokeh: passing vehicle with crisp body + glowing headlight/taillight streaks
      if (streakPx >= 1.2) {
        this.drawNightLightTrails(ctx, x, laneY, s, streakLength, trailFactor);
      }
      const samples =
        streakPx < 1.2 ? 0 : Math.min(14, Math.max(3, Math.round(streakPx * 0.3)));
      for (let i = samples; i >= 1; i -= 1) {
        const ratio = i / (samples + 1);
        const ghostX = x - ratio * streakLength;
        const alpha = (1 - ratio) * clamp(0.16 + trailFactor * 0.3, 0.1, 0.4);
        this.drawNightCar(ctx, ghostX, laneY, s, alpha);
      }
      this.drawNightCar(ctx, x, laneY, s, streakPx > 14 ? 0.84 : 1);
    }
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

    // Ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 52 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels & rotating spokes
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
        ctx.lineTo(wx + Math.cos(a) * (wheelR - 2 * s), wheelY + Math.sin(a) * (wheelR - 2 * s));
        ctx.stroke();
      }
    }

    // Bicycle diamond frame (technical blue accent frame)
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

    // Rider silhouette
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    // Torso leaning forward
    ctx.beginPath();
    ctx.moveTo(-14 * s, wheelY - 32 * s);
    ctx.lineTo(4 * s, wheelY - 56 * s);
    ctx.stroke();
    // Arm to handlebars
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(2 * s, wheelY - 52 * s);
    ctx.lineTo(21 * s, wheelY - 37 * s);
    ctx.stroke();
    // Leg pedaling
    ctx.beginPath();
    ctx.moveTo(-14 * s, wheelY - 32 * s);
    ctx.lineTo(-2 * s, wheelY - 12 * s);
    ctx.stroke();
    // Helmet / head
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

    // Red taillight streak
    const redGrad = ctx.createLinearGradient(tailX - tailLen, lightY, tailX, lightY);
    redGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    redGrad.addColorStop(1, `rgba(248, 113, 113, ${(0.35 + trailFactor * 0.55).toFixed(2)})`);
    ctx.strokeStyle = redGrad;
    ctx.lineWidth = (4.5 + trailFactor * 3) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX - tailLen, lightY);
    ctx.lineTo(tailX, lightY);
    ctx.stroke();

    // Warm-white headlight streak
    const headGrad = ctx.createLinearGradient(headX - tailLen * 0.9, lightY + 2 * s, headX, lightY + 2 * s);
    headGrad.addColorStop(0, 'rgba(254, 243, 199, 0)');
    headGrad.addColorStop(1, `rgba(255, 251, 235, ${(0.35 + trailFactor * 0.5).toFixed(2)})`);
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

    // Headlight beam cone on dark road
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

    // Sleek commuter sedan chassis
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

    // Cabin windows
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-20 * s, -33 * s);
    ctx.lineTo(-8 * s, -44 * s);
    ctx.lineTo(20 * s, -44 * s);
    ctx.lineTo(32 * s, -33 * s);
    ctx.closePath();
    ctx.fill();

    // Wheels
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

    // Glowing headlight & taillight lamps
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
    const pattern = ctx.createPattern(this.noiseTile, 'repeat');
    if (!pattern) {
      return;
    }

    // Jitter tile origin each frame so grain feels live like real digital sensor readout noise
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
