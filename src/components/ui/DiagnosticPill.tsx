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
    neutral: 'bg-panel text-slate-700 border-slate-200/90',
    balanced: 'bg-white text-slate-800 border-slate-200/90',
    warning: 'bg-amber-50 text-amber-900 border-amber-300/80',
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
