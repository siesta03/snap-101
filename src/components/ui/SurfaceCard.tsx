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
      ? 'soft-surface-elevated border border-sky-200/80 soft-card-shadow backdrop-blur-md'
      : 'bg-panel/90 border border-sky-200/70';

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
