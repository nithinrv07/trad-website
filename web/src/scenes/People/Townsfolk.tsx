/**
 * Life on Karaikudi street: neighbours walking to the market, elders chatting on the thinnai,
 * customers at the tea stall, a vendor pulling tea, women talking at a doorstep and a girl
 * playing paandi (hopscotch). Walkers stop for the visitor and for each other, and people
 * turn their heads to look at the visitor when they come close.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { player } from '../../systems/PlayerMovement/player';
import { removeColliders, setColliders, type AABB } from '../../systems/CollisionDetection/collision';
import { FLOOR } from '../shared/layout';
import { STREET_HOUSES, TEA_STALL } from '../KaraikudiStreet/buildStreet';
import { blobShadow, buildBody, clothBag, headBasket, newspaper, tumbler, umbrella, walkingStick, type Body, type Look } from './body';

// ── Wardrobe ────────────────────────────────────────────────────────────────
const SKIN = ['#8d5a3b', '#7a4a30', '#a06a48', '#6b4028', '#946345', '#82533a'];
const HAIR = '#16110d';
const GREY = '#e8e4dc';
const VESHTI = '#f3efe3';

const LOOKS: Record<string, Look> = {
  shopper: { outfit: 'veshti', skin: SKIN[0], hair: HAIR, top: '#8fb3d6', bottom: VESHTI, border: '#c9a24a', towel: '#f1e9d2', mustache: true },
  amma: { outfit: 'saree', female: true, skin: SKIN[2], hair: HAIR, top: '#2f6a3a', bottom: '#8a1c2a', border: '#e0b040', jasmine: true, bindi: true },
  thatha: { outfit: 'veshti', skin: SKIN[3], hair: GREY, top: '', bottom: VESHTI, border: '#7a1f1f', bare: true, towel: '#f4ecd8', bald: true, mustache: true, vibhuti: true, scale: 0.96 },
  girl: { outfit: 'pavadai', female: true, child: true, skin: SKIN[4], hair: HAIR, top: '#e0b040', bottom: '#7a1f6a', border: '#e0b040', braid: '#c03a2a', jasmine: true, bindi: true, scale: 0.68 },
  worker: { outfit: 'folded', skin: SKIN[1], hair: HAIR, top: '#f4f2ea', bottom: '#2f4a7a', border: '#1a2a4a', mustache: true, towel: '#c03a2a' },
  vendorAmma: { outfit: 'saree', female: true, skin: SKIN[1], hair: HAIR, top: '#7a1f1f', bottom: '#2f7a5a', border: '#e07a1a', jasmine: true, bindi: true },
  clerk: { outfit: 'veshti', skin: SKIN[5], hair: GREY, top: '#f4f2ea', bottom: VESHTI, border: '#2f6a3a', mustache: true, glasses: true, halfSleeve: false },
  boy: { outfit: 'shorts', child: true, skin: SKIN[2], hair: HAIR, top: '#f4f2ea', bottom: '#2f4a7a', scale: 0.72 },
  elder2: { outfit: 'veshti', skin: SKIN[0], hair: GREY, top: '#f4f2ea', bottom: VESHTI, border: '#c9a24a', mustache: true, vibhuti: true, towel: '#efe6d2', scale: 0.97 },
  elder3: { outfit: 'veshti', skin: SKIN[3], hair: GREY, top: '', bottom: '#efe9d8', border: '#7a1f1f', bare: true, towel: '#f4ecd8', bald: true, glasses: true },
  paati: { outfit: 'saree', female: true, skin: SKIN[3], hair: GREY, top: '#5a2a4a', bottom: '#b4572e', border: '#2f2a6a', bindi: true, scale: 0.9 },
  teaVendor: { outfit: 'folded', skin: SKIN[1], hair: HAIR, top: '#efe9dc', bottom: '#e9e4d6', border: '#7a1f1f', mustache: true, towel: '#2f5a8a' },
  customer: { outfit: 'veshti', skin: SKIN[5], hair: HAIR, top: '#d9c08a', bottom: VESHTI, border: '#c9a24a', mustache: true },
  customer2: { outfit: 'folded', skin: SKIN[0], hair: HAIR, top: '#6a8aa8', bottom: '#4a3a2a', border: '#2a1a10' },
  reader: { outfit: 'veshti', skin: SKIN[4], hair: GREY, top: '#f4f2ea', bottom: VESHTI, border: '#2f4a7a', glasses: true, mustache: true, halfSleeve: false },
  neighbour: { outfit: 'saree', female: true, skin: SKIN[5], hair: HAIR, top: '#c9a24a', bottom: '#2f4a8a', border: '#c03a2a', jasmine: true, bindi: true },
  neighbour2: { outfit: 'saree', female: true, skin: SKIN[0], hair: HAIR, top: '#2f6a3a', bottom: '#e07a2a', border: '#7a1f1f', braid: '#e0b040', bindi: true },
  flowerSeller: { outfit: 'saree', female: true, skin: SKIN[1], hair: GREY, top: '#7a1f1f', bottom: '#6a3a8a', border: '#e0b040', jasmine: true, bindi: true, scale: 0.92 },
};

// ── Movement helpers ────────────────────────────────────────────────────────

/** A closed walking loop: up one side of the street and back down the other lane. */
class Loop {
  readonly pts: [number, number][];
  readonly cum: number[] = [0];
  readonly len: number;
  constructor(pts: [number, number][]) {
    this.pts = pts;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
      this.cum.push(this.cum[i] + Math.hypot(bx - ax, bz - az));
    }
    this.len = this.cum[pts.length];
  }
  at(d: number): { x: number; z: number; yaw: number } {
    d = ((d % this.len) + this.len) % this.len;
    let i = 0;
    while (this.cum[i + 1] < d) i++;
    const [ax, az] = this.pts[i], [bx, bz] = this.pts[(i + 1) % this.pts.length];
    const t = (d - this.cum[i]) / (this.cum[i + 1] - this.cum[i]);
    return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) };
  }
}

const rect = (xa: number, xb: number, zn: number, zs: number) =>
  new Loop([[xa, zs], [xa, zn], [(xa + xb) / 2, zn - 0.6], [xb, zn], [xb, zs], [(xa + xb) / 2, zs + 0.6]]);

function angleTo(from: number, to: number) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

type Mode = 'walk' | 'sit' | 'stand' | 'pour' | 'hop';
interface Person {
  body: Body;
  mode: Mode;
  /** Seated / standing idle style. */
  idle?: 'talk' | 'drink' | 'read' | 'lap' | 'watch';
  x: number;
  z: number;
  y: number;
  yaw: number;
  baseYaw: number;
  // walking
  loop?: Loop;
  d?: number;
  speed?: number;
  v: number;
  phase: number;
  seed: number;
  headYaw: number;
  stream?: THREE.Mesh;
  cup?: THREE.Object3D;
  hop?: { z0: number; z1: number; dir: 1 | -1 };
  hold?: 'basket' | 'umbrella' | 'stick';
}

function poseSeated(b: Body, seatTop: number, groundY: number) {
  b.hips.position.y = seatTop - groundY + 0.07 * b.s;
  for (const [leg, shin] of [[b.lLeg, b.lShin], [b.rLeg, b.rShin]] as const) {
    leg.rotation.x = -Math.PI / 2 + 0.06;
    shin.rotation.x = Math.PI / 2 - 0.12;
  }
  b.lLeg.rotation.y = 0.08;
  b.rLeg.rotation.y = -0.08;
  for (const [a, f, side] of [[b.lArm, b.lFore, 1], [b.rArm, b.rFore, -1]] as const) {
    a.rotation.set(-0.35, 0, side * 0.12);
    f.rotation.set(-0.95, 0, -side * 0.25);
  }
}

function make(look: Look, mode: Mode, x: number, z: number, yaw: number, y = 0, extra: Partial<Person> = {}): Person {
  const body = buildBody(look, mode === 'sit');
  body.root.position.set(x, y, z);
  body.root.rotation.y = yaw;
  body.root.add(blobShadow(mode === 'sit' ? 0.42 : 0.34));
  return { body, mode, x, z, y, yaw, baseYaw: yaw, v: 0, phase: Math.random() * 6, seed: Math.random() * 100, headYaw: 0, ...extra };
}

/** The cast. Fewer walkers on the low quality tier. */
function cast(low: boolean): Person[] {
  const people: Person[] = [];
  const loopA = rect(-2.85, -1.95, -74, 54);
  const loopB = rect(2.9, 1.95, -74, 54);
  const walkers: [Loop, string, number, (p: Person) => void][] = [
    [loopA, 'shopper', 0, (p) => clothBag(p.body.rHand, p.body.s)],
    [loopA, 'amma', 0.24, () => {}],
    [loopA, 'girl', 0.24 - 0.012, () => {}],
    [loopA, 'thatha', 0.52, (p) => { walkingStick(p.body.rHand, p.body.s); p.hold = 'stick'; }],
    [loopA, 'boy', 0.77, () => {}],
    [loopB, 'worker', 0.1, () => {}],
    [loopB, 'vendorAmma', 0.36, (p) => { headBasket(p.body.head, p.body.s); p.hold = 'basket'; }],
    [loopB, 'clerk', 0.6, (p) => { umbrella(p.body.torso, p.body.s); p.hold = 'umbrella'; }],
    [loopB, 'elder2', 0.84, (p) => clothBag(p.body.lHand, p.body.s)],
  ];
  walkers.forEach(([loop, look, frac, dress], i) => {
    if (low && i % 2 === 1) return;
    const d = frac * loop.len;
    const at = loop.at(d);
    const p = make(LOOKS[look], 'walk', at.x, at.z, at.yaw, 0, { loop, d, speed: loop === loopA ? 1.05 : 0.92 });
    dress(p);
    people.push(p);
  });

  // Elders on the mansion's thinnai, chatting; a flower seller on the other side.
  const seat = FLOOR + 0.5;
  people.push(make(LOOKS.elder3, 'sit', 5.62, -7.4, -Math.PI / 2 - 0.45, FLOOR, { idle: 'talk' }));
  people.push(make(LOOKS.elder2, 'sit', 5.62, -8.55, -Math.PI / 2 + 0.45, FLOOR, { idle: 'talk', seed: 50 }));
  people.push(make(LOOKS.flowerSeller, 'sit', 5.62, 9.2, -Math.PI / 2, FLOOR, { idle: 'lap' }));
  // Tea stall: vendor pulling tea, two customers on the bench, one standing in the street.
  people.push(make(LOOKS.teaVendor, 'pour', TEA_STALL.vendorX, 23.2, -Math.PI / 2, FLOOR));
  people.push(make(LOOKS.customer, 'sit', TEA_STALL.benchX + 0.05, 22.25, -Math.PI / 2 + 0.2, FLOOR, { idle: 'drink' }));
  if (!low) people.push(make(LOOKS.customer2, 'sit', TEA_STALL.benchX + 0.05, 23.55, -Math.PI / 2 - 0.2, FLOOR, { idle: 'drink', seed: 31 }));
  people.push(make(LOOKS.worker, 'stand', 3.75, 23.0, Math.PI / 2 + 0.5, 0, { idle: 'drink', seed: 7 }));
  // A man reading the newspaper on a neighbour's thinnai, and a grandmother on another.
  const verandahs = STREET_HOUSES.filter((h) => h.side < 0 && h.verandah && Math.abs((h.z0 + h.z1) / 2) < 40);
  if (verandahs[0]) people.push(make(LOOKS.reader, 'sit', -4.82, (verandahs[0].z0 + verandahs[0].z1) / 2 + 2.6, Math.PI / 2, 0.0, { idle: 'read', y: 0 }));
  if (verandahs[1] && !low) people.push(make(LOOKS.paati, 'sit', -4.82, (verandahs[1].z0 + verandahs[1].z1) / 2 - 2.4, Math.PI / 2, 0.0, { idle: 'watch' }));
  // Two neighbours talking at a doorstep across from the mansion.
  people.push(make(LOOKS.neighbour, 'stand', -3.72, -6.55, 0.35, 0, { idle: 'talk' }));
  people.push(make(LOOKS.neighbour2, 'stand', -3.62, -7.7, Math.PI - 0.25, 0, { idle: 'talk', seed: 77 }));
  // A girl playing paandi near the mansion steps
  people.push(make(LOOKS.girl, 'hop', -0.9, 13.2, Math.PI, 0, { hop: { z0: 11.4, z1: 14.4, dir: -1 } }));
  if (!low) people.push(make(LOOKS.boy, 'stand', -2.1, 10.8, -0.9, 0, { idle: 'watch' }));

  // Seated people on raised verandahs: set their seat heights.
  for (const p of people) {
    if (p.mode !== 'sit') continue;
    const onMansion = p.x > 4;
    const onStall = onMansion && p.z > 18;
    const top = onStall ? FLOOR + 0.47 : onMansion ? seat : 0.45;
    const ground = onMansion ? FLOOR : 0;
    poseSeated(p.body, top, ground);
    p.body.root.position.y = ground;
  }
  for (const p of people) {
    if (p.idle === 'drink' || p.mode === 'pour') p.cup = tumbler(p.body.rHand, p.body.s);
    if (p.idle === 'read') newspaper(p.body.torso, p.body.s);
    if (p.mode === 'pour') tumbler(p.body.lHand, p.body.s);
  }
  return people;
}

const fwd = (yaw: number) => [Math.sin(yaw), Math.cos(yaw)] as const;

/** Is (px, pz) inside the walking corridor just ahead of a person? */
function blocks(p: Person, px: number, pz: number, reach: number) {
  const [fx, fz] = fwd(p.yaw);
  const rx = px - p.x, rz = pz - p.z;
  const ahead = rx * fx + rz * fz;
  const side = Math.abs(rx * fz - rz * fx);
  return ahead > 0.05 && ahead < reach && side < 0.55;
}

function animateWalk(p: Person, dt: number, t: number) {
  const b = p.body;
  const s = b.s;
  const moving = Math.min(1, p.v / 0.6);
  p.phase += dt * (p.v / (0.68 * s)) * Math.PI;
  const amp = (b.long ? 0.34 : 0.48) * moving;
  const a = Math.sin(p.phase) * amp;
  b.lLeg.rotation.x = -a;
  b.rLeg.rotation.x = a;
  b.lShin.rotation.x = Math.max(0, Math.cos(p.phase)) * 0.75 * moving + 0.04;
  b.rShin.rotation.x = Math.max(0, -Math.cos(p.phase)) * 0.75 * moving + 0.04;
  const idleSway = (1 - moving) * Math.sin(t * 0.9 + p.seed) * 0.02;
  b.hips.position.y = b.hipY - 0.012 * s + Math.abs(Math.cos(p.phase)) * 0.022 * s * moving;
  b.hips.rotation.y = a * 0.12;
  b.torso.rotation.y = -a * 0.22;
  b.torso.rotation.x = 0.04 * moving;
  b.torso.rotation.z = idleSway;
  if (b.skirt) b.skirt.rotation.y = -a * 0.1;
  const armA = a * 1.05;
  b.lArm.rotation.x = armA;
  b.lFore.rotation.x = -0.18 - Math.max(0, -armA) * 0.5;
  b.rArm.rotation.x = -armA;
  b.rFore.rotation.x = -0.18 - Math.max(0, armA) * 0.5;
  if (p.hold === 'basket') {
    // Left hand steadies the basket on her head.
    b.lArm.rotation.set(-2.75, 0, 0.42);
    b.lFore.rotation.set(-0.55, 0, 0);
  } else if (p.hold === 'umbrella') {
    b.rArm.rotation.set(-0.42, 0, 0.05);
    b.rFore.rotation.set(-1.25, 0, 0.35);
  } else if (p.hold === 'stick') {
    b.rArm.rotation.set(-0.22 - a * 0.25, 0, -0.06);
    b.rFore.rotation.set(-0.2, 0, 0);
    b.torso.rotation.x = 0.12;
  }
}

/** A tea stream between the vendor's two tumblers. */
const streamMat = new THREE.MeshStandardMaterial({ color: '#b07a48', roughness: 0.3, transparent: true, opacity: 0.85 });
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

export function Townsfolk({ quality }: { quality: 'low' | 'high' }) {
  const people = useMemo(() => cast(quality === 'low'), [quality]);
  const group = useRef<THREE.Group>(null);
  const colliders = useRef<AABB[]>([]);
  const stream = useMemo(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 1, 6, 1, true), streamMat);
    m.frustumCulled = false;
    return m;
  }, []);

  // Chalk grid for the hopscotch game.
  const chalk = useMemo(() => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: '#f4f0e6', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const line = (x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat);
      m.position.set(x, 0.013, z);
      g.add(m);
    };
    for (let i = 0; i <= 6; i++) line(-0.9, 11.1 + i * 0.55, 0.6, 0.03);
    for (const dx of [-0.3, 0.3]) line(-0.9 + dx, 11.1 + 1.65, 0.03, 3.3);
    line(-0.9, 11.1 + 1.65, 0.03, 1.1);
    return g;
  }, []);

  useEffect(() => {
    const g = group.current;
    if (!g) return;
    for (const p of people) g.add(p.body.root);
    g.add(stream);
    return () => {
      for (const p of people) g.remove(p.body.root);
      g.remove(stream);
    };
  }, [people, stream]);

  useEffect(() => () => removeColliders('townsfolk'), []);

  useFrame((state, rawDt) => {
    const g = group.current;
    if (!g) return;
    // Deep inside the mansion the street can't be seen: hide and pause.
    const visible = player.x < 14.5;
    g.visible = visible;
    if (!visible) return;
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const boxes = colliders.current;
    boxes.length = 0;

    for (const p of people) {
      const b = p.body;
      if (p.mode === 'walk' && p.loop) {
        const near = Math.hypot(player.x - p.x, player.z - p.z) < 1.6;
        let blocked = blocks(p, player.x, player.z, near ? 1.8 : 1.5);
        if (!blocked) for (const o of people) if (o !== p && o.mode === 'walk' && blocks(p, o.x, o.z, 1.05)) { blocked = true; break; }
        const target = blocked ? 0 : p.speed!;
        p.v += (target - p.v) * Math.min(1, dt * (blocked ? 6 : 1.6));
        p.d! += p.v * dt;
        const at = p.loop.at(p.d!);
        p.x = at.x;
        p.z = at.z;
        p.yaw += angleTo(p.yaw, at.yaw) * Math.min(1, dt * 3.2);
        b.root.position.set(p.x, 0, p.z);
        b.root.rotation.y = p.yaw;
        animateWalk(p, dt, t);
      } else if (p.mode === 'hop' && p.hop) {
        const h = p.hop;
        const cyc = (t * 1.6 + p.seed) % 1;
        const airborne = cyc < 0.55;
        const lift = airborne ? Math.sin((cyc / 0.55) * Math.PI) * 0.16 : 0;
        if (airborne) p.z += h.dir * dt * 1.0;
        if (p.z < h.z0) { p.z = h.z0; h.dir = 1; }
        if (p.z > h.z1) { p.z = h.z1; h.dir = -1; }
        p.yaw += angleTo(p.yaw, h.dir > 0 ? 0 : Math.PI) * Math.min(1, dt * 4);
        b.root.position.set(p.x, lift, p.z);
        b.root.rotation.y = p.yaw;
        b.rLeg.rotation.x = -0.25;
        b.rShin.rotation.x = 1.3;
        b.lLeg.rotation.x = airborne ? 0.1 : -0.05;
        b.lShin.rotation.x = airborne ? 0.15 : 0.35;
        b.hips.position.y = b.hipY - (airborne ? 0 : 0.03 * b.s);
        b.lArm.rotation.set(-0.2, 0, 0.55 + lift);
        b.rArm.rotation.set(-0.2, 0, -0.55 - lift);
        b.lFore.rotation.x = -0.4;
        b.rFore.rotation.x = -0.4;
        p.x = -0.9;
      } else if (p.mode === 'pour') {
        // Pulling tea: the right hand rises high and falls, pouring into the left tumbler.
        const k = 0.5 + 0.5 * Math.sin(t * 2.2);
        b.rArm.rotation.set(-1.55 - k * 0.9, 0, -0.25);
        b.rFore.rotation.set(-0.35 + k * 0.2, 0, 0.3);
        b.lArm.rotation.set(-0.55, 0, 0.2);
        b.lFore.rotation.set(-0.85, 0, -0.5);
        b.torso.rotation.x = 0.06;
        b.head.rotation.x = 0.25;
        b.rHand.getWorldPosition(tmpA);
        b.lHand.getWorldPosition(tmpB);
        tmpA.y -= 0.02;
        tmpB.y += 0.06;
        const len = tmpA.distanceTo(tmpB);
        stream.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
        stream.scale.set(1, len, 1);
        stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmpA.sub(tmpB).normalize());
        stream.visible = k > 0.2;
      } else {
        // Seated or standing: breathing, small gestures, drinking, reading.
        const tt = t + p.seed;
        b.torso.rotation.x = (p.mode === 'sit' ? 0.08 : 0) + Math.sin(tt * 1.3) * 0.012;
        if (p.mode === 'stand') {
          b.hips.rotation.z = Math.sin(tt * 0.4) * 0.03;
          b.torso.rotation.z = -Math.sin(tt * 0.4) * 0.035;
          b.lLeg.rotation.z = 0.04;
          b.rLeg.rotation.z = -0.04;
        }
        if (p.idle === 'talk') {
          const gesture = Math.max(0, Math.sin(tt * 0.7)) ** 2;
          b.rArm.rotation.x = (p.mode === 'sit' ? -0.35 : -0.1) - gesture * 0.7;
          b.rFore.rotation.x = (p.mode === 'sit' ? -0.95 : -0.3) - gesture * 0.8 + Math.sin(tt * 4) * 0.12 * gesture;
          if (p.mode === 'stand') {
            b.lArm.rotation.x = -0.1;
            b.lFore.rotation.x = -0.3;
          }
        } else if (p.idle === 'drink') {
          const cyc = (tt % 9) / 9;
          const sip = cyc > 0.7 ? Math.sin(((cyc - 0.7) / 0.3) * Math.PI) : 0;
          b.rArm.rotation.set(-0.5 - sip * 0.7, 0, -0.15 + sip * 0.35);
          b.rFore.rotation.set(-1.25 - sip * 0.85, 0, 0.25 + sip * 0.4);
          b.head.rotation.x = -sip * 0.25;
          if (p.mode === 'stand') {
            b.lArm.rotation.x = 0.05;
            b.lFore.rotation.x = -0.2;
          }
        } else if (p.idle === 'read') {
          b.lArm.rotation.set(-1.0, 0, -0.15);
          b.lFore.rotation.set(-0.7, 0, -0.5);
          b.rArm.rotation.set(-1.0, 0, 0.15);
          b.rFore.rotation.set(-0.7, 0, 0.5);
          b.head.rotation.x = 0.28;
        } else if (p.idle === 'lap') {
          b.lFore.rotation.x = -1.1 + Math.sin(tt * 3) * 0.08;
          b.rFore.rotation.x = -1.1 - Math.sin(tt * 3 + 1) * 0.08;
          b.head.rotation.x = 0.3;
        }
      }

      // Heads turn to the visitor when they come near; otherwise drift between neighbours.
      const dx = player.x - p.x, dz = player.z - p.z;
      const dist = Math.hypot(dx, dz);
      let want = p.idle === 'talk' ? Math.sin((t + p.seed) * 0.23) * 0.35 : p.idle === 'watch' ? Math.sin((t + p.seed) * 0.3) * 0.6 : 0;
      if (dist < 5.5 && p.idle !== 'read' && p.mode !== 'pour') {
        const rel = angleTo(p.yaw, Math.atan2(dx, dz));
        if (Math.abs(rel) < 1.9) want = Math.max(-1.0, Math.min(1.0, rel));
      }
      p.headYaw += (want - p.headYaw) * Math.min(1, dt * 2.5);
      b.head.rotation.y = p.headYaw;

      if (p.mode !== 'sit' || p.x > 4) boxes.push({ minX: p.x - 0.25, maxX: p.x + 0.25, minZ: p.z - 0.25, maxZ: p.z + 0.25 });
    }
    setColliders('townsfolk', boxes);
  });

  return (
    <group ref={group}>
      <primitive object={chalk} />
    </group>
  );
}
