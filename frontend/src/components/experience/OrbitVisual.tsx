import React, { Component, lazy, Suspense, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Box, X } from 'lucide-react';

const OrbitScene = lazy(() => import('./OrbitScene'));

class SceneBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function OrbitVisual({ interactive = false }: { interactive?: boolean }) {
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 75, damping: 22 });
  const sy = useSpring(y, { stiffness: 75, damping: 22 });
  const image = <img src="/orbit-sculpture.svg" alt="" className="orbit-image" draggable={false} />;
  return (
    <div className="orbit-visual" onMouseMove={(e) => {
      if (reduced || live) return;
      const rect = e.currentTarget.getBoundingClientRect();
      x.set(((e.clientX - rect.left) / rect.width - 0.5) * 14);
      y.set(((e.clientY - rect.top) / rect.height - 0.5) * 14);
    }} onMouseLeave={() => { x.set(0); y.set(0); }}>
      <div className="orbit-aura" aria-hidden="true" />
      <motion.div className="orbit-art" style={reduced ? undefined : { x: sx, y: sy }}>
        {live ? (
          <SceneBoundary fallback={image}>
            <Suspense fallback={image}><OrbitScene /></Suspense>
          </SceneBoundary>
        ) : image}
      </motion.div>
      {interactive && <button className="orbit-toggle" type="button" onClick={() => setLive(!live)}>
        {live ? <X size={14} /> : <Box size={14} />} {live ? 'Close 3D view' : 'View in 3D'}
      </button>}
    </div>
  );
}

