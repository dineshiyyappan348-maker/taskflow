import React from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { AnimatedCounter, SpotlightCard } from '@/components/motion/MotionPrimitives';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="workspace-page-heading flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6"
    >
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold font-display tracking-tight">
          {title}
        </h1>
        {description && <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'primary',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  accent?: 'primary' | 'cyan' | 'emerald' | 'amber' | 'rose';
}) {
  const accentMap = {
    primary: 'bg-zinc-500/15 text-zinc-300 ring-zinc-500/30',
    cyan: 'bg-zinc-400/15 text-zinc-300 ring-zinc-400/30',
    emerald: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
    rose: 'bg-red-500/15 text-red-300 ring-red-500/30',
  };

  const spotlightMap = {
    primary: 'rgba(113, 113, 113, 0.16)',
    cyan: 'rgba(175, 175, 175, 0.14)',
    emerald: 'rgba(16, 185, 129, 0.14)',
    amber: 'rgba(245, 158, 11, 0.14)',
    rose: 'rgba(239, 68, 68, 0.14)',
  };

  return (
    <SpotlightCard className="p-4 group" spotlightColor={spotlightMap[accent]}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-2xl sm:text-[26px] font-bold font-display tracking-tight tabular-nums">
            {typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
          </p>
          {sublabel && <p className="mt-1 text-[11px] text-muted-foreground truncate">{sublabel}</p>}
        </div>
        <div
          className={cn(
            'rounded-xl p-2.5 shrink-0 ring-1 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3',
            accentMap[accent]
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </SpotlightCard>
  );
}

export function CircularProgress({
  value,
  size = 96,
  strokeWidth = 8,
  color = '#717171',
  label,
  sublabel,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size, filter: `drop-shadow(0 0 12px ${color}33)` }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-bold font-display leading-none tabular-nums">
          {label ?? (
            <>
              <AnimatedCounter value={Math.round(clamped)} />%
            </>
          )}
        </span>
        {sublabel && <span className="text-[10px] text-muted-foreground mt-0.5">{sublabel}</span>}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.015] px-6 py-12 text-center backdrop-blur-sm">
      <div className="mb-3 rounded-2xl bg-primary/10 p-3.5 text-primary ring-1 ring-primary/20">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-semibold font-display">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
