// Datos fijos del patio, compartidos por el mundo y por el reparto de juguetes.
// Convencion: la camara mira hacia -z; el edificio esta al fondo (z negativo) y el asfalto en el centro.
export const SIZE = 16; // medio lado del patio (paredes invisibles de la fisica)

/** Zona de juego para los juguetes: sobre el asfalto, lejos de bordes y objetos. */
export const PLAY_AREA = { x: [-10, 10], z: [-6, 12] } as const;

export type Box = { pos: [number, number, number]; size: [number, number, number] };

/** Colisionadores fijos (centro y tamaño completo). Las veredas bajas se suben con autostep. */
export const OBSTACLES: ReadonlyArray<Box> = [
  { pos: [-5.75, 1.7, -13.75], size: [16.5, 3.4, 4.5] }, // edificio principal
  { pos: [5.75, 1.5, -14.3], size: [6.5, 3, 3.4] }, // ala baja
  { pos: [-3, 0.06, -10.25], size: [22, 0.12, 2.5] }, // vereda del edificio
  { pos: [14.75, 0.06, 4], size: [3.5, 0.12, 26] }, // vereda lateral
  { pos: [8.8, 2, -9.3], size: [0.3, 4, 0.3] }, // poste del aro
  { pos: [11.2, 1, -12.8], size: [0.3, 2, 0.3] }, // hamaca, patas
  { pos: [13.8, 1, -12.8], size: [0.3, 2, 0.3] },
];

/** Zonas donde no se ponen juguetes (rayuela pintada). Centro y medio tamaño. */
export const KEEP_CLEAR: ReadonlyArray<{ x: number; z: number; rx: number; rz: number }> = [{ x: -8.5, z: 4, rx: 4.5, rz: 2.5 }];

export type TreeKind = 'round' | 'eucalyptus';
export const TREES: ReadonlyArray<{ kind: TreeKind; x: number; z: number; scale: number; yaw: number }> = [
  { kind: 'round', x: -15.3, z: 5, scale: 1.25, yaw: 0.4 },
  { kind: 'eucalyptus', x: -9, z: -18.8, scale: 1.1, yaw: 1 },
  { kind: 'eucalyptus', x: 6.5, z: -19.5, scale: 1, yaw: 2.4 },
  { kind: 'eucalyptus', x: 15.4, z: -3, scale: 1.35, yaw: 0.2 },
  { kind: 'round', x: 15.3, z: 11, scale: 1, yaw: 1.7 },
];
