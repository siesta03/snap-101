import type { PoseSilhouetteId } from '../../types/photography';

interface PoseSilhouetteProps {
  silhouetteId: PoseSilhouetteId;
  overlayMode?: boolean;
}

const GUIDE = '#60A5FA';
const ACCENT = '#FBBF24';

export function PoseSilhouette({
  silhouetteId,
  overlayMode = false,
}: PoseSilhouetteProps) {
  const fill = overlayMode
    ? 'rgba(226, 232, 240, 0.08)'
    : 'rgba(226, 232, 240, 0.2)';
  const stroke = overlayMode
    ? 'rgba(255, 255, 255, 0.92)'
    : 'rgba(241, 245, 249, 0.85)';

  return (
    <svg
      viewBox="0 0 220 150"
      aria-hidden="true"
      className="h-full w-full"
    >
      {/* Subtle darkroom framing cross-guides */}
      <g
        stroke={
          overlayMode ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)'
        }
        strokeWidth="0.75"
      >
        <line x1="73" y1="0" x2="73" y2="150" />
        <line x1="147" y1="0" x2="147" y2="150" />
        <line x1="0" y1="50" x2="220" y2="50" />
        <line x1="0" y1="100" x2="220" y2="100" />
      </g>

      {renderSilhouetteShape(silhouetteId, fill, stroke)}
    </svg>
  );
}

function renderSilhouetteShape(
  id: PoseSilhouetteId,
  fill: string,
  stroke: string,
) {
  switch (id) {
    case 'solo-weight-shift':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="110" cy="34" r="14" />
          <path d="M 86 64 Q 110 52 138 68 L 130 144 L 84 144 Z" />
          {/* 45-degree shoulder tilt & back-foot weight cue */}
          <line
            x1="80"
            y1="68"
            x2="144"
            y2="60"
            stroke={GUIDE}
            strokeDasharray="3 3"
            strokeWidth="1.5"
          />
          <path
            d="M 110 112 L 96 138"
            stroke={ACCENT}
            strokeWidth="1.8"
            fill="none"
          />
        </g>
      );

    case 'solo-over-shoulder':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="104" cy="38" r="15" />
          <path d="M 74 72 Q 108 56 148 76 L 142 146 L 74 146 Z" />
          {/* Dropped near shoulder curve & chin turn arc */}
          <path
            d="M 88 76 Q 118 82 140 66"
            stroke={GUIDE}
            strokeWidth="1.6"
            fill="none"
            strokeDasharray="3 3"
          />
          <path
            d="M 92 44 Q 102 52 114 44"
            stroke={ACCENT}
            strokeWidth="1.6"
            fill="none"
          />
        </g>
      );

    case 'solo-wall-lean':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Wall reference line */}
          <line
            x1="148"
            y1="14"
            x2="148"
            y2="142"
            stroke={GUIDE}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle cx="118" cy="28" r="11" />
          <path d="M 104 46 L 136 44 L 138 92 L 104 92 Z" />
          {/* Crossed ankles & relaxed pocket arm */}
          <path
            d="M 112 92 L 106 140 M 128 92 L 100 136"
            fill="none"
            strokeWidth="3.5"
          />
          <path
            d="M 104 52 Q 90 74 106 86"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2"
          />
        </g>
      );

    case 'solo-golden-walk':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Golden-hour rim sun behind shoulder */}
          <circle
            cx="154"
            cy="28"
            r="11"
            fill="rgba(251,191,36,0.22)"
            stroke={ACCENT}
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle cx="106" cy="36" r="14" />
          <path d="M 80 68 Q 108 54 136 68 L 140 144 L 78 144 Z" />
          {/* Far hand tucking hair gently behind ear */}
          <path
            d="M 134 72 Q 148 56 120 40"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2.2"
          />
          <line
            x1="62"
            y1="136"
            x2="162"
            y2="112"
            stroke={GUIDE}
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'couple-forehead-close':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Partner Left */}
          <circle cx="94" cy="40" r="13" />
          <path d="M 64 146 Q 68 74 96 62 L 110 66 L 106 146 Z" />
          {/* Partner Right */}
          <circle cx="122" cy="43" r="13" />
          <path d="M 112 68 L 128 64 Q 154 76 158 146 L 114 146 Z" />
          {/* Connection spark between foreheads */}
          <circle cx="108" cy="39" r="3" fill={ACCENT} stroke="none" />
          <path
            d="M 88 30 Q 108 20 128 32"
            stroke={GUIDE}
            strokeWidth="1.5"
            fill="none"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'couple-studio-stool':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Studio stool */}
          <path
            d="M 94 110 L 140 110 M 102 110 L 98 142 M 132 110 L 136 142"
            fill="none"
            stroke={GUIDE}
            strokeWidth="1.6"
          />
          {/* Standing partner slightly leaning in behind */}
          <circle cx="94" cy="30" r="12" />
          <path d="M 74 48 L 108 50 L 106 108 L 72 108 Z" />
          {/* Seated partner nested on stool front */}
          <circle cx="120" cy="46" r="12" />
          <path d="M 102 64 L 136 64 L 140 108 L 102 108 Z" />
          {/* Warm shoulder drape arm */}
          <path
            d="M 88 54 Q 112 72 134 66"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2.2"
          />
        </g>
      );

    case 'couple-walk-glance':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Left walking partner */}
          <circle cx="84" cy="30" r="10" />
          <path d="M 74 44 L 94 46 L 92 90 L 72 90 Z" />
          <path
            d="M 78 90 L 68 138 M 88 90 L 98 136"
            fill="none"
            strokeWidth="3"
          />
          {/* Right walking partner */}
          <circle cx="134" cy="34" r="10" />
          <path d="M 124 48 L 144 48 L 146 92 L 124 92 Z" />
          <path
            d="M 128 92 L 118 138 M 140 92 L 152 138"
            fill="none"
            strokeWidth="3"
          />
          {/* Linked hands arc */}
          <path
            d="M 94 60 Q 109 82 124 62"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2.2"
          />
          {/* Forward motion diagonal */}
          <line
            x1="56"
            y1="142"
            x2="168"
            y2="142"
            stroke={GUIDE}
            strokeWidth="1.3"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'couple-seated-wrap':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Bench line */}
          <line
            x1="54"
            y1="112"
            x2="168"
            y2="112"
            stroke={GUIDE}
            strokeWidth="1.5"
          />
          {/* Back partner */}
          <circle cx="94" cy="36" r="12" />
          <path d="M 76 54 L 110 56 L 112 110 L 74 110 Z" />
          {/* Front partner nested inside */}
          <circle cx="122" cy="48" r="12" />
          <path d="M 106 66 L 138 66 L 142 110 L 106 110 Z" />
          {/* Wrapping arm triangle */}
          <path
            d="M 88 64 Q 112 90 134 84"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2.2"
          />
        </g>
      );

    case 'grad-scroll-diagonal':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Mortarboard cap & tassel */}
          <polygon points="88,24 110,16 132,24 110,31" fill={fill} />
          <path d="M 130 25 L 134 40" stroke={ACCENT} strokeWidth="2" />
          <circle cx="110" cy="40" r="12" />
          {/* Structured graduation gown & stole */}
          <path d="M 78 64 Q 110 52 142 64 L 152 146 L 68 146 Z" />
          <path
            d="M 96 60 L 102 118 M 124 60 L 118 118"
            stroke={GUIDE}
            strokeWidth="2"
            fill="none"
          />
          {/* Diagonal diploma scroll */}
          <line
            x1="88"
            y1="106"
            x2="132"
            y2="88"
            stroke={ACCENT}
            strokeWidth="5"
          />
        </g>
      );

    case 'grad-studio-chair':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Studio posing stool */}
          <path
            d="M 84 108 L 136 108 M 92 108 L 88 142 M 128 108 L 132 142"
            fill="none"
            stroke={GUIDE}
            strokeWidth="1.5"
          />
          {/* Mortarboard & graduate seated tall */}
          <polygon points="90,22 112,15 134,22 112,29" fill={fill} />
          <circle cx="112" cy="38" r="11" />
          <path d="M 86 58 Q 112 48 136 58 L 142 108 L 82 108 Z" />
          {/* Diploma folder resting diagonally across lap */}
          <rect
            x="92"
            y="84"
            width="42"
            height="16"
            rx="2"
            transform="rotate(-12 113 92)"
            fill="rgba(251,191,36,0.22)"
            stroke={ACCENT}
            strokeWidth="2"
          />
        </g>
      );

    case 'grad-cap-toss':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Airborne cap high in frame */}
          <polygon
            points="104,20 124,10 144,18 124,28"
            fill="rgba(251,191,36,0.32)"
            stroke={ACCENT}
          />
          <path
            d="M 110 46 L 122 26"
            stroke={GUIDE}
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          {/* Celebrating graduate */}
          <circle cx="106" cy="58" r="10" />
          <path d="M 92 72 L 120 72 L 128 140 L 84 140 Z" />
          {/* Raised arms V */}
          <path
            d="M 92 76 L 68 42 M 120 76 L 146 44"
            fill="none"
            strokeWidth="3"
          />
        </g>
      );

    case 'grad-stole-step':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Campus steps */}
          <path
            d="M 48 136 L 104 136 L 104 122 L 172 122"
            fill="none"
            stroke={GUIDE}
            strokeWidth="1.5"
          />
          <polygon points="94,20 112,14 130,20 112,26" />
          <circle cx="112" cy="34" r="10" />
          <path d="M 96 50 L 128 50 L 134 114 L 90 114 Z" />
          {/* Staggered legs on step */}
          <path
            d="M 102 114 L 96 135 M 122 114 L 126 122"
            fill="none"
            strokeWidth="3.5"
          />
          {/* Stole hands hold */}
          <path
            d="M 96 54 Q 82 70 100 72 M 128 54 Q 142 70 124 72"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2"
          />
        </g>
      );

    case 'editorial-triangle-power':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="110" cy="26" r="10" />
          <path d="M 96 42 L 126 42 L 122 88 L 96 88 Z" />
          {/* Sculpted triangle arm on hip */}
          <path
            d="M 126 46 L 148 68 L 124 84"
            fill="rgba(96,165,250,0.22)"
            stroke={GUIDE}
            strokeWidth="2.2"
          />
          {/* Wide editorial power stance */}
          <path
            d="M 100 88 L 82 140 M 118 88 L 138 140"
            fill="none"
            strokeWidth="3.5"
          />
          <path d="M 96 46 L 86 88" fill="none" strokeWidth="2.5" />
        </g>
      );

    case 'editorial-jawline-frame':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Close-up portrait bust */}
          <ellipse cx="112" cy="54" rx="22" ry="28" />
          <path d="M 74 146 Q 82 98 112 96 Q 144 98 152 146 Z" />
          {/* Slender hand framing jawline */}
          <path
            d="M 74 132 L 88 86 L 96 66"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2.4"
          />
          <circle cx="96" cy="64" r="2.5" fill={ACCENT} stroke="none" />
          <line
            x1="68"
            y1="50"
            x2="156"
            y2="50"
            stroke={GUIDE}
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'editorial-seated-lean':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Minimal stool */}
          <path
            d="M 88 102 L 130 102 M 96 102 L 92 140 M 122 102 L 126 140"
            fill="none"
            stroke={GUIDE}
            strokeWidth="1.5"
          />
          {/* Leaning forward upper body */}
          <circle cx="122" cy="34" r="11" />
          <path d="M 102 52 L 128 52 L 116 98 L 90 98 Z" />
          {/* Diagonal extended leg + tucked leg */}
          <path
            d="M 114 96 L 154 138 M 96 98 L 82 136"
            fill="none"
            strokeWidth="3.5"
          />
          {/* Forward lean axis */}
          <line
            x1="94"
            y1="96"
            x2="128"
            y2="40"
            stroke={ACCENT}
            strokeWidth="1.6"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'editorial-archway-stride':
      return (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Subtle architectural archway behind */}
          <path
            d="M 56 142 L 56 48 Q 110 8 164 48 L 164 142"
            fill="none"
            stroke={GUIDE}
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <circle cx="114" cy="28" r="10" />
          <path d="M 98 44 L 128 46 L 122 92 L 92 92 Z" />
          {/* Oversized diagonal mid-stride legs */}
          <path
            d="M 100 92 L 76 138 M 118 92 L 146 138"
            fill="none"
            strokeWidth="3.5"
          />
          {/* Trailing swinging arm creating negative space */}
          <path
            d="M 96 50 L 78 82"
            fill="none"
            stroke={ACCENT}
            strokeWidth="2.4"
          />
        </g>
      );
  }
}
