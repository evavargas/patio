import type { BufferGeometry } from 'three';
import { Builder } from './geo';
import { PALETTE as P } from './palette';

const W = 0.9; // largo y ancho
const D = 0.7;
const H = 0.5;
const T = 0.04; // espesor del carton

function shell(b: Builder, body: string, inside: string) {
  b.box([W, T, D], inside, [0, T / 2, 0]);
  b.box([W, H, T], body, [0, H / 2, D / 2 - T / 2]);
  b.box([W, H, T], body, [0, H / 2, -D / 2 + T / 2]);
  b.box([T, H, D], body, [W / 2 - T / 2, H / 2, 0]);
  b.box([T, H, D], body, [-W / 2 + T / 2, H / 2, 0]);
}

/** Caja de carton con tapa abierta: solapas hacia afuera. Origen en la base. */
export function buildOpenBox(): BufferGeometry {
  const b = new Builder();
  shell(b, P.cardboard, P.cardboardInside);
  const f = 0.6; // ancho de la solapa larga
  b.box([W, T, f], P.cardboardLight, [0, H + 0.2, D / 2 + 0.2], [0.95, 0, 0]);
  b.box([W, T, f], P.cardboardLight, [0, H + 0.22, -D / 2 - 0.22], [-0.95, 0, 0]);
  b.box([T, 0.3, D * 0.8], P.cardboardLight, [W / 2 + 0.06, H + 0.1, 0], [0, 0, -0.5]);
  b.box([T, 0.3, D * 0.8], P.cardboardLight, [-W / 2 - 0.06, H + 0.1, 0], [0, 0, 0.5]);
  b.box([0.16, 0.14, 0.02], '#e6a3a3', [0.15, 0.2, D / 2 + 0.005]); // etiqueta
  return b.build();
}

/** Caja cerrada y apagada: cuatro solapas cruzadas y cinta. */
export function buildClosedBox(): BufferGeometry {
  const b = new Builder();
  shell(b, P.cardboardOff, P.cardboardOff);
  b.box([W, T, D / 2], P.cardboardOffLight, [0, H + T / 2, D / 4]);
  b.box([W, T, D / 2], P.cardboardOffLight, [0, H + T / 2 + 0.005, -D / 4]);
  b.box([0.1, T, D + 0.01], P.tape, [0, H + T / 2 + 0.01, 0]);
  return b.build();
}
