import { useMemo } from 'react';
import type { Catalog, Photo } from '@shared/types';
import { fromPricePaise } from '@shared/pricing';
import { FEATURED_SLOTS, ROOMS, roomSlots } from '../shared/layout';
import { PhotoFrame } from './PhotoFrame';

const order = (a: Photo, b: Photo) => Number(b.is_featured) - Number(a.is_featured) || (a.created_at ?? '').localeCompare(b.created_at ?? '');

/**
 * Hangs every published photograph in the room of its category; featured works also hang
 * on the wall at the end of the corridor. Uploading a photograph in the admin panel
 * therefore places it in the right room automatically.
 */
export function PhotographyRooms({ catalog }: { catalog: Catalog }) {
  const hung = useMemo(() => {
    const out: { photo: Photo; slot: ReturnType<typeof roomSlots>[number]; key: string }[] = [];
    for (const room of ROOMS) {
      const photos = catalog.photos.filter((p) => p.category === room.category.slug).sort(order);
      roomSlots(room).forEach((slot, i) => photos[i] && out.push({ photo: photos[i], slot, key: `${room.category.slug}-${i}` }));
    }
    // Featured wall at the end of the corridor.
    catalog.photos.filter((p) => p.is_featured).sort(order).slice(0, FEATURED_SLOTS.length)
      .forEach((photo, i) => out.push({ photo, slot: FEATURED_SLOTS[i], key: `featured-${i}` }));
    return out;
  }, [catalog]);

  return (
    <group>
      {hung.map(({ photo, slot, key }) => (
        <PhotoFrame key={key} frameKey={key} photo={photo} slot={slot} fromPrice={fromPricePaise(photo, catalog.sizes)} />
      ))}
    </group>
  );
}
