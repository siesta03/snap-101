import { Pause, Play } from 'lucide-react';
import type { ReactNode } from 'react';

type BadgeTone = 'info' | 'warning' | 'success';

interface MotionVisualFrameProps {
  eyebrow: string;
  badge: string;
  badgeTone?: BadgeTone;
  isPlaying: boolean;
  onTogglePlay: () => void;
  children: ReactNode;
  controls: ReactNode;
}

const BADGE_CLASSES: Record<BadgeTone, string> = {
  info: 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/25',
  warning: 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/30',
  success: 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/25',
};

export function MotionVisualFrame({
  eyebrow,
  badge,
  badgeTone = 'info',
  isPlaying,
  onTogglePlay,
  children,
  controls,
}: MotionVisualFrameProps) {
  return (
    <section
      aria-label={eyebrow}
      className="overflow-hidden rounded-[1.5rem] bg-darkroom p-4 text-slate-100 ring-1 ring-black/15 sm:p-5"
    >
      {/* Top Darkroom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
          {eyebrow}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${BADGE_CLASSES[badgeTone]}`}
          >
            {badge}
          </span>

          {/* Omit aria-pressed because button label dynamically switches Pause <-> Play (WCAG 2.2.2) */}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-darkroom-elevated px-3 py-1 font-mono text-[11px] font-semibold text-slate-200 ring-1 ring-white/15 transition-colors hover:bg-white/10"
          >
            {isPlaying ? (
              <>
                <Pause aria-hidden="true" className="h-3.5 w-3.5 text-sky-300" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play aria-hidden="true" className="h-3.5 w-3.5 text-sky-300" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Optical Stage */}
      <div className="relative overflow-hidden rounded-2xl bg-darkroom-elevated ring-1 ring-white/10">
        {children}
      </div>

      {/* Direct Manipulation Controls / Scrubber */}
      <div className="mt-3.5 space-y-2.5">{controls}</div>
    </section>
  );
}
