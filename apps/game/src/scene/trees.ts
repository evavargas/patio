import { CylinderGeometry, IcosahedronGeometry, type BufferGeometry } from 'three';
import { Builder } from './geo';
import { PALETTE as P } from './palette';
import type { TreeKind } from './layout-data';

/** Un arbol (tronco y copa) en una sola geometria con color por vertice; se instancia por tipo. */
export function buildTree(kind: TreeKind): BufferGeometry {
  const b = new Builder();
  if (kind === 'round') {
    b.add(new CylinderGeometry(0.16, 0.26, 3.6, 7), P.trunkRound, [0, 1.8, 0]);
    b.add(new CylinderGeometry(0.08, 0.14, 1.4, 6), P.trunkRound, [0.5, 3.7, 0], [0, 0, -0.7]);
    const blobs: Array<[number, number, number, number, number]> = [
      [0, 4.9, 0, 1.7, 0],
      [1.2, 4.3, 0.3, 1.2, 1],
      [-1.2, 4.4, -0.2, 1.3, 2],
      [0.2, 5.9, -0.3, 1.2, 1],
      [0.3, 4.4, 1.1, 1.1, 0],
    ];
    for (const [x, y, z, r, c] of blobs) b.add(new IcosahedronGeometry(r, 1), P.leaves[c] ?? P.leaves[0], [x, y, z], [0, x, 0], [1, 0.8, 1]);
  } else {
    // eucalipto: tronco palido y alto, copa en racimos delgados
    b.add(new CylinderGeometry(0.1, 0.22, 4.5, 7), P.trunkEuca, [0, 2.25, 0]);
    b.add(new CylinderGeometry(0.07, 0.1, 3, 6), P.trunkEuca, [0.45, 5.6, 0], [0, 0, -0.25]);
    b.add(new CylinderGeometry(0.06, 0.09, 2.4, 6), P.trunkEuca, [-0.5, 5.2, 0.1], [0, 0, 0.35]);
    const blobs: Array<[number, number, number, number, number]> = [
      [0.9, 7.4, 0, 0.95, 0],
      [-0.9, 6.5, 0.2, 0.9, 1],
      [0.2, 8.4, -0.2, 0.8, 2],
      [1.1, 6.2, 0.5, 0.7, 2],
      [-0.3, 7.2, 0.6, 0.8, 1],
    ];
    for (const [x, y, z, r, c] of blobs) b.add(new IcosahedronGeometry(r, 1), P.leavesEuca[c] ?? P.leavesEuca[0], [x, y, z], [0, y, 0], [1, 1.35, 1]);
  }
  return b.build();
}
