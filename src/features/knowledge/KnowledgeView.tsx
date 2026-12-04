import { BookOpen, Sparkles } from 'lucide-react';
import { SurfaceCard } from '../../components/ui';
import { KNOWLEDGE_TRACKS } from '../../data';

export function KnowledgeView() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Interactive Learning Tracks
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Knowledge Hub
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Concise photography lessons paired with live mini-widgets and hands-on
          &ldquo;Fix This Shot&rdquo; challenges.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {KNOWLEDGE_TRACKS.map((track) => (
          <SurfaceCard key={track.id} className="p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-panel text-accent">
                <BookOpen aria-hidden="true" className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-ink">
                {track.title}
              </h2>
            </div>

            <ul className="mt-4 flex flex-wrap gap-2">
              {track.topics.map((topic) => (
                <li
                  key={topic}
                  className="rounded-full border border-slate-200/80 bg-panel px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {topic}
                </li>
              ))}
            </ul>
          </SurfaceCard>
        ))}
      </div>

      <SurfaceCard variant="panel" className="flex items-center gap-3 p-5">
        <Sparkles
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-meter-amber"
        />
        <p className="text-sm text-slate-700">
          Every lesson runs 100% client-side and embeds interactive controls
          backed by the shared optical engine.
        </p>
      </SurfaceCard>
    </div>
  );
}
