import { Link } from 'react-router-dom';
import { useWishlist } from '../store/wishlist';
import { findPhoto, useCatalog } from '../store/catalog';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { authConfigured } from '../config';
import { FramedTile } from '../components/Gallery/FramedTile';
import { Loading, Notice, PageShell } from '../components/UI/PageShell';

export default function WishlistPage() {
  const ids = useWishlist((s) => s.ids);
  const syncing = useWishlist((s) => s.syncing);
  const catalog = useCatalog((s) => s.catalog);
  const user = useAuth((s) => s.user);
  const photos = ids.map((id) => findPhoto(catalog, id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  return (
    <PageShell eyebrow="Saved for later" title="Wishlist" tamil="விருப்பப்பட்டியல்">
      {authConfigured && !user && (
        <div className="mb-8">
          <Notice>Your wishlist is saved on this device. <button className="text-maroon underline" onClick={() => useUI.getState().openAuth('signin')}>Sign in</button> to keep it on every device.</Notice>
        </div>
      )}
      {!catalog || syncing ? (
        <Loading />
      ) : photos.length === 0 ? (
        <div className="py-12 text-center">
          <p className="font-display text-[26px]">Nothing saved yet</p>
          <p className="mt-2 text-[15px] text-muted">Tap the heart on any photograph to keep it here.</p>
          <Link to="/gallery" className="btn-ghost mt-6">Browse the gallery</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((p) => <FramedTile key={p.id} photo={p} />)}
        </div>
      )}
    </PageShell>
  );
}
