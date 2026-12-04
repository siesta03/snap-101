import { memo } from 'react';
import type { FramingSceneId } from '../../data';

interface SampleSceneArtProps {
  sceneId: FramingSceneId;
}

export const SampleSceneArt = memo(function SampleSceneArt({
  sceneId,
}: SampleSceneArtProps) {
  switch (sceneId) {
    case 'street-portrait':
      return <StreetPortraitScene />;
    case 'boulevard-musician':
      return <BoulevardMusicianScene />;
    case 'glass-arcade':
      return <GlassArcadeScene />;
  }
});

/**
 * 16:10 (1600x1000) Portrait scene facing RIGHT.
 * Eyes at (704, 450) => (0.44, 0.45); Crown at y = 340 => 0.34.
 */
function StreetPortraitScene() {
  return (
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-full w-full select-none"
    >
      <defs>
        <linearGradient id="sp-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E3A5F" />
          <stop offset="48%" stopColor="#8C7A6B" />
          <stop offset="100%" stopColor="#E6B67A" />
        </linearGradient>
        <radialGradient id="sp-sun" cx="76%" cy="34%" r="36%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#FDBA74" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FDBA74" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sp-coat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Sky & Golden Light */}
      <rect width="1600" height="1000" fill="url(#sp-sky)" />
      <rect width="1600" height="1000" fill="url(#sp-sun)" />

      {/* Distant boulevard architecture */}
      <g fill="#334155" opacity="0.55">
        <rect x="60" y="340" width="150" height="360" />
        <rect x="230" y="280" width="170" height="420" />
        <rect x="940" y="360" width="140" height="340" />
        <rect x="1110" y="290" width="180" height="410" />
        <rect x="1320" y="350" width="200" height="350" />
      </g>

      {/* Soft sunlit bokeh circles opening into lead room on the right */}
      <g opacity="0.45">
        <circle cx="1040" cy="310" r="36" fill="#FEF3C7" />
        <circle cx="1165" cy="420" r="24" fill="#FDE68A" />
        <circle cx="1280" cy="270" r="44" fill="#FFFBEB" />
        <circle cx="1390" cy="460" r="30" fill="#FDBA74" />
        <circle cx="240" cy="440" r="28" fill="#FDE68A" />
      </g>

      {/* Street & receding sidewalk perspective lines */}
      <rect x="0" y="680" width="1600" height="320" fill="#2A2F38" />
      <path d="M 0 820 L 1600 695 L 1600 725 L 0 910 Z" fill="#3C424F" />

      {/* Midground Portrait Subject facing RIGHT (crown y=340, eye at 704,450) */}
      <g>
        {/* Shoulders & coat */}
        <path
          d="M 520 1000 Q 535 720 620 620 L 765 620 Q 845 715 860 1000 Z"
          fill="url(#sp-coat)"
        />
        {/* Coat lapel */}
        <path
          d="M 650 622 L 705 745 L 748 622"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="5"
        />
        {/* Neck */}
        <rect x="652" y="540" width="76" height="90" rx="22" fill="#C48B68" />
        {/* Head */}
        <ellipse cx="690" cy="452" rx="82" ry="102" fill="#DC9F7A" />
        {/* Hair contour (crown top at y = 340) */}
        <path
          d="M 610 432 Q 604 340 694 340 Q 770 342 762 418 Q 730 390 688 398 Q 645 408 634 482 Q 608 470 610 432 Z"
          fill="#1F1A17"
        />
        {/* Eye looking RIGHT at exact focal coordinate (704, 450) */}
        <ellipse cx="704" cy="450" rx="9" ry="6.5" fill="#1E293B" />
        <circle cx="707" cy="448" r="2.8" fill="#FFFFFF" />
        {/* Subtle profile nose & warm golden rim light */}
        <path
          d="M 762 456 Q 782 478 764 494"
          fill="none"
          stroke="#B57A57"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 760 398 Q 780 456 756 520"
          fill="none"
          stroke="#FDE68A"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.78"
        />
      </g>
    </svg>
  );
}

/**
 * 16:10 (1600x1000) Boulevard Musician scene for Golden Spiral challenge.
 * Subject focal point at (768, 480) => (0.48, 0.48); Crown at y = 350 => 0.35.
 */
function BoulevardMusicianScene() {
  return (
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-full w-full select-none"
    >
      <defs>
        <linearGradient id="bm-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B2A41" />
          <stop offset="58%" stopColor="#3B5370" />
          <stop offset="100%" stopColor="#D8A47F" />
        </linearGradient>
      </defs>

      <rect width="1600" height="1000" fill="url(#bm-sky)" />

      {/* Sweeping boulevard café facade & warm arches curving in from left */}
      <path
        d="M 0 210 Q 420 265 920 420 L 920 710 L 0 710 Z"
        fill="#273449"
      />
      <g fill="#FDE68A" opacity="0.28">
        <path d="M 90 690 L 90 420 Q 170 350 250 420 L 250 690 Z" />
        <path d="M 320 690 L 320 450 Q 390 390 460 450 L 460 690 Z" />
        <path d="M 530 690 L 530 480 Q 590 430 650 480 L 650 690 Z" />
      </g>

      {/* Cobblestone avenue leading from lower-left toward focal musician */}
      <rect x="0" y="680" width="1600" height="320" fill="#232934" />
      <path
        d="M 0 980 Q 360 800 760 695 L 1060 695 Q 640 825 220 1000 Z"
        fill="#333C4D"
      />

      {/* Overhead string lights guiding the eye from left into the spiral curl */}
      <path
        d="M 0 180 Q 420 300 840 230 Q 1240 175 1600 280"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="3"
      />
      {[120, 260, 410, 560, 720, 890, 1080, 1270, 1450].map((cx, idx) => (
        <circle
          key={cx}
          cx={cx}
          cy={205 + Math.sin(idx * 0.7) * 42}
          r="10"
          fill="#FEF3C7"
          opacity="0.88"
        />
      ))}

      {/* Street Musician seated on stool (crown y=350, focal face at 768,480) */}
      <g>
        {/* Stool */}
        <path
          d="M 730 740 L 712 885 M 825 740 L 844 885 M 705 740 L 850 740"
          stroke="#475569"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Torso & legs */}
        <path
          d="M 710 565 Q 765 535 835 568 L 850 740 L 698 740 Z"
          fill="#1E293B"
        />
        <path
          d="M 712 730 L 640 870 M 825 730 L 795 885"
          stroke="#0F172A"
          strokeWidth="34"
          strokeLinecap="round"
        />
        {/* Head (top at y=350, eye/face focal at 768,480) */}
        <ellipse cx="772" cy="456" rx="56" ry="68" fill="#D49B78" />
        <path
          d="M 718 426 Q 724 350 784 350 Q 838 354 832 426 Q 795 398 718 426 Z"
          fill="#1F242D"
        />
        {/* Acoustic guitar cradled diagonally */}
        <ellipse
          cx="775"
          cy="642"
          rx="58"
          ry="44"
          transform="rotate(-18 775 642)"
          fill="#B45309"
          stroke="#FDE68A"
          strokeWidth="4"
        />
        <circle cx="772" cy="640" r="14" fill="#451A03" />
        <path
          d="M 728 656 L 615 696"
          stroke="#78350F"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * 16:10 (1600x1000) Architectural Glass Arcade scene.
 * Vanishing point intentionally off-center at (928, 420) => (0.58, 0.42).
 */
function GlassArcadeScene() {
  const vx = 928;
  const vy = 420;

  return (
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-full w-full select-none"
    >
      <defs>
        <radialGradient id="ga-glow" cx="58%" cy="42%" r="48%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="35%" stopColor="#93C5FD" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#1E293B" />
        </radialGradient>
      </defs>

      <rect width="1600" height="1000" fill="url(#ga-glow)" />

      {/* Converging floor, wall, and skylight diagonals into vanishing point (928, 420) */}
      <polygon
        points={`0,1000 1600,1000 ${vx},${vy}`}
        fill="#1E293B"
        opacity="0.88"
      />
      <polygon
        points={`0,0 1600,0 ${vx},${vy}`}
        fill="#334155"
        opacity="0.42"
      />

      {/* Strong diagonal architectural leading lines */}
      <g stroke="rgba(255,255,255,0.42)" strokeWidth="4">
        <line x1="0" y1="0" x2={vx} y2={vy} />
        <line x1="1600" y1="0" x2={vx} y2={vy} />
        <line x1="0" y1="1000" x2={vx} y2={vy} />
        <line x1="1600" y1="1000" x2={vx} y2={vy} />
        <line x1="360" y1="0" x2={vx} y2={vy} strokeOpacity="0.28" />
        <line x1="1420" y1="0" x2={vx} y2={vy} strokeOpacity="0.28" />
        <line x1="320" y1="1000" x2={vx} y2={vy} strokeOpacity="0.32" />
        <line x1="1460" y1="1000" x2={vx} y2={vy} strokeOpacity="0.32" />
      </g>

      {/* Concentric vaulted steel arcade ribs centered on (928, 420) */}
      {[0.14, 0.28, 0.48, 0.74, 1.05].map((scale) => {
        const halfW = 680 * scale;
        const archH = 440 * scale;
        const bottomY = vy + 460 * scale;
        return (
          <path
            key={scale}
            d={`M ${vx - halfW} ${bottomY} L ${vx - halfW} ${vy - archH * 0.25} Q ${vx} ${vy - archH * 1.15} ${vx + halfW} ${vy - archH * 0.25} L ${vx + halfW} ${bottomY}`}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={Math.max(2.5, 10 * scale)}
            strokeOpacity={0.28 + scale * 0.45}
          />
        );
      })}

      {/* Central glowing atrium portal at exact vanishing point (928, 420) */}
      <circle cx={vx} cy={vy} r="28" fill="#FFFBEB" opacity="0.92" />
      <circle
        cx={vx}
        cy={vy}
        r="52"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="3"
      />
    </svg>
  );
}
