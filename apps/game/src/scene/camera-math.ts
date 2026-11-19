// Matematica pura de la camara orbital: sin three, sin React, facil de probar.
export const PITCH_MIN = 0.1; // ~6 grados: nunca desde el suelo
export const PITCH_MAX = 0.95; // ~54 grados: nunca cenital
export const DRAG_THRESHOLD_PX = 6;
export const YAW_PER_PX = 0.006;
export const PITCH_PER_PX = 0.005;

export const clampPitch = (p: number) => Math.max(PITCH_MIN, Math.min(PITCH_MAX, p));

/** Un toque que se movio menos que el umbral sigue siendo un toque (abre la caja); mas, es arrastre. */
export const isDrag = (dx: number, dy: number) => Math.hypot(dx, dy) > DRAG_THRESHOLD_PX;

/** Offset horizontal y vertical de la camara respecto al personaje. yaw 0 = camara detras (+z), mirando a -z. */
export function orbitOffset(yaw: number, pitch: number, distance: number): [number, number, number] {
  const h = Math.cos(pitch) * distance;
  return [Math.sin(yaw) * h, Math.sin(pitch) * distance, Math.cos(yaw) * h];
}

/** Entrada (x derecha, z atras, como el joystick) a direccion de mundo relativa a la camara. */
export function moveRelativeToCamera(x: number, z: number, yaw: number): [number, number] {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [x * c + z * s, -x * s + z * c];
}
