import { Grid3x3, Ratio } from 'lucide-react';
import { DarkroomViewport, SurfaceCard } from '../../components/ui';
import type { AspectRatioPreset } from '../../types/photography';

const ASPECT_RATIOS: readonly AspectRatioPreset[] = [
  '3:2',
  '4:5',
  '16:9',
  '1:1',
  '9:16',
];

const GUIDES = [
  'Rule of Thirds',
  'Golden Ratio',
  'Fibonacci Spiral',
  'Diagonal Triangles',
  'Portrait Headroom',
] as const;

export function FramingView() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Composition Sandbox
        </p>
        <h1
          id="main-content"
          tabIndex={-1}
          className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Framing &amp; Composition
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Test aspect ratios, toggle SVG composition overlays, and practice lead
          room using built-in scenes or your own local photos.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)] lg:items-start">
        <DarkroomViewport
          hudBar={
            <div className="flex items-center justify-between text-slate-300">
              <span>Overlay: Rule of Thirds (3×3)</span>
              <span>Aspect: 3:2 Native</span>
            </div>
          }
        >
          <div className="flex h-full w-full items-center justify-center p-6 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div className="absolute left-1/3 top-0 h-full w-px bg-white/15" />
              <div className="absolute left-2/3 top-0 h-full w-px bg-white/15" />
              <div className="absolute left-0 top-1/3 h-px w-full bg-white/15" />
              <div className="absolute left-0 top-2/3 h-px w-full bg-white/15" />
            </div>
            <p className="relative z-10 max-w-xs text-sm text-slate-300">
              Interactive pan/zoom crop frame and local image dropzone will
              mount in this neutral darkroom canvas.
            </p>
          </div>
        </DarkroomViewport>

        <SurfaceCard className="space-y-5 p-6">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Ratio aria-hidden="true" className="h-4 w-4 text-accent" />
              Aspect Ratio Presets
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {ASPECT_RATIOS.map((ratio) => (
                <li
                  key={ratio}
                  className="rounded-full bg-panel px-3 py-1.5 font-mono text-xs font-medium text-slate-700"
                >
                  {ratio}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-200/80 pt-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Grid3x3 aria-hidden="true" className="h-4 w-4 text-accent" />
              SVG Composition Guides
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {GUIDES.map((guide) => (
                <li
                  key={guide}
                  className="rounded-full border border-slate-200/80 bg-panel px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {guide}
                </li>
              ))}
            </ul>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
