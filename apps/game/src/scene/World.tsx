import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import { ASPHALT, makeAsphaltTexture } from './textures';
import { OBSTACLES, SIZE, TREES, type TreeKind } from './layout-data';
import { buildTree } from './trees';
import { buildYardGeometry } from './yard-model';

const dummy = new Object3D();
const KINDS: TreeKind[] = ['round', 'eucalyptus'];

export function World() {
  const yard = useMemo(buildYardGeometry, []);
  const asphalt = useMemo(makeAsphaltTexture, []);
  const treeGeometries = useMemo(() => KINDS.map(buildTree), []);
  const treeRefs = useRef<Array<InstancedMesh | null>>([]);

  useEffect(
    () => () => {
      yard.dispose();
      asphalt.dispose();
      treeGeometries.forEach((g) => g.dispose());
    },
    [yard, asphalt, treeGeometries],
  );

  useLayoutEffect(() => {
    KINDS.forEach((kind, k) => {
      const mesh = treeRefs.current[k];
      if (!mesh) return;
      TREES.filter((t) => t.kind === kind).forEach((t, i) => {
        dummy.position.set(t.x, 0, t.z);
        dummy.rotation.set(0, t.yaw, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, []);

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[SIZE + 2, 0.5, SIZE + 2]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[SIZE + 2, 2, 0.5]} position={[0, 2, -SIZE - 1]} />
        <CuboidCollider args={[SIZE + 2, 2, 0.5]} position={[0, 2, SIZE + 1]} />
        <CuboidCollider args={[0.5, 2, SIZE + 2]} position={[-SIZE - 1, 2, 0]} />
        <CuboidCollider args={[0.5, 2, SIZE + 2]} position={[SIZE + 1, 2, 0]} />
        {OBSTACLES.map((o, i) => (
          <CuboidCollider key={i} args={[o.size[0] / 2, o.size[1] / 2, o.size[2] / 2]} position={o.pos} />
        ))}
        {TREES.map((t, i) => (
          <CuboidCollider key={`t${i}`} args={[0.3, 2, 0.3]} position={[t.x, 2, t.z]} />
        ))}
      </RigidBody>

      <mesh geometry={yard} castShadow receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[ASPHALT.x0 + ASPHALT.w / 2, 0.01, ASPHALT.z0 + ASPHALT.d / 2]} receiveShadow>
        <planeGeometry args={[ASPHALT.w, ASPHALT.d]} />
        <meshStandardMaterial map={asphalt} roughness={1} />
      </mesh>
      {KINDS.map((kind, k) => (
        <instancedMesh
          key={kind}
          ref={(m) => {
            treeRefs.current[k] = m;
          }}
          args={[treeGeometries[k], undefined, TREES.filter((t) => t.kind === kind).length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial vertexColors flatShading roughness={1} />
        </instancedMesh>
      ))}
    </>
  );
}
