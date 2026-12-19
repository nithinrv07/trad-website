import * as THREE from 'three';
import type { Batch } from './batch';

/** Cotton curtains seen behind the window bars. */
export const CURTAINS = ['#b23a3a', '#e0a030', '#2f7f8a', '#7a3a7a', '#e9dcc0', '#3f8a4a', '#d0603a', '#c9a24a'];

export const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

/** A half disc in the y–z plane, facing the street (towards −side·x). */
export function halfDisc(radius: number, side: -1 | 1) {
  return new THREE.CircleGeometry(radius, 18, 0, Math.PI).rotateY((-side * Math.PI) / 2);
}

/**
 * Pleated curtains drawn slightly apart, with the warm, lit room showing in the gap.
 * xa is nearer the wall, xb nearer the street.
 */
export function curtainPanel(b: Batch, xa: number, xb: number, y0: number, y1: number, z0: number, z1: number, color: string) {
  const xm = (xa + xb) / 2, zc = (z0 + z1) / 2, gap = 0.07, xf = xb + (xb - xa) * 0.4;
  b.span('glow', xa, y0, zc - gap - 0.02, xm, y1, zc + gap + 0.02, { color: '#7a5a3c' });
  for (const [a, c] of [[z0, zc - gap], [zc + gap, z1]]) {
    const n = 4, w = (c - a) / n;
    for (let i = 0; i < n; i++) b.span('cloth', xm, y0, a + i * w, xb, y1 - 0.1, a + (i + 1) * w, { color: shade(color, i % 2 ? 0.84 : 1), uv: 0.5 });
    b.span('cloth', xm, y0 + 0.04, a, xf, y0 + 0.1, c, { color: shade(color, 0.62) });
  }
  b.span('cloth', xm, y1 - 0.12, z0, xf, y1, z1, { color: shade(color, 0.7) });
}

/**
 * Stained-glass fanlight for an arched window: wedges of red, amber and blue glass between
 * radiating glazing bars, around an amber hub. Faces the street (−side·x); (x, y, z) is the
 * arch's centre on the springing line.
 */
export function fanlight(b: Batch, x: number, y: number, z: number, radius: number, side: -1 | 1, frame: string) {
  const n = 6;
  const glass = ['#a4463a', '#d2a54e', '#3f6890', '#3f6890', '#d2a54e', '#a4463a'];
  const out = (d: number) => new THREE.Matrix4().makeTranslation(x - side * d, y, z);
  for (let i = 0; i < n; i++) {
    const g = new THREE.CircleGeometry(radius, 4, (i * Math.PI) / n, Math.PI / n).rotateY((-side * Math.PI) / 2);
    b.geom('glow', g, out(0), glass[i]);
  }
  b.geom('glow', halfDisc(radius * 0.3, side), out(0.002), '#e6c070');
  for (let i = 1; i < n; i++) {
    const a = (i * Math.PI) / n, len = radius * 0.72, c = radius * 0.3 + len / 2;
    b.box('plaster', x - side * 0.006, y + Math.sin(a) * c, z - Math.cos(a) * c, 0.008, len, 0.018, { color: frame, rot: [a - Math.PI / 2, 0, 0] });
  }
  const ring = new THREE.RingGeometry(radius * 0.28, radius * 0.32, 12, 1, 0, Math.PI).rotateY((-side * Math.PI) / 2);
  b.geom('plaster', ring, out(0.005), frame);
}
