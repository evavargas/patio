import { Canvas, useFrame } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useEffect, useMemo } from 'react';
import { PCFSoftShadowMap } from 'three';
import { onRenderedFrame, renderDpr } from '../perf/perf-recorder';
import { t } from '../i18n/texts';
import { useGameStore } from '../game-store';
import { Mover } from './Mover';
import { PALETTE } from './palette';
import { Player } from './Player';
import { makeSkyTexture } from './textures';
import { Toys } from './Toys';
import { World } from './World';

// Lee info de render del cuadro anterior; solo escribe en variables de modulo.
function FrameProbe() {
  useFrame(({ gl }) => {
    const { render, memory } = gl.info;
    onRenderedFrame({ calls: render.calls, triangles: render.triangles, geometries: memory.geometries, textures: memory.textures });
  });
  return null;
}

function Sky() {
  const sky = useMemo(makeSkyTexture, []);
  useEffect(() => () => sky.dispose(), [sky]);
  return <primitive object={sky} attach="background" />;
}

export function Scene() {
  // El bucle solo corre con el patio a la vista; con un desafio o una pantalla encima se pausa.
  const isPaused = useGameStore((s) => s.screen !== 'yard');
  return (
    <Canvas
      role="img"
      aria-label={t('sceneLabel')}
      frameloop={isPaused ? 'never' : 'always'}
      dpr={renderDpr}
      flat
      shadows={{ type: PCFSoftShadowMap }}
      camera={{ position: [2.5, 4.6, 7.2], fov: 48, near: 0.5, far: 160 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
    >
      <Sky />
      <fog attach="fog" args={[PALETTE.fog, 32, 85]} />
      <hemisphereLight args={[PALETTE.hemiSky, PALETTE.hemiGround, 1.9]} />
      <directionalLight
        color={PALETTE.sun}
        position={[16, 9, 9]}
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <Physics gravity={[0, 0, 0]} timeStep={1 / 60} interpolate>
        <World />
        <Player />
      </Physics>
      <Toys />
      <Mover />
      <FrameProbe />
    </Canvas>
  );
}
