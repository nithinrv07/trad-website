import { Batch } from '../shared/batch';
import { archX, palm, tree } from '../shared/props';
import { MANSION, STREET_HALF } from '../shared/layout';
import { rng } from '../shared/textures';

interface HouseSpec {
  side: -1 | 1;
  z0: number;
  z1: number;
  wall: string;
  trim: string;
  shutter: string;
  floors: 1 | 2;
  verandah: boolean;
  seed: number;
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

  // Door with carved frame
  b.span('carved', face - h.side * 0.05, 0.55, zc - 1.0, face, 3.3, zc - 0.78, { color: '#ffffff', uv: 1 });
  b.span('carved', face - h.side * 0.05, 0.55, zc + 0.78, face, 3.3, zc + 1.0, { color: '#ffffff', uv: 1 });
  b.span('carved', face - h.side * 0.05, 3.3, zc - 1.0, face, 3.55, zc + 1.0, { color: '#ffffff', uv: 1 });
  b.span('wood', face + h.side * 0.04, 0.55, zc - 0.78, face + h.side * 0.06, 3.3, zc + 0.78, { color: '#8a5a3a', uv: 1.2 });

  // Ground-floor windows
  const winZ: number[] = [];
  for (let z = h.z0 + 1.8; z < h.z1 - 1.2; z += 2.6) if (Math.abs(z - zc) > 1.9) winZ.push(z);
  for (const z of winZ) {
    b.span('plaster', face - h.side * 0.08, 1.2, z - 0.62, face, 2.9, z + 0.62, { color: h.trim });
    b.span('dark', face - h.side * 0.09, 1.35, z - 0.48, face - h.side * 0.07, 2.75, z + 0.48, { color: '#1a120c' });
    for (const s of [-1, 1]) {
      b.span('wood', face - h.side * 0.12, 1.35, z + s * 0.48, face - h.side * 0.09, 2.75, z + s * 0.98, { color: h.shutter, uv: 1 });
      for (let k = 0; k < 5; k++) b.span('dark', face - h.side * 0.13, 1.5 + k * 0.25, z + s * 0.5, face - h.side * 0.12, 1.53 + k * 0.25, z + s * 0.96, { color: '#2a1a10' });
    }
    for (let k = 0; k < 4; k++) b.cyl('brass', face - h.side * 0.1, 2.05, z - 0.36 + k * 0.24, 0.012, 0.012, 1.3, { seg: 5 });
  }

  // Upper-floor arched windows
  if (h.floors === 2) {
    b.span('plaster', X(wallD - 0.16), 4.2, h.z0, X(wallD + 0.01), 4.42, h.z1, { color: h.trim });
    for (let z = h.z0 + 1.4; z < h.z1 - 0.8; z += 2.1) {
      b.span('plaster', face - h.side * 0.07, 5.0, z - 0.55, face, 6.6, z + 0.55, { color: h.trim });
      archX(b, 'plaster', face - h.side * 0.035, 6.6, z, 0.55, 0.07, h.trim);
      b.span('dark', face - h.side * 0.085, 5.12, z - 0.42, face - h.side * 0.07, 6.6, z + 0.42, { color: '#1a120c' });
      archX(b, 'dark', face - h.side * 0.078, 6.6, z, 0.42, 0.02, '#1a120c');
      for (const s of [-1, 1]) b.span('wood', face - h.side * 0.1, 5.12, z + s * 0.21 - 0.2, face - h.side * 0.085, 6.5, z + s * 0.21 + 0.2, { color: h.shutter, uv: 1 });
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

export function buildStreet() {
  const b = new Batch();

  // Ground: packed earth everywhere, with stone drain edges along the street.
  b.span('earth', -60, -0.2, -170, 70, 0, 80, { color: '#ffffff', uv: 5 });
  for (const s of [-1, 1]) b.span('stone', s * STREET_HALF, 0, -170, s * (STREET_HALF + 0.35), 0.06, 80, { color: '#b5ab9c', uv: 1 });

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
  for (const h of houses) house(b, h);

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
  for (const [x, z] of [[24, -10], [27, 8], [44, -20], [46, 20]]) palm(b, x, z, 14, x * 7 + z);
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
