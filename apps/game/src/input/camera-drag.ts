import { useGameStore } from '../game-store';
import { PITCH_PER_PX, YAW_PER_PX, clampPitch, isDrag } from '../scene/camera-math';
import { cameraState } from './input-state';

/**
 * Arrastre (mouse o un dedo) sobre la escena gira la camara. Por debajo del umbral no captura el puntero,
 * asi un toque corto sigue llegando a las cajas. El joystick captura su propio puntero: otro dedo puede arrastrar.
 */
export function attachCameraDrag(el: HTMLElement): () => void {
  let id = -1;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let dragging = false;
  const end = () => {
    id = -1;
    dragging = false;
  };
  const down = (e: PointerEvent) => {
    if (id !== -1 || useGameStore.getState().screen !== 'yard') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    id = e.pointerId;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (useGameStore.getState().screen !== 'yard') return end();
    if (!dragging) {
      if (!isDrag(e.clientX - startX, e.clientY - startY)) return;
      dragging = true;
      el.setPointerCapture(id);
    }
    cameraState.targetYaw += (e.clientX - lastX) * YAW_PER_PX;
    cameraState.targetPitch = clampPitch(cameraState.targetPitch + (e.clientY - lastY) * PITCH_PER_PX);
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const up = (e: PointerEvent) => e.pointerId === id && end();
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
  };
}
