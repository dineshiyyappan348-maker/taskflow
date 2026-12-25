import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Layered, GPU-friendly ambient gradient orbs + subtle grid overlay.
 * Automatically stays calm under prefers-reduced-motion.
 */
export function AmbientBackground({ intensity = 'subtle' }: { intensity?: 'subtle' | 'hero' }) {
  const prefersReduced = useReducedMotion();
  const isHero = intensity === 'hero';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle architectural grid */}
      <div
        className={cn(
          'absolute inset-0 subtle-grid',
          isHero ? 'opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_78%)]' : 'opacity-25'
        )}
      />

      {/* Primary Violet Orb */}
      <div
        className={cn(
          'absolute -top-40 left-[12%] rounded-full blur-[110px]',
          isHero ? 'h-[520px] w-[520px] bg-zinc-600/20' : 'h-[360px] w-[360px] bg-zinc-600/10',
          !prefersReduced && 'animate-orb-slow'
        )}
      />

      {/* Secondary Indigo Orb */}
      <div
        className={cn(
          'absolute top-[22%] -right-32 rounded-full blur-[120px]',
          isHero ? 'h-[480px] w-[480px] bg-zinc-500/20' : 'h-[340px] w-[340px] bg-zinc-500/10',
          !prefersReduced && 'animate-orb-slower'
        )}
      />

      {/* Cyan Accent Orb */}
      <div
        className={cn(
          'absolute -bottom-32 left-[38%] rounded-full blur-[120px]',
          isHero ? 'h-[420px] w-[420px] bg-zinc-400/15' : 'h-[280px] w-[280px] bg-zinc-400/8',
          !prefersReduced && 'animate-orb-slow'
        )}
      />
    </div>
  );
}

/**
 * Lightweight cursor-following radial glow overlay (pointer devices only).
 */
export function CursorSpotlight() {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(-600);
  const mouseY = useMotionValue(-600);
  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 28, mass: 0.4 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 28, mass: 0.4 });
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [prefersReduced, mouseX, mouseY]);

  const background = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, rgba(113, 113, 113, 0.085), transparent 65%)`;

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] transition-opacity duration-300"
      style={{ background }}
    />
  );
}

/**
 * Modern glass card with cursor-tracking spotlight sheen and subtle lift.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(113, 113, 113, 0.14)',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { spotlightColor?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [hovered, setHovered] = useState(false);
  const prefersReduced = useReducedMotion();

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const spotlightBg = useMotionTemplate`radial-gradient(320px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 70%)`;

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'workspace-card relative overflow-hidden rounded-2xl border border-border bg-card/90 shadow-glass-inset transition-all duration-300 hover:border-primary/35 hover:-translate-y-0.5 hover:shadow-soft',
        className
      )}
      {...props}
    >
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: spotlightBg,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * GPU-accelerated CSS 3D perspective tilt card for hero & featured showcases.
 */
export function TiltCard3D({
  children,
  className,
  maxTilt = 7,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(y, [0, 1], [maxTilt, -maxTilt]), {
    stiffness: 200,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(x, [0, 1], [-maxTilt, maxTilt]), {
    stiffness: 200,
    damping: 22,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width);
    y.set((e.clientY - rect.top) / rect.height);
  };

  const handleLeave = () => {
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <div className="perspective-1200">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={
          prefersReduced
            ? undefined
            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
        }
        className={cn('relative will-change-transform', className)}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Magnetic hover wrapper for primary CTA buttons.
 */
export function MagneticButton({
  children,
  className,
  strength = 0.22,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 18 });
  const sy = useSpring(y, { stiffness: 260, damping: 18 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * strength);
    y.set(dy * strength);
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={prefersReduced ? undefined : { x: sx, y: sy }}
      className={cn('inline-block', className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smoothly animates a numeric KPI counter (always fed real data).
 */
export function AnimatedCounter({
  value,
  suffix = '',
  prefix = '',
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}) {
  const prefersReduced = useReducedMotion();
  const motionVal = useMotionValue(prefersReduced ? value : 0);
  const springVal = useSpring(motionVal, { stiffness: 80, damping: 20, mass: 0.6 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    motionVal.set(value);
  }, [value, motionVal]);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    const unsub = springVal.on('change', (latest) => {
      setDisplay(latest);
    });
    return () => unsub();
  }, [springVal, value, prefersReduced]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();
  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Consistent smooth route transition wrapper.
 */
export function PageTransition({ children, className }: { children: React.ReactNode; className?: string }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn('w-full', className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered reveal container for dashboard grids and landing sections.
 */
export function StaggerGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.06 } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={
        prefersReduced
          ? { hidden: { opacity: 1 }, visible: { opacity: 1 } }
          : {
              hidden: { opacity: 0, y: 16 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
              },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}
