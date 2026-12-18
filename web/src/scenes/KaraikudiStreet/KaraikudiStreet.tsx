import { useEffect, useMemo } from 'react';
import { getMaterials } from '../shared/materials';
import { removeColliders, setColliders } from '../../systems/CollisionDetection/collision';
import { buildStreet } from './buildStreet';

export function KaraikudiStreet({ shadows }: { shadows: boolean }) {
  const { group, colliders } = useMemo(() => {
    const b = buildStreet();
    return { group: b.build(getMaterials(), shadows), colliders: b.colliders };
  }, [shadows]);

  useEffect(() => {
    setColliders('street', colliders);
    return () => removeColliders('street');
  }, [colliders]);

  return <primitive object={group} />;
}
