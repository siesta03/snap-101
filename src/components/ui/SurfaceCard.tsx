import type { HTMLAttributes, ReactNode } from 'react';

export interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'elevated' | 'panel';
  radius?: 'card' | 'hero';
}

export function SurfaceCard({
  children,
  variant = 'elevated',
  radius = 'card',
  className = '',
  ...props
}: SurfaceCardProps) {
  const surfaceClasses =
    variant === 'elevated'
      ? 'bg-card/95 border border-white/80 soft-card-shadow backdrop-blur-sm'
      : 'bg-panel border border-slate-200/80';

  const radiusClasses =
    radius === 'hero' ? 'rounded-[2.5rem]' : 'rounded-[1.5rem]';

  return (
    <div
      className={`${surfaceClasses} ${radiusClasses} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
