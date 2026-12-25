import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-zinc-600 via-zinc-600 to-zinc-600 bg-[length:200%_100%] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12)_inset,0_10px_28px_-12px_rgba(113, 113, 113,0.75)] hover:bg-right hover:shadow-[0_0_0_1px_rgba(255,255,255,0.2)_inset,0_12px_32px_-10px_rgba(111, 111, 111,0.85)]',
        secondary:
          'bg-secondary/90 text-secondary-foreground border border-border hover:bg-secondary hover:border-white/15',
        accent:
          'bg-gradient-to-r from-zinc-400 to-zinc-500 text-slate-950 font-semibold shadow-glow-cyan hover:opacity-95',
        outline:
          'border border-border bg-white/[0.02] hover:bg-white/[0.06] hover:border-primary/40 text-foreground backdrop-blur-sm',
        ghost: 'hover:bg-white/[0.06] text-foreground',
        destructive:
          'bg-red-600/90 text-white hover:bg-red-500 shadow-[0_8px_24px_-12px_rgba(239,68,68,0.7)]',
        success:
          'bg-emerald-600/90 text-white hover:bg-emerald-500 shadow-[0_8px_24px_-12px_rgba(16,185,129,0.65)]',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
