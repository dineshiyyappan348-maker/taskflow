import React from 'react';
import { cn } from '@/lib/utils';

export function BrandLogo({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const sizes = {
    sm: 'h-7 w-7 rounded-lg',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-12 w-12 rounded-2xl',
    xl: 'h-16 w-16 rounded-2xl',
  };

  return (
    <div
      className={cn(
        'shrink-0 overflow-hidden bg-black ring-1 ring-white/15 shadow-[0_0_20px_-6px_rgba(113, 113, 113,0.55)]',
        sizes[size],
        className
      )}
    >
      <img
        src="/logo.png"
        alt="Task Flow logo"
        className="h-full w-full object-cover"
      />
    </div>
  );
}
