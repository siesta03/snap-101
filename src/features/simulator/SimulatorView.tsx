import { DarkroomViewport } from '../../components/ui';
import { ControlDeck } from './ControlDeck';
import { DiagnosticCard } from './DiagnosticCard';
import { ViewfinderCanvas } from './ViewfinderCanvas';
import { ViewfinderHUD } from './ViewfinderHUD';

export function SimulatorView() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Module 1 · Optical Viewfinder
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Camera Settings Simulator
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.42fr)_minmax(21rem,1fr)] lg:items-start">
        <div className="space-y-4">
          <DarkroomViewport>
            <ViewfinderCanvas />
            <ViewfinderHUD />
          </DarkroomViewport>

          <DiagnosticCard />
        </div>

        <ControlDeck />
      </div>
    </div>
  );
}
