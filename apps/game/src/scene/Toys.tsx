import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, BufferAttribute, BufferGeometry, Object3D, Points, PointsMaterial, type InstancedMesh } from 'three';
import { useGameStore } from '../game-store';
import { createRandom } from './toy-layout';
import { PALETTE } from './palette';
import { makeGlowTexture } from './textures';
import { buildClosedBox, buildOpenBox } from './toy-box';

const dummy = new Object3D();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPARKLES = 7;
const SCALE = 1;

/** Cajas de carton: abiertas con brillo suave (pendientes) y cerradas y apagadas (logradas). */
export function Toys() {
  // Cambia solo cuando llega el dia o se logra un desafio (eventos de la interfaz), nunca desde useFrame.
  const placements = useGameStore((s) => s.toys);
  const day = useGameStore((s) => s.day);
  const completed = useGameStore((s) => s.completed);
  const openMesh = useRef<InstancedMesh>(null);
  const closedMesh = useRef<InstancedMesh>(null);
  const glowTexture = useMemo(makeGlowTexture, []);
  const geometries = useMemo(() => ({ open: buildOpenBox(), closed: buildClosedBox() }), []);

  const { pending, done } = useMemo(() => {
    const isDone = (i: number) => completed.includes(day?.items[i]?.challengeId ?? '');
    const all = placements.map((toy, index) => ({ toy, index }));
    return { pending: all.filter((t) => !isDone(t.index)), done: all.filter((t) => isDone(t.index)) };
  }, [placements, day, completed]);

  useLayoutEffect(() => {
    const put = (mesh: InstancedMesh | null, list: typeof pending, tint: boolean) => {
      if (!mesh) return;
      mesh.count = list.length;
      list.forEach(({ toy }, i) => {
        dummy.position.set(toy.position[0], toy.position[1], toy.position[2]);
        dummy.rotation.set(0, toy.variant * 0.9 + toy.position[0], 0);
        dummy.scale.setScalar(SCALE);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        if (tint) mesh.setColorAt(i, new Color(PALETTE.toyTints[toy.variant] ?? PALETTE.toyTints[0]));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    put(openMesh.current, pending, true);
    put(closedMesh.current, done, false);
  }, [pending, done]);

  // Brillo: halo grande y chispas chicas, ambos aditivos. Posiciones y fases salen de la posicion de la caja (determinista).
  const glow = useMemo(() => {
    const halo = new Points(new BufferGeometry(), new PointsMaterial({ map: glowTexture, size: 2.8, color: PALETTE.halo, transparent: true, opacity: 0.8, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
    const sparks = new Points(new BufferGeometry(), new PointsMaterial({ map: glowTexture, size: 0.26, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
    const haloPos = new Float32Array(pending.length * 3);
    const base = new Float32Array(pending.length * SPARKLES * 3);
    const phase = new Float32Array(pending.length * SPARKLES);
    const colors = new Float32Array(pending.length * SPARKLES * 3);
    pending.forEach(({ toy }, i) => {
      const [x, , z] = toy.position;
      haloPos.set([x, 0.7, z], i * 3);
      const rand = createRandom(Math.round((x + 20) * 1000 + (z + 20) * 7));
      for (let k = 0; k < SPARKLES; k++) {
        const n = i * SPARKLES + k;
        const a = rand() * Math.PI * 2;
        const r = 0.15 + rand() * 0.55;
        base.set([x + Math.cos(a) * r, 0, z + Math.sin(a) * r], n * 3);
        phase[n] = rand();
        new Color(PALETTE.sparkles[k % PALETTE.sparkles.length]).toArray(colors, n * 3);
      }
    });
    halo.geometry.setAttribute('position', new BufferAttribute(haloPos, 3));
    const pos = new Float32Array(pending.length * SPARKLES * 3);
    pos.set(base);
    sparks.geometry.setAttribute('position', new BufferAttribute(pos, 3));
    sparks.geometry.setAttribute('color', new BufferAttribute(colors, 3));
    return { halo, sparks, base, phase };
  }, [pending, glowTexture]);

  useEffect(
    () => () => {
      glow.halo.geometry.dispose();
      glow.sparks.geometry.dispose();
    },
    [glow],
  );
  useEffect(() => () => glowTexture.dispose(), [glowTexture]);
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);

  // Las chispas suben despacio y se repiten; con movimiento reducido quedan quietas. Solo buffers, nada de React.
  const pos = glow.sparks.geometry.getAttribute('position');
  useFrame((state) => {
    if (reducedMotion || pending.length === 0) return;
    const t = state.clock.elapsedTime;
    for (let n = 0; n < glow.phase.length; n++) {
      const life = (t * 0.12 + (glow.phase[n] ?? 0)) % 1;
      pos.setY(n, 0.25 + life * 1.1);
    }
    pos.needsUpdate = true;
    glow.halo.material.opacity = 0.75 + Math.sin(t * 1.2) * 0.08;
  });

  return (
    <>
      <instancedMesh
        key={`o${placements.length}`}
        ref={openMesh}
        args={[geometries.open, undefined, Math.max(placements.length, 1)]}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          const hit = e.instanceId === undefined ? undefined : pending[e.instanceId];
          if (hit) useGameStore.getState().openToy(hit.index);
        }}
      >
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </instancedMesh>
      <instancedMesh key={`c${placements.length}`} ref={closedMesh} args={[geometries.closed, undefined, Math.max(placements.length, 1)]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </instancedMesh>
      <primitive object={glow.halo} />
      <primitive object={glow.sparks} />
    </>
  );
}
