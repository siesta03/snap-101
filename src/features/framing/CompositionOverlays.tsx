import { memo } from 'react';
import type { CompositionGuideType } from '../../types/photography';

interface CompositionOverlaysProps {
  guide: CompositionGuideType;
  flipSpiralH?: boolean;
  flipSpiralV?: boolean;
}

export const CompositionOverlays = memo(function CompositionOverlays({
  guide,
  flipSpiralH = false,
  flipSpiralV = false,
}: CompositionOverlaysProps) {
  if (guide === 'none') {
    return null;
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 200"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {guide === 'rule-of-thirds' ? (
        <g stroke="rgba(255, 255, 255, 0.58)" strokeWidth="0.9" fill="none">
          <line x1="100" y1="0" x2="100" y2="200" />
          <line x1="200" y1="0" x2="200" y2="200" />
          <line x1="0" y1="66.67" x2="300" y2="66.67" />
          <line x1="0" y1="133.33" x2="300" y2="133.33" />
          {/* 4 power-point intersection rings */}
          <circle cx="100" cy="66.67" r="4.5" stroke="#60A5FA" strokeWidth="1.2" />
          <circle cx="200" cy="66.67" r="4.5" stroke="#60A5FA" strokeWidth="1.2" />
          <circle cx="100" cy="133.33" r="4.5" stroke="#60A5FA" strokeWidth="1.2" />
          <circle cx="200" cy="133.33" r="4.5" stroke="#60A5FA" strokeWidth="1.2" />
        </g>
      ) : null}

      {guide === 'fibonacci-spiral' ? (
        <g
          transform={`translate(${flipSpiralH ? 300 : 0}, ${flipSpiralV ? 200 : 0}) scale(${flipSpiralH ? -1 : 1}, ${flipSpiralV ? -1 : 1})`}
          fill="none"
        >
          {/* Golden ratio structural rectangles curling into (185.4, 76.4) => (0.618, 0.382) */}
          <g stroke="rgba(255, 255, 255, 0.3)" strokeWidth="0.75">
            <line x1="185.4" y1="0" x2="185.4" y2="200" />
            <line x1="185.4" y1="123.6" x2="300" y2="123.6" />
            <line x1="229.2" y1="0" x2="229.2" y2="123.6" />
            <line x1="185.4" y1="76.4" x2="229.2" y2="76.4" />
          </g>
          {/* Smooth Fibonacci Golden Spiral curve terminating in the upper-right curl */}
          <path
            d="M 0 200 A 185.4 200 0 0 1 185.4 0 A 114.6 123.6 0 0 1 300 123.6 A 70.8 76.4 0 0 1 229.2 200 M 300 123.6 A 70.8 76.4 0 0 0 229.2 47.2 A 43.8 47.2 0 0 0 185.4 94.4 A 27 29.2 0 0 0 212.4 123.6"
            stroke="rgba(253, 224, 71, 0.82)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle
            cx="185.4"
            cy="76.4"
            r="5"
            stroke="#FBBF24"
            strokeWidth="1.3"
          />
        </g>
      ) : null}

      {guide === 'diagonal-triangles' ? (
        <g stroke="rgba(255, 255, 255, 0.56)" strokeWidth="0.9" fill="none">
          {/* Primary corner-to-corner diagonals */}
          <line x1="0" y1="0" x2="300" y2="200" />
          <line x1="300" y1="0" x2="0" y2="200" />
          {/* Reciprocal dynamic symmetry lines */}
          <line
            x1="0"
            y1="200"
            x2="133.33"
            y2="0"
            stroke="rgba(147, 197, 253, 0.55)"
            strokeDasharray="3 3"
          />
          <line
            x1="300"
            y1="0"
            x2="166.67"
            y2="200"
            stroke="rgba(147, 197, 253, 0.55)"
            strokeDasharray="3 3"
          />
        </g>
      ) : null}

      {guide === 'center-symmetry' ? (
        <g fill="none">
          <line
            x1="150"
            y1="0"
            x2="150"
            y2="200"
            stroke="rgba(255, 255, 255, 0.72)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <line
            x1="0"
            y1="100"
            x2="300"
            y2="100"
            stroke="rgba(255, 255, 255, 0.72)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          {/* Flanking balance quarters */}
          <line
            x1="75"
            y1="0"
            x2="75"
            y2="200"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="0.7"
          />
          <line
            x1="225"
            y1="0"
            x2="225"
            y2="200"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="0.7"
          />
          {/* Dead-center bullseye crosshair */}
          <circle cx="150" cy="100" r="10" stroke="#60A5FA" strokeWidth="1.3" />
          <circle cx="150" cy="100" r="2.2" fill="#60A5FA" />
        </g>
      ) : null}

      {guide === 'portrait-headroom' ? (
        <g fill="none">
          {/* Ideal crown headroom margin band (8%..22% from top) */}
          <rect
            x="0"
            y="16"
            width="300"
            height="28"
            fill="rgba(96, 165, 250, 0.16)"
          />
          <line
            x1="0"
            y1="16"
            x2="300"
            y2="16"
            stroke="rgba(96, 165, 250, 0.65)"
            strokeWidth="0.85"
            strokeDasharray="4 3"
          />
          <line
            x1="0"
            y1="44"
            x2="300"
            y2="44"
            stroke="rgba(96, 165, 250, 0.65)"
            strokeWidth="0.85"
            strokeDasharray="4 3"
          />
          {/* Upper-third eye-line guide */}
          <line
            x1="0"
            y1="66.67"
            x2="300"
            y2="66.67"
            stroke="rgba(253, 224, 71, 0.85)"
            strokeWidth="1.2"
          />
          {/* Subtle vertical thirds */}
          <line
            x1="100"
            y1="0"
            x2="100"
            y2="200"
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="0.75"
          />
          <line
            x1="200"
            y1="0"
            x2="200"
            y2="200"
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="0.75"
          />
        </g>
      ) : null}
    </svg>
  );
});
