import type { ReactNode } from 'react';

export interface DiagnosticPillProps {
  children: ReactNode;
  tone?: 'neutral' | 'balanced' | 'warning';
  className?: string;
}

export function DiagnosticPill({
  children,
  tone = 'balanced',
  className = '',
}: DiagnosticPillProps) {
  const toneStyles: Record<'neutral' | 'balanced' | 'warning', string> = {
    neutral: 'bg-panel/90 text-ink-muted border-slate-700/75',
    balanced: 'bg-card/95 text-ink border-slate-700/75',
    warning: 'bg-amber-500/15 text-amber-200 border-amber-400/40',
  };

  const dotStyles: Record<'neutral' | 'balanced' | 'warning', string> = {
    neutral: 'bg-slate-400',
    balanced: 'bg-accent',
    warning: 'bg-meter-amber',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-medium leading-relaxed ${toneStyles[tone]} ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${dotStyles[tone]}`}
      />
      <span>{children}</span>
    </div>
  );
}
