import { useFrame, useLoader } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AnimationAction, AnimationMixer, LoopOnce, LoopRepeat, MathUtils, Mesh, type Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { inputState, playerMotion } from '../input/input-state';
import alienUrl from '../assets/alien.glb?url';

// El modelo mide ~3.8 unidades con antenas; se escala para que mida ~1.5 m y los pies toquen el suelo.
const SCALE = 0.4;
// Mitad de la altura del colisionador (cuerpo kinematico centrado en el).
export const HALF = 0.65;
const FOOT_OFFSET = -0.12 * SCALE;

/** Jugador: GLB del alien con Idle, Walk y Jump. Mira hacia +Z en three, gira hacia donde camina. */
export function Alien() {
  const gltf = useLoader(GLTFLoader, alienUrl);
  const group = useRef<Group>(null);
  const mixer = useMemo(() => new AnimationMixer(gltf.scene), [gltf]);
  const actions = useMemo(() => {
    const byName = new Map<string, AnimationAction>();
    for (const clip of gltf.animations) byName.set(clip.name, mixer.clipAction(clip));
    return byName;
  }, [gltf, mixer]);
  const current = useRef<AnimationAction | null>(null);

  useEffect(() => {
    gltf.scene.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = true;
    });
    actions.get('Jump')?.setLoop(LoopOnce, 1);
    const jump = actions.get('Jump');
    if (jump) {
      jump.clampWhenFinished = true;
      jump.timeScale = 1.8; // el clip dura 1.3 s y el salto 0.7 s
    }
    actions.get('Walk')?.setLoop(LoopRepeat, Infinity);
    return () => {
      mixer.stopAllAction();
    };
  }, [gltf, actions, mixer]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    if (inputState.moveX || inputState.moveZ) {
      const target = Math.atan2(inputState.moveX, inputState.moveZ);
      const diff = MathUtils.euclideanModulo(target - g.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
      g.rotation.y += diff * (1 - Math.exp(-14 * delta));
    }
    const wanted = !playerMotion.grounded ? 'Jump' : inputState.moveX || inputState.moveZ ? 'Walk' : 'Idle';
    const next = actions.get(wanted);
    if (next && next !== current.current) {
      next.reset().play();
      if (current.current) current.current.crossFadeTo(next, 0.15, false);
      current.current = next;
    }
    mixer.update(delta);
  });

  return (
    <group ref={group} position={[0, -HALF - FOOT_OFFSET, 0]}>
      <primitive object={gltf.scene} scale={SCALE} />
    </group>
  );
}
