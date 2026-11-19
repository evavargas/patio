import { describe, expect, it } from 'vitest';
import { PITCH_MAX, PITCH_MIN, clampPitch, isDrag, moveRelativeToCamera, orbitOffset } from './camera-math';

describe('camera-math', () => {
  it('acota la inclinacion', () => {
    expect(clampPitch(-1)).toBe(PITCH_MIN);
    expect(clampPitch(3)).toBe(PITCH_MAX);
    expect(clampPitch(0.4)).toBe(0.4);
  });
  it('adelante es hacia donde mira la camara', () => {
    const near = (a: [number, number], x: number, z: number) => {
      expect(a[0]).toBeCloseTo(x);
      expect(a[1]).toBeCloseTo(z);
    };
    near(moveRelativeToCamera(0, -1, 0), 0, -1); // camara detras: adelante = -z
    // camara a +x mirando a -x: adelante = -x, derecha = +z... (derecha de quien mira a -x es -z)
    near(moveRelativeToCamera(0, -1, Math.PI / 2), -1, 0);
    near(moveRelativeToCamera(1, 0, Math.PI / 2), 0, -1);
  });
  it('la camara orbita a distancia fija', () => {
    const [x, y, z] = orbitOffset(1.2, 0.5, 8);
    expect(Math.hypot(x, y, z)).toBeCloseTo(8);
    expect(y).toBeGreaterThan(0);
  });
  it('umbral de arrastre', () => {
    expect(isDrag(2, 2)).toBe(false);
    expect(isDrag(6, 6)).toBe(true);
  });
});
