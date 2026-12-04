import { Bookmark, MessageSquareQuote, Users } from 'lucide-react';
import { SurfaceCard } from '../../components/ui';

const SUBJECT_FILTERS = ['Solo', 'Couple', 'Small Group'] as const;
const CATEGORY_FILTERS = [
  'Casual Portrait',
  'Graduation / Formal',
  'Editorial / Fashion',
  'Street / Candid',
  'Action / Sports',
] as const;

export function PosingView() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Director&apos;s Field Guide
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Posing Assistant
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Browse pose silhouettes, plain-English 3-second verbal cues, and
          common-mistake fixes you can save to a local Shot List before a shoot.
        </p>
      </div>

      <SurfaceCard className="space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 pr-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <Users aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
            Subjects
          </span>
          {SUBJECT_FILTERS.map((label) => (
            <span
              key={label}
              className="rounded-full bg-panel px-3.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {label}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-4">
          <span className="pr-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Categories
          </span>
          {CATEGORY_FILTERS.map((label) => (
            <span
              key={label}
              className="rounded-full border border-slate-200/80 bg-panel px-3.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {label}
            </span>
          ))}
        </div>
      </SurfaceCard>

      <div className="grid gap-5 md:grid-cols-2">
        <SurfaceCard className="p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MessageSquareQuote
              aria-hidden="true"
              className="h-4 w-4 text-accent"
            />
            <h2>3-Second Director Cues</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Actionable verbal prompts designed to help non-models relax
            naturally (weight shift, jawline angle, and hand placement).
          </p>
        </SurfaceCard>

        <SurfaceCard className="p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Bookmark aria-hidden="true" className="h-4 w-4 text-accent" />
            <h2>Offline Shot List</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Bookmark poses locally in{' '}
            <code className="rounded bg-panel px-1.5 py-0.5 font-mono text-xs text-slate-700">
              localStorage
            </code>{' '}
            for fast thumb-friendly mobile reference on location.
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
