import type { ReactNode } from 'react';

export interface DarkroomViewportProps {
  children: ReactNode;
  hudBar?: ReactNode;
  className?: string;
}

export function DarkroomViewport({
  children,
  hudBar,
  className = '',
}: DarkroomViewportProps) {
  return (
    <div
      className={`overflow-hidden rounded-[2rem] bg-darkroom text-slate-100 ring-1 ring-white/12 shadow-xl ${className}`.trim()}
    >
      <div className="relative aspect-[3/2] w-full bg-darkroom-elevated">
        {children}
      </div>
      {hudBar ? (
        <div className="border-t border-white/10 bg-darkroom px-5 py-3 font-mono text-xs text-slate-200">
          {hudBar}
        </div>
      ) : null}
    </div>
  );
}
