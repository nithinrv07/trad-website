import type { Photo } from '@shared/types';
import { formatINR, fromPricePaise } from '@shared/pricing';
import { useCatalog } from '../../store/catalog';
import { useUI } from '../../store/ui';

/** A photograph hung on the wall in the 2D gallery: teak frame, mount and a museum label. */
export function FramedTile({ photo }: { photo: Photo }) {
  const sizes = useCatalog((s) => s.catalog?.sizes ?? []);
  return (
    <figure className="group flex flex-col items-center">
      <button onClick={() => useUI.getState().openPhoto(photo.id)} className="relative block transition duration-500 ease-out-soft group-hover:-translate-y-1" aria-label={`View ${photo.title}`}>
        <span className="pointer-events-none absolute -top-8 left-1/2 h-24 w-[130%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,226,170,0.55),transparent_70%)] opacity-70 transition group-hover:opacity-100" />
        <span className="relative block p-[9px] shadow-[0_14px_30px_rgba(40,20,10,0.35)]" style={{ background: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0 2px, transparent 2px 7px), linear-gradient(135deg, #8a5634, #6b3f22 45%, #3e2414)' }}>
          <span className="block bg-[#f6f0e2] p-3 shadow-[inset_0_0_5px_rgba(0,0,0,0.25)]">
            <img src={photo.thumb_url} alt={photo.title} loading="lazy" className="block max-h-56 w-auto max-w-full" />
          </span>
        </span>
      </button>
      <figcaption className="mt-4 w-full max-w-[16rem] rounded-[2px] bg-[#f8f3e7]/90 px-3 py-2 text-center shadow-sm ring-1 ring-black/5">
        <span className="block font-display text-[17px] font-semibold leading-tight">{photo.title}</span>
        <span className="block text-[12px] text-muted">{photo.photographer}{photo.location ? ` · ${photo.location}` : ''}</span>
        <span className="mt-0.5 block text-[12px] text-maroon">{photo.is_sample ? 'Sample · ' : ''}from {formatINR(fromPricePaise(photo, sizes))}</span>
      </figcaption>
    </figure>
  );
}
