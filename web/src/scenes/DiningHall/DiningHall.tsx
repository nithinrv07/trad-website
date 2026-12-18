import { useEffect, useMemo } from 'react';
import { getMaterials } from '../shared/materials';
import { textPlate } from '../shared/textures';
import { DINING, FLOOR } from '../shared/layout';
import { removeColliders, setColliders } from '../../systems/CollisionDetection/collision';
import { buildDining } from './buildDining';
import { MENU_BOARD } from './menu';


/** The dining hall: its merged geometry, colliders, and a carved menu board above the sideboard. */
export function DiningHall({ shadows }: { shadows: boolean }) {
  const { group, colliders } = useMemo(() => {
    const b = buildDining();
    return { group: b.build(getMaterials(), shadows), colliders: b.colliders };
  }, [shadows]);
  useEffect(() => {
    setColliders('dining', colliders);
    return () => removeColliders('dining');
  }, [colliders]);

  const menu = useMemo(
    () =>
      textPlate('dining-menu', 1024, 900, [
        { text: 'Virundhu', font: '600 92px "Cormorant Garamond"', y: 110 },
        { text: 'விருந்து — a Chettinad feast', font: '500 44px "Noto Serif Tamil"', y: 182, color: '#e8b98c' },
        ...MENU_BOARD.flatMap(([en, ta], i) => [
          { text: en, font: '500 46px "Cormorant Garamond"', y: 290 + i * 100 },
          { text: ta, font: '400 30px "Noto Serif Tamil"', y: 330 + i * 100, color: '#d9a27a' },
        ]),
      ], 'teak'),
    [],
  );
  const lintel = useMemo(
    () => textPlate('dining-lintel', 1024, 200, [
      { text: 'The Dining Hall', font: '600 72px "Cormorant Garamond"', y: 88 },
      { text: 'விருந்து கூடம்', font: '500 46px "Noto Serif Tamil"', y: 160, color: '#5a1a1a' },
    ]),
    [],
  );

  return (
    <group>
      <primitive object={group} />
      <mesh position={[45.75, FLOOR + 2.25, DINING.halfZ - 0.04]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.3, 1.14]} />
        <meshStandardMaterial map={menu} metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[DINING.x0 + 0.03, FLOOR + 3.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.9, 0.37]} />
        <meshStandardMaterial map={lintel} metalness={0.35} roughness={0.45} />
      </mesh>
    </group>
  );
}
