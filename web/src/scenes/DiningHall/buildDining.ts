/**
 * Virundhu koodam — the dining hall behind the featured wall — plus period furniture for the
 * rest of the mansion. A long teak table is laid with banana leaves and brass vessels of
 * Tamil food. Everything is procedural geometry merged through the shared Batch.
 */
import * as THREE from 'three';
import { Batch, type MatKey } from '../shared/batch';
import { chandelier } from '../shared/props';
import { rng } from '../shared/textures';
import { CORRIDOR, DINING, FLOOR, ROOM_NEAR, WALL_T } from '../shared/layout';

export const BRASS = '#d6aa52';
export const COPPER = '#c27546';
export const TIN = '#cfd2cc';
export const TEAK = '#5e3820';
export const DARK_TEAK = '#3e2414';
const WALL = '#ead3a2';
const DADO = '#8a3a26';

export const V = (x: number, y: number) => new THREE.Vector2(x, y);
export const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

export function uvBox(w: number, h: number, d: number, s: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / s, (uv.getY(i) * dims[f][1]) / s);
    }
  return g;
}

/** A local frame (position + yaw) so furniture and place settings can be authored once. */
export class Rig {
  readonly m: THREE.Matrix4;
  constructor(private b: Batch, x: number, y: number, z: number, yaw = 0) {
    this.m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
  }
  box(mat: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, o: { color?: string; uv?: number; rx?: number; ry?: number; rz?: number } = {}) {
    const g = uvBox(w, h, d, o.uv ?? 0.6);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)).setPosition(x, y, z));
    this.b.geom(mat, g, this.m, o.color);
  }
  geom(mat: MatKey, g: THREE.BufferGeometry, local: THREE.Matrix4 | null, color?: string) {
    if (local) g.applyMatrix4(local);
    this.b.geom(mat, g, this.m, color);
  }
  /** Register an axis-aligned collider around a local rectangle. */
  collide(x0: number, z0: number, x1: number, z1: number) {
    const pts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(this.m));
    this.b.collider(Math.min(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.z)), Math.max(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.z)));
  }
}

// ── Vessels (lathe profiles, metres) ─────────────────────────────────────────
export const P = {
  katori: [V(0, 0), V(0.028, 0), V(0.036, 0.006), V(0.043, 0.026), V(0.045, 0.034), V(0.041, 0.034), V(0.037, 0.01), V(0, 0.006)],
  tumbler: [V(0, 0), V(0.029, 0), V(0.031, 0.004), V(0.035, 0.105), V(0.032, 0.105), V(0.028, 0.008), V(0, 0.008)],
  davara: [V(0, 0), V(0.05, 0), V(0.052, 0.035), V(0.058, 0.042), V(0.054, 0.044), V(0.047, 0.006), V(0, 0.006)],
  thali: [V(0, 0), V(0.15, 0), V(0.17, 0.022), V(0.166, 0.024), V(0.148, 0.006), V(0, 0.006)],
  smallPlate: [V(0, 0), V(0.11, 0), V(0.125, 0.018), V(0.121, 0.02), V(0.108, 0.005), V(0, 0.005)],
  uruli: [V(0, 0), V(0.1, 0), V(0.2, 0.04), V(0.235, 0.085), V(0.25, 0.09), V(0.242, 0.094), V(0.225, 0.084), V(0.19, 0.046), V(0, 0.012)],
  handi: [V(0, 0), V(0.07, 0), V(0.12, 0.05), V(0.13, 0.1), V(0.105, 0.16), V(0.096, 0.18), V(0.11, 0.19), V(0.1, 0.193), V(0.088, 0.175), V(0, 0.155)],
  chombu: [V(0, 0), V(0.05, 0), V(0.09, 0.05), V(0.085, 0.11), V(0.05, 0.145), V(0.044, 0.17), V(0.06, 0.185), V(0.054, 0.19), V(0.04, 0.172), V(0, 0.165)],
  deepBowl: [V(0, 0), V(0.06, 0), V(0.11, 0.03), V(0.13, 0.08), V(0.135, 0.1), V(0.128, 0.1), V(0.12, 0.082), V(0.1, 0.035), V(0, 0.01)],
  kudam: [V(0, 0), V(0.06, 0), V(0.15, 0.08), V(0.17, 0.17), V(0.13, 0.27), V(0.075, 0.31), V(0.07, 0.34), V(0.1, 0.36), V(0.09, 0.365), V(0.06, 0.345), V(0, 0.33)],
  kooja: [V(0, 0), V(0.06, 0), V(0.11, 0.06), V(0.12, 0.13), V(0.08, 0.2), V(0.04, 0.23), V(0.035, 0.3), V(0.05, 0.31), V(0.045, 0.315), V(0, 0.3)],
  lamp: [V(0, 0), V(0.09, 0), V(0.09, 0.02), V(0.04, 0.05), V(0.018, 0.08), V(0.016, 0.34), V(0.03, 0.36), V(0.018, 0.38), V(0.09, 0.4), V(0.1, 0.42), V(0.02, 0.43), V(0.03, 0.47), V(0.01, 0.53), V(0, 0.56)],
  leg: [V(0, 0), V(0.035, 0), V(0.04, 0.05), V(0.03, 0.12), V(0.045, 0.2), V(0.03, 0.3), V(0.028, 0.5), V(0.04, 0.6), V(0.045, 0.66), V(0.045, 0.7), V(0, 0.7)],
};
export const lathe = (pts: THREE.Vector2[], seg = 22) => new THREE.LatheGeometry(pts, seg);

export function vessel(r: Rig, profile: THREE.Vector2[], x: number, y: number, z: number, color = BRASS, scale = 1) {
  r.geom('metal', lathe(profile), new THREE.Matrix4().makeScale(scale, scale, scale).premultiply(T(x, y, z)), color);
}
export function liquid(r: Rig, x: number, y: number, z: number, radius: number, color: string) {
  r.geom('sauce', new THREE.CircleGeometry(radius, 20).rotateX(-Math.PI / 2), T(x, y, z), color);
}
export function mound(r: Rig, x: number, y: number, z: number, radius: number, height: number, color: string, mat: MatKey = 'food') {
  r.geom(mat, new THREE.SphereGeometry(radius, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, height / radius, 1), T(x, y, z), color);
}
export function specks(r: Rig, x: number, y: number, z: number, radius: number, height: number, n: number, colors: string[], seed: number) {
  const rand = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * radius * 0.85;
    const h = height * Math.sqrt(Math.max(0, 1 - (d / radius) ** 2));
    r.box('food', x + Math.cos(a) * d, y + h, z + Math.sin(a) * d, 0.007, 0.004, 0.005, { color: colors[i % colors.length], ry: rand() * 3 });
  }
}
export function blobs(r: Rig, x: number, y: number, z: number, spread: number, n: number, size: number, color: string, seed: number) {
  const rand = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = rand() * spread;
    const g = new THREE.DodecahedronGeometry(size * (0.7 + rand() * 0.6), 0);
    r.geom('food', g, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rand() * 3, rand() * 3, 0)).setPosition(x + Math.cos(a) * d, y, z + Math.sin(a) * d), color);
  }
}

// ── Single dishes ────────────────────────────────────────────────────────────
const dish = {
  idli(r: Rig, x: number, y: number, z: number) {
    r.geom('food', new THREE.SphereGeometry(0.045, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.48, 1), T(x, y, z), '#f3efe2');
  },
  vadai(r: Rig, x: number, y: number, z: number, tilt = 0) {
    r.geom('food', new THREE.TorusGeometry(0.03, 0.0135, 8, 18).rotateX(Math.PI / 2 + tilt), T(x, y + 0.012, z), '#a6612a');
  },
  paniyaram(r: Rig, x: number, y: number, z: number) {
    r.geom('food', new THREE.SphereGeometry(0.019, 10, 8).scale(1, 0.78, 1), T(x, y + 0.014, z), '#c78a3e');
  },
  dosaRoll(r: Rig, x: number, y: number, z: number, len = 0.26, yaw = 0) {
    const g = new THREE.CylinderGeometry(0.022, 0.022, len, 16).rotateZ(Math.PI / 2).rotateY(yaw);
    r.geom('food', g, T(x, y + 0.022, z), '#c98b3c');
    r.box('food', x, y + 0.041, z, len * 0.9, 0.003, 0.012, { color: '#9a5e24', ry: yaw });
  },
  dosaCone(r: Rig, x: number, y: number, z: number, yaw: number) {
    r.geom('food', new THREE.ConeGeometry(0.045, 0.22, 18).rotateZ(Math.PI / 2).rotateY(yaw), T(x, y + 0.045, z), '#cd913e');
  },
  appalam(r: Rig, x: number, y: number, z: number, radius = 0.065, tilt = 0) {
    r.geom('food', new THREE.CylinderGeometry(radius, radius, 0.003, 22).rotateX(tilt), T(x, y + 0.004, z), '#ecd49a');
  },
  athirasam(r: Rig, x: number, y: number, z: number) {
    r.geom('food', new THREE.CylinderGeometry(0.042, 0.045, 0.012, 18), T(x, y + 0.006, z), '#4c2410');
  },
  katori(r: Rig, x: number, y: number, z: number, fill: string, extra?: (top: number) => void) {
    vessel(r, P.katori, x, y, z);
    liquid(r, x, y + 0.028, z, 0.04, fill);
    extra?.(y + 0.028);
  },
};

const curry = (r: Rig, x: number, top: number, z: number, seed: number) => {
  blobs(r, x, top + 0.006, z, 0.022, 5, 0.012, '#7a2e12', seed);
  specks(r, x, top + 0.004, z, 0.035, 0.002, 4, ['#2c4a1a'], seed + 1);
};

/** One banana-leaf place setting. Local +z points at the diner, +x is the diner's right. */
function placeSetting(b: Batch, x: number, y: number, z: number, yaw: number, kind: 'meal' | 'tiffin', seed: number) {
  const r = new Rig(b, x, y, z, yaw);
  // The leaf lies flat in the middle and lifts a little at its ends and far edge, as real ones do.
  const leaf = new THREE.PlaneGeometry(0.64, 0.4, 12, 6).rotateX(-Math.PI / 2);
  const pos = leaf.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i) / 0.32, lz = pos.getZ(i) / 0.2;
    pos.setY(i, 0.014 * Math.max(0, Math.abs(lx) - 0.65) ** 2 * 8.2 + 0.006 * Math.max(0, -lz - 0.4) ** 2 * 2.8);
  }
  leaf.computeVertexNormals();
  r.geom('leaf', leaf, T(0, 0.002, 0));
  const t = 0.004;
  if (kind === 'meal') {
    mound(r, -0.26, t, -0.1, 0.017, 0.012, '#a3301a'); // pickle
    mound(r, -0.27, t, -0.05, 0.009, 0.006, '#f4f2ea'); // salt
    mound(r, -0.15, t, -0.1, 0.036, 0.017, '#d9cf86'); // cabbage poriyal
    specks(r, -0.15, t, -0.1, 0.036, 0.017, 9, ['#4e7a2a', '#e0dccb'], seed);
    mound(r, -0.05, t, -0.11, 0.032, 0.016, '#c9a24a'); // kootu
    dish.katori(r, 0.06, t, -0.1, '#6a2510', (top) => curry(r, 0.06, top, -0.1, seed + 2)); // Chettinad chicken
    dish.katori(r, 0.17, t, -0.1, '#a8421c', (top) => specks(r, 0.17, top, -0.1, 0.03, 0.001, 4, ['#3f6a22'], seed + 3)); // rasam
    mound(r, -0.02, t, 0.06, 0.085, 0.05, '#f6f2e6'); // rice
    specks(r, -0.02, t, 0.06, 0.085, 0.05, 14, ['#ffffff', '#efe8d6'], seed + 4);
    dish.appalam(r, -0.2, t, 0.07, 0.065, 0.12);
    dish.vadai(r, -0.21, t + 0.012, 0.07, 0.1);
    dish.katori(r, 0.12, t, 0.08, '#b8642a', (top) => blobs(r, 0.12, top + 0.004, 0.08, 0.02, 3, 0.008, '#6e8a2e', seed + 5)); // sambar
    dish.katori(r, 0.24, t, 0.04, '#efe0b8', (top) => { blobs(r, 0.24, top + 0.003, 0.04, 0.02, 3, 0.006, '#d9b07a', seed + 6); blobs(r, 0.24, top + 0.003, 0.04, 0.02, 2, 0.005, '#4a2412', seed + 7); }); // payasam
  } else {
    dish.idli(r, -0.17, t, 0.04);
    dish.idli(r, -0.08, t, 0.08);
    dish.vadai(r, -0.21, t, -0.08);
    for (let i = 0; i < 5; i++) dish.paniyaram(r, -0.06 + (i % 3) * 0.04, t, -0.1 + Math.floor(i / 3) * 0.04);
    dish.dosaRoll(r, 0.09, t, 0.06, 0.26);
    mound(r, 0.1, t, -0.1, 0.03, 0.014, '#ece6d4'); // coconut chutney
    mound(r, 0.17, t, -0.1, 0.028, 0.013, '#c0472c'); // tomato chutney
    mound(r, 0.24, t, -0.09, 0.026, 0.012, '#6d8f3c'); // mint chutney
    dish.katori(r, 0.24, t, 0.08, '#b8642a', (top) => blobs(r, 0.24, top + 0.004, 0.08, 0.02, 3, 0.008, '#c46a2a', seed + 5)); // sambar
  }
  // Brass tumbler of water just off the leaf
  vessel(r, P.tumbler, 0.37, 0, -0.08);
  liquid(r, 0.37, 0.09, -0.08, 0.03, '#b9c6c2');
}

// ── Furniture ────────────────────────────────────────────────────────────────
/** Teak dining chair with a carved back and cane seat; faces local +z. */
export function diningChair(b: Batch, x: number, z: number, yaw: number) {
  const r = new Rig(b, x, FLOOR, z, yaw);
  for (const sx of [-0.21, 0.21]) {
    r.box('wood', sx, 0.22, 0.19, 0.045, 0.44, 0.045, { color: DARK_TEAK });
    r.box('wood', sx, 0.56, -0.2, 0.045, 1.12, 0.05, { color: DARK_TEAK });
    r.geom('wood', new THREE.SphereGeometry(0.03, 10, 8), T(sx, 1.14, -0.2), DARK_TEAK);
  }
  r.box('wood', 0, 0.44, 0, 0.47, 0.05, 0.44, { color: TEAK });
  r.box('cane', 0, 0.468, 0, 0.38, 0.012, 0.36, { uv: 0.12 });
  for (const sz of [-0.19, 0.19]) r.box('wood', 0, 0.12, sz, 0.42, 0.03, 0.03, { color: DARK_TEAK });
  r.box('carved', 0, 0.82, -0.2, 0.38, 0.4, 0.025, { uv: 0.5 });
  r.box('wood', 0, 1.07, -0.2, 0.5, 0.08, 0.05, { color: TEAK });
  r.box('wood', 0, 0.6, -0.2, 0.42, 0.04, 0.035, { color: TEAK });
}

/** Planter's easy chair (saaivu narkali): reclined cane seat and long arms; faces local +z. */
export function easyChair(b: Batch, x: number, z: number, yaw: number) {
  // Planter's chair, faces local +z. Every member meets another: front legs carry the
  // arms, back legs rise to the reclined back frame, and the cane is held by the rails.
  const r = new Rig(b, x, FLOOR, z, yaw);
  /** A straight member from (ya, za) to (yc, zc) in the chair's side plane at x. */
  const beam = (mat: MatKey, bx: number, ya: number, za: number, yc: number, zc: number, w: number, t: number, color?: string, uv?: number) => {
    const dy = yc - ya, dz = zc - za;
    r.box(mat, bx, (ya + yc) / 2, (za + zc) / 2, w, t, Math.hypot(dy, dz), { rx: Math.atan2(-dy, dz), color, uv });
  };
  const XS = 0.28; // side frames
  const seatF = [0.43, 0.34] as const, seatB = [0.31, -0.3] as const; // [y, z]
  const backTop = [1.0, -0.74] as const;
  const onBack = (y: number) => seatB[1] + ((y - seatB[0]) / (backTop[0] - seatB[0])) * (backTop[1] - seatB[1]);
  const legBZ = onBack(0.72); // back legs meet the back frame at this height
  // Cane seat and back, set just inside the rails.
  beam('cane', 0, seatF[0] - 0.01, seatF[1] - 0.02, seatB[0] - 0.01, seatB[1], XS * 2 - 0.05, 0.012, undefined, 0.12);
  beam('cane', 0, seatB[0], seatB[1] - 0.01, backTop[0] - 0.04, backTop[1] + 0.03, XS * 2 - 0.05, 0.012, undefined, 0.12);
  for (const s of [-1, 1]) {
    const sx = s * XS;
    beam('wood', sx, seatF[0], seatF[1] + 0.03, seatB[0], seatB[1] - 0.03, 0.05, 0.07, TEAK); // seat rail
    beam('wood', sx, seatB[0] - 0.02, seatB[1] + 0.02, backTop[0], backTop[1], 0.05, 0.06, TEAK); // back rail
    r.box('wood', sx, 0.315, seatF[1], 0.055, 0.63, 0.055, { color: DARK_TEAK }); // front leg, up to the arm
    r.box('wood', sx, 0.36, legBZ, 0.055, 0.72, 0.055, { color: DARK_TEAK }); // back leg, up to the back
    r.box('wood', sx, 0.12, (seatF[1] + legBZ) / 2, 0.035, 0.04, seatF[1] - legBZ, { color: DARK_TEAK }); // side stretcher
    // Long arm, resting on the front leg and running back into the back frame.
    const armY = 0.645, armZ0 = onBack(armY) - 0.02, armZ1 = 0.66;
    r.box('wood', s * (XS + 0.02), armY, (armZ0 + armZ1) / 2, 0.1, 0.035, armZ1 - armZ0, { color: TEAK });
  }
  for (const z of [seatF[1], legBZ]) r.box('wood', 0, 0.12, z, XS * 2, 0.04, 0.035, { color: DARK_TEAK });
  r.box('wood', 0, seatF[0] - 0.01, seatF[1] + 0.02, XS * 2, 0.06, 0.04, { color: TEAK }); // front seat rail
  r.box('wood', 0, backTop[0] - 0.01, backTop[1] + 0.01, XS * 2 + 0.05, 0.06, 0.05, { color: TEAK }); // top rail
  r.collide(-0.38, -0.78, 0.38, 0.68);
}

/** Small round teapoy with a davara-tumbler of filter coffee. */
export function teapoy(b: Batch, x: number, z: number) {
  const r = new Rig(b, x, FLOOR, z);
  r.geom('wood', new THREE.CylinderGeometry(0.26, 0.26, 0.035, 24), T(0, 0.52, 0), TEAK);
  r.geom('wood', lathe(P.leg.map((p) => V(p.x * 1.3, p.y * 0.72))), null, DARK_TEAK);
  r.geom('wood', new THREE.CylinderGeometry(0.16, 0.18, 0.03, 18), T(0, 0.015, 0), DARK_TEAK);
  vessel(r, P.davara, 0.04, 0.54, 0.02);
  vessel(r, P.tumbler, 0.04, 0.578, 0.02, BRASS, 0.85);
  liquid(r, 0.04, 0.66, 0.02, 0.027, '#a8764a');
  r.collide(-0.27, -0.27, 0.27, 0.27);
}

/** Teak almirah with carved double doors, cornice and brass fittings; back against local −z. */
export function almirah(b: Batch, x: number, z: number, yaw: number) {
  const r = new Rig(b, x, FLOOR, z, yaw);
  const W = 1.4, H = 2.3, D = 0.6;
  r.box('wood', 0, 0.06, 0, W + 0.08, 0.12, D + 0.06, { color: DARK_TEAK });
  r.box('wood', 0, H / 2, 0, W, H - 0.1, D, { color: TEAK });
  r.box('wood', 0, H, 0.02, W + 0.14, 0.1, D + 0.1, { color: DARK_TEAK });
  r.box('wood', 0, H + 0.09, 0.03, W + 0.22, 0.08, D + 0.14, { color: TEAK });
  for (const sx of [-1, 1]) {
    r.box('carved', sx * W / 4, 1.32, D / 2 + 0.006, W / 2 - 0.12, 1.25, 0.02, { uv: 0.55 });
    r.box('carved', sx * W / 4, 0.42, D / 2 + 0.006, W / 2 - 0.12, 0.42, 0.02, { uv: 0.55 });
    r.box('metal', sx * 0.05, 1.12, D / 2 + 0.03, 0.02, 0.14, 0.02, { color: BRASS });
    for (const y of [0.35, 1.95]) r.box('metal', sx * (W / 2 - 0.02), y, D / 2 + 0.01, 0.03, 0.1, 0.012, { color: BRASS });
  }
  r.box('wood', 0, 1.2, D / 2 + 0.01, 0.03, H - 0.3, 0.02, { color: DARK_TEAK });
  r.box('metal', 0, 1.22, D / 2 + 0.025, 0.09, 0.13, 0.008, { color: BRASS });
  r.collide(-W / 2 - 0.05, -D / 2, W / 2 + 0.05, D / 2 + 0.05);
}

/** Chettinad petti: a teak chest bound with brass straps and corner plates; back to local −z. */
export function chest(b: Batch, x: number, z: number, yaw: number, length = 1.2) {
  const r = new Rig(b, x, FLOOR, z, yaw);
  const L = length, H = 0.62, D = 0.56;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.geom('wood', new THREE.SphereGeometry(0.05, 10, 8).scale(1, 0.8, 1), T(sx * (L / 2 - 0.06), 0.04, sz * (D / 2 - 0.06)), DARK_TEAK);
  r.box('wood', 0, 0.08 + H / 2, 0, L, H, D, { color: '#5a3018' });
  r.box('wood', 0, 0.08 + H + 0.03, 0, L + 0.04, 0.06, D + 0.04, { color: DARK_TEAK });
  r.box('carved', 0, 0.08 + H / 2, D / 2 + 0.004, L - 0.18, H - 0.2, 0.01, { uv: 0.45 });
  for (const sx of [-0.36, 0, 0.36].map((k) => k * L)) {
    r.box('metal', sx, 0.08 + H / 2 + 0.03, D / 2 + 0.012, 0.04, H + 0.06, 0.01, { color: BRASS });
    r.box('metal', sx, 0.08 + H + 0.065, 0, 0.04, 0.008, D + 0.05, { color: BRASS });
  }
  for (const sx of [-1, 1]) for (const y of [0.12, 0.08 + H - 0.02]) r.box('metal', sx * (L / 2 - 0.05), y, D / 2 + 0.012, 0.11, 0.08, 0.01, { color: BRASS });
  r.box('metal', 0, 0.08 + H - 0.08, D / 2 + 0.02, 0.1, 0.12, 0.012, { color: BRASS });
  r.collide(-L / 2 - 0.03, -D / 2 - 0.03, L / 2 + 0.03, D / 2 + 0.03);
}

/** Wall rack of brass and copper vessels — the pride of every Chettinad household. */
function vesselRack(b: Batch, x: number, z: number, yaw: number) {
  const r = new Rig(b, x, FLOOR, z, yaw);
  const W = 3.4, D = 0.38;
  for (const sx of [-W / 2, -W / 6, W / 6, W / 2]) r.box('wood', sx, 1.35, 0, 0.07, 2.7, D, { color: DARK_TEAK });
  const shelves = [0.1, 0.9, 1.6, 2.3];
  for (const y of shelves) {
    r.box('wood', 0, y, 0, W + 0.1, 0.05, D, { color: TEAK });
    r.box('carved', 0, y - 0.07, D / 2, W + 0.1, 0.1, 0.02, { uv: 0.4 });
  }
  const rand = rng(91);
  shelves.slice(0, 3).forEach((y, row) => {
    let sx = -W / 2 + 0.2;
    while (sx < W / 2 - 0.2) {
      const kind = rand();
      const color = rand() < 0.3 ? COPPER : BRASS;
      if (row === 0 && kind < 0.6) {
        vessel(r, P.kudam, sx + 0.08, y + 0.025, 0, color, 1.05);
        sx += 0.42;
      } else if (kind < 0.35) {
        // Plate standing on edge against the wall
        r.geom('metal', lathe(P.thali, 26).rotateX(Math.PI / 2 - 0.2), T(sx + 0.08, y + 0.2, -D / 2 + 0.06), color);
        sx += 0.2;
      } else if (kind < 0.7) {
        vessel(r, P.kooja, sx + 0.06, y + 0.025, 0, color, 0.9);
        sx += 0.28;
      } else {
        vessel(r, P.handi, sx + 0.06, y + 0.025, 0, color, 0.85);
        sx += 0.28;
      }
    }
  });
  // A row of tumblers on the top shelf
  for (let i = 0; i < 14; i++) vessel(r, P.tumbler, -W / 2 + 0.2 + i * 0.23, shelves[3] + 0.025, 0.02, i % 4 === 3 ? COPPER : BRASS);
  r.collide(-W / 2 - 0.05, -D / 2, W / 2 + 0.05, D / 2);
}

export function sideboard(b: Batch, x: number, z: number, yaw: number) {
  const r = new Rig(b, x, FLOOR, z, yaw);
  const L = 1.9, H = 0.86, D = 0.5;
  r.box('wood', 0, H / 2, 0, L, H, D, { color: TEAK });
  r.box('wood', 0, H + 0.025, 0.01, L + 0.08, 0.05, D + 0.06, { color: DARK_TEAK });
  for (const sx of [-0.62, 0, 0.62]) {
    r.box('carved', sx, 0.42, D / 2 + 0.004, 0.52, 0.62, 0.01, { uv: 0.45 });
    r.geom('metal', new THREE.SphereGeometry(0.015, 8, 6), T(sx, 0.55, D / 2 + 0.02), BRASS);
  }
  vessel(r, P.kooja, -0.6, H + 0.05, 0, BRASS, 1.2);
  vessel(r, P.thali, 0.1, H + 0.05, 0, BRASS, 1.2);
  for (let i = 0; i < 4; i++) vessel(r, P.tumbler, 0.02 + (i % 2) * 0.09 + 0.04, H + 0.06, -0.05 + Math.floor(i / 2) * 0.1);
  vessel(r, P.chombu, 0.6, H + 0.05, 0, TIN);
  r.collide(-L / 2 - 0.04, -D / 2, L / 2 + 0.04, D / 2 + 0.04);
}

/** Small brass kuthu vilakku for the table, with five wick flames. */
export function tableLamp(b: Batch, x: number, y: number, z: number) {
  const r = new Rig(b, x, y, z);
  r.geom('metal', lathe(P.lamp, 24), null, BRASS);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    r.geom('glow', new THREE.SphereGeometry(0.012, 6, 6).scale(0.8, 1.9, 0.8), T(Math.cos(a) * 0.085, 0.445, Math.sin(a) * 0.085), '#ffd27a');
  }
}

/** The communal dishes down the centre of the table. */
function centreSpread(b: Batch, y: number) {
  const r = new Rig(b, 0, y, 0);
  // Idli on a brass thali
  vessel(r, P.thali, 43.45, 0, 0);
  const idliRing = [[0, 0], [0.08, 0.02], [-0.07, 0.05], [0.02, -0.09], [-0.06, -0.07], [0.09, -0.07], [0.04, 0.1], [-0.1, -0.01]];
  idliRing.forEach(([dx, dz]) => dish.idli(r, 43.45 + dx, 0.006, dz));
  dish.idli(r, 43.45, 0.024, 0.0);
  dish.idli(r, 43.49, 0.026, -0.05);
  // Rasam in an eeya chombu (tin pot) and paniyaram
  vessel(r, P.chombu, 43.88, 0, -0.16, TIN);
  liquid(r, 43.88, 0.168, -0.16, 0.04, '#a8421c');
  vessel(r, P.smallPlate, 43.92, 0, 0.16);
  for (let i = 0; i < 9; i++) dish.paniyaram(r, 43.92 + ((i % 3) - 1) * 0.045, 0.005 + (i === 4 ? 0.025 : 0), 0.16 + (Math.floor(i / 3) - 1) * 0.045);
  // Rice in a wide brass uruli
  vessel(r, P.uruli, 44.42, 0, 0);
  mound(r, 44.42, 0.07, 0, 0.2, 0.08, '#f6f2e6');
  specks(r, 44.42, 0.07, 0, 0.2, 0.08, 40, ['#ffffff', '#ece4d0'], 8);
  // Sambar in a brass handi with ladle; a plate of vadai
  vessel(r, P.handi, 44.92, 0, -0.15);
  liquid(r, 44.92, 0.165, -0.15, 0.095, '#b8642a');
  blobs(r, 44.92, 0.17, -0.15, 0.06, 6, 0.012, '#7a8a2e', 9);
  r.geom('metal', new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6).rotateZ(0.7), T(44.98, 0.25, -0.15), BRASS);
  vessel(r, P.smallPlate, 44.96, 0, 0.16);
  for (let i = 0; i < 5; i++) dish.vadai(r, 44.96 + (i % 2) * 0.03 - 0.015, 0.005 + i * 0.018, 0.16 + ((i * 7) % 3 - 1) * 0.012, 0.05 * i);
  // Lamp at the heart of the table
  tableLamp(b, 45.5, y, 0);
  // Chettinad chicken in a copper bowl
  vessel(r, P.deepBowl, 46.0, 0, -0.14, COPPER);
  liquid(r, 46.0, 0.085, -0.14, 0.115, '#6a2510');
  blobs(r, 46.0, 0.095, -0.14, 0.08, 12, 0.02, '#7e3215', 10);
  specks(r, 46.0, 0.088, -0.14, 0.1, 0.004, 10, ['#2c4a1a', '#d6c27a'], 11);
  // Dosa cones
  vessel(r, P.thali, 46.04, 0, 0.17, BRASS, 0.95);
  [-0.6, 0, 0.6].forEach((a, i) => dish.dosaCone(r, 46.04 + Math.sin(a) * 0.03, 0.006, 0.17 + (i - 1) * 0.06, a * 0.3));
  // Payasam in an uruli with a ladle
  vessel(r, P.uruli, 46.6, 0, 0, BRASS, 0.85);
  liquid(r, 46.6, 0.07, 0, 0.19, '#efe0b8');
  blobs(r, 46.6, 0.074, 0, 0.13, 10, 0.008, '#d9b07a', 12);
  blobs(r, 46.6, 0.074, 0, 0.13, 8, 0.006, '#4a2412', 13);
  r.geom('metal', new THREE.CylinderGeometry(0.006, 0.006, 0.32, 6).rotateX(0.8), T(46.6, 0.15, 0.08), BRASS);
  // Athirasam and appalam
  vessel(r, P.smallPlate, 47.1, 0, -0.15);
  for (let i = 0; i < 6; i++) dish.athirasam(r, 47.1 + ((i % 3) - 1) * 0.04, 0.005 + Math.floor(i / 3) * 0.013, -0.15 + ((i * 2) % 3 - 1) * 0.02);
  vessel(r, P.smallPlate, 47.14, 0, 0.16);
  for (let i = 0; i < 6; i++) dish.appalam(r, 47.14 + (i % 2) * 0.01, 0.005 + i * 0.006, 0.16 + (i % 3) * 0.006, 0.09, 0.03 * (i % 3));
  // Fruit: a hand of bananas and mangoes
  vessel(r, P.thali, 47.62, 0, 0);
  for (let i = 0; i < 5; i++) {
    const g = new THREE.TorusGeometry(0.1, 0.017, 6, 12, 1.25).rotateX(Math.PI / 2).rotateY(-0.6 + i * 0.14);
    r.geom('food', g, T(47.55, 0.03 + (i % 2) * 0.012, -0.02), i % 2 ? '#e4c23a' : '#dcb733');
  }
  for (const [dx, dz, c] of [[0.08, 0.07, '#e9a52c'], [0.0, 0.1, '#d8b23a'], [0.1, -0.03, '#e2902a']] as const)
    r.geom('food', new THREE.SphereGeometry(0.045, 14, 10).scale(1.3, 0.85, 1), T(47.62 + dx, 0.045, dz), c);
}

function diningTable(b: Batch) {
  const cx = (42.5 + 48.5) / 2, L = 6, W = 1.5, top = FLOOR + 0.767; // table surface is at FLOOR + 0.765
  const r = new Rig(b, cx, FLOOR, 0);
  r.box('wood', 0, 0.74, 0, L, 0.05, W, { color: TEAK, uv: 0.8 });
  r.box('wood', 0, 0.705, 0, L + 0.04, 0.025, W + 0.04, { color: DARK_TEAK });
  for (const sz of [-1, 1]) r.box('carved', 0, 0.63, sz * (W / 2 - 0.08), L - 0.3, 0.12, 0.03, { uv: 0.4 });
  for (const sx of [-1, 1]) r.box('carved', sx * (L / 2 - 0.08), 0.63, 0, 0.03, 0.12, W - 0.3, { uv: 0.4 });
  for (const lx of [-L / 2 + 0.2, 0, L / 2 - 0.2]) for (const lz of [-W / 2 + 0.15, W / 2 - 0.15]) r.geom('wood', lathe(P.leg, 14), T(lx, 0, lz), DARK_TEAK);
  b.collider(42.2, -1.45, 48.8, 1.45);

  // Chairs and leaves: four to a side and one at each head.
  const xs = [43.25, 44.75, 46.25, 47.75];
  xs.forEach((x, i) => {
    diningChair(b, x, -1.1, 0);
    diningChair(b, x, 1.1, Math.PI);
    placeSetting(b, x, top, -0.48, Math.PI, i % 2 ? 'tiffin' : 'meal', 20 + i);
    placeSetting(b, x, top, 0.48, 0, i % 2 ? 'meal' : 'tiffin', 40 + i);
  });
  diningChair(b, 42.0, 0, Math.PI / 2);
  diningChair(b, 49.0, 0, -Math.PI / 2);
  b.collider(41.7, -0.3, 42.3, 0.3);
  b.collider(48.7, -0.3, 49.3, 0.3);
  placeSetting(b, 42.85, top, 0, -Math.PI / 2, 'meal', 60);
  placeSetting(b, 48.15, top, 0, Math.PI / 2, 'tiffin', 61);
  centreSpread(b, top + 0.002);
}

/** Window recess with open green shutters and warm daylight panes, on a wall facing `dir`. */
function windowAt(b: Batch, x: number, zFace: number, dir: 1 | -1) {
  const y0 = FLOOR + 1.0, y1 = FLOOR + 2.85, hw = 0.6;
  b.span('wood', x - hw - 0.12, y0 - 0.12, zFace, x + hw + 0.12, y1 + 0.16, zFace + dir * 0.05, { color: DARK_TEAK });
  b.span('glow', x - hw, y0, zFace + dir * 0.052, x + hw, y1, zFace + dir * 0.056, { color: '#fff0cf' });
  for (let k = 1; k < 6; k++) b.box('metal', x - hw + (k * 2 * hw) / 6, (y0 + y1) / 2, zFace + dir * 0.07, 0.022, y1 - y0, 0.022, { color: '#3a3a36' });
  b.span('wood', x - hw, (y0 + y1) / 2 - 0.03, zFace + dir * 0.06, x + hw, (y0 + y1) / 2 + 0.03, zFace + dir * 0.09, { color: DARK_TEAK });
  for (const s of [-1, 1]) b.box('wood', x + s * (hw + 0.36), (y0 + y1) / 2, zFace + dir * 0.08, 0.62, y1 - y0, 0.04, { color: '#2f6a5a', uv: 0.8 });
  b.span('stone', x - hw - 0.15, y0 - 0.16, zFace, x + hw + 0.15, y0 - 0.1, zFace + dir * 0.16, { color: '#9d9384' });
}

export function buildDining() {
  const b = new Batch();
  const { x0, x1, halfZ: hz, ceiling, doorHalf: dh } = DINING;
  const t = WALL_T;
  const top = ceiling + 0.3;

  // ── Shell ──
  b.span('tile2', x0, 0, -hz, x1, FLOOR, hz, { uv: 0.6 });
  b.span('stone', CORRIDOR.x1 - t / 2, 0, -dh, x0 + 0.05, FLOOR + 0.01, dh, { color: '#a89c88' }); // threshold
  for (const s of [-1, 1]) {
    b.span('plaster', x0 - 0.2, 0, s * hz, x1 + t, top, s * (hz + t), { color: WALL, collide: true });
  }
  b.span('plaster', x1, 0, -hz, x1 + t, top, hz, { color: WALL, collide: true });
  // Paint: red-oxide dado, gilt line and frieze on each inner face
  const faces: [number, number, number, number, 'x' | 'z'][] = [
    [x0, -hz + 0.001, x1, -hz + 0.02, 'x'],
    [x0, hz - 0.02, x1, hz - 0.001, 'x'],
    [x1 - 0.02, -hz, x1 - 0.001, hz, 'z'],
  ];
  for (const [ax, az, bx, bz] of faces) {
    b.span('plaster', ax, FLOOR, az, bx, FLOOR + 1.0, bz, { color: DADO });
    b.span('plaster', ax, FLOOR + 1.0, az, bx, FLOOR + 1.05, bz, { color: '#c9a24a' });
    b.span('plaster', ax, ceiling - 0.5, az, bx, ceiling - 0.38, bz, { color: '#7a2a22' });
    b.span('plaster', ax, FLOOR, az, bx, FLOOR + 0.14, bz, { color: '#4a3324' });
  }
  for (const s of [-1, 1]) {
    const z0 = s * dh, z1 = s * hz;
    b.span('plaster', x0 + 0.001, FLOOR, z0 + s * 0.15, x0 + 0.02, FLOOR + 1.0, z1, { color: DADO });
    b.span('plaster', x0 + 0.001, FLOOR + 1.0, z0 + s * 0.15, x0 + 0.02, FLOOR + 1.05, z1, { color: '#c9a24a' });
    b.span('plaster', x0 + 0.001, ceiling - 0.5, z0, x0 + 0.02, ceiling - 0.38, z1, { color: '#7a2a22' });
    b.span('plaster', x0 + 0.001, FLOOR + 1.05, z0, x0 + 0.02, ceiling - 0.5, z1, { color: WALL });
  }
  // Ceiling, teak beams, roof and parapet
  b.span('ceiling', x0 - 0.2, ceiling, -hz - t, x1 + t, top, hz + t, { color: '#e8d8c0', uv: 2 });
  for (let x = x0 + 0.7; x < x1; x += 1.3) b.span('wood', x - 0.1, ceiling - 0.24, -hz, x + 0.1, ceiling, hz, { color: '#3a2214' });
  b.span('wood', x0, ceiling - 0.3, -0.15, x1, ceiling - 0.22, 0.15, { color: DARK_TEAK });
  b.span('roof', x0 - 0.2, top, -hz - t - 0.2, x1 + t + 0.2, top + 0.12, hz + t + 0.2, { color: '#ffffff' });
  b.span('plaster', x1 + t - 0.05, top, -hz - t - 0.2, x1 + t + 0.2, top + 0.7, hz + t + 0.2, { color: '#e3cfa6' });
  chandelier(b, 43.75, ceiling - 1.15, 0, ceiling - 0.3, 8, 0.45);
  chandelier(b, 47.25, ceiling - 1.15, 0, ceiling - 0.3, 8, 0.45);

  // Carved door frame on the dining side, and the two teak door leaves folded back
  for (const s of [-1, 1]) b.span('carved', x0, FLOOR, s * dh, x0 + 0.07, FLOOR + 2.9, s * (dh + 0.16), { color: '#ffffff', uv: 1 });
  b.span('carved', x0, FLOOR + 2.9, -dh - 0.16, x0 + 0.07, FLOOR + 3.14, dh + 0.16, { color: '#ffffff', uv: 1 });
  for (const s of [-1, 1]) {
    b.span('wood', x0 + 0.07, FLOOR + 0.02, s * (dh + 0.2), x0 + 0.13, FLOOR + 2.86, s * (dh + 0.2 + 1.08), { color: '#6b4226', uv: 0.8 });
    for (const y of [0.7, 1.45, 2.2]) b.span('metal', x0 + 0.13, FLOOR + y, s * (dh + 0.3), x0 + 0.14, FLOOR + y + 0.05, s * (dh + 1.2), { color: BRASS });
  }

  // Windows on the long walls
  for (const x of [43.0, 48.5]) {
    windowAt(b, x, -hz + 0.02, 1);
    windowAt(b, x, hz - 0.02, -1);
  }

  // ── Furniture ──
  diningTable(b);
  vesselRack(b, x1 - 0.2, 0, -Math.PI / 2);
  almirah(b, x1 - 0.31, -4.6, -Math.PI / 2);
  almirah(b, x1 - 0.31, 4.6, -Math.PI / 2);
  chest(b, 45.75, -hz + 0.3, 0, 1.3);
  sideboard(b, 45.75, hz - 0.26, Math.PI);
  easyChair(b, 41.45, -5.15, 0.75);
  teapoy(b, 42.35, -5.75);
  easyChair(b, 43.3, -5.25, -0.75);

  // Corridor: chests between the room doors and easy chairs looking into the courtyard
  for (const s of [-1, 1]) {
    for (const x of [20.5, 33.5]) chest(b, x, s * (ROOM_NEAR - t / 2 - 0.3), s < 0 ? 0 : Math.PI, 1.1);
    easyChair(b, 26.6, s * (ROOM_NEAR - t / 2 - 0.75), s < 0 ? 0 : Math.PI);
    teapoy(b, 27.55, s * (ROOM_NEAR - t / 2 - 0.45));
  }
  return b;
}
