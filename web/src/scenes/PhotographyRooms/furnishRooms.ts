/**
 * Gives each exhibition room a real purpose in the house: a pooja room, a bedroom, the
 * accounts room, a reception room, a music room, a children's room, a guest room and the
 * kitchen. Photographs still hang on the walls (see roomSlots in layout.ts), so tall
 * furniture keeps to the gaps between picture positions and low furniture sits below them.
 *
 * Room-local frame: origin on the floor at the middle of the inner far wall, +z pointing
 * into the room towards the door, +x across. Inner size is about 6.2 m × 6.7 m.
 *
 *   picture zones (avoid tall items): far wall |x| 0.88–2.22 · side walls z 1.25–2.45 and
 *   4.05–5.25 · near wall |x| 1.67–2.53. Pictures start 0.97 m above the floor.
 */
import * as THREE from 'three';
import type { Batch, MatKey } from '../shared/batch';
import { chandelier } from '../shared/props';
import { rng } from '../shared/textures';
import { FLOOR, ROOM_CEILING, ROOM_FAR, WALL_T, type Room } from '../shared/layout';
import {
  BRASS, COPPER, DARK_TEAK, P, Rig, T, TEAK, TIN, V, almirah, chest, diningChair, easyChair, lathe, liquid, teapoy, vessel,
} from '../DiningHall/buildDining';

const H = ROOM_CEILING - FLOOR; // ceiling height above the room floor
const SIDE = 3.1; // inner half-width
const NEAR = 6.7; // inner depth (near wall, with the door)
const IRON = '#2e2c28';

const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s),
  );

/** Converts room-local placements to world space. */
class Frame {
  private yaw0: number;
  private ox: number;
  private oz: number;
  constructor(readonly b: Batch, r: Room) {
    this.yaw0 = r.side < 0 ? 0 : Math.PI;
    this.ox = r.cx;
    this.oz = r.side * (ROOM_FAR - WALL_T / 2);
  }
  at(x: number, z: number, yaw = 0) {
    const c = Math.cos(this.yaw0), s = Math.sin(this.yaw0);
    return { x: this.ox + x * c + z * s, z: this.oz - x * s + z * c, yaw: this.yaw0 + yaw };
  }
  rig(x = 0, z = 0, yaw = 0, y = 0) {
    const p = this.at(x, z, yaw);
    return new Rig(this.b, p.x, FLOOR + y, p.z, p.yaw);
  }
}

// ── Small shared pieces ─────────────────────────────────────────────────────

function rug(r: Rig, x: number, z: number, w: number, d: number, base: string, border: string, inner?: string) {
  r.box('cloth', x, 0.005, z, w, 0.01, d, { color: base, uv: 0.4 });
  const bw = Math.min(w, d) * 0.08;
  for (const s of [-1, 1]) {
    r.box('cloth', x, 0.011, z + s * (d / 2 - bw / 2), w, 0.002, bw, { color: border });
    r.box('cloth', x + s * (w / 2 - bw / 2), 0.011, z, bw, 0.002, d, { color: border });
  }
  if (inner) {
    r.box('cloth', x, 0.011, z, w * 0.34, 0.002, d * 0.34, { color: inner, ry: Math.PI / 4 });
    for (const s of [-1, 1]) r.box('cloth', x, 0.0115, z + s * (d / 2 - bw * 1.9), w - bw * 3, 0.002, bw * 0.3, { color: inner });
  }
}

/** Striped cotton dhurrie. */
function dhurrie(r: Rig, x: number, z: number, w: number, d: number, colors: string[]) {
  const n = 11;
  for (let i = 0; i < n; i++) r.box('cloth', x, 0.006, z - d / 2 + (i + 0.5) * (d / n), w, 0.01, d / n, { color: colors[i % colors.length] });
}

function kolam(r: Rig, x: number, z: number, size: number) {
  r.geom('kolam', new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), T(x, 0.004, z));
}

/** Rod-hung lamp with a glass or enamel shade and a glowing bulb. */
function pendant(r: Rig, x: number, z: number, y: number, kind: 'glass' | 'enamel' | 'green') {
  r.geom('metal', new THREE.CylinderGeometry(0.006, 0.006, H - y, 5), T(x, (H + y) / 2, z), '#2d2a26');
  r.geom('metal', new THREE.CylinderGeometry(0.06, 0.08, 0.04, 14), T(x, H - 0.02, z), BRASS);
  const shade = [V(0.18, 0), V(0.17, 0.005), V(0.09, 0.07), V(0.04, 0.12), V(0.025, 0.14)];
  if (kind === 'glass') r.geom('glass', lathe(shade, 20), T(x, y - 0.12, z), '#f7ead0');
  else r.geom('metal', lathe(kind === 'green' ? shade : shade.map((p) => V(p.x * 1.15, p.y)), 20).scale(1, 1, 1), T(x, y - 0.12, z), kind === 'green' ? '#2f5a3a' : '#e9e5da');
  r.geom('glow', new THREE.SphereGeometry(0.045, 10, 8), T(x, y - 0.07, z), '#ffe2b0');
}

/** An old three-blade ceiling fan, as found in most Chettinad rooms. */
function fan(r: Rig, x: number, z: number) {
  r.geom('metal', new THREE.CylinderGeometry(0.014, 0.014, 0.6, 6), T(x, H - 0.3, z), '#3a3833');
  r.geom('metal', new THREE.CylinderGeometry(0.13, 0.11, 0.13, 18), T(x, H - 0.66, z), '#3a3833');
  r.geom('metal', new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), T(x, H - 0.75, z), BRASS);
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + 0.4;
    r.box('wood', x + Math.cos(a) * 0.48, H - 0.69, z + Math.sin(a) * 0.48, 0.66, 0.012, 0.13, { color: '#6a4a30', ry: -a, rx: 0.08 });
  }
}

/** Thooku vilakku: a brass oil lamp hung on chains. */
function hangingLamp(r: Rig, x: number, z: number, y: number) {
  r.geom('metal', new THREE.CylinderGeometry(0.006, 0.006, H - y - 0.35, 5), T(x, (H + y + 0.35) / 2, z), BRASS);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const g = new THREE.CylinderGeometry(0.004, 0.004, 0.38, 4);
    r.geom('metal', g, M(x + Math.cos(a) * 0.07, y + 0.18, z + Math.sin(a) * 0.07, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35), BRASS);
  }
  r.geom('metal', lathe([V(0, 0), V(0.05, 0), V(0.13, 0.04), V(0.16, 0.07), V(0.15, 0.075), V(0.12, 0.05), V(0, 0.03)], 20), T(x, y, z), BRASS);
  r.geom('metal', lathe([V(0, -0.12), V(0.005, -0.12), V(0.02, -0.05), V(0.012, 0), V(0, 0)], 10), T(x, y, z), BRASS);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    r.geom('glow', new THREE.SphereGeometry(0.012, 6, 6).scale(0.8, 1.9, 0.8), T(x + Math.cos(a) * 0.14, y + 0.1, z + Math.sin(a) * 0.14), '#ffd27a');
  }
}

/** Brass kuthu vilakku standing on the floor. */
function floorLamp(r: Rig, x: number, z: number, scale = 2) {
  r.geom('metal', lathe(P.lamp, 24), M(x, 0, z, 0, 0, 0, scale), BRASS);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    r.geom('glow', new THREE.SphereGeometry(0.012 * scale, 6, 6).scale(0.8, 1.9, 0.8), T(x + Math.cos(a) * 0.085 * scale, 0.445 * scale, z + Math.sin(a) * 0.085 * scale), '#ffd27a');
  }
  r.collide(x - 0.1 * scale, z - 0.1 * scale, x + 0.1 * scale, z + 0.1 * scale);
}

/** Hurricane lantern: tin frame, glass chimney and a glowing wick. */
function lantern(r: Rig, x: number, y: number, z: number) {
  r.geom('metal', new THREE.CylinderGeometry(0.07, 0.08, 0.07, 14), T(x, y + 0.035, z), '#7a2a1e');
  r.geom('glass', lathe([V(0.03, 0), V(0.065, 0.06), V(0.06, 0.13), V(0.035, 0.17)], 14), T(x, y + 0.07, z), '#fff4dc');
  r.geom('glow', new THREE.SphereGeometry(0.018, 8, 6).scale(1, 1.6, 1), T(x, y + 0.12, z), '#ffcf7a');
  r.geom('metal', new THREE.CylinderGeometry(0.045, 0.05, 0.04, 12), T(x, y + 0.26, z), '#7a2a1e');
  r.geom('metal', new THREE.TorusGeometry(0.075, 0.004, 4, 16, Math.PI), T(x, y + 0.27, z), IRON);
}

function stool(r: Rig, x: number, z: number, h = 0.5, top = 0.36) {
  r.box('wood', x, h - 0.02, z, top, 0.04, top, { color: TEAK });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.box('wood', x + sx * (top / 2 - 0.04), (h - 0.04) / 2, z + sz * (top / 2 - 0.04), 0.035, h - 0.04, 0.035, { color: DARK_TEAK });
  r.box('wood', x, 0.12, z, top - 0.08, 0.02, top - 0.08, { color: DARK_TEAK });
}

/** Low plank seat (manai) used on the floor in kitchens and pooja rooms. */
function manai(r: Rig, x: number, z: number, ry = 0) {
  r.box('wood', x, 0.07, z, 0.6, 0.04, 0.3, { color: '#7a4a28', ry });
  r.box('carved', x, 0.03, z, 0.52, 0.06, 0.22, { ry });
}

function books(r: Rig, x0: number, x1: number, y: number, z: number, depth: number, seed: number, maxH = 0.3) {
  const rand = rng(seed);
  const colors = ['#7a1f1f', '#2f4a6a', '#3f5a36', '#6b4a2b', '#8a6a2a', '#4a2a3a', '#2a2a2a', '#a0522d'];
  let x = x0;
  while (x < x1 - 0.03) {
    const w = 0.025 + rand() * 0.04, h = maxH * (0.65 + rand() * 0.35);
    if (rand() < 0.08) { x += 0.06; continue; }
    r.box('cloth', x + w / 2, y + h / 2, z, w, h, depth * (0.8 + rand() * 0.2), { color: colors[Math.floor(rand() * colors.length)], rz: rand() < 0.06 ? 0.2 : 0 });
    if (rand() < 0.5) r.box('metal', x + w / 2, y + h * 0.82, z + depth * 0.45, w * 0.8, 0.008, 0.002, { color: BRASS });
    x += w + 0.002;
  }
}

/** Marigold-and-jasmine garland as a sagging string of flowers. */
function garland(r: Rig, a: THREE.Vector3, c: THREE.Vector3, sag: number, n = 18) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(c, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    r.geom('food', new THREE.IcosahedronGeometry(i % 3 === 0 ? 0.022 : 0.028, 0), T(p.x, p.y, p.z), i % 3 === 0 ? '#f4efdc' : i % 2 ? '#f08a14' : '#f4b324');
  }
}

/** Arched wall niche (maadam) with a small oil lamp — set into a side wall. */
function niche(r: Rig, x: number, z: number, y: number, facing: 1 | -1) {
  // facing: +1 niche on the −x wall opening towards +x; −1 the reverse.
  const wx = x;
  r.box('dark', wx, y + 0.2, z, 0.02, 0.4, 0.34, { color: '#3a2618' });
  r.geom('dark', new THREE.CircleGeometry(0.17, 16, 0, Math.PI).rotateY(facing * Math.PI / 2), T(wx + facing * 0.012, y + 0.4, z), '#3a2618');
  r.box('plaster', wx + facing * 0.03, y - 0.015, z, 0.08, 0.03, 0.44, { color: '#efe4cc' });
  r.geom('metal', lathe([V(0, 0), V(0.035, 0), V(0.045, 0.015), V(0.04, 0.02), V(0, 0.012)], 12), T(wx + facing * 0.04, y, z), BRASS);
  r.geom('glow', new THREE.SphereGeometry(0.01, 6, 6).scale(0.8, 2, 0.8), T(wx + facing * 0.06, y + 0.035, z), '#ffd27a');
}

// ── 1. Pooja room — Tamil Heritage & Culture ────────────────────────────────

function poojaRoom(f: Frame) {
  const r = f.rig();
  // Teak shrine (saami maadam) against the far wall, between the two photographs.
  r.box('wood', 0, 0.28, 0.4, 1.6, 0.56, 0.8, { color: DARK_TEAK });
  r.box('carved', 0, 0.28, 0.805, 1.5, 0.44, 0.01, { uv: 0.5 });
  r.box('stone', 0, 0.06, 1.0, 1.2, 0.12, 0.28, { color: '#bdb2a0' });
  r.box('wood', 0, 0.6, 0.4, 1.7, 0.08, 0.86, { color: TEAK });
  for (const x of [-0.7, 0.7]) for (const z of [0.12, 0.72]) {
    r.geom('wood', lathe(P.leg.map((p) => V(p.x * 1.15, p.y * 1.95)), 14), T(x, 0.64, z), TEAK);
  }
  r.box('carved', 0, 1.35, 0.05, 1.34, 1.42, 0.06, { uv: 0.6 });
  r.box('dark', 0, 1.25, 0.1, 0.8, 0.95, 0.02, { color: '#2a1408' });
  r.box('wood', 0, 2.06, 0.42, 1.66, 0.1, 0.84, { color: TEAK });
  r.box('carved', 0, 1.98, 0.84, 1.5, 0.12, 0.02, { uv: 0.4 });
  // Stepped vimanam roof with a brass kalasam finial.
  for (let i = 0; i < 4; i++) r.box(i % 2 ? 'wood' : 'carved', 0, 2.17 + i * 0.12, 0.42, 1.5 - i * 0.3, 0.12, 0.74 - i * 0.12, { color: i % 2 ? DARK_TEAK : '#ffffff', uv: 0.5 });
  r.geom('wood', new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T(0, 2.65, 0.42), TEAK);
  r.geom('metal', lathe([V(0, 0), V(0.06, 0), V(0.08, 0.05), V(0.04, 0.12), V(0.02, 0.2), V(0, 0.26)], 14), T(0, 2.83, 0.42), BRASS);
  // Kalasam inside: brass pot, mango leaves and a coconut, with lamps either side.
  vessel(r, P.kudam, 0, 0.64, 0.4, BRASS, 0.7);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    r.geom('foliage', new THREE.ConeGeometry(0.03, 0.18, 4).rotateZ(Math.PI * 0.62), M(Math.cos(a) * 0.06, 0.9, 0.4 + Math.sin(a) * 0.06, 0, -a, 0), '#3f6a22');
  }
  r.geom('food', new THREE.SphereGeometry(0.07, 14, 10).scale(1, 1.15, 1), T(0, 0.96, 0.4), '#7a4a22');
  r.geom('food', new THREE.ConeGeometry(0.025, 0.08, 8), T(0, 1.06, 0.4), '#b48a4a');
  for (const x of [-0.42, 0.42]) {
    r.geom('metal', lathe(P.lamp, 20), M(x, 0.64, 0.45, 0, 0, 0, 0.8), BRASS);
    r.geom('glow', new THREE.SphereGeometry(0.011, 6, 6).scale(0.8, 2, 0.8), T(x + 0.068, 0.64 + 0.36, 0.45), '#ffd27a');
  }
  garland(r, new THREE.Vector3(-0.78, 1.98, 0.86), new THREE.Vector3(0.78, 1.98, 0.86), 0.32, 24);
  for (const x of [-0.7, 0.7]) garland(r, new THREE.Vector3(x, 1.98, 0.8), new THREE.Vector3(x, 0.7, 0.8), 0, 16);
  // Bell on the front beam
  r.geom('metal', lathe([V(0, -0.01), V(0.06, -0.01), V(0.055, 0), V(0.04, 0.06), V(0.02, 0.12), V(0, 0.12)], 14), T(0.5, 1.72, 0.9), BRASS);
  r.collide(-0.86, 0, 0.86, 1.15);
  // Standing lamps at the steps, a kolam, a reed mat and manai seats.
  floorLamp(r, -0.95, 1.35, 1.9);
  floorLamp(r, 0.95, 1.35, 1.9);
  kolam(r, 0, 2.55, 1.6);
  r.box('cane', 0, 0.006, 4.05, 1.0, 0.012, 1.5, { color: '#d8bf8a', uv: 0.18 });
  manai(r, -0.25, 3.7);
  manai(r, 0.3, 4.4, 0.2);
  // Pooja articles: a low cabinet on the left wall, a brass uruli of floating flowers on the right.
  r.box('wood', -2.85, 0.36, 3.25, 0.46, 0.72, 1.3, { color: TEAK });
  r.box('carved', -2.615, 0.38, 3.25, 0.01, 0.5, 1.15, { uv: 0.45 });
  vessel(r, P.thali, -2.85, 0.72, 2.9, BRASS, 1.1);
  for (let i = 0; i < 9; i++) r.geom('food', new THREE.IcosahedronGeometry(0.022, 0), T(-2.85 + Math.cos(i) * 0.08, 0.75, 2.9 + Math.sin(i) * 0.08), i % 2 ? '#f08a14' : '#e8304a');
  vessel(r, P.chombu, -2.85, 0.72, 3.25, COPPER);
  r.geom('metal', lathe(P.lamp, 18), M(-2.85, 0.72, 3.6, 0, 0, 0, 0.7), BRASS);
  for (let i = 0; i < 3; i++) r.geom('glow', new THREE.CylinderGeometry(0.0015, 0.0015, 0.22, 3), M(-2.82 + i * 0.012, 0.85, 3.48, 0, 0, 0.12 * (i - 1)), '#c8a888');
  r.collide(-3.1, 2.55, -2.58, 3.95);
  vessel(r, P.uruli, 2.4, 0, 3.25, BRASS, 1.6);
  liquid(r, 2.4, 0.12, 3.25, 0.34, '#5a7a6a');
  const rand = rng(41);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 0.3;
    r.geom('food', new THREE.CircleGeometry(0.022, 6).rotateX(-Math.PI / 2), T(2.4 + Math.cos(a) * d, 0.123, 3.25 + Math.sin(a) * d), ['#e8304a', '#f08a14', '#f4b324', '#ffffff'][i % 4]);
  }
  r.collide(2.0, 2.85, 2.8, 3.65);
  niche(r, -SIDE + 0.01, 0.6, 1.25, 1);
  niche(r, SIDE - 0.01, 0.6, 1.25, -1);
  // Painted wooden ceiling and two hanging lamps.
  for (let x = -SIDE + 0.5; x < SIDE; x += 1.04) r.box('wood', x, H - 0.24, NEAR / 2, 0.08, 0.06, NEAR, { color: '#7a1f1f' });
  hangingLamp(r, -1.1, 2.2, 2.35);
  hangingLamp(r, 1.1, 2.2, 2.35);
}

// ── 2. Bedroom — Nature & Landscapes ────────────────────────────────────────

function bedroom(f: Frame) {
  const r = f.rig();
  // Four-poster teak kattil, head against the far wall.
  const W = 1.5, L = 2.05;
  for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) for (const z of [0.14, L]) {
    r.geom('wood', lathe(P.leg.map((p) => V(p.x * 1.2, p.y * 0.62)), 14), T(x, 0, z), DARK_TEAK);
    r.geom('wood', new THREE.CylinderGeometry(0.03, 0.035, 1.75, 10), T(x, 0.43 + 0.875, z), DARK_TEAK);
    r.geom('wood', new THREE.SphereGeometry(0.045, 10, 8), T(x, 2.22, z), DARK_TEAK);
  }
  for (const z of [0.14, L]) r.box('wood', 0, 0.36, z, W, 0.12, 0.06, { color: TEAK });
  for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) r.box('wood', x, 0.36, (L + 0.14) / 2, 0.06, 0.12, L - 0.14, { color: TEAK });
  r.box('carved', 0, 0.82, 0.14, W - 0.1, 0.72, 0.04, { uv: 0.6 });
  r.box('wood', 0, 1.22, 0.14, W - 0.02, 0.08, 0.08, { color: TEAK });
  r.box('carved', 0, 0.6, L, W - 0.1, 0.36, 0.035, { uv: 0.6 });
  // Canopy frame and a cream valance with a maroon border
  for (const z of [0.14, L]) r.box('wood', 0, 2.14, z, W, 0.06, 0.06, { color: TEAK });
  for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) r.box('wood', x, 2.14, (L + 0.14) / 2, 0.06, 0.06, L - 0.14, { color: TEAK });
  for (const z of [0.12, L + 0.03]) {
    r.box('cloth', 0, 2.0, z, W + 0.04, 0.22, 0.01, { color: '#efe6d2' });
    r.box('cloth', 0, 1.9, z + (z > 1 ? 0.004 : -0.004), W + 0.04, 0.03, 0.01, { color: '#8a2a2a' });
  }
  for (const s of [-1, 1]) {
    r.box('cloth', s * (W / 2 + 0.01), 2.0, (L + 0.14) / 2, 0.01, 0.22, L - 0.1, { color: '#efe6d2' });
    r.box('cloth', s * (W / 2 + 0.015), 1.9, (L + 0.14) / 2, 0.01, 0.03, L - 0.1, { color: '#8a2a2a' });
  }
  // Mosquito net gathered and tied at each post
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) for (const z of [0.2, L - 0.06]) {
    r.geom('cloth', lathe([V(0.0, 0), V(0.07, 0.02), V(0.05, 0.5), V(0.03, 0.9), V(0.06, 1.25), V(0.02, 1.32), V(0, 1.32)], 10), T(x, 0.6, z), '#f4f1ea');
  }
  // Mattress, sheet, bedspread and pillows
  r.box('cloth', 0, 0.5, (L + 0.14) / 2, W - 0.12, 0.16, L - 0.18, { color: '#f1ece0', uv: 0.3 });
  r.box('cloth', 0, 0.59, 1.35, W - 0.06, 0.035, 1.28, { color: '#6e2430', uv: 0.3 });
  r.box('cloth', 0, 0.6, 0.74, W - 0.06, 0.03, 0.12, { color: '#efe6d2' });
  for (const s of [-1, 1]) {
    r.box('cloth', s * (W / 2 - 0.025), 0.5, 1.35, 0.02, 0.24, 1.28, { color: '#6e2430' });
    r.box('cloth', s * (W / 2 - 0.02), 0.42, 1.35, 0.022, 0.04, 1.28, { color: '#c9a24a' });
  }
  for (const x of [-0.33, 0.33]) r.geom('cloth', new THREE.SphereGeometry(0.2, 16, 10).scale(1.25, 0.32, 0.65), T(x, 0.63, 0.42), '#f6f2e8');
  r.geom('cloth', new THREE.CylinderGeometry(0.08, 0.08, 0.9, 14).rotateZ(Math.PI / 2), T(0, 0.65, 0.64), '#e6dcc6');
  r.collide(-W / 2 - 0.05, 0, W / 2 + 0.05, L + 0.06);
  // Bedside stools: a hurricane lantern and a brass water pot with tumbler.
  stool(r, -1.12, 0.34);
  lantern(r, -1.12, 0.5, 0.34);
  stool(r, 1.12, 0.34);
  vessel(r, P.kooja, 1.08, 0.5, 0.32, BRASS, 0.75);
  vessel(r, P.tumbler, 1.22, 0.5, 0.42, BRASS);
  r.collide(-1.32, 0.12, -0.92, 0.56);
  r.collide(0.92, 0.12, 1.32, 0.56);
  // Wooden petti at the foot of the bed.
  const c = f.at(0, L + 0.42, 0);
  chest(f.b, c.x, c.z, c.yaw, 1.2);
  // Almirah on the left wall, dressing table with oval mirror on the right.
  const a = f.at(-SIDE + 0.32, 3.25, Math.PI / 2);
  almirah(f.b, a.x, a.z, a.yaw);
  const d = f.rig(SIDE - 0.24, 3.25, -Math.PI / 2);
  d.box('wood', 0, 0.74, 0, 1.05, 0.05, 0.45, { color: TEAK });
  d.box('wood', 0, 0.55, 0.02, 1.0, 0.32, 0.42, { color: TEAK });
  d.box('carved', -0.27, 0.55, 0.235, 0.42, 0.24, 0.01, { uv: 0.4 });
  d.box('carved', 0.27, 0.55, 0.235, 0.42, 0.24, 0.01, { uv: 0.4 });
  for (const x of [-0.48, 0.48]) for (const z of [-0.18, 0.18]) d.box('wood', x, 0.2, z, 0.05, 0.4, 0.05, { color: DARK_TEAK });
  d.geom('wood', new THREE.TorusGeometry(0.33, 0.04, 8, 32).scale(0.8, 1, 1), T(0, 1.3, -0.17), TEAK);
  d.geom('metal', new THREE.CircleGeometry(0.31, 32).scale(0.8, 1, 1), T(0, 1.3, -0.15), '#c9ccc8');
  d.box('wood', 0, 0.86, -0.19, 0.1, 0.2, 0.04, { color: DARK_TEAK });
  vessel(d, P.katori, -0.3, 0.765, 0.05, BRASS, 1.3);
  d.geom('metal', new THREE.CylinderGeometry(0.025, 0.025, 0.08, 10), T(-0.12, 0.805, 0.08), '#7a1f1f');
  d.geom('food', new THREE.TorusGeometry(0.06, 0.012, 6, 16).rotateX(Math.PI / 2), T(0.25, 0.775, 0.06), '#f4efdc');
  d.collide(-0.55, -0.24, 0.55, 0.24);
  stool(r, SIDE - 0.85, 3.25, 0.46, 0.32);
  // Rug, a ceiling fan and a saree drying on a bamboo rod in the near corner.
  dhurrie(r, -0.2, 3.95, 1.5, 1.0, ['#2f4a6a', '#e9dcc0', '#2f4a6a', '#b4572e']);
  fan(r, 0, 3.6);
  pendant(r, 0, 5.3, 2.55, 'glass');
  r.geom('wood', new THREE.CylinderGeometry(0.018, 0.018, 1.2, 8).rotateX(Math.PI / 2), T(SIDE - 0.25, 2.25, 6.05), '#b8a066');
  r.box('cloth', SIDE - 0.25, 1.62, 6.05, 0.02, 1.25, 1.12, { color: '#2f7a6a' });
  r.box('cloth', SIDE - 0.24, 1.08, 6.05, 0.022, 0.14, 1.12, { color: '#c9a24a' });
}

// ── 3. Accounts room — Architecture ─────────────────────────────────────────

function accountsRoom(f: Frame) {
  const r = f.rig();
  // The Chettiar's gaddi: a floor mattress, bolster and slanted ledger desk.
  r.box('cloth', -1.45, 0.05, 0.6, 1.3, 0.1, 0.85, { color: '#f1ece0' });
  r.geom('cloth', new THREE.CylinderGeometry(0.11, 0.11, 1.2, 16).rotateZ(Math.PI / 2), T(-1.45, 0.2, 0.22), '#8a2a2a');
  const desk = f.rig(-1.45, 1.35, 0);
  desk.box('wood', 0, 0.14, 0, 0.78, 0.28, 0.46, { color: '#5a3018' });
  desk.box('wood', 0, 0.33, 0.02, 0.82, 0.04, 0.5, { color: DARK_TEAK, rx: -0.22 });
  for (const x of [-0.36, 0.36]) desk.box('metal', x, 0.15, 0.235, 0.06, 0.24, 0.008, { color: BRASS });
  desk.box('cloth', -0.12, 0.37, 0.03, 0.28, 0.02, 0.36, { color: '#f4ecd6', rx: -0.22 });
  desk.box('cloth', 0.16, 0.38, 0.03, 0.26, 0.04, 0.34, { color: '#7a1f1f', rx: -0.22 });
  desk.geom('metal', new THREE.CylinderGeometry(0.025, 0.03, 0.05, 10), T(0.32, 0.4, -0.16), IRON);
  desk.collide(-0.42, -0.25, 0.42, 0.25);
  for (let i = 0; i < 6; i++) r.box('cloth', -2.45, 0.03 + i * 0.05, 0.4 + (i % 2) * 0.02, 0.34, 0.045, 0.26, { color: i % 2 ? '#7a1f1f' : '#3a2a1a' });
  // Iron safe on the left wall
  const s = f.rig(-SIDE + 0.36, 3.25, Math.PI / 2);
  s.box('wood', 0, 0.08, 0, 0.9, 0.16, 0.7, { color: DARK_TEAK });
  s.box('metal', 0, 0.7, 0, 0.84, 1.08, 0.64, { color: '#2e4a3c' });
  s.box('metal', 0, 0.7, 0.325, 0.72, 0.96, 0.01, { color: '#26402f' });
  s.box('metal', 0, 0.7, 0.33, 0.66, 0.9, 0.006, { color: '#c9a24a' });
  s.box('metal', 0, 0.7, 0.334, 0.64, 0.88, 0.006, { color: '#2a4636' });
  s.geom('metal', new THREE.TorusGeometry(0.09, 0.012, 6, 20), T(0.12, 0.75, 0.35), BRASS);
  for (let k = 0; k < 4; k++) s.box('metal', 0.12, 0.75, 0.35, 0.18, 0.012, 0.012, { color: BRASS, rz: (k * Math.PI) / 4 });
  s.box('metal', -0.18, 0.75, 0.345, 0.07, 0.1, 0.01, { color: BRASS });
  s.collide(-0.46, -0.36, 0.46, 0.38);
  // Glass-fronted bookcase on the right wall
  const bc = f.rig(SIDE - 0.22, 3.25, -Math.PI / 2);
  bc.box('wood', 0, 1.05, -0.02, 1.4, 2.1, 0.38, { color: TEAK });
  bc.box('wood', 0, 2.14, 0, 1.5, 0.1, 0.44, { color: DARK_TEAK });
  for (let i = 0; i < 4; i++) {
    const y = 0.2 + i * 0.47;
    bc.box('dark', 0, y + 0.2, 0.06, 1.28, 0.42, 0.24, { color: '#2a1a10' });
    books(bc, -0.62, 0.62, y, 0.08, 0.22, 70 + i, 0.36);
  }
  for (const x of [-0.33, 0.33]) {
    bc.box('glass', x, 1.1, 0.18, 0.62, 1.86, 0.008, { color: '#e8f0ec' });
    bc.box('wood', x, 1.1, 0.185, 0.66, 1.9, 0.012, { color: DARK_TEAK, uv: 0.3 });
  }
  bc.collide(-0.72, -0.22, 0.72, 0.24);
  // Writing table under the right picture, with a chair, a green lamp and rolled drawings.
  const t = f.rig(1.55, 0.42, 0);
  t.box('wood', 0, 0.74, 0, 1.3, 0.05, 0.66, { color: TEAK });
  t.box('wood', 0, 0.64, 0, 1.2, 0.15, 0.6, { color: DARK_TEAK });
  for (const x of [-0.6, 0.6]) for (const z of [-0.28, 0.28]) t.geom('wood', lathe(P.leg.map((p) => V(p.x * 0.9, p.y * 0.95)), 12), T(x, 0, z), DARK_TEAK);
  t.box('cloth', -0.05, 0.768, 0.05, 0.42, 0.003, 0.3, { color: '#f2ead6', ry: 0.1 });
  t.box('cloth', 0.08, 0.772, 0.0, 0.42, 0.003, 0.3, { color: '#dfe7ef', ry: -0.12 });
  for (let i = 0; i < 4; i++) t.geom('cloth', new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10).rotateZ(Math.PI / 2), T(-0.25 + (i % 2) * 0.05, 0.795 + Math.floor(i / 2) * 0.055, -0.2 + i * 0.04), i % 2 ? '#e9e2cf' : '#b9c9d6');
  t.geom('metal', new THREE.CylinderGeometry(0.06, 0.07, 0.02, 14), T(0.48, 0.775, -0.15), BRASS);
  t.geom('metal', new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), T(0.48, 0.96, -0.15), BRASS);
  t.geom('glass', lathe([V(0.13, -0.01), V(0.12, 0.0), V(0.05, 0.08), V(0.0, 0.1)], 16), T(0.48, 1.08, -0.15), '#2f7a4a');
  t.geom('glow', new THREE.SphereGeometry(0.03, 8, 6), T(0.48, 1.08, -0.15), '#ffe2b0');
  t.geom('metal', new THREE.CylinderGeometry(0.025, 0.03, 0.04, 10), T(0.3, 0.79, 0.12), IRON);
  t.collide(-0.68, -0.36, 0.68, 0.36);
  const ch = f.at(1.55, 1.2, Math.PI);
  diningChair(f.b, ch.x, ch.z, ch.yaw);
  // Pendulum clock in the far-left corner.
  const k = f.rig(-2.66, 0.08, 0);
  k.box('wood', 0, 2.05, 0, 0.38, 1.0, 0.14, { color: '#4a2a16' });
  k.box('wood', 0, 2.62, 0.01, 0.44, 0.14, 0.17, { color: DARK_TEAK });
  k.geom('cloth', new THREE.CircleGeometry(0.13, 28), T(0, 2.38, 0.072), '#f4eedc');
  k.geom('metal', new THREE.TorusGeometry(0.135, 0.01, 6, 28), T(0, 2.38, 0.072), BRASS);
  k.box('dark', 0.03, 2.41, 0.076, 0.07, 0.008, 0.002, { color: '#111111', rz: 0.8 });
  k.box('dark', 0, 2.33, 0.076, 0.008, 0.1, 0.002, { color: '#111111' });
  k.box('glass', 0, 1.88, 0.072, 0.26, 0.5, 0.004, { color: '#f0f4f0' });
  k.geom('metal', new THREE.CylinderGeometry(0.005, 0.005, 0.36, 4), T(0, 1.95, 0.05), BRASS);
  k.geom('metal', new THREE.CylinderGeometry(0.05, 0.05, 0.012, 16).rotateX(Math.PI / 2), T(0, 1.76, 0.05), BRASS);
  // Rug and a green-shaded pendant
  dhurrie(r, 0, 3.8, 2.2, 1.6, ['#2f4a6a', '#efe6d2', '#c9a24a', '#efe6d2']);
  pendant(r, 0, 3.0, 2.6, 'green');
}

// ── 4. Reception room — People & Portraits ──────────────────────────────────

function receptionRoom(f: Frame) {
  const r = f.rig();
  rug(r, 0, 3.0, 2.9, 2.2, '#7a1f1f', '#c9a24a', '#2f4a6a');
  // Cane-backed teak sofa below the far pictures, two planter's chairs and a teapoy.
  const so = f.rig(0, 0.4, 0);
  so.box('wood', 0, 0.42, 0, 2.0, 0.06, 0.56, { color: TEAK });
  so.box('cane', 0, 0.452, 0.02, 1.84, 0.012, 0.46, { uv: 0.12 });
  so.box('cane', 0, 0.7, -0.25, 1.84, 0.4, 0.02, { uv: 0.12, rx: -0.12 });
  so.box('wood', 0, 0.92, -0.27, 2.0, 0.06, 0.06, { color: TEAK });
  for (const x of [-0.98, 0.98]) {
    so.box('wood', x, 0.6, 0.02, 0.06, 0.06, 0.56, { color: TEAK });
    for (const z of [-0.24, 0.24]) so.box('wood', x, z < 0 ? 0.45 : 0.3, z, 0.05, z < 0 ? 0.9 : 0.6, 0.05, { color: DARK_TEAK });
  }
  for (const x of [-0.55, 0.55]) so.box('cloth', x, 0.52, 0.0, 0.62, 0.1, 0.42, { color: '#c9a24a' });
  so.collide(-1.02, -0.3, 1.02, 0.3);
  const c1 = f.at(-1.25, 3.0, Math.PI / 2);
  easyChair(f.b, c1.x, c1.z, c1.yaw);
  const c2 = f.at(1.25, 3.0, -Math.PI / 2);
  easyChair(f.b, c2.x, c2.z, c2.yaw);
  const tp = f.at(0, 3.0);
  teapoy(f.b, tp.x, tp.z);
  // Gramophone on a cabinet against the right wall.
  const g = f.rig(SIDE - 0.3, 3.25, -Math.PI / 2);
  g.box('wood', 0, 0.38, 0, 0.7, 0.76, 0.5, { color: TEAK });
  g.box('carved', 0, 0.4, 0.255, 0.6, 0.6, 0.01, { uv: 0.45 });
  g.box('wood', 0, 0.86, 0, 0.42, 0.18, 0.42, { color: '#5a2a14' });
  g.geom('dark', new THREE.CylinderGeometry(0.17, 0.17, 0.01, 30), T(0, 0.955, 0), '#151210');
  g.geom('metal', new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6).rotateZ(0.9), T(0.1, 1.06, -0.12), BRASS);
  g.geom('metal', lathe([V(0.03, 0), V(0.04, 0.2), V(0.07, 0.36), V(0.14, 0.48), V(0.26, 0.56), V(0.27, 0.565)], 24).rotateX(-0.75), T(0.14, 1.15, -0.1), BRASS);
  g.box('metal', 0.23, 0.82, 0.18, 0.02, 0.02, 0.12, { color: BRASS, rx: 0.4 });
  g.collide(-0.38, -0.27, 0.38, 0.27);
  // Sideboard on the left wall, an areca palm in a brass pot by the door.
  const sb = f.rig(-SIDE + 0.27, 3.25, Math.PI / 2);
  sb.box('wood', 0, 0.42, 0, 1.4, 0.84, 0.48, { color: TEAK });
  sb.box('wood', 0, 0.86, 0.01, 1.48, 0.05, 0.54, { color: DARK_TEAK });
  for (const x of [-0.4, 0.4]) sb.box('carved', x, 0.42, 0.245, 0.56, 0.6, 0.01, { uv: 0.45 });
  vessel(sb, P.kooja, -0.45, 0.885, 0, BRASS, 1.15);
  vessel(sb, P.thali, 0.2, 0.885, 0, BRASS);
  for (let i = 0; i < 3; i++) vessel(sb, P.tumbler, 0.12 + i * 0.08, 0.9, 0.02);
  sb.collide(-0.74, -0.25, 0.74, 0.27);
  palmPot(r, SIDE - 0.42, 6.15);
  chandelier(f.b, f.at(0, 3).x, ROOM_CEILING - 1.05, f.at(0, 3).z, ROOM_CEILING - 0.18);
}

function palmPot(r: Rig, x: number, z: number) {
  r.geom('metal', lathe([V(0, 0), V(0.16, 0), V(0.22, 0.12), V(0.2, 0.32), V(0.23, 0.36), V(0.22, 0.38), V(0, 0.34)], 20), T(x, 0, z), BRASS);
  const rand = rng(Math.round(x * 100 + z));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand();
    const g = new THREE.PlaneGeometry(0.22, 0.9, 1, 5);
    g.translate(0, 0.45, 0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const t = pos.getY(k) / 0.9;
      pos.setZ(k, -t * t * 0.35);
    }
    r.geom('frond', g, M(x, 0.34, z, -0.25 - rand() * 0.35, a, 0, 1 + rand() * 0.3), '#ffffff');
  }
  r.collide(x - 0.24, z - 0.24, x + 0.24, z + 0.24);
}

// ── 5. Music room — Black & White ───────────────────────────────────────────

function musicRoom(f: Frame) {
  const r = f.rig();
  rug(r, 0, 3.0, 3.0, 2.5, '#2b2b2b', '#c9b48a', '#7a1f1f');
  // Floor seating: a white gaddi with bolsters below the far pictures.
  r.box('cloth', 0, 0.06, 0.48, 2.7, 0.12, 0.8, { color: '#f1ece0' });
  for (const x of [-0.9, 0, 0.9]) r.geom('cloth', new THREE.CylinderGeometry(0.12, 0.12, 0.78, 16).rotateZ(Math.PI / 2), T(x, 0.24, 0.16), x === 0 ? '#2b2b2b' : '#7a1f1f');
  r.collide(-1.36, 0.05, 1.36, 0.9);
  // Saraswati veena resting on the carpet
  const v = f.rig(-0.55, 2.55, 0.35);
  v.geom('wood', new THREE.SphereGeometry(0.24, 22, 14).scale(1, 0.62, 1), T(0, 0.17, 0), '#6b3a1a');
  v.geom('wood', new THREE.CircleGeometry(0.22, 24).rotateX(-Math.PI / 2), T(0, 0.29, 0), '#8a5a2e');
  v.box('wood', 0.68, 0.27, 0, 1.0, 0.07, 0.1, { color: '#5a2e14' });
  for (let i = 0; i < 20; i++) v.box('metal', 0.3 + i * 0.042, 0.31, 0, 0.004, 0.012, 0.09, { color: BRASS });
  for (let i = 0; i < 4; i++) v.geom('metal', new THREE.CylinderGeometry(0.0012, 0.0012, 1.25, 3).rotateZ(Math.PI / 2), T(0.55, 0.325, -0.03 + i * 0.02), '#d8d8d0');
  v.geom('wood', new THREE.SphereGeometry(0.11, 16, 10), T(0.98, 0.11, 0), '#7a4420');
  v.geom('wood', new THREE.TorusGeometry(0.07, 0.025, 8, 16, Math.PI * 1.3), M(1.22, 0.31, 0, Math.PI / 2, 0, -0.5), '#5a2e14');
  v.geom('metal', new THREE.ConeGeometry(0.03, 0.08, 10).rotateZ(-Math.PI / 2), T(1.32, 0.28, 0), BRASS);
  v.collide(-0.26, -0.26, 1.35, 0.26);
  // Mridangam lying on its side
  const m = f.rig(1.0, 2.3, -0.4);
  m.geom('wood', lathe([V(0, 0), V(0.11, 0), V(0.12, 0.02), V(0.15, 0.25), V(0.135, 0.52), V(0.1, 0.56), V(0, 0.56)], 22).rotateZ(Math.PI / 2), T(0.28, 0.15, 0), '#5a2a12');
  for (const [x, rad] of [[-0.282, 0.105], [0.282, 0.095]] as const) {
    m.geom('cloth', new THREE.CircleGeometry(rad, 20).rotateY(x < 0 ? -Math.PI / 2 : Math.PI / 2), T(x, 0.15, 0), '#d8c8a8');
    m.geom('dark', new THREE.CircleGeometry(rad * 0.45, 16).rotateY(x < 0 ? -Math.PI / 2 : Math.PI / 2), T(x + (x < 0 ? -0.002 : 0.002), 0.15, 0), '#151210');
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    m.box('cloth', 0, 0.15 + Math.sin(a) * 0.135, Math.cos(a) * 0.135, 0.56, 0.008, 0.012, { color: '#3a2414', rx: a });
  }
  m.collide(-0.3, -0.16, 0.3, 0.16);
  // Tanpura in the far corner, harmonium against the left wall.
  const tn = f.rig(2.62, 0.38, -0.3);
  tn.geom('wood', new THREE.SphereGeometry(0.21, 18, 12).scale(1, 1, 0.85), T(0, 0.21, 0), '#7a4420');
  tn.geom('wood', new THREE.CircleGeometry(0.2, 20), T(0, 0.23, 0.18), '#a06a36');
  tn.box('wood', 0, 0.95, 0.02, 0.08, 1.2, 0.06, { color: '#5a2e14' });
  tn.box('wood', 0, 1.6, 0.02, 0.11, 0.12, 0.08, { color: '#3a1a0a' });
  for (const s of [-1, 1]) for (const y of [1.45, 1.55]) tn.geom('wood', new THREE.CylinderGeometry(0.01, 0.012, 0.08, 6).rotateZ(Math.PI / 2), T(s * 0.07, y, 0.02), DARK_TEAK);
  for (let i = 0; i < 4; i++) tn.geom('metal', new THREE.CylinderGeometry(0.0012, 0.0012, 1.3, 3), T(-0.024 + i * 0.016, 0.95, 0.06), '#d8d8d0');
  tn.collide(-0.22, -0.2, 0.22, 0.2);
  const hm = f.rig(-SIDE + 0.55, 3.25, Math.PI / 2);
  hm.box('cloth', 0, 0.01, 0.1, 1.1, 0.02, 0.9, { color: '#e9e2cf' });
  hm.box('wood', 0, 0.13, 0, 0.62, 0.22, 0.34, { color: '#4a2214' });
  hm.box('cloth', 0, 0.245, 0.08, 0.56, 0.01, 0.12, { color: '#f4eedc' });
  for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) hm.box('dark', -0.26 + i * 0.027, 0.255, 0.05, 0.012, 0.012, 0.06, { color: '#111111' });
  for (let i = 0; i < 6; i++) hm.box('cloth', 0, 0.2, -0.17 - i * 0.012, 0.6, 0.18, 0.012, { color: i % 2 ? '#5a1a1a' : '#3a0e0e' });
  hm.collide(-0.34, -0.25, 0.34, 0.2);
  // Music books and a small brass lamp
  for (let i = 0; i < 4; i++) r.box('cloth', 1.7, 0.135 + i * 0.022, 0.45, 0.24, 0.02, 0.32, { color: ['#2b2b2b', '#e9e2cf', '#7a1f1f', '#e9e2cf'][i], ry: i * 0.08 });
  r.geom('metal', lathe(P.lamp, 18), M(-1.7, 0.12, 0.42, 0, 0, 0, 0.75), BRASS);
  chandelier(f.b, f.at(0, 3).x, ROOM_CEILING - 1.05, f.at(0, 3).z, ROOM_CEILING - 0.18);
}

// ── 6. Children's room — Wildlife ───────────────────────────────────────────

function childrensRoom(f: Frame) {
  const r = f.rig();
  r.geom('cloth', new THREE.CylinderGeometry(1.0, 1.0, 0.012, 40), T(0, 0.006, 2.7), '#e0a030');
  r.geom('cloth', new THREE.CylinderGeometry(0.72, 0.72, 0.014, 40), T(0, 0.007, 2.7), '#7a1f1f');
  r.geom('cloth', new THREE.CylinderGeometry(0.4, 0.4, 0.016, 32), T(0, 0.008, 2.7), '#efe6d2');
  // Thottil: a painted wooden cradle hung on chains from the ceiling.
  const c = f.rig(0, 2.7, 0);
  c.box('wood', 0, 0.62, 0, 0.98, 0.04, 0.52, { color: '#8a2a2a' });
  for (const s of [-1, 1]) {
    c.box('wood', s * 0.48, 0.78, 0, 0.04, 0.32, 0.52, { color: '#8a2a2a' });
    c.box('carved', 0, 0.8, s * 0.255, 0.94, 0.26, 0.02, { uv: 0.4 });
    c.box('wood', 0, 0.94, s * 0.26, 1.0, 0.04, 0.04, { color: '#c9a24a' });
  }
  c.box('cloth', 0, 0.68, 0, 0.88, 0.08, 0.44, { color: '#f4efdc' });
  c.geom('cloth', new THREE.SphereGeometry(0.08, 10, 8).scale(1.4, 0.5, 1), T(-0.32, 0.74, 0), '#f6f2e8');
  for (const sx of [-0.48, 0.48]) for (const sz of [-0.26, 0.26]) {
    const top = new THREE.Vector3(sx * 0.35, H, sz * 0.4);
    const bot = new THREE.Vector3(sx, 0.96, sz);
    const mid = top.clone().add(bot).multiplyScalar(0.5);
    const g = new THREE.CylinderGeometry(0.006, 0.006, top.distanceTo(bot), 4);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize()));
    c.geom('metal', g, T(mid.x, mid.y, mid.z), BRASS);
  }
  c.collide(-0.52, -0.3, 0.52, 0.3);
  // Rocking horse and a wooden toy elephant
  const hz = f.rig(1.7, 4.6, -0.6);
  for (const s of [-1, 1]) hz.geom('wood', new THREE.TorusGeometry(0.75, 0.02, 6, 24, 1.3).rotateZ(Math.PI * 1.5 - 0.65), T(0, 0.79, s * 0.16), '#7a1f1f');
  for (const x of [-0.24, 0.24]) for (const s of [-1, 1]) hz.box('wood', x, 0.25, s * 0.12, 0.04, 0.34, 0.04, { color: '#efe7d6', rz: x * 0.6 });
  hz.geom('wood', new THREE.CapsuleGeometry(0.11, 0.42, 4, 12).rotateZ(Math.PI / 2), T(0, 0.48, 0), '#efe7d6');
  hz.box('wood', 0.3, 0.66, 0, 0.1, 0.3, 0.09, { color: '#efe7d6', rz: -0.5 });
  hz.box('wood', 0.42, 0.78, 0, 0.22, 0.1, 0.085, { color: '#efe7d6', rz: -0.25 });
  hz.box('cloth', 0.3, 0.72, 0, 0.18, 0.28, 0.1, { color: '#2b2b2b', rz: -0.5 });
  hz.box('cloth', -0.02, 0.6, 0, 0.26, 0.03, 0.26, { color: '#c9382a' });
  hz.box('cloth', -0.32, 0.5, 0, 0.18, 0.05, 0.04, { color: '#2b2b2b', rz: 0.8 });
  hz.collide(-0.42, -0.2, 0.52, 0.2);
  const el = f.rig(-1.55, 1.45, 0.5);
  el.geom('wood', new THREE.SphereGeometry(0.3, 16, 12).scale(1.2, 0.85, 0.82), T(0, 0.52, 0), '#7d7a76');
  for (const x of [-0.2, 0.2]) for (const z of [-0.14, 0.14]) el.geom('wood', new THREE.CylinderGeometry(0.07, 0.075, 0.34, 10), T(x, 0.17, z), '#7d7a76');
  el.geom('wood', new THREE.SphereGeometry(0.17, 14, 10), T(0.4, 0.66, 0), '#7d7a76');
  el.geom('wood', new THREE.TorusGeometry(0.2, 0.04, 6, 14, Math.PI * 0.9).rotateZ(-Math.PI / 2), T(0.5, 0.42, 0), '#7d7a76');
  for (const s of [-1, 1]) {
    el.box('wood', 0.34, 0.68, s * 0.16, 0.18, 0.24, 0.03, { color: '#6e6b67', ry: s * 0.3 });
    el.geom('food', new THREE.ConeGeometry(0.018, 0.16, 8).rotateZ(-Math.PI / 2 - 0.4), T(0.55, 0.52, s * 0.06), '#f4efdc');
  }
  el.box('cloth', -0.02, 0.8, 0, 0.38, 0.03, 0.46, { color: '#c9382a' });
  el.box('cloth', -0.02, 0.72, 0.23, 0.38, 0.16, 0.01, { color: '#c9382a' });
  el.box('cloth', -0.02, 0.72, -0.23, 0.38, 0.16, 0.01, { color: '#c9382a' });
  el.box('cloth', -0.02, 0.645, 0.232, 0.38, 0.02, 0.01, { color: '#e0b040' });
  el.collide(-0.4, -0.3, 0.62, 0.3);
  // Low cot on the left wall, toy shelf on the right, pallanguzhi on a mat.
  const cot = f.rig(-SIDE + 0.5, 3.25, Math.PI / 2);
  cot.box('wood', 0, 0.3, 0, 1.5, 0.08, 0.86, { color: TEAK });
  for (const x of [-0.7, 0.7]) for (const z of [-0.38, 0.38]) cot.box('wood', x, 0.15, z, 0.06, 0.3, 0.06, { color: DARK_TEAK });
  cot.box('cloth', 0, 0.39, 0, 1.42, 0.1, 0.8, { color: '#f1ece0' });
  cot.box('cloth', 0.2, 0.45, 0, 1.0, 0.03, 0.82, { color: '#2f7a6a' });
  cot.geom('cloth', new THREE.SphereGeometry(0.14, 12, 8).scale(1.4, 0.4, 1), T(-0.5, 0.48, 0), '#f6f2e8');
  cot.collide(-0.78, -0.45, 0.78, 0.45);
  const sh = f.rig(SIDE - 0.2, 3.25, -Math.PI / 2);
  sh.box('wood', 0, 0.42, 0, 1.3, 0.84, 0.36, { color: '#6b4226' });
  for (const y of [0.3, 0.6]) sh.box('dark', 0, y, 0.06, 1.22, 0.24, 0.24, { color: '#2a1a10' });
  const rand = rng(83);
  for (let i = 0; i < 6; i++) {
    sh.geom('wood', new THREE.ConeGeometry(0.04, 0.09, 12).rotateX(Math.PI), T(-0.5 + i * 0.2, 0.235, 0.1), ['#c9382a', '#e0b040', '#2f6a5a'][i % 3]);
    sh.geom('wood', lathe([V(0, 0), V(0.035, 0), V(0.04, 0.06), V(0.025, 0.1), V(0.035, 0.14), V(0, 0.17)], 10), T(-0.5 + i * 0.2 + rand() * 0.05, 0.48, 0.1), ['#e0b040', '#c9382a', '#2f4a6a'][i % 3]);
  }
  sh.collide(-0.66, -0.2, 0.66, 0.2);
  r.box('cane', -0.9, 0.006, 5.3, 1.1, 0.012, 0.8, { color: '#d8bf8a', uv: 0.18 });
  const pb = f.rig(-0.9, 5.3, 0.1);
  pb.box('wood', 0, 0.04, 0, 0.72, 0.06, 0.2, { color: '#7a4420' });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    pb.geom('dark', new THREE.CircleGeometry(0.03, 12).rotateX(-Math.PI / 2), T(-0.3 + i * 0.1, 0.072, s * 0.05), '#3a1a0a');
    if ((i + s) % 3) pb.geom('food', new THREE.SphereGeometry(0.008, 6, 4), T(-0.3 + i * 0.1, 0.076, s * 0.05), '#f4efdc');
  }
  pendant(r, 0, 5.2, 2.6, 'glass');
  fan(r, 0, 1.2);
}

// ── 7. Guest room — Travel ──────────────────────────────────────────────────

function guestRoom(f: Frame) {
  const r = f.rig();
  // A plain teak cot, made up for the guest.
  const cot = f.rig(0, 0.05, 0);
  cot.box('wood', 0, 0.36, 1.0, 1.06, 0.1, 1.92, { color: TEAK });
  for (const x of [-0.5, 0.5]) for (const z of [0.07, 1.93]) cot.geom('wood', lathe(P.leg.map((p) => V(p.x, p.y * 0.55)), 12), T(x, 0, z), DARK_TEAK);
  cot.box('carved', 0, 0.68, 0.06, 1.06, 0.5, 0.05, { uv: 0.5 });
  cot.box('cloth', 0, 0.47, 1.0, 0.98, 0.13, 1.84, { color: '#f1ece0' });
  cot.box('cloth', 0, 0.545, 1.45, 1.0, 0.025, 0.9, { color: '#2f5a7a' });
  cot.box('cloth', 0, 0.565, 1.45, 0.5, 0.04, 0.3, { color: '#efe6d2' });
  cot.geom('cloth', new THREE.SphereGeometry(0.2, 14, 8).scale(1.2, 0.32, 0.65), T(0, 0.6, 0.3), '#f6f2e8');
  cot.collide(-0.56, 0, 0.56, 1.98);
  // Steamer trunks, a leather suitcase and a sola topi on the left wall.
  const a = f.at(-SIDE + 0.32, 3.25, Math.PI / 2);
  chest(f.b, a.x, a.z, a.yaw, 1.1);
  const tr = f.rig(-SIDE + 0.32, 3.25, Math.PI / 2, 0.79);
  tr.box('cloth', 0, 0.15, 0, 0.85, 0.3, 0.46, { color: '#6b3f22' });
  for (const x of [-0.3, 0.3]) tr.box('cloth', x, 0.15, 0, 0.05, 0.305, 0.465, { color: '#3a2414' });
  tr.box('metal', 0, 0.31, 0.0, 0.2, 0.02, 0.03, { color: BRASS });
  for (const x of [-0.41, 0.41]) for (const y of [0.02, 0.28]) tr.box('metal', x, y, 0.22, 0.05, 0.05, 0.03, { color: BRASS });
  tr.geom('cloth', new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.1, 0.75, 1), T(0.1, 0.3, 0), '#d8c8a0');
  tr.geom('cloth', new THREE.CylinderGeometry(0.22, 0.22, 0.01, 20).scale(1.1, 1, 1), T(0.1, 0.305, 0), '#d8c8a0');
  const sc = f.rig(-SIDE + 0.75, 4.3, Math.PI / 2 + 0.3);
  sc.box('cloth', 0, 0.26, 0, 0.7, 0.48, 0.2, { color: '#7a4a28' });
  sc.box('cloth', 0, 0.26, 0, 0.71, 0.03, 0.205, { color: '#4a2a16' });
  sc.geom('metal', new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), T(0, 0.5, 0), '#3a2414');
  for (const x of [-0.33, 0.33]) for (const y of [0.04, 0.48]) sc.box('metal', x, y, 0, 0.05, 0.05, 0.21, { color: BRASS });
  sc.collide(-0.36, -0.12, 0.36, 0.12);
  // Writing table with a globe, an open atlas and a lantern, on the right wall.
  const t = f.rig(SIDE - 0.36, 3.25, -Math.PI / 2);
  t.box('wood', 0, 0.74, 0, 1.2, 0.05, 0.62, { color: TEAK });
  for (const x of [-0.55, 0.55]) for (const z of [-0.26, 0.26]) t.box('wood', x, 0.36, z, 0.05, 0.72, 0.05, { color: DARK_TEAK });
  t.box('wood', 0, 0.66, -0.28, 1.1, 0.12, 0.03, { color: DARK_TEAK });
  t.geom('metal', new THREE.CylinderGeometry(0.06, 0.08, 0.04, 14), T(-0.35, 0.785, -0.1), BRASS);
  t.geom('metal', new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), T(-0.35, 0.86, -0.1), BRASS);
  t.geom('cloth', new THREE.SphereGeometry(0.15, 22, 16), T(-0.35, 1.06, -0.1), '#4f7a96');
  t.geom('metal', new THREE.TorusGeometry(0.17, 0.006, 6, 30), M(-0.35, 1.06, -0.1, 0, 0, 0.4), BRASS);
  t.box('cloth', 0.12, 0.77, 0.06, 0.2, 0.012, 0.3, { color: '#f2ead6', rz: 0.08 });
  t.box('cloth', 0.32, 0.77, 0.06, 0.2, 0.012, 0.3, { color: '#f2ead6', rz: -0.08 });
  t.box('cloth', 0.22, 0.765, 0.06, 0.42, 0.01, 0.31, { color: '#2f5a3a' });
  lantern(t, 0.45, 0.765, -0.18);
  t.collide(-0.62, -0.32, 0.62, 0.32);
  const ch = f.at(SIDE - 1.05, 3.25, Math.PI / 2);
  diningChair(f.b, ch.x, ch.z, ch.yaw);
  // Hall stand by the door with an umbrella and a shawl
  const hs = f.rig(SIDE - 0.4, 6.2, 0);
  hs.geom('wood', new THREE.CylinderGeometry(0.03, 0.035, 1.85, 10), T(0, 0.925, 0), DARK_TEAK);
  for (let i = 0; i < 4; i++) hs.box('wood', Math.cos(i * 1.57) * 0.1, 0.06, Math.sin(i * 1.57) * 0.1, 0.24, 0.04, 0.04, { color: DARK_TEAK, ry: i * 1.57 });
  for (let i = 0; i < 4; i++) hs.box('wood', Math.cos(i * 1.57 + 0.8) * 0.08, 1.75, Math.sin(i * 1.57 + 0.8) * 0.08, 0.16, 0.025, 0.025, { color: TEAK, ry: -(i * 1.57 + 0.8), rz: 0.4 });
  hs.geom('cloth', new THREE.ConeGeometry(0.06, 0.82, 10), T(0.13, 1.22, 0.06), '#1a1a1a');
  hs.geom('metal', new THREE.TorusGeometry(0.04, 0.008, 6, 12, Math.PI), M(0.13, 1.66, 0.06, 0, 0, Math.PI), '#4a2a16');
  hs.box('cloth', -0.12, 1.4, -0.05, 0.03, 0.62, 0.36, { color: '#c9a24a', rz: 0.08 });
  hs.collide(-0.18, -0.18, 0.18, 0.18);
  const ec = f.at(1.6, 1.4, -2.6);
  easyChair(f.b, ec.x, ec.z, ec.yaw);
  dhurrie(r, -0.6, 3.6, 1.8, 1.2, ['#7a1f1f', '#e9dcc0', '#2f5a7a', '#e9dcc0']);
  pendant(r, 0, 4.0, 2.65, 'enamel');
}

// ── 8. Kitchen — Traditional Festivals (Pongal) ─────────────────────────────

function kitchen(f: Frame) {
  const r = f.rig();
  // Wood-fired cooking platform along the left wall, soot-darkened above.
  r.box('plaster', -SIDE + 0.4, 0.3, 3.2, 0.8, 0.6, 4.6, { color: '#d9c7a4' });
  r.box('plaster', -SIDE + 0.81, 0.3, 3.2, 0.02, 0.6, 4.6, { color: '#8a3a26' });
  r.box('plaster', -SIDE + 0.4, 0.61, 3.2, 0.84, 0.03, 4.64, { color: '#7a3a22' });
  r.box('dark', -SIDE + 0.02, 1.05, 3.2, 0.02, 0.9, 4.4, { color: '#4a3a2c' });
  r.collide(-SIDE, 0.9, -SIDE + 0.84, 5.5);
  for (const [z, potKind] of [[2.2, 'pongal'], [3.7, 'kadai']] as const) {
    // Clay hearth (adupu): a U of three lugs with embers and firewood.
    for (const dz of [-0.2, 0.2]) r.box('plaster', -SIDE + 0.4, 0.71, z + dz, 0.5, 0.18, 0.08, { color: '#a0583a' });
    r.box('plaster', -SIDE + 0.18, 0.71, z, 0.08, 0.18, 0.4, { color: '#a0583a' });
    for (let i = 0; i < 6; i++) r.geom('glow', new THREE.DodecahedronGeometry(0.03, 0), T(-SIDE + 0.32 + (i % 3) * 0.06, 0.64, z - 0.06 + Math.floor(i / 3) * 0.1), i % 2 ? '#ff7a1a' : '#ffb040');
    for (let i = 0; i < 3; i++) r.geom('wood', new THREE.CylinderGeometry(0.025, 0.03, 0.75, 6).rotateZ(Math.PI / 2 - 0.08), T(-SIDE + 0.72, 0.68, z - 0.06 + i * 0.06), '#6a4a30');
    if (potKind === 'pongal') {
      // Pongal pot: tied with a turmeric plant, boiling over with milk-rice.
      r.geom('food', lathe(P.kudam.map((p) => V(p.x * 1.15, p.y * 1.05)), 22), T(-SIDE + 0.4, 0.8, z), '#a8542e');
      r.geom('food', new THREE.TorusGeometry(0.172, 0.012, 6, 24).rotateX(Math.PI / 2), T(-SIDE + 0.4, 0.98, z), '#e0b040');
      for (let i = 0; i < 6; i++) {
        const a = -0.6 + i * 0.25;
        r.geom('foliage', new THREE.ConeGeometry(0.03, 0.32, 4).rotateZ(a), T(-SIDE + 0.4 + Math.sin(a) * 0.05, 1.04 + Math.cos(a) * 0.08, z + 0.17), '#4f8a2a');
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        r.geom('food', new THREE.SphereGeometry(0.04 + (i % 3) * 0.01, 8, 6).scale(1, 0.7, 1), T(-SIDE + 0.4 + Math.cos(a) * 0.07, 1.19 - (i % 4 === 0 ? 0.08 : 0), z + Math.sin(a) * 0.07), '#f8f4ea');
      }
      r.geom('food', new THREE.SphereGeometry(0.04, 8, 6).scale(1, 2.5, 1), T(-SIDE + 0.27, 1.05, z + 0.08), '#f8f4ea');
    } else {
      r.geom('metal', lathe([V(0, 0), V(0.08, 0.01), V(0.2, 0.08), V(0.24, 0.13), V(0.23, 0.135), V(0, 0.03)], 22), T(-SIDE + 0.4, 0.8, z), IRON);
      liquid(r, -SIDE + 0.4, 0.9, z, 0.19, '#9a5a1a');
      r.geom('metal', new THREE.CylinderGeometry(0.008, 0.008, 0.4, 6).rotateZ(0.6), T(-SIDE + 0.48, 0.98, z), BRASS);
    }
  }
  // Brass and copper vessels on a rack between the right-hand pictures.
  const rk = f.rig(SIDE - 0.2, 3.25, -Math.PI / 2);
  for (const x of [-0.7, 0.7]) rk.box('wood', x, 1.1, 0, 0.06, 2.2, 0.36, { color: DARK_TEAK });
  const rand = rng(19);
  [0.06, 0.82, 1.55].forEach((y, row) => {
    rk.box('wood', 0, y, 0, 1.46, 0.04, 0.36, { color: TEAK });
    let x = -0.58;
    while (x < 0.55) {
      const k = rand();
      const color = k < 0.3 ? COPPER : k < 0.85 ? BRASS : TIN;
      if (row === 0) { vessel(rk, P.kudam, x + 0.12, y + 0.02, 0, color, 0.95); x += 0.38; }
      else if (k < 0.4) { vessel(rk, P.handi, x + 0.08, y + 0.02, 0, color, 0.8); x += 0.26; }
      else if (k < 0.7) { rk.geom('metal', lathe(P.thali, 24).rotateX(Math.PI / 2 - 0.2), T(x + 0.1, y + 0.18, -0.1), color); x += 0.16; }
      else { vessel(rk, P.chombu, x + 0.07, y + 0.02, 0, color); x += 0.22; }
    }
  });
  rk.collide(-0.75, -0.2, 0.75, 0.2);
  // Ammi kal and aatu kal grinding stones, a coconut scraper and a manai.
  const am = f.rig(1.2, 5.2, 0.3);
  am.box('stone', 0, 0.05, 0, 0.55, 0.1, 0.34, { color: '#5a5650' });
  am.geom('stone', new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12).rotateZ(Math.PI / 2), T(0.02, 0.145, 0.02), '#4a4640');
  r.geom('stone', lathe([V(0, 0), V(0.26, 0), V(0.28, 0.06), V(0.27, 0.3), V(0.12, 0.3), V(0.1, 0.12), V(0, 0.12)], 20), T(2.2, 0, 5.65), '#5a5650');
  r.geom('stone', new THREE.CylinderGeometry(0.075, 0.09, 0.36, 14), T(2.2, 0.28, 5.65), '#4a4640');
  r.collide(1.9, 5.35, 2.5, 5.95);
  r.box('wood', 0.1, 0.03, 5.4, 0.5, 0.05, 0.12, { color: '#7a4a28' });
  r.geom('metal', new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), M(0.35, 0.09, 5.4, 0, Math.PI / 2, 0), IRON);
  manai(r, -1.9, 2.95, Math.PI / 2);
  // Sugarcane leaning in the far corner, and a rope uri with curd pots.
  for (let i = 0; i < 5; i++) {
    const lean = 0.1 + i * 0.03;
    for (let s = 0; s < 8; s++) {
      const y = 0.12 + s * 0.27;
      r.geom('wood', new THREE.CylinderGeometry(0.028, 0.028, 0.26, 8), M(2.6 + i * 0.07 + Math.sin(lean) * y, y, 0.25 + (i % 2) * 0.08, 0, 0, -lean), i % 2 ? '#5a2a4a' : '#6a8a3a');
      r.geom('wood', new THREE.CylinderGeometry(0.031, 0.031, 0.02, 8), M(2.6 + i * 0.07 + Math.sin(lean) * (y + 0.135), y + 0.135, 0.25 + (i % 2) * 0.08, 0, 0, -lean), '#b8a066');
    }
    r.geom('foliage', new THREE.ConeGeometry(0.12, 0.6, 5), T(2.6 + i * 0.07 + Math.sin(lean) * 2.3, 2.45, 0.25 + (i % 2) * 0.08), '#5a8a2a');
  }
  r.collide(2.45, 0.05, 3.05, 0.55);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    const g = new THREE.CylinderGeometry(0.005, 0.005, H - 1.95, 4);
    r.geom('cloth', g, M(-0.9 + Math.cos(a) * 0.08, (H + 1.95) / 2, 1.6 + Math.sin(a) * 0.08, Math.sin(a) * 0.04, 0, -Math.cos(a) * 0.04), '#b8a066');
  }
  r.geom('cloth', new THREE.TorusGeometry(0.18, 0.012, 6, 20).rotateX(Math.PI / 2), T(-0.9, 1.95, 1.6), '#b8a066');
  r.geom('food', lathe(P.kudam.map((p) => V(p.x * 0.75, p.y * 0.75)), 18), T(-0.9, 1.9, 1.6), '#a8542e');
  r.geom('cloth', new THREE.CircleGeometry(0.06, 12).rotateX(-Math.PI / 2), T(-0.9, 2.17, 1.6), '#f4efdc');
  kolam(r, 0.2, 3.4, 1.3);
  pendant(r, 0, 3.4, 2.7, 'enamel');
}

const ROOM_BUILDERS: Record<Room['category']['slug'], (f: Frame) => void> = {
  heritage: poojaRoom,
  nature: bedroom,
  architecture: accountsRoom,
  people: receptionRoom,
  'black-white': musicRoom,
  wildlife: childrensRoom,
  travel: guestRoom,
  festivals: kitchen,
};

/** Floor finish per room: most keep Athangudi tiles; the kitchen has red-oxide. */
export const ROOM_FLOOR: Partial<Record<Room['category']['slug'], { mat: MatKey; color?: string }>> = {
  festivals: { mat: 'stone', color: '#9a4a34' },
  heritage: { mat: 'stone', color: '#cdbfa6' },
};

export function furnishRoom(b: Batch, room: Room) {
  ROOM_BUILDERS[room.category.slug](new Frame(b, room));
}
