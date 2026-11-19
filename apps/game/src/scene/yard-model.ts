import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, type BufferGeometry } from 'three';
import { Builder } from './geo';
import { PALETTE as P } from './palette';

/** Ventana con marco de color, vidrio oscuro y cruz. Mira hacia +z; (x, y) es el centro del vano en la pared z. */
function windowAt(b: Builder, x: number, y: number, z: number, w: number, h: number, frame: string) {
  const t = 0.1;
  b.box([w, h, 0.06], P.glass, [x, y, z + 0.02]);
  b.box([w + 2 * t, t, 0.16], frame, [x, y + h / 2 + t / 2, z + 0.06]);
  b.box([w + 2 * t, t, 0.16], frame, [x, y - h / 2 - t / 2, z + 0.06]);
  b.box([t, h, 0.16], frame, [x - w / 2 - t / 2, y, z + 0.06]);
  b.box([t, h, 0.16], frame, [x + w / 2 + t / 2, y, z + 0.06]);
  b.box([0.05, h, 0.1], frame, [x, y, z + 0.06]);
  b.box([w, 0.05, 0.1], frame, [x, y + h * 0.15, z + 0.06]);
}

function school(b: Builder) {
  // edificio principal: x -14..2.5, z -16..-11.5, alto 3.4; ala baja x 2.5..9, z -16..-12.6, alto 3
  b.box([16.5, 3.4, 4.5], P.wall, [-5.75, 1.7, -13.75]);
  b.box([16.5, 0.9, 0.05], P.wallBase, [-5.75, 0.45, -11.49]);
  b.box([17.3, 0.35, 5.3], P.roofSlab, [-5.75, 3.575, -13.75]); // techo plano con alero
  b.box([6.5, 3, 3.4], P.wall, [5.75, 1.5, -14.3]);
  b.box([6.5, 0.9, 0.05], P.wallBase, [5.75, 0.45, -12.59]);
  b.box([7.3, 0.35, 4.2], P.roofSlab, [5.75, 3.175, -14.3]);
  windowAt(b, -11, 1.9, -11.5, 0.9, 1.4, P.frameBlue);
  windowAt(b, -6.8, 1.9, -11.5, 2.6, 1.4, P.frameBlue);
  windowAt(b, -2.2, 1.9, -11.5, 2.4, 1.4, P.frameGreen);
  windowAt(b, 7.6, 1.9, -12.6, 1.4, 1.2, P.frameBlue);
  // puerta verde con escalon
  b.box([1.1, 2.2, 0.08], P.doorGreen, [4.0, 1.1, -12.58]);
  b.box([2.2, 0.1, 0.5], P.curb, [4.0, 0.05, -12.35]);
  // desague
  b.box([0.14, 3.3, 0.14], P.metal, [-0.3, 1.65, -11.4]);
  // bandera de Uruguay: mastil con 9 franjas y cuadro con sol
  b.box([0.07, 2.4, 0.07], P.metal, [2.5, 4.9, -12.1]);
  for (let i = 0; i < 9; i++) b.box([1.2, 0.8 / 9, 0.02], i % 2 === 0 ? '#f4f4f4' : '#3d6fc2', [3.15, 5.95 - (i * 0.8) / 9, -12.1]);
  b.box([0.45, 0.45, 0.03], '#f4f4f4', [2.78, 5.78, -12.1]);
  b.box([0.14, 0.14, 0.04], '#f0c43c', [2.78, 5.78, -12.1]);
}

function ground(b: Builder) {
  b.add(new PlaneGeometry(160, 160), P.grass, [0, -0.01, 0], [-Math.PI / 2, 0, 0]);
  b.add(new PlaneGeometry(8, 8), P.dirt, [12.4, 0.004, -12.2], [-Math.PI / 2, 0, 0]); // tierra bajo las hamacas
  // veredas con cordon
  b.box([22, 0.12, 2.5], P.sidewalk, [-3, 0.06, -10.25]);
  b.box([22, 0.13, 0.15], P.curb, [-3, 0.065, -8.95]);
  b.box([3.5, 0.12, 26], P.sidewalk, [14.75, 0.06, 4]);
  b.box([0.15, 0.13, 26], P.curb, [12.95, 0.065, 4]);
}

function boundary(b: Builder) {
  // muro de hormigon a la derecha y al fondo; cerco con postes a la izquierda
  b.box([0.35, 1.6, 33.6], P.concrete, [16.7, 0.8, 0]);
  b.box([0.35, 0.12, 33.6], P.curb, [16.7, 1.66, 0]);
  b.box([9, 1.8, 0.35], P.concrete, [12.5, 0.9, -17]);
  b.box([9, 0.12, 0.35], P.curb, [12.5, 1.86, -17]);
  b.box([33, 1.4, 0.35], P.concrete, [0, 0.7, 17]);
  b.box([0.08, 0.08, 33.6], P.fence, [-16.7, 1.4, 0]);
  b.box([0.08, 0.08, 33.6], P.fence, [-16.7, 0.15, 0]);
  b.box([0.04, 1.2, 33.6], '#9aa89e', [-16.7, 0.75, 0]);
  for (let z = -16; z <= 16; z += 4) b.box([0.14, 1.5, 0.14], P.fence, [-16.7, 0.75, z]);
  b.box([0.35, 1.8, 9], P.concrete, [-16.7, 0.9, -12]);
}

function hoop(b: Builder) {
  b.add(new CylinderGeometry(0.1, 0.13, 4, 8), P.metal, [8.8, 2, -9.3]);
  b.box([1.9, 1.2, 0.07], P.hoopBoard, [8.8, 3.9, -8.95]);
  b.box([0.7, 0.5, 0.075], '#8a8480', [8.8, 3.72, -8.93]); // cuadro del tablero
  b.box([1.9, 0.06, 0.09], '#8a8480', [8.8, 4.5, -8.95]);
  b.box([0.08, 0.08, 0.7], P.metal, [8.8, 3.6, -8.65]);
  b.add(new CylinderGeometry(0.26, 0.26, 0.05, 14), P.hoopRim, [8.8, 3.6, -8.4]);
  b.add(new CylinderGeometry(0.2, 0.26, 0.4, 8, 1, true), '#eeeeee', [8.8, 3.4, -8.4]);
}

function swings(b: Builder) {
  const z = -12.8;
  for (const x of [11.2, 13.8]) {
    for (const dz of [-0.9, 0.9]) b.box([0.14, 2.7, 0.14], P.wood, [x, 1.3, z + dz], [dz > 0 ? -0.33 : 0.33, 0, 0]);
  }
  b.box([2.9, 0.16, 0.16], P.wood, [12.5, 2.5, z]);
  for (const x of [11.8, 13.2]) {
    b.box([0.04, 1.8, 0.04], P.metal, [x - 0.3, 1.6, z]);
    b.box([0.04, 1.8, 0.04], P.metal, [x + 0.3, 1.6, z]);
    b.box([0.8, 0.07, 0.3], P.wood, [x, 0.7, z]);
  }
  // reaparecen en las dos patas: el tirante lateral
  b.box([0.1, 0.1, 2], P.wood, [11.2, 0.5, z]);
  b.box([0.1, 0.1, 2], P.wood, [13.8, 0.5, z]);
}

function houses(b: Builder) {
  const spec: Array<[number, number, number, number, number, number]> = [
    // x, z, ancho, fondo, alto, indice de color
    [-22, -16, 6, 5, 3, 0],
    [-18, -27, 6, 5, 3, 1],
    [6, -25, 7, 5, 3.2, 2],
    [-6, -28, 6, 5, 3, 1],
    [22, -18, 5, 6, 3, 0],
    [15, -28, 6, 5, 3.2, 2],
  ];
  for (const [x, z, w, d, h, c] of spec) {
    b.box([w, h, d], P.houseWalls[c] ?? P.houseWalls[0], [x, h / 2, z]);
    // techo de teja a cuatro aguas: piramide de 4 lados girada 45 grados
    b.add(new ConeGeometry(1, 1, 4, 1), P.terracotta, [x, h + 0.7, z], [0, Math.PI / 4, 0], [(w + 0.8) * 0.7071, 1.4, (d + 0.8) * 0.7071]);
    b.box([0.5, 1, 0.5], '#cfc6b8', [x + w * 0.25, h + 1.2, z]);
  }
}

function props(b: Builder) {
  // arbusto junto al muro y poste de luz
  b.add(new IcosahedronGeometry(0.8, 1), P.bush, [14, 0.55, -8.2], [0, 0.5, 0], [1, 0.75, 1]);
  b.add(new IcosahedronGeometry(0.5, 1), '#6b9650', [14.6, 0.35, -7.8]);
  b.box([0.2, 6.5, 0.2], '#6a5645', [-15.8, 3.25, -9]);
  b.box([1.6, 0.12, 0.12], '#6a5645', [-15.8, 6, -9]);
}

/** Todo lo estatico del patio, una sola geometria con color por vertice. */
export function buildYardGeometry(): BufferGeometry {
  const b = new Builder();
  ground(b);
  school(b);
  boundary(b);
  hoop(b);
  swings(b);
  houses(b);
  props(b);
  return b.build();
}
