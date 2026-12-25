import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { useReducedMotion } from 'framer-motion';

function Sculpture() {
  const mesh = useRef<Mesh>(null);
  const reduced = useReducedMotion();
  useFrame(({ pointer, clock }, delta) => {
    if (!mesh.current) return;
    const targetX = 0.35 + pointer.y * 0.22;
    const targetY = 0.4 + pointer.x * 0.3 + (reduced ? 0 : Math.sin(clock.elapsedTime * 0.3) * 0.25);
    mesh.current.rotation.x += (targetX - mesh.current.rotation.x) * Math.min(1, delta * 3);
    mesh.current.rotation.y += (targetY - mesh.current.rotation.y) * Math.min(1, delta * 3);
  });
  return (
    <mesh ref={mesh}>
      <torusKnotGeometry args={[1, 0.27, 240, 32, 2, 3]} />
      <meshPhysicalMaterial color="#7a7a7a" metalness={0.82} roughness={0.21}
        clearcoat={1} clearcoatRoughness={0.14} />
    </mesh>
  );
}

export default function OrbitScene() {
  const reduced = useReducedMotion();
  return (
    <Canvas camera={{ position: [0, 0, 5.3], fov: 42 }} dpr={[1, 1.5]}
      frameloop={reduced ? 'demand' : 'always'} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={1.15} />
      <directionalLight position={[-3, 4, 4]} intensity={3.5} color="#dcdcdc" />
      <pointLight position={[3, 0, 2]} intensity={25} color="#ababab" />
      <pointLight position={[-2, -3, -2]} intensity={18} color="#525252" />
      <Sculpture />
    </Canvas>
  );
}

