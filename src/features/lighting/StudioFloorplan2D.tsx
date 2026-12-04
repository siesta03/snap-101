import { useRef, useState } from 'react';
import {
  calculateLightColorHex,
  clamp,
  STUDIO_MAX_DISTANCE_M,
  STUDIO_MIN_DISTANCE_M,
} from '../../engine';
import { useLightingStore } from '../../store';
import type { StudioLight } from '../../types/photography';

const VIEW_SIZE = 240;
const CENTER = VIEW_SIZE / 2;
const MAX_RADAR_R = 96;

const ROLE_SHORT_LABELS: Record<StudioLight['role'], string> = {
  key: 'K',
  fill: 'F',
  rim: 'R',
  background: 'B',
};

function lightToRadarXY(light: StudioLight): { x: number; y: number } {
  const azRad = (light.angleDeg * Math.PI) / 180;
  const normalizedR =
    (clamp(light.distanceM, STUDIO_MIN_DISTANCE_M, STUDIO_MAX_DISTANCE_M) /
      STUDIO_MAX_DISTANCE_M) *
    MAX_RADAR_R;
  return {
    x: CENTER + normalizedR * Math.sin(azRad),
    y: CENTER + normalizedR * Math.cos(azRad),
  };
}

export function StudioFloorplan2D() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const lights = useLightingStore((state) => state.lights);
  const selectedLightId = useLightingStore((state) => state.selectedLightId);
  const selectLight = useLightingStore((state) => state.selectLight);
  const updateLight = useLightingStore((state) => state.updateLight);

  const updateLightFromPointer = (
    lightId: string,
    clientX: number,
    clientY: number,
  ) => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const svgX = ((clientX - rect.left) / rect.width) * VIEW_SIZE;
    const svgY = ((clientY - rect.top) / rect.height) * VIEW_SIZE;
    const dx = svgX - CENTER;
    const dy = svgY - CENTER;

    const angleDeg = Math.round((Math.atan2(dx, dy) * 180) / Math.PI);
    const pixelDist = Math.hypot(dx, dy);
    const distanceM = clamp(
      (pixelDist / MAX_RADAR_R) * STUDIO_MAX_DISTANCE_M,
      STUDIO_MIN_DISTANCE_M,
      STUDIO_MAX_DISTANCE_M,
    );

    updateLight(lightId, { angleDeg, distanceM });
  };

  const handleLightPointerDown = (
    lightId: string,
    event: React.PointerEvent<SVGGElement>,
  ) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    selectLight(lightId);
    setDraggingId(lightId);
  };

  const handleLightPointerMove = (
    lightId: string,
    event: React.PointerEvent<SVGGElement>,
  ) => {
    if (draggingId !== lightId) {
      return;
    }
    updateLightFromPointer(lightId, event.clientX, event.clientY);
  };

  const handleLightPointerUp = (
    lightId: string,
    event: React.PointerEvent<SVGGElement>,
  ) => {
    if (draggingId === lightId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setDraggingId(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15 shadow-md">
      <div className="flex items-center justify-between gap-2 pb-2">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
          Top-Down Floorplan
        </p>
        <span className="font-mono text-[10px] text-slate-400">
          Drag K / F / R
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
        role="img"
        aria-label="Top-down 2D studio floorplan showing subject, camera, and movable Key, Fill, and Rim lights"
        style={{ touchAction: 'none' }}
        className="mx-auto block aspect-square w-full max-w-[16rem] select-none rounded-2xl bg-darkroom-elevated ring-1 ring-white/10"
      >
        {/* Concentric distance rings (1m, 2m, 3m) */}
        {[1, 2, 3].map((meters) => {
          const r = (meters / STUDIO_MAX_DISTANCE_M) * MAX_RADAR_R;
          return (
            <g key={meters}>
              <circle
                cx={CENTER}
                cy={CENTER}
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1"
              />
              <text
                x={CENTER + 4}
                y={CENTER - r + 10}
                fill="rgba(148,163,184,0.65)"
                fontSize="8"
                fontFamily="monospace"
              >
                {meters}m
              </text>
            </g>
          );
        })}

        {/* Studio cardinal axes */}
        <g stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3">
          <line x1={CENTER} y1="16" x2={CENTER} y2={VIEW_SIZE - 16} />
          <line x1="16" y1={CENTER} x2={VIEW_SIZE - 16} y2={CENTER} />
        </g>

        {/* Light cones pointing from each enabled light toward subject */}
        {lights.map((light) => {
          if (!light.enabled) {
            return null;
          }
          const pos = lightToRadarXY(light);
          const colorHex = calculateLightColorHex(
            light.kelvin,
            light.gelColorHex,
          );
          const dx = CENTER - pos.x;
          const dy = CENTER - pos.y;
          const len = Math.max(Math.hypot(dx, dy), 1);
          const perpX = (-dy / len) * (14 + light.softness * 14);
          const perpY = (dx / len) * (14 + light.softness * 14);

          return (
            <polygon
              key={`${light.id}-cone`}
              points={`${pos.x},${pos.y} ${CENTER + perpX},${CENTER + perpY} ${CENTER - perpX},${CENTER - perpY}`}
              fill={colorHex}
              opacity={light.id === selectedLightId ? 0.24 : 0.13}
            />
          );
        })}

        {/* Centered Subject Bust Icon facing downward (toward Camera at 0°) */}
        <g>
          <ellipse
            cx={CENTER}
            cy={CENTER - 2}
            rx="14"
            ry="8"
            fill="#475569"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="7.5"
            fill="#CBD5E1"
            stroke="#0F172A"
            strokeWidth="1"
          />
          {/* Nose direction pointer toward front camera (+Z / bottom) */}
          <polygon
            points={`${CENTER - 3},${CENTER + 7} ${CENTER + 3},${CENTER + 7} ${CENTER},${CENTER + 12}`}
            fill="#F8FAFC"
          />
        </g>

        {/* Camera Icon at 0° Front (bottom of floorplan) */}
        <g transform={`translate(${CENTER}, ${VIEW_SIZE - 17})`}>
          <rect
            x="-12"
            y="-7"
            width="24"
            height="14"
            rx="3.5"
            fill="#2563EB"
            stroke="#93C5FD"
            strokeWidth="1"
          />
          <polygon points="-4,-7 4,-7 0,-12" fill="#93C5FD" />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="7"
            fontWeight="700"
            fontFamily="monospace"
          >
            CAM
          </text>
        </g>

        {/* Interactive Draggable Light Nodes */}
        {lights.map((light) => {
          const pos = lightToRadarXY(light);
          const colorHex = calculateLightColorHex(
            light.kelvin,
            light.gelColorHex,
          );
          const isSelected = light.id === selectedLightId;

          return (
            <g
              key={light.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              onPointerDown={(event) => handleLightPointerDown(light.id, event)}
              onPointerMove={(event) => handleLightPointerMove(light.id, event)}
              onPointerUp={(event) => handleLightPointerUp(light.id, event)}
              onPointerCancel={(event) => handleLightPointerUp(light.id, event)}
              className={
                draggingId === light.id ? 'cursor-grabbing' : 'cursor-grab'
              }
            >
              {isSelected ? (
                <circle
                  r="16"
                  fill="none"
                  stroke="#60A5FA"
                  strokeWidth="1.8"
                  strokeDasharray="3 2"
                />
              ) : null}
              <circle
                r="11.5"
                fill={light.enabled ? colorHex : '#1E293B'}
                stroke={isSelected ? '#FFFFFF' : '#94A3B8'}
                strokeWidth={isSelected ? 2 : 1.2}
                opacity={light.enabled ? 1 : 0.65}
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fill={light.enabled ? '#0F172A' : '#CBD5E1'}
                fontSize="10"
                fontWeight="700"
                fontFamily="monospace"
              >
                {ROLE_SHORT_LABELS[light.role]}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Compact legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-slate-300">
        {lights.map((light) => (
          <button
            key={light.id}
            type="button"
            onClick={() => selectLight(light.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors ${
              light.id === selectedLightId
                ? 'bg-accent/90 text-white'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <span className="font-bold">{ROLE_SHORT_LABELS[light.role]}</span>
            <span>
              {light.enabled
                ? `${light.angleDeg}° · ${light.distanceM.toFixed(1)}m`
                : 'Off'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
