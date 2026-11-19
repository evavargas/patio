import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { PALETTE } from './palette';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Pelota decorativa que rebota sola por el asfalto. No es un desafio ni da puntos. */
export function Mover() {
  const group = useRef<Group>(null);
  useFrame((state) => {
    if (reducedMotion || !group.current) return;
    const t = state.clock.elapsedTime;
    group.current.position.set(Math.cos(t * 0.5) * 6, 0.3 + Math.abs(Math.sin(t * 3)) * 0.5, -1 + Math.sin(t * 0.5) * 2.5);
  });
  return (
    <group ref={group} position={[6, 0.3, -1]}>
      <mesh castShadow>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color={PALETTE.mover} />
      </mesh>
    </group>
  );
}
