import { CanvasTexture, SRGBColorSpace } from 'three';
import { createRandom } from './toy-layout';
import { PALETTE as P } from './palette';

// Todo se dibuja en canvas al arrancar: no se descarga nada.

export const ASPHALT = { x0: -13, z0: -9, w: 26, d: 24 }; // rectangulo del asfalto en el mundo
const PX = 64; // pixeles por metro

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas 2d no disponible');
  return { c, ctx };
}

function finish(c: HTMLCanvasElement) {
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Asfalto con parches, rayuela numerada y lineas de cancha. Mapea (x, z) del mundo a pixeles. */
export function makeAsphaltTexture() {
  const { c, ctx } = canvas(ASPHALT.w * PX, ASPHALT.d * PX);
  const px = (x: number) => (x - ASPHALT.x0) * PX;
  const pz = (z: number) => (z - ASPHALT.z0) * PX;
  const rand = createRandom(7);
  ctx.fillStyle = P.asphalt;
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 60000; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,235,220,0.07)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rand() * c.width, rand() * c.height, 2 + rand() * 2, 2 + rand() * 2);
  }
  // parches de reparacion
  ctx.fillStyle = 'rgba(160,125,90,0.22)';
  for (let i = 0; i < 9; i++) {
    const x = rand() * c.width;
    const y = rand() * c.height;
    ctx.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const r = 30 + rand() * 60;
      ctx.lineTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 0.8);
    }
    ctx.fill();
  }
  // lineas de cancha
  ctx.strokeStyle = 'rgba(236,230,218,0.92)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const line = (x1: number, z1: number, x2: number, z2: number) => {
    ctx.beginPath();
    ctx.moveTo(px(x1), pz(z1));
    ctx.lineTo(px(x2), pz(z2));
    ctx.stroke();
  };
  const arc = (x: number, z: number, r: number, a0 = 0, a1 = Math.PI * 2) => {
    ctx.beginPath();
    ctx.ellipse(px(x), pz(z), r * PX, r * PX, 0, a0, a1);
    ctx.stroke();
  };
  line(-13, 2, 13, 2); // media cancha
  arc(0, 2, 1.8); // circulo central
  line(12.4, -9, 12.4, 15); // linea lateral
  ctx.strokeRect(px(6.7), pz(-9), 4.2 * PX, 5.6 * PX); // area del aro
  arc(8.8, -3.4, 2.1, 0, Math.PI); // tiro libre (arco hacia la cancha)
  arc(8.8, -8.4, 6.4, 0.25, Math.PI - 0.25); // triple
  // rayuela: 1 a la derecha, avanza hacia la izquierda; cuadros de 0.95 m
  const s = 0.95 * PX;
  const hx = px(-5);
  const hz = pz(4);
  ctx.strokeStyle = 'rgba(240,226,170,0.9)';
  ctx.fillStyle = 'rgba(240,226,170,0.95)';
  ctx.lineWidth = 5;
  ctx.font = `bold ${Math.round(s * 0.45)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cell = (n: number, col: number, row: number) => {
    const cx = hx - col * s - s / 2;
    const cy = hz + row * s;
    ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
    ctx.fillText(String(n), cx, cy);
  };
  cell(1, 0, 0);
  cell(2, 1, 0.5);
  cell(3, 1, -0.5);
  cell(4, 2, 0);
  cell(5, 3, 0.5);
  cell(6, 3, -0.5);
  cell(7, 4, 0);
  cell(8, 5, 0.5);
  cell(9, 5, -0.5);
  const cx = hx - 6 * s - s / 2;
  ctx.beginPath();
  ctx.ellipse(cx + s / 2, hz, s, s * 0.75, 0, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.stroke();
  ctx.fillText('10', cx + s * 0.35, hz);
  const tex = finish(c);
  tex.anisotropy = 4;
  return tex;
}

/** Fondo en pantalla: degrade lavanda, coral, durazno, con estelas de nubes. */
export function makeSkyTexture() {
  const { c, ctx } = canvas(1024, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, P.skyTop);
  g.addColorStop(0.22, P.skyMid);
  g.addColorStop(0.46, P.skyLow);
  g.addColorStop(0.58, P.skyHorizon);
  g.addColorStop(1, P.fog);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const rand = createRandom(3);
  for (let i = 0; i < 9; i++) {
    const x = rand() * 1024;
    const y = 40 + rand() * 170;
    const w = 160 + rand() * 260;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 40, 0.08 + rand() * 0.05);
    const r = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
    r.addColorStop(0, 'rgba(255,190,170,0.55)');
    r.addColorStop(1, 'rgba(255,190,170,0)');
    ctx.fillStyle = r;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return finish(c);
}

/** Punto suave para destellos y halo. */
export function makeGlowTexture() {
  const { c, ctx } = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finish(c);
}
