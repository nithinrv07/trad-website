import * as THREE from 'three';
import { Batch, type MatKey } from '../shared/batch';
import { chandelier, pothigai, turnedPillar } from '../shared/props';
import {
  CORRIDOR, COURT_FLOOR, COURTYARD, DINING, FLOOR, HALL, MANSION, ROOM_CEILING, ROOM_DOOR_H, ROOM_DOOR_HALF, ROOM_FAR, ROOM_NEAR, ROOMS, WALL_T,
} from '../shared/layout';

const CREAM = '#efe4cc';
const TEAK = '#5a3822';

type Gap = [number, number, number]; // from, to, top

/** Wall along x at constant z, centred on z, split around door gaps. */
function wallAlongX(b: Batch, z: number, x0: number, x1: number, y0: number, y1: number, color: string, gaps: Gap[] = [], t = WALL_T, mat: MatKey = 'plaster') {
  let cur = x0;
  for (const [a, c, top] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a > cur) b.span(mat, cur, y0, z - t / 2, a, y1, z + t / 2, { color, collide: true });
    b.span(mat, a, top, z - t / 2, c, y1, z + t / 2, { color });
    cur = c;
  }
  if (x1 > cur) b.span(mat, cur, y0, z - t / 2, x1, y1, z + t / 2, { color, collide: true });
}

function wallAlongZ(b: Batch, x: number, z0: number, z1: number, y0: number, y1: number, color: string, t = WALL_T) {
  b.span('plaster', x - t / 2, y0, z0, x + t / 2, y1, z1, { color, collide: true });
}

export function buildInterior() {
  const b = new Batch();
  const cTop = CORRIDOR.ceiling;
  const { x0: cx0, x1: cx1, halfZ: ch } = COURTYARD;

  // ── Floors ──
  b.span('tile3', MANSION.x0 + 0.15, 0, -HALL.halfZ, HALL.x1, FLOOR, HALL.halfZ, { uv: 0.6 });
  for (const s of [-1, 1]) b.span('tile0', CORRIDOR.x0, 0, s * ch, CORRIDOR.x1, FLOOR, s * ROOM_NEAR, { uv: 0.6 });
  b.span('tile0', CORRIDOR.x0, 0, -ch, cx0, FLOOR, ch, { uv: 0.6 });
  b.span('tile0', cx1, 0, -ch, CORRIDOR.x1, FLOOR, ch, { uv: 0.6 });
  b.span('stone', cx0, 0, -ch, cx1, COURT_FLOOR, ch, { color: '#cfc6b6', uv: 1.6 });
  // Granite rim around the sunken courtyard
  for (const s of [-1, 1]) {
    b.span('stone', cx0, COURT_FLOOR, s * ch - 0.25 * s, cx1, FLOOR + 0.02, s * ch, { color: '#9d9384' });
    b.span('stone', s < 0 ? cx0 : cx1 - 0.25, COURT_FLOOR, -ch, s < 0 ? cx0 + 0.25 : cx1, FLOOR + 0.02, ch, { color: '#9d9384' });
  }
  for (const r of ROOMS) b.span(`tile${r.tile}` as MatKey, r.x0, 0, r.side * ROOM_NEAR, r.x1, FLOOR, r.side * ROOM_FAR, { uv: 0.6 });

  // ── Walls ──
  // Corridor ↔ rooms: two half-thickness layers so each side gets its own colour.
  for (const s of [-1, 1] as const) {
    const z = s * ROOM_NEAR;
    const gaps = ROOMS.filter((r) => r.side === s).map((r) => [r.cx - ROOM_DOOR_HALF, r.cx + ROOM_DOOR_HALF, FLOOR + ROOM_DOOR_H] as Gap);
    wallAlongX(b, z - s * WALL_T / 4, CORRIDOR.x0, CORRIDOR.x1, 0, cTop + 0.3, CREAM, gaps, WALL_T / 2);
    for (const r of ROOMS.filter((k) => k.side === s)) {
      wallAlongX(b, z + s * WALL_T / 4, r.x0, r.x1, 0, ROOM_CEILING, r.category.wall, [[r.cx - ROOM_DOOR_HALF, r.cx + ROOM_DOOR_HALF, FLOOR + ROOM_DOOR_H]], WALL_T / 2);
      // Carved teak door frame on the corridor side
      for (const e of [-1, 1]) b.span('carved', r.cx + e * ROOM_DOOR_HALF - 0.12 * (e < 0 ? 1 : 0), FLOOR, z - s * 0.2, r.cx + e * ROOM_DOOR_HALF + 0.12 * (e > 0 ? 1 : 0), FLOOR + ROOM_DOOR_H, z - s * 0.14, { color: '#ffffff', uv: 1 });
      b.span('carved', r.cx - ROOM_DOOR_HALF - 0.12, FLOOR + ROOM_DOOR_H, z - s * 0.2, r.cx + ROOM_DOOR_HALF + 0.12, FLOOR + ROOM_DOOR_H + 0.22, z - s * 0.14, { color: '#ffffff', uv: 1 });
      // Outer wall, partitions (half layers), skirting and painted frieze
      wallAlongX(b, s * ROOM_FAR, r.x0, r.x1, 0, ROOM_CEILING + 0.4, r.category.wall);
      wallAlongZ(b, r.x0 + WALL_T / 4, s * ROOM_NEAR, s * ROOM_FAR, 0, ROOM_CEILING, r.category.wall, WALL_T / 2);
      wallAlongZ(b, r.x1 - WALL_T / 4, s * ROOM_NEAR, s * ROOM_FAR, 0, ROOM_CEILING, r.category.wall, WALL_T / 2);
      const zi = s * (ROOM_FAR - WALL_T / 2), zn = s * (ROOM_NEAR + WALL_T / 2);
      const inner = { x0: r.x0 + WALL_T / 2, x1: r.x1 - WALL_T / 2 };
      for (const [y0, y1, col] of [[FLOOR, FLOOR + 0.16, '#6b5644'], [ROOM_CEILING - 0.42, ROOM_CEILING - 0.3, r.category.accent], [FLOOR + 0.95, FLOOR + 1.0, r.category.accent]] as const) {
        b.span('plaster', inner.x0, y0, zi - s * 0.02, inner.x1, y1, zi, { color: col });
        b.span('plaster', inner.x0, y0, zn, inner.x0 + (r.cx - ROOM_DOOR_HALF - inner.x0), y1, zn + s * 0.02, { color: col });
        b.span('plaster', r.cx + ROOM_DOOR_HALF, y0, zn, inner.x1, y1, zn + s * 0.02, { color: col });
        b.span('plaster', inner.x0, y0, zn, inner.x0 + 0.02, y1, zi, { color: col });
        b.span('plaster', inner.x1 - 0.02, y0, zn, inner.x1, y1, zi, { color: col });
      }
      // Ceiling with beams and a chandelier
      b.span('ceiling', r.x0, ROOM_CEILING, s * ROOM_NEAR, r.x1, ROOM_CEILING + 0.25, s * ROOM_FAR, { color: '#e8d8c0', uv: 2 });
      for (let x = r.x0 + 1.1; x < r.x1 - 0.5; x += 1.4) b.span('wood', x - 0.09, ROOM_CEILING - 0.18, s * ROOM_NEAR, x + 0.09, ROOM_CEILING, s * ROOM_FAR, { color: '#4a2c1a' });
      chandelier(b, r.cx, ROOM_CEILING - 1.05, r.cz, ROOM_CEILING - 0.18);
      // Teak viewing bench
      b.box('wood', r.cx, FLOOR + 0.44, r.cz, 1.9, 0.07, 0.52, { color: '#6b4226', collide: true });
      for (const lx of [-0.82, 0.82]) for (const lz of [-0.2, 0.2]) b.box('wood', r.cx + lx, FLOOR + 0.2, r.cz + lz, 0.07, 0.4, 0.07, { color: '#3a2214' });
      // Clerestory window above the far wall's pictures
      b.span('dark', r.cx - 0.7, ROOM_CEILING - 1.05, zi - s * 0.03, r.cx + 0.7, ROOM_CEILING - 0.55, zi - s * 0.01, { color: '#2a1a10' });
      b.span('glow', r.cx - 0.62, ROOM_CEILING - 1.0, zi - s * 0.035, r.cx + 0.62, ROOM_CEILING - 0.6, zi - s * 0.03, { color: '#fff0cf' });
      for (let k = 0; k < 7; k++) b.box('wood', r.cx - 0.6 + k * 0.2, ROOM_CEILING - 0.8, zi - s * 0.05, 0.035, 0.42, 0.04, { color: '#3a2214' });
    }
  }
  // Ends of the corridor
  // The featured wall, opened in the middle into the dining hall behind it.
  const dh = DINING.doorHalf, doorTop = FLOOR + ROOM_DOOR_H;
  for (const s of [-1, 1]) {
    wallAlongZ(b, CORRIDOR.x1, s * dh, s * ROOM_NEAR, 0, cTop + 0.3, CREAM);
    b.span('plaster', CORRIDOR.x1 + WALL_T / 2, 0, s * dh, CORRIDOR.x1 + 0.5, ROOM_CEILING + 0.4, s * ROOM_FAR, { color: '#e3cfa6', collide: true });
    b.span('carved', CORRIDOR.x1 - WALL_T / 2 - 0.07, FLOOR, s * dh, CORRIDOR.x1 - WALL_T / 2, doorTop, s * (dh + 0.16), { color: '#ffffff', uv: 1 });
  }
  b.span('plaster', CORRIDOR.x1 - WALL_T / 2, doorTop, -dh, CORRIDOR.x1 + 0.5, cTop + 0.3, dh, { color: CREAM });
  b.span('carved', CORRIDOR.x1 - WALL_T / 2 - 0.07, doorTop, -dh - 0.16, CORRIDOR.x1 - WALL_T / 2, doorTop + 0.24, dh + 0.16, { color: '#ffffff', uv: 1 });

  // ── Corridor ceilings around the open courtyard ──
  const ceil = (x0: number, z0: number, x1: number, z1: number) => b.span('ceiling', x0, cTop, z0, x1, cTop + 0.3, z1, { color: '#e8d8c0', uv: 2 });
  ceil(HALL.x1 - 0.01, -ROOM_NEAR, CORRIDOR.x1, -ch);
  ceil(HALL.x1 - 0.01, ch, CORRIDOR.x1, ROOM_NEAR);
  ceil(HALL.x1 - 0.01, -ch, cx0, ch);
  ceil(cx1, -ch, CORRIDOR.x1, ch);
  for (let x = HALL.x1 + 0.8; x < CORRIDOR.x1; x += 1.6)
    for (const s of [-1, 1]) b.span('wood', x - 0.1, cTop - 0.2, s * ch, x + 0.1, cTop, s * ROOM_NEAR, { color: '#4a2c1a' });
  // Perimeter beam over the pillars
  for (const s of [-1, 1]) {
    b.span('wood', cx0 - 0.2, cTop - 0.42, s * ch - 0.2, cx1 + 0.2, cTop, s * ch + 0.2, { color: TEAK });
    b.span('wood', s < 0 ? cx0 - 0.2 : cx1 - 0.2, cTop - 0.42, -ch, s < 0 ? cx0 + 0.2 : cx1 + 0.2, cTop, ch, { color: TEAK });
  }

  // ── Courtyard pillars with pothigai brackets ──
  const pillarXs = Array.from({ length: 7 }, (_, i) => cx0 + (i * (cx1 - cx0)) / 6);
  for (const s of [-1, 1]) {
    for (const x of pillarXs) {
      turnedPillar(b, x, s * ch, FLOOR, cTop - 0.42, TEAK);
      pothigai(b, x, cTop - 0.42, s * ch, 'x');
      b.collider(x - 0.27, s * ch - 0.27, x + 0.27, s * ch + 0.27);
    }
    for (const z of [-1.5, 1.5]) {
      const x = s < 0 ? cx0 : cx1;
      turnedPillar(b, x, z, FLOOR, cTop - 0.42, TEAK);
      pothigai(b, x, cTop - 0.42, z, 'z');
      b.collider(x - 0.27, z - 0.27, x + 0.27, z + 0.27);
    }
  }
  // Pillars framing the hall's opening into the corridor
  for (const s of [-1, 1]) {
    turnedPillar(b, HALL.x1 - 0.35, s * 2.6, FLOOR, HALL.ceiling - 0.25, TEAK);
    b.collider(HALL.x1 - 0.62, s * 2.6 - 0.27, HALL.x1 - 0.08, s * 2.6 + 0.27);
  }

  // ── Upper storey around the courtyard, with tiled eaves sloping inward ──
  const up0 = cTop + 0.3, up1 = up0 + 3.3, set = ch + 1.2;
  for (const s of [-1, 1]) {
    b.span('plaster', cx0 - 1.2, up0, s * set - 0.15, cx1 + 1.2, up1, s * set + 0.15, { color: CREAM });
    b.span('plaster', (s < 0 ? cx0 - 1.2 : cx1 + 1.2) - 0.15, up0, -set, (s < 0 ? cx0 - 1.2 : cx1 + 1.2) + 0.15, up1, set, { color: CREAM });
    for (let x = cx0 + 0.6; x < cx1 - 0.3; x += 2.2) {
      b.span('dark', x - 0.45, up0 + 0.9, s * (set - 0.17), x + 0.45, up0 + 2.4, s * (set - 0.15), { color: '#1a100a' });
      for (const e of [-1, 1]) b.span('wood', x + e * 0.24 - 0.2, up0 + 0.92, s * (set - 0.2), x + e * 0.24 + 0.2, up0 + 2.38, s * (set - 0.17), { color: s < 0 ? '#2f6a5a' : '#6e1d1d', uv: 1 });
    }
    b.span('plaster', cx0 - 1.2, up1, s * set - 0.2, cx1 + 1.2, up1 + 0.35, s * set + 0.2, { color: '#e3cfa6' });
    // Eave: along x
    const rise = 0.75, run = 1.6;
    b.box('roof', (cx0 + cx1) / 2, up0 + 0.5, s * (set - run / 2), cx1 - cx0 + 2.6, 0.12, Math.hypot(rise, run), { rot: [s * Math.atan2(rise, run), 0, 0], color: '#ffffff', uv: 1.6 });
    // Eave: along z
    const ex = s < 0 ? cx0 - 1.2 + run / 2 : cx1 + 1.2 - run / 2;
    b.box('roof', ex, up0 + 0.5, 0, Math.hypot(rise, run), 0.12, 2 * set, { rot: [0, 0, -s * Math.atan2(rise, run)], color: '#ffffff', uv: 1.6 });
  }

  // ── Tulsi maadam at the heart of the courtyard ──
  const tx = (cx0 + cx1) / 2;
  b.box('stone', tx, COURT_FLOOR + 0.12, 0, 1.2, 0.24, 1.2, { color: '#a89c88', collide: true });
  b.box('plaster', tx, COURT_FLOOR + 0.7, 0, 0.8, 0.92, 0.8, { color: '#f2e9d6' });
  for (const [dx, dz] of [[0.41, 0], [-0.41, 0], [0, 0.41], [0, -0.41]]) b.box('plaster', tx + dx, COURT_FLOOR + 0.72, dz, Math.abs(dz) > 0 ? 0.34 : 0.02, 0.4, Math.abs(dx) > 0 ? 0.34 : 0.02, { color: '#b4572e' });
  b.box('plaster', tx, COURT_FLOOR + 1.2, 0, 0.95, 0.1, 0.95, { color: '#b4572e' });
  b.cyl('plaster', tx, COURT_FLOOR + 1.35, 0, 0.36, 0.28, 0.22, { color: '#e9dcc0', seg: 16 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    b.geom('foliage', new THREE.IcosahedronGeometry(0.16 + (i % 3) * 0.04, 0), new THREE.Matrix4().makeTranslation(tx + Math.cos(a) * 0.14, COURT_FLOOR + 1.55 + (i % 3) * 0.14, Math.sin(a) * 0.14), ['#3f6a2a', '#4f7a30', '#2f5a22'][i % 3]);
  }

  // ── Hall: beamed ceiling, chandelier, standing lamps and the oonjal swing ──
  b.span('ceiling', MANSION.x0 + 0.15, HALL.ceiling, -HALL.halfZ, HALL.x1, HALL.ceiling + 0.3, HALL.halfZ, { color: '#e8d8c0', uv: 2 });
  for (let x = MANSION.x0 + 0.9; x < HALL.x1; x += 1.3) b.span('wood', x - 0.1, HALL.ceiling - 0.22, -HALL.halfZ, x + 0.1, HALL.ceiling, HALL.halfZ, { color: '#3a2214' });
  chandelier(b, 11, HALL.ceiling - 1.2, 0, HALL.ceiling - 0.22, 10, 0.55);
  chandelier(b, (cx0 + HALL.x1) / 2, cTop - 1.3, 0, cTop - 0.2);
  chandelier(b, (cx1 + CORRIDOR.x1) / 2, cTop - 1.3, 0, cTop - 0.2);
  for (const s of [-1, 1]) for (let x = HALL.x1 + 2; x < CORRIDOR.x1; x += 6.5) chandelier(b, x + 1.2, cTop - 1.2, s * (ch + ROOM_NEAR) / 2, cTop - 0.2, 6, 0.3);
  const lampProfile = [[0, 0], [0.22, 0], [0.22, 0.04], [0.1, 0.1], [0.04, 0.16], [0.035, 1.3], [0.07, 1.36], [0.04, 1.42], [0.2, 1.46], [0.22, 1.5], [0.04, 1.53], [0.06, 1.62], [0.02, 1.74], [0, 1.8]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const [x, z] of [[8.9, -3.45], [8.9, 3.45], [13.2, -3.45]]) {
    b.geom('brass', new THREE.LatheGeometry(lampProfile, 20), new THREE.Matrix4().makeTranslation(x, FLOOR, z));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      b.geom('glow', new THREE.SphereGeometry(0.025, 6, 6), new THREE.Matrix4().makeTranslation(x + Math.cos(a) * 0.19, FLOOR + 1.56, z + Math.sin(a) * 0.19).multiply(new THREE.Matrix4().makeScale(0.8, 1.8, 0.8)), '#ffd27a');
    }
    b.collider(x - 0.25, z - 0.25, x + 0.25, z + 0.25);
  }
  // Oonjal: a teak plank swing on brass chains
  const sw = { x: 11, z: 2.55, y: FLOOR + 0.5 };
  b.box('wood', sw.x, sw.y, sw.z, 1.8, 0.08, 0.7, { color: '#5a3520', collide: true });
  b.box('wood', sw.x, sw.y + 0.06, sw.z, 1.84, 0.03, 0.74, { color: '#3a2214' });
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.28, 0.28]) b.cyl('brass', sw.x + dx, (sw.y + HALL.ceiling - 0.22) / 2, sw.z + dz, 0.012, 0.012, HALL.ceiling - 0.22 - sw.y, { seg: 5 });

  return b;
}
