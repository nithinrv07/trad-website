/**
 * Procedural townsfolk: a jointed figure dressed in veshti, saree, shirts or children's
 * clothes. Each body segment is one merged, vertex-coloured mesh, so a person costs about a
 * dozen draw calls and needs no downloaded model.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Outfit = 'veshti' | 'folded' | 'saree' | 'shorts' | 'pavadai';

export interface Look {
  outfit: Outfit;
  skin: string;
  hair: string;
  /** Shirt, blouse or vest colour. */
  top: string;
  /** Veshti, saree or skirt colour. */
  bottom: string;
  border?: string;
  /** Bare-chested (elders in a veshti with a towel). */
  bare?: boolean;
  /** Thundu draped over the left shoulder. */
  towel?: string;
  scale?: number;
  child?: boolean;
  female?: boolean;
  bald?: boolean;
  mustache?: boolean;
  jasmine?: boolean;
  braid?: string;
  bindi?: boolean;
  vibhuti?: boolean;
  glasses?: boolean;
  halfSleeve?: boolean;
}

export interface Body {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  lArm: THREE.Group;
  lFore: THREE.Group;
  lHand: THREE.Group;
  rArm: THREE.Group;
  rFore: THREE.Group;
  rHand: THREE.Group;
  lLeg: THREE.Group;
  lShin: THREE.Group;
  rLeg: THREE.Group;
  rShin: THREE.Group;
  skirt: THREE.Group | null;
  hipY: number;
  /** Wearing a full-length veshti, saree or skirt (shorter strides). */
  long: boolean;
  thigh: number;
  shin: number;
  s: number;
}

const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
const brassMat = new THREE.MeshStandardMaterial({ color: '#d6aa52', metalness: 0.85, roughness: 0.3 });

type Piece = [THREE.BufferGeometry, THREE.Matrix4 | null, string];

function colored([g, m, c]: Piece) {
  const x = g.index ? g.toNonIndexed() : g.clone();
  g.dispose();
  if (m) x.applyMatrix4(m);
  for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal') x.deleteAttribute(k);
  const col = new THREE.Color(c);
  const n = x.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([col.r, col.g, col.b], i * 3);
  x.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return x;
}

function mesh(pieces: Piece[]) {
  const geo = mergeGeometries(pieces.map(colored), false)!;
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s),
  );
const V = (x: number, y: number) => new THREE.Vector2(x, y);
const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10);
const lathe = (pts: [number, number][], s: number, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => V(r * s, y * s)), seg);

function shade(hex: string, k: number) {
  return '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
}

/** Builds a person facing local +z with feet on y = 0. `seated` dresses the legs for sitting. */
export function buildBody(look: Look, seated = false): Body {
  const s = look.scale ?? (look.female ? 0.93 : 1);
  const hs = look.child ? 1.22 : 1; // children have larger heads for their height
  const thigh = 0.43 * s, shin = 0.41 * s;
  const hipY = thigh + shin + 0.06 * s;
  const skin = look.skin;
  const long = look.outfit === 'veshti' || look.outfit === 'saree' || look.outfit === 'pavadai';
  const legCloth = seated && long ? look.bottom : null;

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = hipY;
  root.add(hips);

  // ── Legs ──
  const leg = (side: 1 | -1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.088 * s, 0, 0);
    const thighCol = legCloth ?? (look.outfit === 'shorts' ? look.bottom : skin);
    const thighR = legCloth ? 0.085 * s : 0.066 * s;
    g.add(mesh([[capsule(thighR, thigh + thighR), M(0, -thigh / 2, 0), thighCol]]));
    const k = new THREE.Group();
    k.position.y = -thigh;
    g.add(k);
    const shinPieces: Piece[] = [
      [capsule(legCloth ? 0.07 * s : 0.05 * s, shin), M(0, -shin / 2, 0), legCloth ?? skin],
      [new THREE.BoxGeometry(0.085 * s, 0.05 * s, 0.22 * s), M(0, -shin - 0.02 * s, 0.05 * s), skin],
      [new THREE.BoxGeometry(0.1 * s, 0.018 * s, 0.25 * s), M(0, -shin - 0.05 * s, 0.05 * s), '#3a2416'],
      [new THREE.BoxGeometry(0.02 * s, 0.03 * s, 0.02 * s), M(0, -shin - 0.03 * s, 0.13 * s), '#3a2416'],
    ];
    k.add(mesh(shinPieces));
    hips.add(g);
    return [g, k] as const;
  };
  const [lLeg, lShin] = leg(1);
  const [rLeg, rShin] = leg(-1);

  // ── Skirt / veshti / shorts hanging from the waist ──
  let skirt: THREE.Group | null = null;
  const border = look.border ?? shade(look.bottom, 0.6);
  if (!seated || !long) {
    const hem = look.outfit === 'folded' ? -0.44 : look.outfit === 'shorts' ? -0.24 : -0.86 + 0.06;
    const flare = look.outfit === 'saree' || look.outfit === 'pavadai' ? 0.27 : look.outfit === 'shorts' ? 0.18 : 0.235;
    const prof: [number, number][] = [[0, 0.1], [0.17, 0.1], [0.182, 0.0], [0.2, hem * 0.3], [(0.2 + flare) / 2 + 0.01, hem * 0.7], [flare, hem]];
    const pieces: Piece[] = [
      [lathe([...prof].reverse(), s, 20), null, look.bottom],
      [new THREE.TorusGeometry(flare * s - 0.004, 0.012 * s, 4, 24).rotateX(Math.PI / 2), M(0, (hem + 0.02) * s, 0), border],
      [new THREE.TorusGeometry(0.176 * s, 0.014 * s, 4, 20).rotateX(Math.PI / 2), M(0, 0.07 * s, 0), shade(look.bottom, 0.85)],
    ];
    if (look.outfit === 'veshti' || look.outfit === 'folded') pieces.push([new THREE.BoxGeometry(0.05 * s, -hem * 0.92 * s, 0.012 * s), M(0.05 * s, (hem / 2 + 0.03) * s, 0.2 * s, 0.1, 0, 0), shade(look.bottom, 0.94)]);
    if (look.outfit === 'saree') {
      for (let i = 0; i < 5; i++) pieces.push([new THREE.BoxGeometry(0.03 * s, 0.7 * s, 0.01 * s), M((-0.06 + i * 0.03) * s, -0.45 * s, (0.205 + i * 0.004) * s, 0.08, 0, (i - 2) * 0.04), shade(look.bottom, 0.9 + (i % 2) * 0.12)]);
      pieces.push([new THREE.BoxGeometry(0.16 * s, 0.05 * s, 0.01 * s), M(0, -0.8 * s, 0.252 * s, 0.08, 0, 0), border]);
    }
    if (look.outfit === 'pavadai') pieces.push([new THREE.TorusGeometry((flare - 0.03) * s, 0.02 * s, 4, 24).rotateX(Math.PI / 2), M(0, (hem + 0.12) * s, 0), border]);
    skirt = new THREE.Group();
    skirt.add(mesh(pieces));
    hips.add(skirt);
  } else {
    // Seated in a veshti or saree: cloth over the lap and down between the shins.
    const lap: Piece[] = [
      [new THREE.BoxGeometry(0.2 * s, 0.1 * s, thigh * 0.85), M(0, 0.0, thigh * 0.42), look.bottom],
      [new THREE.BoxGeometry(0.28 * s, shin * 0.9, 0.016 * s), M(0, -0.06 * s - shin * 0.45, thigh + 0.035 * s), look.bottom],
      [new THREE.BoxGeometry(0.28 * s, 0.03 * s, 0.018 * s), M(0, -0.06 * s - shin * 0.9, thigh + 0.037 * s), border],
      [new THREE.TorusGeometry(0.18 * s, 0.03 * s, 4, 16).rotateX(Math.PI / 2).scale(1, 1, 0.75), M(0, 0.06 * s, 0), look.bottom],
    ];
    hips.add(mesh(lap));
  }

  // ── Torso ──
  const torso = new THREE.Group();
  hips.add(torso);
  const torsoProf: [number, number][] = look.female
    ? [[0, -0.02], [0.15, 0.0], [0.135, 0.1], [0.128, 0.2], [0.152, 0.31], [0.148, 0.4], [0.12, 0.47], [0.05, 0.51], [0, 0.52]]
    : [[0, -0.02], [0.155, 0.0], [0.16, 0.1], [0.165, 0.25], [0.18, 0.38], [0.172, 0.46], [0.115, 0.52], [0.05, 0.55], [0, 0.56]];
  const torsoCol = look.bare ? skin : look.top;
  const tp: Piece[] = [[lathe(torsoProf, s, 18), M(0, 0, 0, 0, 0, 0, [1, 1, 0.66]), torsoCol]];
  if (!look.bare && !look.female) {
    tp.push([new THREE.BoxGeometry(0.025 * s, 0.42 * s, 0.01 * s), M(0, 0.28 * s, 0.112 * s), shade(look.top, 0.9)]);
    for (let i = 0; i < 4; i++) tp.push([new THREE.SphereGeometry(0.007 * s, 6, 4), M(0, (0.18 + i * 0.09) * s, 0.12 * s), '#f4f0e6']);
    tp.push([new THREE.TorusGeometry(0.06 * s, 0.016 * s, 4, 14).rotateX(Math.PI / 2 - 0.3), M(0, 0.535 * s, 0.01 * s), look.top]);
    tp.push([new THREE.BoxGeometry(0.07 * s, 0.06 * s, 0.006 * s), M(-0.06 * s, 0.38 * s, 0.118 * s), shade(look.top, 0.92)]);
  }
  if (look.female && look.outfit === 'saree') {
    // Pallu across the front from the right hip to the left shoulder, and down the back.
    tp.push([new THREE.BoxGeometry(0.2 * s, 0.62 * s, 0.02 * s), M(0.02 * s, 0.26 * s, 0.1 * s, 0.05, 0, -0.42), look.bottom]);
    tp.push([new THREE.BoxGeometry(0.2 * s, 0.025 * s, 0.022 * s), M(0.14 * s, 0.5 * s, 0.085 * s, 0.05, 0, -0.42), border]);
    tp.push([new THREE.BoxGeometry(0.24 * s, 0.7 * s, 0.02 * s), M(0.07 * s, 0.17 * s, -0.11 * s, -0.08, 0, 0.12), look.bottom]);
    tp.push([new THREE.BoxGeometry(0.24 * s, 0.04 * s, 0.022 * s), M(0.03 * s, -0.17 * s, -0.135 * s, -0.08, 0, 0.12), border]);
    tp.push([new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.06 * s, 16).scale(1, 1, 0.66), M(0, 0.08 * s, 0), skin]);
  }
  if (look.bare) {
    // The sacred thread, and the chest line.
    tp.push([new THREE.TorusGeometry(0.2 * s, 0.004 * s, 3, 24).scale(0.85, 1.3, 0.62), M(0, 0.32 * s, 0, 0, 0, 0.6), '#f4f0e6']);
  }
  if (look.towel) {
    tp.push([new THREE.BoxGeometry(0.13 * s, 0.03 * s, 0.3 * s), M(0.1 * s, 0.53 * s, 0.0, 0, 0, -0.25), look.towel]);
    tp.push([new THREE.BoxGeometry(0.1 * s, 0.3 * s, 0.016 * s), M(0.11 * s, 0.38 * s, 0.112 * s, 0.1, 0, 0.05), look.towel]);
    tp.push([new THREE.BoxGeometry(0.1 * s, 0.38 * s, 0.016 * s), M(0.11 * s, 0.34 * s, -0.112 * s, -0.08, 0, 0.05), look.towel]);
    tp.push([new THREE.BoxGeometry(0.102 * s, 0.022 * s, 0.018 * s), M(0.11 * s, 0.24 * s, 0.122 * s, 0.1, 0, 0.05), shade(look.towel, 0.7)]);
  }
  tp.push([new THREE.CylinderGeometry(0.045 * s, 0.05 * s, 0.1 * s, 10), M(0, 0.58 * s, 0), skin]);
  torso.add(mesh(tp));
  if (look.braid) {
    const bp: Piece[] = [];
    for (let i = 0; i < 9; i++) bp.push([new THREE.SphereGeometry(0.03 * s * (1 - i * 0.05), 8, 6), M(0, (0.55 - i * 0.055) * s, -0.11 * s - (i < 2 ? 0.02 * s : 0), 0, 0, 0, [1, 1.3, 0.8]), look.hair]);
    bp.push([new THREE.SphereGeometry(0.025 * s, 8, 6).scale(1.4, 0.8, 1), M(0, 0.08 * s, -0.11 * s), look.braid]);
    torso.add(mesh(bp));
  }

  // ── Head ──
  const head = new THREE.Group();
  head.position.y = 0.6 * s;
  torso.add(head);
  const h = (v: number) => v * s * hs;
  const hp: Piece[] = [
    [new THREE.SphereGeometry(h(0.1), 20, 14), M(0, h(0.1), 0, 0, 0, 0, [0.88, 1.06, 0.98]), skin],
    [new THREE.SphereGeometry(h(0.06), 12, 8), M(0, h(0.04), h(0.035), 0, 0, 0, [1.1, 0.9, 1]), skin],
    [new THREE.BoxGeometry(h(0.022), h(0.045), h(0.03)), M(0, h(0.09), h(0.097), -0.2, 0, 0), shade(skin, 0.92)],
    [new THREE.BoxGeometry(h(0.034), h(0.006), h(0.01)), M(0, h(0.045), h(0.092)), '#5a2a24'],
  ];
  for (const sx of [-1, 1]) {
    hp.push([new THREE.SphereGeometry(h(0.014), 8, 6), M(sx * h(0.034), h(0.118), h(0.084), 0, 0, 0, [1.2, 0.8, 0.6]), '#f4efe6']);
    hp.push([new THREE.SphereGeometry(h(0.009), 8, 6), M(sx * h(0.034), h(0.118), h(0.091)), '#1c120c']);
    hp.push([new THREE.BoxGeometry(h(0.034), h(0.007), h(0.01)), M(sx * h(0.035), h(0.142), h(0.088), 0, 0, sx * -0.12), look.hair === '#e8e4dc' ? '#d8d4cc' : '#1a1410']);
    hp.push([new THREE.SphereGeometry(h(0.026), 8, 6), M(sx * h(0.088), h(0.1), 0, 0, 0, 0, [0.4, 0.7, 0.55]), skin]);
  }
  if (look.bald) {
    hp.push([new THREE.TorusGeometry(h(0.078), h(0.025), 6, 18).rotateX(Math.PI / 2 - 0.35), M(0, h(0.105), h(-0.02), 0, 0, 0, [1, 1, 1.2]), look.hair]);
  } else {
    hp.push([new THREE.SphereGeometry(h(0.104), 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), M(0, h(0.108), h(-0.006), -0.42, 0, 0, [0.9, 1.06, 1.0]), look.hair]);
    if (look.female) {
      hp.push([new THREE.SphereGeometry(h(0.104), 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M(0, h(0.108), h(-0.01), -0.9, 0, 0, [0.92, 1.06, 1.0]), look.hair]);
      if (!look.braid) hp.push([new THREE.SphereGeometry(h(0.056), 12, 8), M(0, h(0.06), h(-0.1), 0, 0, 0, [1, 0.9, 0.8]), look.hair]);
    }
  }
  if (look.jasmine) {
    const r = look.braid ? 0.06 : 0.055;
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * 0.15 + (i / 13) * Math.PI * 0.7;
      hp.push([new THREE.SphereGeometry(h(0.012), 5, 4), M(Math.cos(a) * h(r), h(0.09) + Math.sin(a) * h(r) * 0.6, h(-0.13)), '#fbf8ee']);
    }
  }
  if (look.mustache) hp.push([new THREE.BoxGeometry(h(0.062), h(0.014), h(0.016)), M(0, h(0.062), h(0.094), 0.1, 0, 0), look.hair]);
  if (look.bindi) hp.push([new THREE.SphereGeometry(h(0.008), 6, 4), M(0, h(0.142), h(0.096)), '#b01c2a']);
  if (look.female) for (const sx of [-1, 1]) hp.push([new THREE.SphereGeometry(h(0.009), 6, 4), M(sx * h(0.09), h(0.07), h(0.01)), '#e0b040']);
  if (look.vibhuti) for (let i = 0; i < 3; i++) hp.push([new THREE.BoxGeometry(h(0.08), h(0.006), h(0.006)), M(0, h(0.16) + i * h(0.012), h(0.09), -0.3, 0, 0), '#f4f0e6']);
  if (look.vibhuti) hp.push([new THREE.SphereGeometry(h(0.008), 6, 4), M(0, h(0.142), h(0.097)), '#c0302a']);
  if (look.glasses) {
    for (const sx of [-1, 1]) hp.push([new THREE.TorusGeometry(h(0.02), h(0.003), 4, 14), M(sx * h(0.035), h(0.118), h(0.1)), '#2a2420']);
    hp.push([new THREE.BoxGeometry(h(0.03), h(0.004), h(0.004)), M(0, h(0.12), h(0.102)), '#2a2420']);
  }
  head.add(mesh(hp));

  // ── Arms ──
  const arm = (side: 1 | -1) => {
    const g = new THREE.Group();
    g.position.set(side * (look.female ? 0.165 : 0.185) * s, 0.47 * s, 0);
    g.rotation.z = side * 0.07;
    const upper = 0.28 * s, fore = 0.25 * s;
    const pieces: Piece[] = [[capsule(0.044 * s, upper), M(0, -upper / 2 + 0.02 * s, 0), skin]];
    if (!look.bare) {
      const len = (look.female ? 0.11 : look.halfSleeve === false ? 0.3 : 0.17) * s;
      pieces.push([new THREE.CylinderGeometry(0.052 * s, 0.056 * s, len, 10), M(0, -len / 2 + 0.03 * s, 0), look.top]);
      pieces.push([new THREE.SphereGeometry(0.056 * s, 10, 8), M(0, 0.02 * s, 0), look.top]);
    }
    g.add(mesh(pieces));
    const f = new THREE.Group();
    f.position.y = -upper;
    g.add(f);
    const fp: Piece[] = [[capsule(0.038 * s, fore), M(0, -fore / 2, 0), look.halfSleeve === false && !look.bare && !look.female ? look.top : skin]];
    if (look.female) fp.push([new THREE.TorusGeometry(0.036 * s, 0.006 * s, 4, 12).rotateX(Math.PI / 2), M(0, -fore + 0.03 * s, 0), side > 0 ? '#c03a2a' : '#e0b040']);
    f.add(mesh(fp));
    const hand = new THREE.Group();
    hand.position.y = -fore - 0.035 * s;
    f.add(hand);
    hand.add(mesh([[new THREE.SphereGeometry(0.045 * s, 10, 8), M(0, 0, 0, 0, 0, 0, [0.7, 1.1, 0.95]), skin]]));
    torso.add(g);
    return [g, f, hand] as const;
  };
  const [lArm, lFore, lHand] = arm(1);
  const [rArm, rFore, rHand] = arm(-1);

  return { root, hips, torso, head, lArm, lFore, lHand, rArm, rFore, rHand, lLeg, lShin, rLeg, rShin, skirt, hipY, long, thigh, shin, s };
}

// ── Things people carry ──────────────────────────────────────────────────────

export function tumbler(hand: THREE.Group, s: number) {
  const g = new THREE.LatheGeometry([V(0, 0), V(0.028, 0), V(0.032, 0.1), V(0.029, 0.1), V(0.025, 0.006), V(0, 0.006)].map((p) => p.multiplyScalar(s)), 14);
  const m = new THREE.Mesh(g, brassMat);
  m.position.set(0, -0.06 * s, 0.03 * s);
  hand.add(m);
  return m;
}

/** Yellow cotton manjapai shopping bag. */
export function clothBag(hand: THREE.Group, s: number) {
  const m = mesh([
    [new THREE.BoxGeometry(0.26 * s, 0.3 * s, 0.06 * s), M(0, -0.22 * s, 0), '#e8c23a'],
    [new THREE.TorusGeometry(0.05 * s, 0.008 * s, 4, 12, Math.PI), M(0, -0.07 * s, 0, 0, Math.PI / 2, 0), '#e8c23a'],
    [new THREE.BoxGeometry(0.14 * s, 0.05 * s, 0.062 * s), M(0, -0.2 * s, 0.001), '#2f6a3a'],
  ]);
  hand.add(m);
}

export function walkingStick(hand: THREE.Group, s: number) {
  const m = mesh([[new THREE.CylinderGeometry(0.012 * s, 0.014 * s, 0.95 * s, 6), M(0, -0.42 * s, 0.03 * s), '#5a3a22'], [new THREE.TorusGeometry(0.04 * s, 0.012 * s, 4, 10, Math.PI), M(0, 0.04 * s, -0.01 * s, 0, Math.PI / 2, 0), '#5a3a22']]);
  hand.add(m);
}

/** Black umbrella held up against the sun; mounted on the torso so it stays upright. */
export function umbrella(torso: THREE.Group, s: number) {
  const x = -0.1 * s, z = 0.26 * s;
  const m = mesh([
    [new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.82 * s, 6), M(x, 0.62 * s, z), '#2a2420'],
    [new THREE.TorusGeometry(0.035 * s, 0.01 * s, 4, 10, Math.PI), M(x, 0.2 * s, z + 0.035 * s, 0, Math.PI / 2, Math.PI), '#3a2414'],
    [new THREE.ConeGeometry(0.52 * s, 0.22 * s, 12, 1, true), M(x, 1.0 * s, z * 0.5), '#1a1a1c'],
    [new THREE.ConeGeometry(0.52 * s, 0.22 * s, 12, 1, true).rotateX(Math.PI), M(x, 1.0 * s, z * 0.5), '#1a1a1c'],
  ]);
  torso.add(m);
}

/** Cane basket of vegetables balanced on the head on a cloth ring. */
export function headBasket(head: THREE.Group, s: number) {
  const pieces: Piece[] = [
    [new THREE.TorusGeometry(0.06 * s, 0.02 * s, 6, 12).rotateX(Math.PI / 2), M(0, 0.21 * s, 0), '#efe6d2'],
    [new THREE.LatheGeometry([V(0, 0), V(0.12, 0), V(0.2, 0.1), V(0.21, 0.11), V(0, 0.02)].map((p) => p.multiplyScalar(s)), 16), M(0, 0.22 * s, 0), '#b8904a'],
  ];
  const cols = ['#5a8a2a', '#c03a2a', '#7a2a6a', '#e0a030', '#3f7a2a'];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, d = (i % 3) * 0.05;
    pieces.push([new THREE.SphereGeometry((0.035 + (i % 2) * 0.012) * s, 8, 6), M(Math.cos(a) * d * s, (0.31 + (i % 4) * 0.012) * s, Math.sin(a) * d * s, 0, 0, 0, i % 3 === 0 ? [1, 0.7, 2.2] : 1), cols[i % cols.length]]);
  }
  head.add(mesh(pieces));
}

export function newspaper(torso: THREE.Group, s: number) {
  const m = mesh([
    [new THREE.BoxGeometry(0.42 * s, 0.32 * s, 0.004 * s), M(-0.0, 0.3 * s, 0.38 * s, -0.25, 0, 0), '#e8e4d8'],
    [new THREE.BoxGeometry(0.36 * s, 0.03 * s, 0.006 * s), M(0, 0.41 * s, 0.37 * s, -0.25, 0, 0), '#4a4640'],
    [new THREE.BoxGeometry(0.16 * s, 0.1 * s, 0.006 * s), M(-0.1 * s, 0.31 * s, 0.38 * s, -0.25, 0, 0), '#8a8680'],
  ]);
  torso.add(m);
}

/** Soft round contact shadow (the scene's shadow map is static, so people use these). */
let blobTex: THREE.CanvasTexture | null = null;
export function blobShadow(radius: number) {
  if (!blobTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
  );
  m.position.y = 0.015;
  m.renderOrder = 2;
  return m;
}
