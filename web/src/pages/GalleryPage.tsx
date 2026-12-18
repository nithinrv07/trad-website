import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CATEGORIES, categoryBySlug } from '@shared/categories';
import { useCatalog } from '../store/catalog';
import { FramedTile } from '../components/Gallery/FramedTile';
import { Loading, Notice, PageShell } from '../components/UI/PageShell';

/** The 2D gallery: every room of the mansion as a wall of framed photographs. */
export default function GalleryPage() {
  const { category } = useParams();
  const { catalog, status, error, load } = useCatalog();
  const active = category ? categoryBySlug(category) : undefined;
  const rooms = active ? [active] : CATEGORIES;
  const chips = useRef<HTMLElement>(null);
  useEffect(() => {
    chips.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [category]);
  return (
    <PageShell wide eyebrow="The collection" title={active ? active.name : 'The Gallery'} tamil={active?.tamil ?? 'காட்சியகம்'}
      actions={<Link to="/" className="btn-gold">Walk through the mansion</Link>}>
      <nav ref={chips} className="-mx-5 mb-8 flex gap-2 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" aria-label="Rooms">
        <Link to="/gallery" className="chip shrink-0" aria-pressed={!active}>All rooms</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} to={`/gallery/${c.slug}`} className="chip shrink-0 whitespace-nowrap" aria-pressed={active?.slug === c.slug}>{c.name}</Link>
        ))}
      </nav>
      {catalog?.sample_mode && (
        <div className="mb-8"><Notice>You’re viewing the sample collection: illustrative artworks shown until the gallery’s own photographs are uploaded. They are not real inventory.</Notice></div>
      )}
      {status === 'error' ? (
        <Notice tone="error">{error} <button className="underline" onClick={load}>Try again</button></Notice>
      ) : !catalog ? (
        <Loading label="Gathering the collection…" />
      ) : (
        <div className="space-y-12">
          {rooms.map((c) => {
            const photos = catalog.photos.filter((p) => p.category === c.slug);
            return (
              <section key={c.slug} aria-labelledby={`room-${c.slug}`} className="overflow-hidden rounded-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
                <div className="px-6 pb-10 pt-6 sm:px-10" style={{ background: `linear-gradient(180deg, ${c.wall}33, ${c.wall}55), radial-gradient(#0000000a 1px, transparent 1px) 0 0 / 6px 6px`, backgroundColor: '#efe4cc' }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor: `${c.accent}55` }}>
                    <h2 id={`room-${c.slug}`} className="font-display text-[30px] font-semibold">{c.name} <span className="ml-2 font-tamil text-[15px] font-normal text-muted">{c.tamil}</span></h2>
                    <p className="text-[14px] italic text-ink/70">{c.blurb}</p>
                  </div>
                  {photos.length ? (
                    <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                      {photos.map((p) => <FramedTile key={p.id} photo={p} />)}
                    </div>
                  ) : (
                    <p className="mt-8 text-[14px] text-muted">New works for this room are being framed. Please check back soon.</p>
                  )}
                </div>
                <div className="h-3" style={{ background: 'repeating-linear-gradient(90deg, #7e3328 0 14px, #ddd0b2 14px 28px)' }} />
              </section>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
