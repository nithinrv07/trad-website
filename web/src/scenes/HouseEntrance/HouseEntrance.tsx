import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Batch } from '../shared/batch';
import { getMaterials } from '../shared/materials';
import { archX } from '../shared/props';
import { curtainPanel, fanlight, shade } from '../shared/windows';
import { DOOR, FLOOR, HALL, MANSION } from '../shared/layout';
import { bananaLeafTex, bananaTrunkTex, canvasTexture, doorTex, kolamTex, lintelTex, mangoLeafTex, rng } from '../shared/textures';
import { removeColliders, setColliders, setCollidersEnabled } from '../../systems/CollisionDetection/collision';
import { audio } from '../../systems/AudioManager/audio';
import { startCinematic } from '../../systems/PlayerMovement/player';
import { useUI } from '../../store/ui';

const WALL = '#e3cfa6';
const TRIM = '#f6eedb';
const SHUTTER = '#6e1d1d';
const TOP = 10;

function buildFacade() {
  const b = new Batch();
  const fx = MANSION.x0; // facade plane
  const z0 = MANSION.z0, z1 = MANSION.z1;
  const dh = FLOOR + DOOR.height;

  // Facade wall with the door opening
  b.span('plaster', fx - 0.15, 0, z0, fx + 0.15, TOP, -DOOR.halfWidth, { color: WALL, collide: true });
  b.span('plaster', fx - 0.15, 0, DOOR.halfWidth, fx + 0.15, TOP, z1, { color: WALL, collide: true });
  b.span('plaster', fx - 0.15, dh, -DOOR.halfWidth, fx + 0.15, TOP, DOOR.halfWidth, { color: WALL });
  b.span('stone', fx - 0.15, 0, -DOOR.halfWidth, fx + 0.15, FLOOR, DOOR.halfWidth, { color: '#bdb2a0' });

  // Front block behind the facade (closed rooms) – its inner faces form the hall walls.
  b.span('plaster', fx + 0.15, 0, z0, HALL.x1, TOP - 0.4, -HALL.halfZ, { color: '#efe4cc', collide: true });
  b.span('plaster', fx + 0.15, 0, HALL.halfZ, HALL.x1, TOP - 0.4, z1, { color: '#efe4cc', collide: true });
  b.span('plaster', fx + 0.15, HALL.ceiling + 0.3, -HALL.halfZ, HALL.x1, TOP - 0.4, HALL.halfZ, { color: '#efe4cc' });
  b.span('roof', fx + 0.15, TOP - 0.4, z0, HALL.x1, TOP - 0.3, z1, { color: '#ffffff' });

  // Plinth, cornice, upper floor band, parapet, finials
  b.span('stone', fx - 0.25, 0, z0, fx - 0.15, FLOOR + 0.25, z1, { color: '#b5a994' });
  b.span('plaster', fx - 0.3, 5.0, z0, fx - 0.15, 5.3, z1, { color: TRIM });
  b.span('plaster', fx - 0.22, 5.3, z0, fx - 0.15, 5.38, z1, { color: '#b8892f' });
  b.span('plaster', fx - 0.3, TOP - 0.25, z0, fx + 0.1, TOP, z1, { color: TRIM });
  b.span('plaster', fx - 0.12, TOP, z0, fx + 0.1, TOP + 0.9, z1, { color: WALL });
  b.span('plaster', fx - 0.2, TOP + 0.9, z0, fx + 0.12, TOP + 1.04, z1, { color: TRIM });
  for (let z = z0 + 0.6; z <= z1 - 0.5; z += 1.45) {
    b.cyl('plaster', fx - 0.05, TOP + 1.3, z, 0.08, 0.13, 0.5, { color: TRIM, seg: 10 });
    b.cyl('brass', fx - 0.05, TOP + 1.66, z, 0.0, 0.1, 0.24, { seg: 8 });
  }
  // Grand pediment with stepped crown and a medallion
  for (let i = 0; i < 5; i++) {
    const w = 7.2 - i * 1.3;
    b.span('plaster', fx - 0.18, TOP + 1.04 + i * 0.36, -w / 2, fx + 0.1, TOP + 1.4 + i * 0.36, w / 2, { color: i % 2 ? TRIM : WALL });
  }
  b.cyl('plaster', fx - 0.2, TOP + 1.95, 0, 0.62, 0.62, 0.06, { color: '#6e1d1d', seg: 24 });
  b.box('plaster', fx - 0.2, TOP + 1.95, 0, 0.06, 1.24, 1.24, { color: '#6e1d1d', rot: [Math.PI / 4, 0, 0] });

  // Upper arched windows with maroon louvred shutters
  for (let z = z0 + 1.6; z < z1 - 1; z += 2.4) {
    if (Math.abs(z) < 3) continue;
    b.span('plaster', fx - 0.24, 5.9, z - 0.65, fx - 0.15, 7.8, z + 0.65, { color: TRIM });
    archX(b, 'plaster', fx - 0.195, 7.8, z, 0.65, 0.09, TRIM);
    // Cream curtains behind brass bars, a coloured-glass fanlight, maroon shutters folded open.
    curtainPanel(b, fx - 0.24, fx - 0.255, 6.05, 7.8, z - 0.5, z + 0.5, '#efe2c6');
    archX(b, 'plaster', fx - 0.255, 7.8, z, 0.5, 0.012, TRIM);
    fanlight(b, fx - 0.263, 7.8, z, 0.47, 1, TRIM);
    b.span('plaster', fx - 0.255, 7.77, z - 0.5, fx - 0.275, 7.83, z + 0.5, { color: TRIM });
    for (let k = 0; k < 4; k++) b.cyl('brass', fx - 0.27, 6.9, z - 0.36 + k * 0.24, 0.012, 0.012, 1.7, { seg: 5 });
    for (const s of [-1, 1]) {
      const a = z + s * 0.67, c = z + s * 1.13;
      b.span('plaster', fx - 0.155, 6.05, Math.min(a, c), fx - 0.185, 7.75, Math.max(a, c), { color: SHUTTER, uv: 1 });
      for (let k = 0; k < 7; k++) b.span('plaster', fx - 0.185, 6.2 + k * 0.215, Math.min(a, c) + 0.05, fx - 0.2, 6.25 + k * 0.215, Math.max(a, c) - 0.05, { color: shade(SHUTTER, 0.7) });
    }
    b.span('plaster', fx - 0.4, 5.82, z - 0.75, fx - 0.15, 5.9, z + 0.75, { color: TRIM });
  }
  // Central balcony with a triple-arched window
  b.span('stone', fx - 1.3, 5.3, -2.8, fx - 0.15, 5.48, 2.8, { color: '#dcd2c0' });
  for (let z = -2.65; z <= 2.65; z += 0.19) b.cyl('plaster', fx - 1.2, 5.78, z, 0.035, 0.05, 0.6, { color: TRIM, seg: 6 });
  b.span('wood', fx - 1.28, 6.08, -2.8, fx - 1.12, 6.16, 2.8, { color: '#4a2a1a' });
  for (const z of [-1.5, 0, 1.5]) {
    curtainPanel(b, fx - 0.16, fx - 0.19, 5.5, 7.7, z - 0.55, z + 0.55, ['#8a2a2a', '#c9a24a', '#8a2a2a'][(z / 1.5 + 1) | 0]);
    archX(b, 'plaster', fx - 0.22, 7.7, z, 0.62, 0.06, TRIM);
    fanlight(b, fx - 0.252, 7.7, z, 0.52, 1, TRIM);
  }
  for (const z of [-2.25, -0.75, 0.75, 2.25]) b.cyl('plaster', fx - 0.3, 6.6, z, 0.09, 0.11, 2.3, { color: TRIM, seg: 10 });

  // Thinnai: raised verandah, granite steps, pillars and a lean-to tiled roof.
  b.span('stone', MANSION.verandahX, 0, z0, fx - 0.15, FLOOR, z1, { color: '#bfb4a2', uv: 1 });
  b.span('stone', MANSION.verandahX - 0.04, FLOOR - 0.06, z0, MANSION.verandahX + 0.18, FLOOR + 0.03, z1, { color: '#a69a86', uv: 1 });
  b.span('stone', MANSION.stepX, 0, -1.9, MANSION.verandahX, FLOOR / 2, 1.9, { color: '#cfc5b4', uv: 1 });
  for (const s of [-1, 1]) {
    // Raised thinnai seats on either side of the entrance.
    b.span('stone', 5.4, FLOOR, s * 3.2, fx - 0.15, FLOOR + 0.45, s * 14.8, { color: '#d2c7b4', uv: 1, collide: true });
    b.span('plaster', 5.35, FLOOR + 0.45, s * 3.2, fx - 0.15, FLOOR + 0.5, s * 14.8, { color: '#6e1d1d' });
  }
  for (const z of [-15, -12, -9, -6, -3, 3, 6, 9, 12, 15]) {
    b.box('stone', 4.95, FLOOR + 0.22, z, 0.48, 0.44, 0.48, { color: '#cbbfab', collide: true });
    b.cyl('stone', 4.95, FLOOR + 2.0, z, 0.15, 0.18, 3.2, { color: '#d8cfbf', seg: 12 });
    b.cyl('stone', 4.95, FLOOR + 0.62, z, 0.22, 0.22, 0.12, { color: '#bfb3a0', seg: 12 });
    b.box('wood', 4.95, FLOOR + 3.7, z, 0.44, 0.24, 0.44, { color: '#4a2a1a' });
    b.box('wood', 4.95, FLOOR + 3.86, z, 0.3, 0.12, 0.9, { color: '#5a3520' });
  }
  const rise = 0.95, run = fx - 4.3;
  b.box('roof', 4.3 + run / 2, FLOOR + 4.0 + rise / 2, 0, Math.hypot(rise, run) + 0.25, 0.14, z1 - z0, { rot: [0, 0, Math.atan2(rise, run)], color: '#ffffff', uv: 1.6 });
  b.box('ceiling', 4.3 + run / 2, FLOOR + 3.86 + rise / 2, 0, Math.hypot(rise, run), 0.05, z1 - z0, { rot: [0, 0, Math.atan2(rise, run)], color: '#c8a888' });
  b.box('wood', 4.32, FLOOR + 3.93, 0, 0.14, 0.32, z1 - z0, { color: '#3a2214' });

  // Carved door frame and lintel
  for (const s of [-1, 1]) b.span('carved', fx - 0.3, FLOOR, s * DOOR.halfWidth, fx - 0.14, dh + 0.25, s * (DOOR.halfWidth + 0.34), { color: '#ffffff', uv: 1 });
  b.span('carved', fx - 0.32, dh, -DOOR.halfWidth - 0.34, fx - 0.14, dh + 0.42, DOOR.halfWidth + 0.34, { color: '#ffffff', uv: 1 });
  b.span('wood', fx - 0.36, dh + 0.42, -DOOR.halfWidth - 0.5, fx - 0.14, dh + 0.52, DOOR.halfWidth + 0.5, { color: '#3a2214' });
  b.span('stone', fx - 0.3, FLOOR, -DOOR.halfWidth - 0.34, fx + 0.15, FLOOR + 0.12, DOOR.halfWidth + 0.34, { color: '#9a8f80' });
  // Teak lining on the inside of the opening, so the doorway is finished from the hall too.
  for (const s of [-1, 1]) {
    b.span('wood', fx - 0.15, FLOOR, s * DOOR.halfWidth, fx + 0.15, dh, s * (DOOR.halfWidth + 0.04), { color: '#4a2a1a' });
    b.span('carved', fx + 0.15, FLOOR, s * (DOOR.halfWidth + 0.04), fx + 0.2, dh + 0.18, s * (DOOR.halfWidth + 0.3), { color: '#ffffff', uv: 1 });
  }
  b.span('wood', fx - 0.15, dh - 0.04, -DOOR.halfWidth, fx + 0.15, dh, DOOR.halfWidth, { color: '#4a2a1a' });
  b.span('carved', fx + 0.15, dh, -DOOR.halfWidth - 0.3, fx + 0.2, dh + 0.3, DOOR.halfWidth + 0.3, { color: '#ffffff', uv: 1 });

  // Side colliders so the verandah ends at the lanes.
  b.collider(MANSION.verandahX, z0 - 0.4, fx, z0 - 0.1);
  b.collider(MANSION.verandahX, z1 + 0.1, fx, z1 + 0.4);
  return b;
}

function useFlicker(seed: number) {
  const r = useMemo(() => rng(seed), [seed]);
  return () => 0.85 + 0.15 * Math.sin(performance.now() * 0.011 + seed) + (r() - 0.5) * 0.12;
}

const glowTex = () =>
  canvasTexture('glow', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,220,150,1)');
    g.addColorStop(0.25, 'rgba(255,170,70,0.55)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: false });

/** Brass kuthu vilakku with five flickering wicks. */
function KuthuVilakku({ position, seed }: { position: [number, number, number]; seed: number }) {
  const lathe = useMemo(() => {
    const pts = [
      [0, 0], [0.2, 0], [0.2, 0.03], [0.12, 0.08], [0.05, 0.12], [0.04, 0.5], [0.07, 0.55], [0.035, 0.6], [0.035, 0.95],
      [0.16, 0.98], [0.2, 1.03], [0.05, 1.05], [0.03, 1.1], [0.06, 1.18], [0.02, 1.3], [0, 1.36],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  }, []);
  const flames = useRef<THREE.Group>(null);
  const flicker = useFlicker(seed);
  useFrame(() => {
    flames.current?.children.forEach((c, i) => {
      const f = flicker() * (1 + 0.08 * Math.sin(performance.now() * 0.02 + i * 2));
      c.scale.setScalar(f);
    });
  });
  return (
    <group position={position}>
      <mesh geometry={lathe} castShadow>
        <meshStandardMaterial color="#d6a94e" metalness={0.9} roughness={0.28} />
      </mesh>
      <group ref={flames}>
        {Array.from({ length: 5 }).map((_, i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.17, 1.06, Math.sin(a) * 0.17]}>
              <mesh scale={[0.018, 0.05, 0.018]} position={[0, 0.04, 0]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial color="#ffd98a" toneMapped={false} />
              </mesh>
              <sprite scale={[0.22, 0.3, 1]} position={[0, 0.05, 0]}>
                <spriteMaterial map={glowTex()} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
              </sprite>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Banana stem tied beside the entrance, with drooping torn leaves and a bunch. */
function BananaStem({ position, mirror }: { position: [number, number, number]; mirror: number }) {
  const leaves = useMemo(() => {
    const r = rng(mirror > 0 ? 5 : 9);
    return Array.from({ length: 8 }).map((_, i) => {
      const g = new THREE.PlaneGeometry(0.6, 2.0, 1, 10);
      g.translate(0, 1.0, 0);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        const t = pos.getY(k) / 2.0;
        pos.setZ(k, -t * t * 1.25);
        pos.setX(k, pos.getX(k) * (1 - Math.abs(pos.getX(k)) * 0.3 * t));
      }
      g.computeVertexNormals();
      return { g, yaw: (i / 8) * Math.PI * 2 + r() * 0.5, tilt: 0.35 + r() * 0.55, y: 2.9 + r() * 0.45 };
    });
  }, [mirror]);
  const leafMat = useMemo(() => new THREE.MeshStandardMaterial({ map: bananaLeafTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 }), []);
  return (
    <group position={position}>
      <mesh position={[0, 1.65, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 3.3, 14]} />
        <meshStandardMaterial map={bananaTrunkTex()} roughness={0.8} />
      </mesh>
      {leaves.map((l, i) => (
        <group key={i} position={[0, l.y, 0]} rotation={[0, l.yaw, 0]}>
          <mesh geometry={l.g} material={leafMat} rotation={[-l.tilt, 0, 0]} castShadow />
        </group>
      ))}
      {/* Bunch of bananas and the maroon flower bud */}
      <group position={[-0.16 * mirror, 2.35, 0.1]}>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh key={i} position={[Math.cos(i * 1.3) * 0.09, -Math.floor(i / 5) * 0.12, Math.sin(i * 1.3) * 0.09]} rotation={[0.4 * Math.sin(i), 0, 0.4 * Math.cos(i)]}>
            <capsuleGeometry args={[0.022, 0.13, 3, 6]} />
            <meshStandardMaterial color="#7f9a2a" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, -0.55, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.06, 0.22, 10]} />
          <meshStandardMaterial color="#5a1a2a" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/** Mango-leaf thoranam strung across the lintel, with marigold garlands down the posts. */
function Thoranam({ x, y, half }: { x: number; y: number; half: number }) {
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const count = 17;
  const rope = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y, -half), new THREE.Vector3(x, y - 0.1, 0), new THREE.Vector3(x, y, half)]);
    return { curve, geo: new THREE.TubeGeometry(curve, 24, 0.008, 4) };
  }, [x, y, half]);
  const garland = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) pts.push(rope.curve.getPoint((i + 0.5) / count).add(new THREE.Vector3(-0.01, -0.03, 0)));
    for (const s of [-1, 1]) for (let k = 0; k < 16; k++) pts.push(new THREE.Vector3(x - 0.05, y - 0.06 - k * 0.075, s * (half + 0.02)));
    return pts;
  }, [rope, x, y, half]);

  useEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const p = rope.curve.getPoint((i + 0.5) / count);
      m.compose(
        new THREE.Vector3(p.x - 0.02, p.y - 0.17, p.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12 * (i % 2 ? 1 : -1), Math.PI / 2 + (i % 2 ? 0.25 : -0.25), 0)),
        new THREE.Vector3(1, 1, 1),
      );
      leafRef.current?.setMatrixAt(i, m);
    }
    if (leafRef.current) leafRef.current.instanceMatrix.needsUpdate = true;
    garland.forEach((p, i) => {
      m.compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1).multiplyScalar(i % 3 === 0 ? 0.8 : 1));
      flowerRef.current?.setMatrixAt(i, m);
      flowerRef.current?.setColorAt(i, new THREE.Color(i % 4 === 0 ? '#f6f1e0' : i % 2 ? '#ff9a1a' : '#f5b52a'));
    });
    if (flowerRef.current) {
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }
  }, [rope, garland]);

  return (
    <group>
      <mesh geometry={rope.geo}>
        <meshStandardMaterial color="#c8b080" />
      </mesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, count]}>
        <planeGeometry args={[0.11, 0.34]} />
        <meshStandardMaterial map={mangoLeafTex()} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, garland.length]}>
        <icosahedronGeometry args={[0.04, 1]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
}

function Kolam({ position, size, seed }: { position: [number, number, number]; size: number; seed: number }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow renderOrder={1}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={kolamTex(seed)} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} roughness={1} />
    </mesh>
  );
}

/** The double teak door. Opens inward when the visitor chooses to enter. */
function Door() {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const t = useRef(0);
  const cinematicStarted = useRef(false);
  const { gl } = useThree();
  const doorState = useUI((s) => s.doorState);
  const tex = doorTex();
  const mirrored = useMemo(() => {
    const m = tex.clone();
    m.wrapS = THREE.RepeatWrapping;
    m.repeat.x = -1;
    m.needsUpdate = true;
    return m;
  }, [tex]);

  useEffect(() => {
    setColliders('door', [{ minX: DOOR.x - 0.2, maxX: DOOR.x + 0.2, minZ: -DOOR.halfWidth, maxZ: DOOR.halfWidth }]);
    return () => removeColliders('door');
  }, []);

  useEffect(() => {
    if (doorState === 'opening') {
      t.current = 0;
      cinematicStarted.current = false;
      audio.doorOpen();
    }
    if (doorState === 'open') {
      t.current = 1;
      setCollidersEnabled('door', false);
    }
    if (doorState === 'closed') {
      t.current = 0;
      setCollidersEnabled('door', true);
    }
  }, [doorState]);

  useFrame((_, dt) => {
    const state = useUI.getState().doorState;
    if (state === 'opening') {
      t.current = Math.min(1, t.current + dt / 2.4);
      if (t.current > 0.45 && !cinematicStarted.current) {
        cinematicStarted.current = true;
        setCollidersEnabled('door', false);
        startCinematic([[5.6, 0], [8.0, 0], [10.8, 0]], -Math.PI / 2, 3.6);
      }
      if (t.current >= 1) useUI.setState({ doorState: 'open' });
      gl.shadowMap.needsUpdate = true;
    }
    const k = 1 - Math.pow(1 - t.current, 3);
    const angle = k * THREE.MathUtils.degToRad(91);
    if (left.current) left.current.rotation.y = angle;
    if (right.current) right.current.rotation.y = -angle;
  });

  // Each leaf carries its own brass ring pull (both faces) near the meeting edge, so the
  // rings travel with the doors instead of hanging in the doorway.
  const leaf = (map: THREE.Texture, edge: 1 | -1) => (
    <group position={[0, 0, (edge * DOOR.halfWidth) / 2]}>
      <mesh position={[0, DOOR.height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, DOOR.height, DOOR.halfWidth]} />
        <meshStandardMaterial map={map} roughness={0.55} />
      </mesh>
      {[-1, 1].map((face) => (
        <group key={face} position={[face * 0.062, 1.45, edge * (DOOR.halfWidth / 2 - 0.16)]}>
          <mesh>
            <sphereGeometry args={[0.028, 12, 10]} />
            <meshStandardMaterial color="#c99a40" metalness={0.9} roughness={0.3} />
          </mesh>
          <mesh position={[face * 0.012, -0.085, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.07, 0.011, 8, 22]} />
            <meshStandardMaterial color="#d1a548" metalness={0.9} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
  // Hinges sit on the inner face of the wall, so open leaves fold back against it.
  return (
    <group position={[DOOR.x + 0.09, FLOOR, 0]}>
      <group ref={left} position={[0, 0, -DOOR.halfWidth]}>
        {leaf(tex, 1)}
      </group>
      <group ref={right} position={[0, 0, DOOR.halfWidth]}>
        {leaf(mirrored, -1)}
      </group>
    </group>
  );
}

export function HouseEntrance({ shadows, quality }: { shadows: boolean; quality: 'low' | 'high' }) {
  const { group, colliders } = useMemo(() => {
    const b = buildFacade();
    return { group: b.build(getMaterials(), shadows), colliders: b.colliders };
  }, [shadows]);
  useEffect(() => {
    setColliders('facade', colliders);
    return () => removeColliders('facade');
  }, [colliders]);

  const warm = useRef<THREE.PointLight>(null);
  const flicker = useFlicker(3);
  useFrame(() => {
    if (warm.current) warm.current.intensity = 16 * flicker();
  });

  const fx = MANSION.x0;
  const dh = FLOOR + DOOR.height;
  return (
    <group>
      <primitive object={group} />
      <Door />
      {/* Gaja-Lakshmi carved panel above the lintel */}
      <mesh position={[fx - 0.33, dh + 0.98, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.7, 0.68]} />
        <meshStandardMaterial map={lintelTex()} roughness={0.6} />
      </mesh>
      <Thoranam x={fx - 0.4} y={dh + 0.36} half={DOOR.halfWidth + 0.3} />
      <BananaStem position={[fx - 0.55, FLOOR, -DOOR.halfWidth - 0.62]} mirror={-1} />
      <BananaStem position={[fx - 0.55, FLOOR, DOOR.halfWidth + 0.62]} mirror={1} />
      <KuthuVilakku position={[fx - 1.0, FLOOR, -DOOR.halfWidth - 1.45]} seed={1} />
      <KuthuVilakku position={[fx - 1.0, FLOOR, DOOR.halfWidth + 1.45]} seed={2} />
      <Kolam position={[2.6, 0.012, 0]} size={3.4} seed={1} />
      <Kolam position={[6.55, FLOOR + 0.004, 0]} size={1.8} seed={2} />
      <pointLight ref={warm} position={[fx - 1.4, FLOOR + 2.4, 0]} color="#ffb45a" intensity={16} distance={quality === 'high' ? 11 : 8} decay={2} />
    </group>
  );
}
