import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Junta primitivas con color por vertice en UNA geometria: una sola draw call por material. */
export class Builder {
  private parts: BufferGeometry[] = [];

  add(geometry: BufferGeometry, color: string, pos: readonly [number, number, number], rot: readonly [number, number, number] = [0, 0, 0], scale: readonly [number, number, number] = [1, 1, 1]) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    g.applyMatrix4(new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale)));
    const c = new Color(color);
    const n = g.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  /** Caja por centro y tamano. */
  box(size: readonly [number, number, number], color: string, pos: readonly [number, number, number], rot: readonly [number, number, number] = [0, 0, 0]) {
    return this.add(new BoxGeometry(...size), color, pos, rot);
  }

  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    return merged;
  }
}
