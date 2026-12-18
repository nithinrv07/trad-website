import { useEffect, useMemo } from 'react';
import { getMaterials } from '../shared/materials';
import { textPlate } from '../shared/textures';
import { removeColliders, setColliders } from '../../systems/CollisionDetection/collision';
import { buildStreet, TEA_STALL } from './buildStreet';

export function KaraikudiStreet({ shadows }: { shadows: boolean }) {
  const { group, colliders } = useMemo(() => {
    const b = buildStreet();
    return { group: b.build(getMaterials(), shadows), colliders: b.colliders };
  }, [shadows]);

  useEffect(() => {
    setColliders('street', colliders);
    return () => removeColliders('street');
  }, [colliders]);

  // Hand-painted signboard hung under the tea stall's eave.
  const sign = useMemo(
    () =>
      textPlate('tea-sign', 1024, 256, [
        { text: 'முருகன் டீ கடை', font: '700 92px "Noto Serif Tamil"', y: 100, color: '#f4e2a8' },
        { text: 'MURUGAN TEA STALL  ·  TEA · COFFEE · SNACKS', font: '600 40px "Jost"', y: 196, color: '#f6efe0' },
      ], 'teak'),
    [],
  );

  return (
    <group>
      <primitive object={group} />
      <mesh position={[4.62, 3.45, (TEA_STALL.z0 + TEA_STALL.z1) / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.6, 0.65]} />
        <meshStandardMaterial map={sign} roughness={0.7} />
      </mesh>
    </group>
  );
}
