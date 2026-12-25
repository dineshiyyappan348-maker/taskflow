import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors border',
  {
    variants: {
      variant: {
        default: 'bg-primary/15 text-primary border-primary/25',
        accent: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/25',
        success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
        warning: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
        danger: 'bg-red-500/15 text-red-400 border-red-500/25',
        muted: 'bg-secondary text-muted-foreground border-border',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
