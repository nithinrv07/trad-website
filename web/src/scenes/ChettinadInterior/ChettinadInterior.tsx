import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getMaterials } from '../shared/materials';
import { canvasTexture, textPlate } from '../shared/textures';
import { CORRIDOR, DINING, FLOOR, HALL, ROOM_CEILING, ROOM_DOOR_H, ROOM_FAR, ROOM_KIND, ROOM_NEAR, ROOMS, WALL_T } from '../shared/layout';
import { removeColliders, setColliders } from '../../systems/CollisionDetection/collision';
import { player } from '../../systems/PlayerMovement/player';
import { buildInterior } from './buildInterior';

const DISPLAY = '600 76px "Cormorant Garamond"';

function Plate({ tex, size, position, rotationY }: { tex: THREE.Texture; size: [number, number]; position: [number, number, number]; rotationY: number }) {
  return (
    <mesh position={position} rotation={[0, rotationY, 0]}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={tex} metalness={0.35} roughness={0.45} />
    </mesh>
  );
}

const shaftTex = () =>
  canvasTexture('shaft', 64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,236,200,0.9)');
    g.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const e = ctx.createLinearGradient(0, 0, w, 0);
    e.addColorStop(0, 'rgba(0,0,0,1)');
    e.addColorStop(0.25, 'rgba(0,0,0,0)');
    e.addColorStop(0.75, 'rgba(0,0,0,0)');
    e.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: false });

/** Soft sunbeams falling from each room's clerestory window. */
function LightShafts() {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: shaftTex(), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), []);
  return (
    <group>
      {ROOMS.map((r) => {
        const z = r.side * (ROOM_FAR - WALL_T / 2 - 0.05);
        return [-0.25, 0, 0.25].map((dx, i) => (
          <mesh key={`${r.category.slug}${i}`} material={mat} position={[r.cx + dx, ROOM_CEILING - 2.1, z - r.side * 1.25]} rotation={[r.side * 0.62, 0, 0]}>
            <planeGeometry args={[1.3, 3.2]} />
          </mesh>
        ));
      })}
    </group>
  );
}

/**
 * A small pool of warm point lights that follows the visitor to the nearest lamps, so the
 * interior is lit richly without paying for dozens of real-time lights.
 */
function LightPool({ count }: { count: number }) {
  const anchors = useMemo(() => {
    const list: { p: THREE.Vector3; color: string }[] = ROOMS.map((r) => ({ p: new THREE.Vector3(r.cx, ROOM_CEILING - 1.25, r.cz), color: r.category.light }));
    list.push({ p: new THREE.Vector3(11, HALL.ceiling - 1.4, 0), color: '#ffd29a' });
    for (const x of [16.5, 27, 37.5]) for (const z of [-6.8, 6.8]) list.push({ p: new THREE.Vector3(x, CORRIDOR.ceiling - 1.4, z), color: '#ffdcaa' });
    list.push({ p: new THREE.Vector3(16.5, CORRIDOR.ceiling - 1.4, 0), color: '#ffdcaa' }, { p: new THREE.Vector3(37.5, CORRIDOR.ceiling - 1.4, 0), color: '#ffdcaa' });
    for (const x of [43.75, 47.25]) list.push({ p: new THREE.Vector3(x, DINING.ceiling - 1.5, 0), color: '#ffd08e' });
    for (const z of [-4.2, 4.2]) list.push({ p: new THREE.Vector3(45.75, DINING.ceiling - 1.4, z), color: '#ffd8a0' });
    return list;
  }, []);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const tick = useRef(0);
  useFrame(() => {
    if ((tick.current++ & 7) !== 0) return;
    const pos = new THREE.Vector3(player.x, 2, player.z);
    const indoors = player.x > 7;
    const nearest = [...anchors].sort((a, b) => a.p.distanceToSquared(pos) - b.p.distanceToSquared(pos)).slice(0, count);
    nearest.forEach((a, i) => {
      const l = lights.current[i];
      if (!l) return;
      l.position.copy(a.p);
      l.color.set(a.color);
      l.intensity = indoors ? 14 : 0;
    });
  });
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <pointLight key={i} ref={(el) => void (lights.current[i] = el)} distance={10} decay={1.6} intensity={0} />
      ))}
    </>
  );
}

export function ChettinadInterior({ shadows, quality }: { shadows: boolean; quality: 'low' | 'high' }) {
  const { group, colliders } = useMemo(() => {
    const b = buildInterior();
    return { group: b.build(getMaterials(), shadows), colliders: b.colliders };
  }, [shadows]);
  useEffect(() => {
    setColliders('interior', colliders);
    return () => removeColliders('interior');
  }, [colliders]);

  const plaques = useMemo(
    () =>
      ROOMS.map((r) => ({
        r,
        tex: textPlate(`plaque-${r.category.slug}`, 1024, 256, [
          { text: `${ROOM_KIND[r.category.slug].name.toUpperCase()}  ·  ${ROOM_KIND[r.category.slug].tamil}`, font: '600 28px "Jost", "Noto Serif Tamil"', y: 46, color: '#5a1a1a' },
          { text: r.category.name, font: '600 64px "Cormorant Garamond"', y: 128 },
          { text: r.category.tamil, font: '500 46px "Noto Serif Tamil"', y: 200, color: '#5a1a1a' },
        ]),
      })),
    [],
  );
  const welcome = useMemo(
    () =>
      textPlate('welcome', 1024, 512, [
        { text: 'வணக்கம்', font: '500 92px "Noto Serif Tamil"', y: 120 },
        { text: 'Welcome to Our Heritage Gallery', font: '600 64px "Cormorant Garamond"', y: 250 },
        { text: 'Walk into Tamil heritage · Explore art · Take home a memory', font: 'italic 500 36px "Cormorant Garamond"', y: 340 },
        { text: 'Approach any photograph and press E, or tap it', font: '400 30px "Jost"', y: 430, color: '#c9a24a' },
      ], 'teak'),
    [],
  );
  const directory = useMemo(() => {
    const north = ROOMS.filter((r) => r.side < 0).map((r) => r.category.name);
    const south = ROOMS.filter((r) => r.side > 0).map((r) => r.category.name);
    return textPlate('directory', 1024, 640, [
      { text: 'The Exhibition Rooms', font: '600 60px "Cormorant Garamond"', y: 70 },
      ...north.map((t, i) => ({ text: `← ${t}`, font: '500 36px "Cormorant Garamond"', y: 150 + i * 50 })),
      { text: 'Courtyard · Featured works ahead', font: 'italic 500 34px "Cormorant Garamond"', y: 370, color: '#c9a24a' },
      ...south.map((t, i) => ({ text: `${t} →`, font: '500 36px "Cormorant Garamond"', y: 430 + i * 50 })),
    ], 'teak');
  }, []);
  const featured = useMemo(
    () =>
      textPlate('featured', 1024, 200, [
        { text: 'Featured Works', font: DISPLAY, y: 80 },
        { text: 'சிறப்புப் படைப்புகள்', font: '500 44px "Noto Serif Tamil"', y: 150, color: '#5a1a1a' },
      ]),
    [],
  );

  return (
    <group>
      <primitive object={group} />
      {plaques.map(({ r, tex }) => (
        <Plate
          key={r.category.slug}
          tex={tex}
          size={[2.0, 0.5]}
          position={[r.cx, FLOOR + ROOM_DOOR_H + 0.62, r.side * (ROOM_NEAR - WALL_T / 2 - 0.02)]}
          rotationY={r.side < 0 ? 0 : Math.PI}
        />
      ))}
      <Plate tex={welcome} size={[2.4, 1.2]} position={[11, FLOOR + 2.75, -HALL.halfZ + 0.02]} rotationY={0} />
      <Plate tex={directory} size={[1.9, 1.19]} position={[11, FLOOR + 2.85, HALL.halfZ - 0.02]} rotationY={Math.PI} />
      <Plate tex={featured} size={[2.4, 0.47]} position={[CORRIDOR.x1 - WALL_T / 2 - 0.08, FLOOR + 3.55, 0]} rotationY={-Math.PI / 2} />
      <LightShafts />
      <LightPool count={quality === 'high' ? 3 : 2} />
    </group>
  );
}
