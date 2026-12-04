import { Crosshair } from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import { getSimulatorScene } from '../../data';
import { useCameraStore } from '../../store';
import type { FocusPlane } from '../../types/photography';

const FOCUS_PLANES: readonly { id: FocusPlane; label: string }[] = [
  { id: 'foreground', label: 'Foreground' },
  { id: 'subject', label: 'Subject' },
  { id: 'midground', label: 'Midground' },
  { id: 'background', label: 'Background' },
];

export function FocusZoneBar() {
  const activeSceneId = useCameraStore((state) => state.activeSceneId);
  const focusPlane = useCameraStore((state) => state.focusPlane);
  const setFocusPlane = useCameraStore((state) => state.setFocusPlane);

  const scene = getSimulatorScene(activeSceneId);
  const availablePlanes = FOCUS_PLANES.filter((item) =>
    scene.focusPlanes.includes(item.id),
  );

  return (
    <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-ink">
        <Crosshair aria-hidden="true" className="h-4 w-4 text-accent" />
        <span>Focus Zone</span>
        <span className="hidden text-[11px] font-normal text-ink-muted sm:inline">
          (or click anywhere in viewfinder)
        </span>
      </div>

      <div
        role="group"
        aria-label="Focus zone selection"
        className="flex flex-wrap items-center gap-1.5"
      >
        {availablePlanes.map((item) => {
          const active = focusPlane === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFocusPlane(item.id)}
              className={`min-h-8 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-accent text-white shadow-xs'
                  : 'bg-panel text-ink-muted ring-1 ring-slate-700/80 hover:bg-slate-800/80 hover:text-ink'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`ml-1.5 hidden text-[10px] font-normal sm:inline ${
                  active ? 'text-blue-100' : 'text-ink-muted'
                }`}
              >
                · {scene.planeLabels[item.id]}
              </span>
            </button>
          );
        })}
      </div>
    </SurfaceCard>
  );
}
