import * as THREE from 'three';
import type { Batch } from './batch';
import { rng } from './textures';

const m4 = () => new THREE.Matrix4();

/** Coconut palm: a gently curved trunk and drooping fronds. */
export function palm(b: Batch, x: number, z: number, height: number, seed: number) {
  const r = rng(seed);
  const lean = new THREE.Vector2(r() - 0.5, r() - 0.5).normalize().multiplyScalar(height * 0.08);
  const segs = 7;
  let top = new THREE.Vector3(x, 0, z);
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const p0 = new THREE.Vector3(x + lean.x * t0 * t0, height * t0, z + lean.y * t0 * t0);
    const p1 = new THREE.Vector3(x + lean.x * t1 * t1, height * t1, z + lean.y * t1 * t1);
    const len = p0.distanceTo(p1);
    const g = new THREE.CylinderGeometry(0.15 - 0.03 * t1, 0.17 - 0.03 * t0, len * 1.02, 7);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    b.geom('wood', g, m4().compose(p0.clone().add(p1).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), '#9a8f78');
    top = p1;
  }
  const fronds = 11;
  for (let i = 0; i < fronds; i++) {
    const g = new THREE.PlaneGeometry(1.1, 3.6, 1, 6);
    g.translate(0, 1.8, 0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k);
      const t = y / 3.6;
      pos.setZ(k, -t * t * 1.6);
    }
    g.computeVertexNormals();
    const yaw = (i / fronds) * Math.PI * 2 + r() * 0.4;
    const tilt = 0.9 + r() * 0.5;
    const mtx = m4().makeTranslation(top.x, top.y, top.z)
      .multiply(m4().makeRotationY(yaw))
      .multiply(m4().makeRotationX(tilt));
    b.geom('frond', g, mtx, '#ffffff');
  }
  b.geom('foliage', new THREE.IcosahedronGeometry(0.28, 0), m4().makeTranslation(top.x, top.y - 0.25, top.z), '#6a5a2a');
}

/** Neem / rain tree: a trunk with clustered low-poly canopy. */
export function tree(b: Batch, x: number, z: number, scale: number, seed: number) {
  const r = rng(seed);
  b.cyl('wood', x, 1.6 * scale, z, 0.22 * scale, 0.32 * scale, 3.2 * scale, { color: '#6a5a48', seg: 8 });
  const greens = ['#3f6a2a', '#4a7a30', '#36602a', '#557f36'];
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 1.8 * scale;
    const g = new THREE.IcosahedronGeometry((1.3 + r() * 0.9) * scale, 1);
    b.geom('foliage', g, m4().makeTranslation(x + Math.cos(a) * d, (3.6 + r() * 1.8) * scale, z + Math.sin(a) * d), greens[i % greens.length]);
  }
}

/** Half-cylinder arch head for a window or doorway, in the plane x = const. */
export function archX(b: Batch, mat: 'plaster' | 'dark' | 'wood', x: number, y: number, z: number, radius: number, depth: number, color: THREE.ColorRepresentation) {
  const g = new THREE.CylinderGeometry(radius, radius, depth, 14, 1, false, 0, Math.PI);
  // Cylinder axis along y; rotate so the axis runs along x and the half faces up.
  b.geom(mat, g, m4().makeTranslation(x, y, z).multiply(m4().makeRotationZ(Math.PI / 2)).multiply(m4().makeRotationY(Math.PI / 2)), color);
}

/** Lathe-turned teak pillar on a granite base, with a capital. */
export function turnedPillar(b: Batch, x: number, z: number, y0: number, y1: number, color = '#5a3822') {
  const h = y1 - y0;
  b.box('stone', x, y0 + 0.2, z, 0.5, 0.4, 0.5, { color: '#b9ad99' });
  const prof: [number, number][] = [
    [0.2, 0], [0.2, 0.06], [0.15, 0.1], [0.17, 0.16], [0.13, 0.22], [0.12, 0.5], [0.15, 0.56], [0.12, 0.62],
    [0.115, h - 0.62 - 0.4], [0.15, h - 0.56 - 0.4], [0.12, h - 0.5 - 0.4], [0.17, h - 0.46], [0.2, h - 0.42], [0.2, h - 0.4],
  ];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 14);
  b.geom('wood', g, new THREE.Matrix4().makeTranslation(x, y0 + 0.4, z), color);
  b.box('wood', x, y1 - 0.12, z, 0.5, 0.24, 0.5, { color });
}

/** Carved pothigai bracket: a stepped, curved corbel extruded along `dir` from a pillar top. */
export function pothigai(b: Batch, x: number, y: number, z: number, dir: 'x' | 'z', color = '#4a2c1a') {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.75, 0);
  s.lineTo(0.75, -0.1);
  s.quadraticCurveTo(0.55, -0.12, 0.5, -0.22);
  s.quadraticCurveTo(0.4, -0.3, 0.3, -0.26);
  s.quadraticCurveTo(0.2, -0.42, 0, -0.45);
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.13);
  for (const sign of [-1, 1]) {
    const m = new THREE.Matrix4().makeTranslation(x, y, z)
      .multiply(new THREE.Matrix4().makeRotationY(dir === 'x' ? (sign > 0 ? 0 : Math.PI) : sign > 0 ? -Math.PI / 2 : Math.PI / 2));
    b.geom('wood', g.clone(), m, color);
  }
}

/** Belgian-glass chandelier: brass ring, warm bulbs and crystal drops. */
export function chandelier(b: Batch, x: number, y: number, z: number, ceiling: number, arms = 8, radius = 0.45) {
  b.cyl('brass', x, (y + ceiling) / 2, z, 0.012, 0.012, ceiling - y, { seg: 6 });
  const ring = new THREE.TorusGeometry(radius, 0.018, 6, 32);
  b.geom('brass', ring, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  b.geom('brass', new THREE.SphereGeometry(0.09, 12, 8), new THREE.Matrix4().makeTranslation(x, y - 0.06, z));
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2;
    const px = x + Math.cos(a) * radius, pz = z + Math.sin(a) * radius;
    b.cyl('brass', px, y + 0.06, pz, 0.03, 0.02, 0.1, { seg: 8 });
    b.geom('glow', new THREE.SphereGeometry(0.045, 10, 8), new THREE.Matrix4().makeTranslation(px, y + 0.16, pz), '#ffd9a0');
    b.geom('glass', new THREE.OctahedronGeometry(0.035, 0), new THREE.Matrix4().makeTranslation(px, y - 0.09, pz).multiply(new THREE.Matrix4().makeScale(1, 1.8, 1)), '#fff6e8');
  }
}
