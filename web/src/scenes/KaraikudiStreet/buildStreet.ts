import * as THREE from 'three';
import { Batch } from '../shared/batch';
import { archX, palm, tree } from '../shared/props';
import { CURTAINS, curtainPanel, fanlight, shade } from '../shared/windows';
import { MANSION, STREET_HALF } from '../shared/layout';
import { rng } from '../shared/textures';

export interface HouseSpec {
  side: -1 | 1;
  z0: number;
  z1: number;
  wall: string;
  trim: string;
  shutter: string;
  floors: 1 | 2;
  verandah: boolean;
  seed: number;
  /** A tea stall set up on this house's thinnai. */
  shop?: 'tea';
}

const PALETTE: [string, string, string][] = [
  ['#3f7fb3', '#efe7d6', '#2f8a6a'], // Chettinad blue
  ['#d9a441', '#f3ead6', '#7a1f1f'], // turmeric yellow
  ['#c9776a', '#f1e6d4', '#2a5a7a'], // rose terracotta
  ['#6f9a6a', '#efe7d6', '#7a3a1a'], // sage green
  ['#e3cfa6', '#f8f1e2', '#6e1d1d'], // sandstone
  ['#b4572e', '#f0e2c8', '#2f6a5a'], // terracotta
  ['#7a8ec0', '#f3ecdc', '#8a2a24'], // lavender blue
  ['#d58f9a', '#f6ecdf', '#2f5a3a'], // pink
];

/** One street-facing house. X(d) maps "distance from the street centre" to world x. */
export function house(b: Batch, h: HouseSpec) {
  const X = (d: number) => h.side * d;
  const r = rng(h.seed);
  const wallD = h.verandah ? 8 : 4.9;
  const H = h.floors === 2 ? 8 + r() * 1.2 : 4.8 + r() * 0.6;
  const zc = (h.z0 + h.z1) / 2;
  const len = h.z1 - h.z0;
  const face = X(wallD) - h.side * 0.02; // just in front of the wall plane

  b.span('plaster', X(wallD), 0, h.z0, X(wallD + 14), H, h.z1, { color: h.wall, uv: 2.5 });
  b.span('stone', X(wallD - 0.1), 0, h.z0, X(wallD), 0.55, h.z1, { color: '#b8ad9c' });
  // Cornice bands and parapet with finials
  b.span('plaster', X(wallD - 0.18), H - 0.35, h.z0, X(wallD + 0.01), H - 0.1, h.z1, { color: h.trim });
  b.span('plaster', X(wallD - 0.08), H, h.z0, X(wallD + 0.3), H + 0.75, h.z1, { color: h.wall });
  b.span('plaster', X(wallD - 0.14), H + 0.75, h.z0, X(wallD + 0.3), H + 0.88, h.z1, { color: h.trim });
  for (let z = h.z0 + 0.6; z < h.z1 - 0.3; z += 1.6) {
    b.cyl('plaster', X(wallD - 0.06), H + 1.08, z, 0.07, 0.11, 0.4, { color: h.trim, seg: 8 });
    b.cyl('plaster', X(wallD - 0.06), H + 1.33, z, 0.0, 0.1, 0.2, { color: h.trim, seg: 8 });
  }
  // Central pediment
  for (let i = 0; i < 4; i++) {
    const w = 3.6 - i * 0.8;
    b.span('plaster', X(wallD - 0.1), H + 0.88 + i * 0.32, zc - w / 2, X(wallD + 0.2), H + 1.2 + i * 0.32, zc + w / 2, { color: i % 2 ? h.trim : h.wall });
  }

  // A depth offset out from the wall towards the street.
  const out = (d: number) => face - h.side * d;
  const look = rng(h.seed * 7 + 13); // own stream, so the layout below keeps its old randomness
  // A curtain that stands out against both the shutters and the wall.
  const hue = (c: string) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).h;
  const far = (a: string, c: string) => { const d = Math.abs(hue(a) - hue(c)); return Math.min(d, 1 - d) > 0.16; };
  const start = Math.floor(look() * CURTAINS.length);
  const curtain = CURTAINS.map((_, k) => CURTAINS[(start + k) % CURTAINS.length]).find((c) => far(c, h.shutter) && far(c, h.wall)) ?? CURTAINS[start];
  const painted = look() > 0.45;
  const doorColor = painted ? shade(h.shutter, 1.2) : ['#b07a4a', '#c08a56', '#a06a3e'][Math.floor(look() * 3)];
  const doorMat = painted ? 'plaster' : 'wood';

  // Front door: carved frame, two panelled leaves with brass studs and ring pulls.
  b.span('carved', out(0.08), 0.55, zc - 1.0, face, 3.3, zc - 0.78, { color: '#ffffff', uv: 1 });
  b.span('carved', out(0.08), 0.55, zc + 0.78, face, 3.3, zc + 1.0, { color: '#ffffff', uv: 1 });
  b.span('carved', out(0.08), 3.3, zc - 1.0, face, 3.58, zc + 1.0, { color: '#ffffff', uv: 1 });
  b.span('stone', out(0.12), 0.52, zc - 0.95, face, 0.6, zc + 0.95, { color: '#9e9384' }); // threshold
  for (const s of [-1, 1]) {
    const z0 = zc + s * 0.012, z1 = zc + s * 0.78;
    b.span(doorMat, out(0.005), 0.6, Math.min(z0, z1), out(0.04), 3.3, Math.max(z0, z1), { color: doorColor, uv: 1.2 });
    for (const [y0, y1] of [[0.75, 1.5], [1.65, 2.45], [2.6, 3.15]]) {
      const pz0 = zc + s * 0.11, pz1 = zc + s * 0.68;
      b.span(doorMat, out(0.04), y0, Math.min(pz0, pz1), out(0.06), y1, Math.max(pz0, pz1), { color: shade(doorColor, 0.82), uv: 1 });
      for (const y of [y0 - 0.075, y1 + 0.075]) for (const k of [0.2, 0.395, 0.59]) b.cyl('brass', out(0.05), y, zc + s * k, 0.018, 0.018, 0.02, { seg: 8 });
    }
    b.geom('brass', new THREE.TorusGeometry(0.06, 0.009, 6, 16).rotateY(Math.PI / 2), m4().makeTranslation(out(0.07), 1.75, zc + s * 0.12), '#ffffff');
  }
  b.span(doorMat, out(0.04), 0.6, zc - 0.025, out(0.065), 3.3, zc + 0.025, { color: shade(doorColor, 0.72) });
  // Steps up to the door where there is no thinnai in front of it.
  if (!h.verandah) {
    b.span('stone', out(0.62), 0, zc - 0.95, face, 0.2, zc + 0.95, { color: '#b5aa98' });
    b.span('stone', out(0.34), 0.2, zc - 0.95, face, 0.42, zc + 0.95, { color: '#c2b7a5' });
  }
  // Mango-leaf thoranam under the lintel on most houses.
  if (look() > 0.3) {
    b.span('dark', out(0.1), 3.27, zc - 0.85, out(0.11), 3.285, zc + 0.85, { color: '#c9a24a' });
    for (let k = 0; k < 11; k++) {
      const z = zc - 0.75 + k * 0.15;
      b.box('foliage', out(0.11), 3.17, z, 0.012, 0.19, 0.075, { color: k % 2 ? '#3f7a2a' : '#4e8a30', rot: [((k * 37) % 7 - 3) * 0.03, 0, 0] });
    }
  }

  // Ground-floor windows: painted shutters folded open, brass bars and a cotton curtain behind.
  const winZ: number[] = [];
  for (let z = h.z0 + 1.8; z < h.z1 - 1.2; z += 2.6) if (Math.abs(z - zc) > 1.9) winZ.push(z);
  const louvre = shade(h.shutter, 0.72), stile = shade(h.shutter, 1.15);
  for (const z of winZ) {
    b.span('plaster', out(0.08), 1.2, z - 0.62, face, 2.9, z + 0.62, { color: h.trim });
    curtainPanel(b, out(0.085), out(0.09), 1.35, 2.75, z - 0.48, z + 0.48, curtain);
    // Painted inner frame and a mid rail
    for (const s of [-1, 1]) b.span('plaster', out(0.09), 1.35, z + s * 0.48 - 0.03, out(0.11), 2.75, z + s * 0.48 + 0.03, { color: stile });
    b.span('plaster', out(0.09), 1.33, z - 0.48, out(0.11), 1.39, z + 0.48, { color: stile });
    b.span('plaster', out(0.09), 2.71, z - 0.48, out(0.11), 2.77, z + 0.48, { color: stile });
    for (const s of [-1, 1]) {
      const a = z + s * 0.51, c = z + s * 0.99;
      b.span('plaster', out(0.09), 1.35, Math.min(a, c), out(0.12), 2.75, Math.max(a, c), { color: h.shutter, uv: 1 });
      for (let k = 0; k < 6; k++) {
        const y = 1.48 + k * 0.205;
        b.span('plaster', out(0.12), y, Math.min(a, c) + 0.05, out(0.135), y + 0.05, Math.max(a, c) - 0.05, { color: louvre });
      }
      b.cyl('brass', out(0.13), 2.05, z + s * 0.93, 0.015, 0.015, 0.03, { seg: 8 });
    }
    for (let k = 0; k < 4; k++) b.cyl('brass', out(0.1), 2.05, z - 0.36 + k * 0.24, 0.012, 0.012, 1.3, { seg: 5 });
    b.span('brass', out(0.095), 2.02, z - 0.48, out(0.105), 2.05, z + 0.48);
  }

  // Upper-floor arched windows
  if (h.floors === 2) {
    b.span('plaster', X(wallD - 0.16), 4.2, h.z0, X(wallD + 0.01), 4.42, h.z1, { color: h.trim });
    for (let z = h.z0 + 1.4; z < h.z1 - 0.8; z += 2.1) {
      b.span('plaster', face - h.side * 0.07, 5.0, z - 0.55, face, 6.6, z + 0.55, { color: h.trim });
      archX(b, 'plaster', face - h.side * 0.035, 6.6, z, 0.55, 0.07, h.trim);
      // Curtain behind, a fanlight of coloured glass in the arch and painted half-shutters.
      curtainPanel(b, out(0.072), out(0.078), 5.12, 6.6, z - 0.42, z + 0.42, curtain);
      archX(b, 'plaster', out(0.078), 6.6, z, 0.42, 0.012, stile);
      fanlight(b, out(0.086), 6.6, z, 0.4, h.side, stile);
      b.span('plaster', out(0.08), 6.57, z - 0.42, out(0.1), 6.63, z + 0.42, { color: stile });
      b.span('plaster', out(0.08), 5.85, z - 0.012, out(0.1), 6.6, z + 0.012, { color: stile });
      b.span('plaster', out(0.08), 5.84, z - 0.42, out(0.1), 5.87, z + 0.42, { color: stile });
      // Shutters folded back against the wall, except where the family keeps them shut.
      const open = look() > 0.25;
      for (const s of [-1, 1]) {
        const a = z + s * (open ? 0.57 : 0.01), c = z + s * (open ? 0.97 : 0.41);
        b.span('plaster', out(open ? 0.01 : 0.085), 5.12, Math.min(a, c), out(open ? 0.035 : 0.105), 6.5, Math.max(a, c), { color: h.shutter, uv: 1 });
        for (let k = 0; k < 6; k++) {
          const y = 5.26 + k * 0.205;
          b.span('plaster', out(open ? 0.035 : 0.105), y, Math.min(a, c) + 0.05, out(open ? 0.048 : 0.118), y + 0.05, Math.max(a, c) - 0.05, { color: louvre });
        }
      }
      if (open) for (let k = 0; k < 3; k++) b.cyl('brass', out(0.09), 5.85, z - 0.25 + k * 0.25, 0.01, 0.01, 1.4, { seg: 5 });
    }
    if (r() > 0.4) {
      // Small balcony with balusters
      b.span('stone', face - h.side * 0.9, 4.42, zc - 1.6, face, 4.56, zc + 1.6, { color: '#d8cfbf' });
      for (let z = zc - 1.5; z <= zc + 1.5; z += 0.2) b.cyl('plaster', face - h.side * 0.82, 4.85, z, 0.035, 0.05, 0.58, { color: h.trim, seg: 6 });
      b.span('wood', face - h.side * 0.88, 5.14, zc - 1.6, face - h.side * 0.76, 5.22, zc + 1.6, { color: '#6b4a32' });
    }
  }

  // Raised thinnai verandah with pillars and a tiled lean-to roof
  if (h.verandah) {
    b.span('stone', X(4.6), 0, h.z0, X(wallD), 0.45, h.z1, { color: '#bdb2a0', uv: 1 });
    b.span('stone', X(4.55), 0.42, h.z0, X(4.75), 0.5, h.z1, { color: '#a89c88', uv: 1 });
    for (let z = h.z0 + 0.9; z < h.z1; z += Math.max(2.2, len / Math.round(len / 2.8))) {
      b.box('stone', X(4.95), 0.65, z, 0.42, 0.4, 0.42, { color: '#cfc5b4' });
      b.cyl('plaster', X(4.95), 2.25, z, 0.13, 0.15, 2.9, { color: h.trim, seg: 10 });
      b.box('wood', X(4.95), 3.8, z, 0.36, 0.22, 0.36, { color: '#5a3a22' });
    }
    const rise = 0.9, run = wallD - 4.3;
    const ang = Math.atan2(rise, run);
    const slope = Math.hypot(rise, run);
    b.box('roof', X(4.3 + run / 2), 4.2 + rise / 2, zc, slope + 0.2, 0.12, len, { rot: [0, 0, h.side * ang], color: '#ffffff', uv: 1.6 });
    b.box('wood', X(4.35), 4.05, zc, 0.12, 0.3, len, { color: '#4a2e1a' });
  }
  return { wallD };
}

/** The street's houses, generated deterministically so people and props can find them. */
export const STREET_HOUSES: HouseSpec[] = (() => {
  const houses: HouseSpec[] = [];
  const add = (side: -1 | 1, z0: number, z1: number, i: number) => {
    const [wall, trim, shutter] = PALETTE[(i * 3 + (side > 0 ? 1 : 0)) % PALETTE.length];
    const r = rng(i * 17 + (side > 0 ? 5 : 0));
    houses.push({ side, z0, z1, wall, trim, shutter, floors: r() > 0.35 ? 2 : 1, verandah: r() > 0.3, seed: i * 31 + side });
  };
  // Left side: a continuous row.
  [[-150, -132], [-132, -116], [-116, -100], [-100, -84], [-84, -66], [-66, -48], [-48, -30], [-30, -14], [-14, 2], [2, 18], [18, 34], [34, 50], [50, 66]].forEach(([z0, z1], i) => add(-1, z0, z1, i));
  // Right side: the hero mansion occupies z −16…16 (built in HouseEntrance), with lanes either side.
  [[-150, -132], [-132, -116], [-116, -100], [-100, -84], [-84, -66], [-66, -48], [-48, -34], [-34, -18], [18, 34], [34, 50], [50, 66]].forEach(([z0, z1], i) => add(1, z0, z1, i + 20));
  // The house just past the mansion keeps a tea stall on its thinnai.
  const stall = houses.find((h) => h.side > 0 && h.z0 === 18)!;
  Object.assign(stall, { verandah: true, shop: 'tea' as const, floors: 2 as const });
  return houses;
})();

/** Where the tea stall's counter, bench and vendor stand. */
export const TEA_STALL = { x: 6.55, z0: 21.4, z1: 24.9, benchX: 5.5, vendorX: 7.3 };

export function buildStreet() {
  const b = new Batch();

  // Ground: packed earth everywhere, with stone drain edges along the street.
  b.span('earth', -60, -0.2, -170, 70, 0, 80, { color: '#ffffff', uv: 5 });
  for (const s of [-1, 1]) b.span('stone', s * STREET_HALF, 0, -170, s * (STREET_HALF + 0.35), 0.06, 80, { color: '#b5ab9c', uv: 1 });

  for (const h of STREET_HOUSES) {
    house(b, h);
    if (h.shop === 'tea') teaStall(b);
    // A fresh rice-flour kolam at most doorsteps.
    const zc = (h.z0 + h.z1) / 2;
    if (Math.abs(zc) < 70 && (h.seed % 3 !== 0 || Math.abs(zc) < 30)) {
      b.geom('kolam', new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new THREE.Matrix4().makeTranslation(h.side * 3.0, 0.012, zc));
    }
  }
  streetLife(b);

  // Lanes beside the mansion: low compound walls so the gaps read as side alleys.
  for (const zs of [[-18, -16], [16, 18]]) b.span('plaster', 4.9, 0, zs[0], 5.2, 1.6, zs[1], { color: '#e8dcc4' });

  // Far end of the street: a temple gopuram rising above the rooftops.
  gopuram(b, 0, -185, 22, 38);
  b.span('plaster', -14, 0, -170, 14, 5, -168, { color: '#c98a4a' });
  // Near end: a compound wall under the shade of neem trees.
  b.span('plaster', -12, 0, 66, 12, 3.2, 67, { color: '#e3cfa6' });
  b.span('roof', -12, 3.2, 65.8, 12, 3.4, 67.2, { color: '#ffffff' });

  // Greenery: palms behind the houses and a few trees at the ends of the street.
  const pr = rng(91);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const z = -150 + i * 8 + pr() * 4;
    if (side > 0 && z > -20 && z < 20) continue;
    palm(b, side * (20 + pr() * 10), z, 11 + pr() * 5, 100 + i);
  }
  for (const [x, z] of [[24, -20.5], [29, 20.5], [44, -20], [46, 20]]) palm(b, x, z, 14, x * 7 + z);
  tree(b, -2.6, 58, 1.4, 301);
  tree(b, 2.8, 61, 1.2, 302);
  tree(b, -24, 26, 1.6, 303);

  // Invisible street boundaries (the hero mansion supplies its own).
  for (const s of [-1, 1]) {
    if (s < 0) b.collider(-STREET_HALF - 0.35, -60, -STREET_HALF - 1, 60);
    else {
      b.collider(STREET_HALF + 0.35, -60, STREET_HALF + 1, MANSION.z0 - 0.3);
      b.collider(STREET_HALF + 0.35, MANSION.z1 + 0.3, STREET_HALF + 1, 60);
    }
  }
  b.collider(-6, -48, 6, -47);
  b.collider(-6, 46, 6, 47);
  return b;
}

/** Tiered temple tower, painted cream and terracotta. */
function gopuram(b: Batch, x: number, z: number, width: number, height: number) {
  const tiers = 8;
  b.span('stone', x - width / 2, 0, z - 6, x + width / 2, 7, z + 6, { color: '#c9b69a', uv: 2 });
  b.span('dark', x - 2, 0, z + 5.9, x + 2, 5.5, z + 6.05, { color: '#2a1a10' });
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const w = width * (1 - t * 0.6);
    const d = 12 * (1 - t * 0.55);
    const y0 = 7 + (height - 7) * 0.82 * t;
    const th = ((height - 7) * 0.82) / tiers;
    b.box('plaster', x, y0 + th / 2, z, w, th * 0.78, d, { color: i % 2 ? '#d98c4a' : '#ead6b0', uv: 1 });
    b.box('plaster', x, y0 + th * 0.88, z, w + 0.5, th * 0.22, d + 0.5, { color: '#b4572e', uv: 1 });
    for (let k = 0; k < Math.max(3, 9 - i); k++) {
      const kx = x - w / 2 + (k + 0.5) * (w / Math.max(3, 9 - i));
      b.box('plaster', kx, y0 + th * 0.4, z + d / 2 + 0.15, 0.6, th * 0.6, 0.3, { color: ['#c8382a', '#2a6b6b', '#e0b040'][k % 3] });
    }
  }
  const topY = 7 + (height - 7) * 0.82;
  b.cyl('plaster', x, topY + 1.4, z, 1.6, 2.2, 2.8, { color: '#d98c4a', seg: 16 });
  for (let k = 0; k < 7; k++) {
    const kx = x - 5 + k * (10 / 6);
    b.cyl('brass', kx, topY + 3.3, z, 0.0, 0.35, 1.1, { seg: 8 });
    b.cyl('brass', kx, topY + 2.75, z, 0.3, 0.2, 0.3, { seg: 8 });
  }
  b.box('plaster', x, topY + 2.75, z, 11, 0.5, 2.2, { color: '#ead6b0' });
}

const m4 = () => new THREE.Matrix4();

/** A thin cylinder between two points. */
function rod(b: Batch, mat: 'metal' | 'wood' | 'dark', a: THREE.Vector3, c: THREE.Vector3, r: number, color: string, seg = 6) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(c), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()));
  b.geom(mat, g, m4().makeTranslation((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2), color);
}

/** A sagging overhead wire, as a chain of short rods. */
function wire(b: Batch, a: THREE.Vector3, c: THREE.Vector3, sag: number) {
  const n = 10;
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(c, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    rod(b, 'dark', prev, p, 0.008, '#1c1a18', 4);
    prev = p;
  }
}

/** Tea kadai on the thinnai: counter, brass boiler, glass jars, bananas and a sign. */
function teaStall(b: Batch) {
  const { x, z0, z1, benchX } = TEA_STALL;
  const y0 = 0.45; // verandah floor
  const zc = (z0 + z1) / 2;
  // Counter: teak front, a tin-topped worktop and glass jars of biscuits and murukku.
  b.span('wood', x - 0.35, y0, z0, x + 0.35, y0 + 0.95, z1, { color: '#6b4226', collide: true });
  b.span('carved', x - 0.36, y0 + 0.15, z0 + 0.1, x - 0.35, y0 + 0.8, z1 - 0.1, { color: '#ffffff', uv: 0.8 });
  b.span('metal', x - 0.4, y0 + 0.95, z0 - 0.05, x + 0.4, y0 + 0.98, z1 + 0.05, { color: '#b9bcb6' });
  const jarCols = ['#e0b040', '#c9772a', '#f1e2b8', '#8a4a22', '#e8c070'];
  for (let i = 0; i < 6; i++) {
    const z = z0 + 0.35 + i * 0.42;
    b.cyl('glass', x - 0.12, y0 + 1.13, z, 0.11, 0.11, 0.3, { color: '#eef4f0', seg: 14 });
    b.cyl('food', x - 0.12, y0 + 1.08, z, 0.095, 0.095, 0.18, { color: jarCols[i % jarCols.length], seg: 12 });
    b.cyl('metal', x - 0.12, y0 + 1.3, z, 0.07, 0.07, 0.04, { color: '#c03a2a', seg: 12 });
  }
  // The big brass tea boiler with its chimney and tap, and stacked tumblers.
  const bz = z1 - 0.45;
  b.cyl('metal', x + 0.1, y0 + 1.3, bz, 0.22, 0.25, 0.62, { color: '#d6aa52', seg: 22 });
  b.cyl('metal', x + 0.1, y0 + 1.64, bz, 0.13, 0.22, 0.08, { color: '#d6aa52', seg: 22 });
  b.cyl('metal', x + 0.1, y0 + 1.85, bz, 0.04, 0.05, 0.36, { color: '#3a3833', seg: 10 });
  b.box('metal', x - 0.16, y0 + 1.12, bz, 0.12, 0.03, 0.03, { color: '#d6aa52' });
  for (let i = 0; i < 8; i++) b.cyl('metal', x + 0.1 + (i % 2) * 0.09, y0 + 1.03 + Math.floor(i / 2) * 0.1, z0 + 0.25, 0.035, 0.03, 0.1, { color: '#cfd2cc', seg: 10 });
  // Hanging bananas and a string of shampoo sachets from the beam.
  for (const z of [z0 + 0.4, z0 + 1.3]) {
    b.cyl('dark', x - 0.3, 3.2, z, 0.006, 0.006, 0.9, { color: '#5a4a30', seg: 4 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      b.box('food', x - 0.3 + Math.cos(a) * 0.12, 2.55 + Math.floor(i / 5) * 0.12, z + Math.sin(a) * 0.12, 0.05, 0.2, 0.05, { color: i % 4 ? '#d8bf3a' : '#9ab03a', rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] });
    }
  }
  for (let i = 0; i < 9; i++) b.box('cloth', x - 0.34, 3.35 - i * 0.1, z1 - 1.6, 0.01, 0.09, 0.06, { color: ['#2a6ab0', '#c03a7a', '#e0b040'][i % 3] });
  // Bench for customers along the front of the thinnai.
  b.span('wood', benchX - 0.22, y0 + 0.42, z0 + 0.1, benchX + 0.22, y0 + 0.47, z1 - 0.3, { color: '#5a3520', collide: true });
  for (const z of [z0 + 0.3, z1 - 0.5]) for (const dx of [-0.17, 0.17]) b.box('wood', benchX + dx, y0 + 0.21, z, 0.05, 0.42, 0.05, { color: '#3a2214' });
  // Shelves of provisions on the house wall behind.
  for (let k = 0; k < 3; k++) {
    b.span('wood', 7.72, 1.5 + k * 0.5, z0, 7.98, 1.54 + k * 0.5, z1, { color: '#5a3520' });
    for (let i = 0; i < 12; i++) b.box('cloth', 7.85, 1.66 + k * 0.5, z0 + 0.2 + i * 0.28, 0.16, 0.22, 0.16, { color: ['#c03a2a', '#e0b040', '#2f6a5a', '#efe6d2', '#2a6ab0'][(i + k) % 5] });
  }
  // A cycle parked against the thinnai.
  bicycle(b, 4.1, zc + 2.6, 0.08, true);
}

/** Black roadster bicycle; leaning against something when `lean` is set. */
export function bicycle(b: Batch, x: number, z: number, yaw: number, lean = false) {
  const R = 0.34;
  // Leaning on a wall, or tipped slightly onto its side stand.
  const tilt = lean ? 0.18 : -0.1;
  const base = m4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, tilt, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const P = (px: number, py: number, pz: number) => new THREE.Vector3(px, py, pz).applyMatrix4(base);
  const wheelZ = [-0.55, 0.55];
  for (const wz of wheelZ) {
    const g = new THREE.TorusGeometry(R, 0.018, 6, 28).rotateY(Math.PI / 2);
    b.geom('dark', g, base.clone().multiply(m4().makeTranslation(0, R, wz)), '#151515');
    const rim = new THREE.TorusGeometry(R - 0.03, 0.006, 4, 28).rotateY(Math.PI / 2);
    b.geom('metal', rim, base.clone().multiply(m4().makeTranslation(0, R, wz)), '#c8c8c0');
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI;
      rod(b, 'metal', P(0, R + Math.sin(a) * (R - 0.03), wz + Math.cos(a) * (R - 0.03)), P(0, R - Math.sin(a) * (R - 0.03), wz - Math.cos(a) * (R - 0.03)), 0.002, '#c8c8c0', 3);
    }
  }
  const black = '#1e1d1b';
  const bb = P(0, 0.3, 0), seat = P(0, 0.85, -0.18), head = P(0, 0.88, 0.42);
  rod(b, 'metal', bb, seat, 0.017, black);
  rod(b, 'metal', bb, head, 0.017, black);
  rod(b, 'metal', seat, head, 0.016, black);
  rod(b, 'metal', bb, P(0, R, -0.55), 0.012, black);
  rod(b, 'metal', seat, P(0, R, -0.55), 0.012, black);
  rod(b, 'metal', head, P(0, R, 0.55), 0.014, black);
  rod(b, 'metal', head, P(0, 1.02, 0.38), 0.014, black);
  rod(b, 'metal', P(-0.26, 1.04, 0.32), P(0.26, 1.04, 0.32), 0.012, '#c8c8c0');
  rod(b, 'metal', seat, P(0, 0.92, -0.2), 0.012, black);
  b.geom('cloth', new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 0.35, 1.3), base.clone().multiply(m4().makeTranslation(0, 0.92, -0.2)), '#3a2414');
  // Rear carrier and chain guard
  b.geom('metal', new THREE.BoxGeometry(0.16, 0.012, 0.36), base.clone().multiply(m4().makeTranslation(0, 0.72, -0.45)), black);
  b.geom('metal', new THREE.BoxGeometry(0.02, 0.08, 0.6), base.clone().multiply(m4().makeTranslation(0.06, 0.32, -0.25)), black);
}

/** Electric poles and wires, kolams, water pots and parked cycles along the street. */
function streetLife(b: Batch) {
  // Concrete poles on the left, with a crossarm, insulators and a street lamp.
  const poles = [-62, -34, -10.5, 18, 46];
  const tops: THREE.Vector3[] = [];
  for (const z of poles) {
    const x = -3.75;
    b.box('stone', x, 4.1, z, 0.2, 8.2, 0.16, { color: '#a7a39a', collide: true });
    b.box('stone', x, 7.6, z, 1.6, 0.1, 0.1, { color: '#8a877f' });
    for (const dx of [-0.7, -0.25, 0.25, 0.7]) b.cyl('glass', x + dx, 7.72, z, 0.025, 0.04, 0.12, { color: '#e8efe8', seg: 8 });
    tops.push(new THREE.Vector3(x, 7.78, z));
    // Lamp arm reaching over the street with a tube-light fitting
    rod(b, 'metal', new THREE.Vector3(x, 6.4, z), new THREE.Vector3(x + 1.5, 6.9, z), 0.025, '#5a5a55');
    b.box('metal', x + 1.6, 6.86, z, 0.5, 0.06, 0.12, { color: '#d8d8d0' });
    b.box('glow', x + 1.6, 6.82, z, 0.44, 0.025, 0.05, { color: '#fff4dc' });
    // A painted ward-number band and a few posters
    b.box('stone', x, 1.9, z, 0.205, 0.18, 0.165, { color: '#e0b040' });
    b.box('cloth', x + 0.105, 2.6, z, 0.005, 0.5, 0.36, { color: ['#c03a2a', '#2f5a8a', '#2f6a3a'][Math.abs(z) % 3] });
  }
  for (let i = 0; i < tops.length - 1; i++)
    for (const dx of [-0.7, -0.25, 0.25, 0.7]) wire(b, tops[i].clone().add(new THREE.Vector3(dx, 0, 0)), tops[i + 1].clone().add(new THREE.Vector3(dx, 0, 0)), 0.55);
  // Service drops from the poles to the houses on both sides.
  for (const t of tops) {
    wire(b, t.clone().add(new THREE.Vector3(-0.7, 0, 0)), new THREE.Vector3(-8.2, 5.2, t.z + 3), 0.3);
    wire(b, t.clone().add(new THREE.Vector3(0.7, 0, 0)), new THREE.Vector3(Math.abs(t.z) < 18 ? 8.2 : 5.1, 5.2, t.z - 2), 0.6);
  }
  // Water pots (kudam) and potted tulsi by a few doorsteps, and a parked cycle.
  for (const [x, z] of [[-4.45, 9.3], [-4.45, -21.6], [4.45, 39.7], [4.4, -26.2]]) {
    b.cyl('metal', x, 0.16, z, 0.1, 0.12, 0.32, { color: x < 0 ? '#c27546' : '#d6aa52', seg: 16 });
    b.cyl('metal', x, 0.36, z, 0.06, 0.09, 0.08, { color: x < 0 ? '#c27546' : '#d6aa52', seg: 16 });
    b.cyl('plaster', x, 0.2, z + 0.45, 0.14, 0.11, 0.4, { color: '#b4572e', seg: 14 });
    for (let i = 0; i < 6; i++) b.geom('foliage', new THREE.IcosahedronGeometry(0.09, 0), m4().makeTranslation(x + Math.cos(i) * 0.06, 0.48 + (i % 3) * 0.08, z + 0.45 + Math.sin(i) * 0.06), '#3f6a2a');
  }
  bicycle(b, -3.6, -14.5, 0.0);
  b.box('metal', -3.52, 0.17, -14.62, 0.012, 0.34, 0.012, { color: '#1e1d1b', rot: [0, 0, 0.35] });
  b.collider(-3.75, -15.1, -3.45, -13.9);
}
