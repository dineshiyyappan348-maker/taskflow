import { useEffect, useRef } from 'react';

export function PowerCore() {
  const ref = useRef<HTMLCanvasElement>(null);
  const held = useRef(false);

  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    c.width = c.height = 640;
    let power = 0, t = 0, frame = 0;
    const bolt = (a: number, from: number, to: number) => {
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const r = from + ((to - from) * i) / 8, j = a + (Math.random() - 0.5) * 0.3;
        g.lineTo(320 + Math.cos(j) * r, 320 + Math.sin(j) * r);
      }
      g.stroke();
    };
    const draw = () => {
      t += 0.02 + power * 0.04;
      power += ((held.current ? 1 : 0) - power) * 0.04;
      g.clearRect(0, 0, 640, 640);
      g.globalCompositeOperation = 'lighter';
      const R = 80 + power * 35 + Math.sin(t * 3) * 4;
      const glow = g.createRadialGradient(320, 320, 0, 320, 320, R * 2.6);
      glow.addColorStop(0, '#ffffff'); glow.addColorStop(0.2, '#cecececc');
      glow.addColorStop(0.45, '#71717166'); glow.addColorStop(1, '#71717100');
      g.fillStyle = glow; g.fillRect(0, 0, 640, 640);
      g.lineWidth = 2;
      for (let ring = 0; ring < 3; ring++) {
        g.strokeStyle = ring % 2 ? '#cececeaa' : '#999999aa';
        g.beginPath();
        g.ellipse(320, 320, R * 2.2, R * 0.7, t * (ring % 2 ? -0.5 : 0.5) + ring * 1.05, 0, 7);
        g.stroke();
      }
      g.strokeStyle = '#efefef';
      for (let i = 0; i < 4 + power * 12; i++) bolt(Math.random() * 7, R * 0.6, R * (1.6 + power * 1.4));
      g.fillStyle = '#bdbdbd';
      for (let i = 0; i < 40; i++) {
        const p = (t * 0.35 + i * 0.137) % 1;
        g.globalAlpha = 1 - p;
        g.fillRect(320 + Math.sin(i * 12.9) * 200, 560 - p * 500, 3, 6 + power * 22);
      }
      g.globalAlpha = 1;
      if (!still) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  const set = (v: boolean) => () => { held.current = v; };
  return <canvas ref={ref} className="power-core" role="img" aria-label="Energy core. Press and hold to charge it."
    onPointerDown={set(true)} onPointerUp={set(false)} onPointerLeave={set(false)} onPointerCancel={set(false)} />;
}
