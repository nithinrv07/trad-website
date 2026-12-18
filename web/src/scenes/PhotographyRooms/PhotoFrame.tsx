import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Photo } from '@shared/types';
import { formatINR } from '@shared/pricing';
import { canvasTexture, normalFrom, textPlate, woodTex } from '../shared/textures';
import type { Slot } from '../shared/layout';
import { interactives } from '../../systems/InteractionManager/registry';
import { player } from '../../systems/PlayerMovement/player';
import { useUI } from '../../store/ui';
import { loadPhotoTexture } from './photoTextures';

const washTex = () =>
  canvasTexture('wash', 256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.5, w * 0.5);
    g.addColorStop(0, 'rgba(255,226,170,0.75)');
    g.addColorStop(0.45, 'rgba(255,210,150,0.22)');
    g.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: false });

const mouldingTex = () => {
  const t = woodTex();
  return { map: t, normal: normalFrom(t, 'wood', 2.5) };
};

/**
 * A framed photograph hung on a wall slot: teak moulding with a gilt lip, ivory mat,
 * a picture light washing the wall above and a museum label below.
 */
export function PhotoFrame({ frameKey, photo, slot, fromPrice }: { frameKey: string; photo: Photo; slot: Slot; fromPrice: number }) {
  const aspect = photo.width / photo.height;
  const w = Math.min(slot.maxW, slot.maxH * aspect);
  const h = w / aspect;
  const mat = 0.09 * Math.max(w, h);
  const border = 0.07;
  const focused = useUI((s) => s.focusedFrameKey === frameKey);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const hiRes = useRef(false);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const gilt = useRef<THREE.MeshStandardMaterial>(null);
  const tick = useRef(Math.floor(Math.random() * 30));

  const [px, py, pz] = slot.pos;
  const rotY = Math.atan2(slot.normal[0], slot.normal[1]);
  const position = useMemo(() => new THREE.Vector3(px, py, pz), [px, py, pz]);

  useEffect(() => {
    let alive = true;
    loadPhotoTexture(photo.thumb_url).then((t) => alive && !hiRes.current && setTex(t)).catch(() => {});
    interactives.set(frameKey, { key: frameKey, photoId: photo.id, position, normal: new THREE.Vector3(slot.normal[0], 0, slot.normal[1]) });
    return () => {
      alive = false;
      interactives.delete(frameKey);
    };
  }, [frameKey, photo.id, photo.thumb_url, position, slot.normal]);

  useFrame((_, dt) => {
    // Swap in the high-resolution preview once the visitor comes near.
    if (!hiRes.current && (tick.current++ % 30) === 0) {
      const d = Math.hypot(player.x - px, player.z - pz);
      if (d < 9) {
        hiRes.current = true;
        loadPhotoTexture(photo.preview_url).then(setTex).catch(() => (hiRes.current = false));
      }
    }
    const target = focused ? 1 : 0;
    if (glow.current) glow.current.opacity += (target * 0.55 - glow.current.opacity) * Math.min(1, dt * 6);
    if (gilt.current) gilt.current.emissiveIntensity += (target * 0.6 - gilt.current.emissiveIntensity) * Math.min(1, dt * 6);
  });

  const label = useMemo(
    () =>
      textPlate(`label-${photo.id}`, 768, 240, [
        { text: photo.title, font: '600 58px "Cormorant Garamond"', y: 70 },
        { text: `${photo.photographer}${photo.location ? ` · ${photo.location}` : ''}`, font: '400 32px "Jost"', y: 134, color: '#6b5644' },
        { text: `${photo.is_sample ? 'SAMPLE · ' : ''}from ${formatINR(fromPrice)}`, font: '500 32px "Jost"', y: 190, color: '#6e1d1d' },
      ], 'ivory'),
    [photo, fromPrice],
  );
  const moulding = mouldingTex();

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return; // that was a drag to look around
    e.stopPropagation();
    useUI.getState().openPhoto(photo.id);
  };

  const fw = w + 2 * (mat + border), fh = h + 2 * (mat + border);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Picture-light wash on the wall */}
      <mesh position={[0, fh * 0.28, 0.003]}>
        <planeGeometry args={[fw * 1.9, fh * 1.9]} />
        <meshBasicMaterial map={washTex()} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Focus halo */}
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[fw + 0.14, fh + 0.14]} />
        <meshBasicMaterial ref={glow} color="#ffcf70" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Moulding */}
      <mesh position={[0, 0, 0.03]} castShadow onClick={onClick}>
        <boxGeometry args={[fw, fh, 0.06]} />
        <meshStandardMaterial map={moulding.map} normalMap={moulding.normal} color="#7a4a2a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.062]}>
        <planeGeometry args={[w + 2 * mat + 0.024, h + 2 * mat + 0.024]} />
        <meshStandardMaterial ref={gilt} color="#c9a24a" metalness={0.8} roughness={0.35} emissive="#ffcf70" emissiveIntensity={0} />
      </mesh>
      <mesh position={[0, 0, 0.064]}>
        <planeGeometry args={[w + 2 * mat, h + 2 * mat]} />
        <meshStandardMaterial color="#f4ecdc" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0, 0.066]} onClick={onClick}>
        <planeGeometry args={[w, h]} />
        {tex ? (
          <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.42} roughness={0.55} />
        ) : (
          <meshStandardMaterial color="#3a2a20" />
        )}
      </mesh>
      {/* Brass picture light */}
      <group position={[0, fh / 2 + 0.06, 0.12]}>
        <mesh>
          <boxGeometry args={[Math.min(0.6, fw * 0.6), 0.035, 0.06]} />
          <meshStandardMaterial color="#d1a548" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <boxGeometry args={[Math.min(0.56, fw * 0.56), 0.008, 0.03]} />
          <meshBasicMaterial color="#fff1cc" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.01, -0.07]}>
          <boxGeometry args={[0.02, 0.02, 0.12]} />
          <meshStandardMaterial color="#d1a548" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>
      {/* Museum label */}
      <mesh position={[fw / 2 - 0.2, -fh / 2 - 0.16, 0.008]} onClick={onClick}>
        <planeGeometry args={[0.4, 0.125]} />
        <meshStandardMaterial map={label} roughness={0.8} />
      </mesh>
    </group>
  );
}
