import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import type { Format, Photo } from '@shared/types';
import { categoryBySlug } from '@shared/categories';
import { formatINR, MAX_QUANTITY, unitPricePaise } from '@shared/pricing';
import { findPhoto, useCatalog } from '../../store/catalog';
import { useCart } from '../../store/cart';
import { useWishlist } from '../../store/wishlist';
import { useUI } from '../../store/ui';
import { audio } from '../../systems/AudioManager/audio';
import { Icon } from '../UI/Icon';
import { FramePreview } from './FramePreview';
import { WallPreview } from './WallPreview';

const FORMAT_LABEL: Record<Format, { title: string; note: string }> = {
  digital: { title: 'Digital download', note: 'Full-resolution file, personal licence. Download right after payment.' },
  print: { title: 'Fine-art print', note: 'Archival pigment print on cotton rag, shipped rolled in 7–10 days.' },
  framed: { title: 'Framed photograph', note: 'Printed, mounted and framed by hand, shipped ready to hang.' },
};

export function PhotoDetailContent({ photo, onDone }: { photo: Photo; onDone?: () => void }) {
  const catalog = useCatalog((s) => s.catalog)!;
  const navigate = useNavigate();
  const add = useCart((s) => s.add);
  const wished = useWishlist((s) => s.ids.includes(photo.id));
  const toggleWish = useWishlist((s) => s.toggle);
  const toast = useUI((s) => s.toast);
  const category = categoryBySlug(photo.category);

  const [format, setFormat] = useState<Format>(photo.formats.includes('framed') ? 'framed' : photo.formats[0]);
  const [sizeId, setSizeId] = useState(catalog.sizes[Math.min(1, catalog.sizes.length - 1)]?.id ?? null);
  const [frameId, setFrameId] = useState(catalog.frames[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState<'frame' | 'wall'>('frame');
  const [hiRes, setHiRes] = useState(false);

  const size = catalog.sizes.find((s) => s.id === sizeId) ?? null;
  const frame = catalog.frames.find((f) => f.id === frameId) ?? null;
  const price = useMemo(() => {
    try {
      return unitPricePaise(photo, format, size, frame);
    } catch {
      return null;
    }
  }, [photo, format, size, frame]);
  const printOnly = useMemo(() => {
    try {
      return format === 'framed' ? unitPricePaise(photo, 'print', size, null) : null;
    } catch {
      return null;
    }
  }, [photo, format, size]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setHiRes(true);
    img.src = photo.preview_url;
  }, [photo.preview_url]);
  const src = hiRes ? photo.preview_url : photo.thumb_url;

  const line = () => ({ photoId: photo.id, format, sizeId: format === 'digital' ? null : sizeId, frameId: format === 'framed' ? frameId : null, quantity: qty });
  const addToCart = () => {
    add(line());
    audio.chime();
    toast(`“${photo.title}” added to your cart`, 'success', { label: 'View cart', run: () => useUI.getState().setCartOpen(true) });
  };
  const buyNow = () => {
    add(line());
    onDone?.();
    navigate('/checkout');
  };
  const wish = async () => {
    try {
      const on = await toggleWish(photo.id);
      if (on) audio.chime();
      toast(on ? 'Saved to your wishlist' : 'Removed from your wishlist', 'info');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not update your wishlist', 'error');
    }
  };

  return (
    <div className="grid min-h-full lg:grid-cols-[minmax(0,1.35fr)_minmax(380px,1fr)]">
      {/* Preview */}
      <div className="relative flex flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_50%_35%,#4a2c1c,#1e100a_75%)] px-6 pb-8 pt-16 lg:px-10">
        <div className="flex w-full flex-1 items-center justify-center">
          {view === 'frame' ? (
            <FramePreview src={src} alt={photo.title} frame={format === 'framed' ? frame : null} showMat={format !== 'digital'} />
          ) : (
            <div className="w-full max-w-2xl">
              <WallPreview photo={photo} size={format === 'digital' ? null : size} frame={format === 'framed' ? frame : null} src={src} />
            </div>
          )}
        </div>
        {format !== 'digital' && (
          <div className="teak-glass flex rounded-full p-1" role="tablist" aria-label="Preview mode">
            {(['frame', 'wall'] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] transition ${view === v ? 'bg-gold text-teak' : 'text-ivory/80 hover:text-ivory'}`}>
                <Icon name={v === 'frame' ? 'eye' : 'wall'} size={16} />
                {v === 'frame' ? 'Close-up' : 'On a wall'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="paper overflow-y-auto px-6 py-8 sm:px-10">
        <p className="eyebrow text-maroon">{category?.name} <span className="ml-1 font-tamil normal-case tracking-normal text-muted">{category?.tamil}</span></p>
        <h2 className="mt-2 font-display text-[40px] font-semibold leading-[1.05]">{photo.title}</h2>
        <p className="mt-2 text-[15px] text-muted">
          by <span className="text-ink">{photo.photographer}</span>
          {photo.location && <> · {photo.location}</>}
          {photo.year && <> · {photo.year}</>}
        </p>
        {photo.is_sample && (
          <p className="mt-4 rounded-[3px] border border-maroon/25 bg-maroon/5 px-3 py-2 text-[13px] text-maroon">
            Sample artwork shown until the gallery’s own photographs are uploaded. Not real inventory.
          </p>
        )}
        <p className="mt-5 font-display text-[20px] leading-snug">{photo.description}</p>
        <details className="group mt-3">
          <summary className="cursor-pointer list-none text-[13px] text-maroon underline-offset-4 hover:underline">
            <span className="group-open:hidden">Read the story behind it</span>
            <span className="hidden group-open:inline">Hide the story</span>
          </summary>
          <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{photo.story}</p>
          {photo.photographer_bio && <p className="mt-2 text-[13px] italic text-muted">{photo.photographer_bio}</p>}
        </details>

        <div className="kolam-rule my-6" />

        <fieldset>
          <legend className="label">Format</legend>
          <div className="grid gap-2" role="radiogroup">
            {photo.formats.map((f) => (
              <button key={f} role="radio" aria-checked={format === f} onClick={() => setFormat(f)}
                className={`rounded-[3px] border px-4 py-3 text-left transition ${format === f ? 'border-maroon bg-maroon/5 ring-1 ring-maroon' : 'border-sand bg-white/50 hover:border-gold'}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-[19px] font-semibold">{FORMAT_LABEL[f].title}</span>
                  <span className="text-[13px] text-muted">
                    {(() => {
                      try {
                        return `from ${formatINR(unitPricePaise(photo, f, catalog.sizes[0], catalog.frames[0]))}`;
                      } catch {
                        return '';
                      }
                    })()}
                  </span>
                </span>
                <span className="mt-0.5 block text-[13px] text-muted">{FORMAT_LABEL[f].note}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {format !== 'digital' && (
          <fieldset className="mt-6">
            <legend className="label">Print size</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup">
              {catalog.sizes.map((s) => (
                <button key={s.id} role="radio" aria-checked={sizeId === s.id} className="chip" onClick={() => setSizeId(s.id)}>{s.label}</button>
              ))}
            </div>
          </fieldset>
        )}

        {format === 'framed' && (
          <fieldset className="mt-6">
            <legend className="label">Frame</legend>
            <div className="grid grid-cols-5 gap-2" role="radiogroup">
              {catalog.frames.map((f) => (
                <button key={f.id} role="radio" aria-checked={frameId === f.id} title={f.name} onClick={() => setFrameId(f.id)}
                  className={`aspect-square rounded-[3px] p-1.5 transition ${frameId === f.id ? 'ring-2 ring-maroon ring-offset-2 ring-offset-ivory' : 'hover:ring-1 hover:ring-gold'}`}>
                  <span className="block h-full w-full" style={{ ...frameSwatch(f.finish, f.color) }}>
                    <span className="m-[22%] block h-[56%] w-[56%] bg-ivory" />
                  </span>
                  <span className="sr-only">{f.name}</span>
                </button>
              ))}
            </div>
            {frame && (
              <p className="mt-2 text-[13px] text-muted"><span className="text-ink">{frame.name}.</span> {frame.description}</p>
            )}
          </fieldset>
        )}

        <div className="mt-6 flex items-center gap-4">
          <span className="label mb-0">Quantity</span>
          <div className="flex items-center rounded-[3px] border border-sand bg-white/60">
            <button className="p-2.5 disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity"><Icon name="minus" size={16} /></button>
            <span className="w-8 text-center tabular-nums" aria-live="polite">{qty}</span>
            <button className="p-2.5 disabled:opacity-40" onClick={() => setQty((q) => Math.min(MAX_QUANTITY, q + 1))} disabled={qty >= MAX_QUANTITY} aria-label="Increase quantity"><Icon name="plus" size={16} /></button>
          </div>
        </div>

        <div className="mt-6 flex items-end justify-between gap-4 border-t border-sand pt-5">
          <div>
            <p className="label mb-0.5">Price</p>
            <p className="font-display text-[34px] font-semibold leading-none tabular-nums">{price !== null ? formatINR(price * qty) : '—'}</p>
            {printOnly !== null && price !== null && (
              <p className="mt-1 text-[12px] text-muted">Print {formatINR(printOnly)} + frame {formatINR(price - printOnly)}{qty > 1 ? ` · ${formatINR(price)} each` : ''}</p>
            )}
          </div>
          <button onClick={wish} aria-pressed={wished} className={`flex items-center gap-2 rounded-[3px] border px-3 py-2.5 text-[13px] transition ${wished ? 'border-maroon bg-maroon/5 text-maroon' : 'border-sand hover:border-gold'}`}>
            <Icon name="heart" size={18} className={wished ? 'fill-maroon' : ''} />
            {wished ? 'In wishlist' : 'Wishlist'}
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button className="btn-ghost border-maroon/50 text-maroon" onClick={addToCart} disabled={price === null}>Add to cart</button>
          <button className="btn-maroon" onClick={buyNow} disabled={price === null}>Buy now</button>
        </div>
        <p className="mt-4 text-[12px] text-muted">Secure payment by Razorpay · Free shipping on physical orders above ₹5,000</p>
      </div>
    </div>
  );
}

export function frameSwatch(finish: string, color: string) {
  const bg: Record<string, string> = {
    wood: `linear-gradient(135deg, #8a5634, ${color} 50%, #3e2414)`,
    rosewood: `linear-gradient(135deg, #6a2e26, ${color} 50%, #240c08)`,
    gold: `linear-gradient(135deg, #f3dc94, ${color} 40%, #7a5a1c 70%, #e6c66e)`,
    black: `linear-gradient(135deg, #3a3634, ${color} 50%, #050505)`,
    ivory: `linear-gradient(135deg, #fbf6ea, ${color} 50%, #c9bea6)`,
  };
  return { background: bg[finish] ?? color, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.15)' };
}

/** Full-screen detail overlay used from the 3D gallery and the 2D gallery. */
export function PhotoDetailModal() {
  const id = useUI((s) => s.openPhotoId);
  const close = () => useUI.getState().openPhoto(null);
  const catalog = useCatalog((s) => s.catalog);
  const photo = id ? findPhoto(catalog, id) : undefined;
  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          className="fixed inset-0 z-50 overflow-y-auto bg-teak/80 backdrop-blur-sm lg:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && close()}
          role="dialog"
          aria-modal="true"
          aria-label={photo.title}
        >
          <motion.div
            className="relative mx-auto min-h-full max-w-7xl overflow-hidden shadow-2xl lg:min-h-0 lg:rounded-[4px]"
            initial={{ y: 24, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <button onClick={close} autoFocus className="teak-glass absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full px-3 py-2 text-[13px] text-ivory hover:text-gold-2" aria-label="Close photograph">
              <Icon name="close" size={16} /> Close <kbd className="hidden text-ivory/50 sm:inline">Esc</kbd>
            </button>
            <PhotoDetailContent photo={photo} onDone={close} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
