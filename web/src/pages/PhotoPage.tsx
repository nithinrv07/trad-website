import { Link, useParams } from 'react-router-dom';
import { findPhoto, useCatalog } from '../store/catalog';
import { PhotoDetailContent } from '../components/Product/PhotoDetail';
import { Loading, Notice, PageShell } from '../components/UI/PageShell';

/** Shareable page for a single photograph (/photo/:slug). */
export default function PhotoPage() {
  const { slug = '' } = useParams();
  const { catalog, status } = useCatalog();
  const photo = findPhoto(catalog, slug);
  if (!catalog || status === 'loading') return <PageShell title="Photograph"><Loading /></PageShell>;
  if (!photo) {
    return (
      <PageShell title="Photograph not found">
        <Notice>This photograph isn’t in the collection any more. <Link to="/gallery" className="underline">Browse the gallery</Link></Notice>
      </PageShell>
    );
  }
  return (
    <div className="min-h-full bg-teak pt-16">
      <div className="mx-auto max-w-7xl overflow-hidden shadow-2xl lg:my-6 lg:rounded-[4px]">
        <PhotoDetailContent photo={photo} />
      </div>
    </div>
  );
}
