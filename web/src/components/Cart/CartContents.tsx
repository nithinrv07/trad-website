import type { CartLine } from '@shared/types';
import { FREE_SHIPPING_THRESHOLD_PAISE, formatINR, MAX_QUANTITY } from '@shared/pricing';
import { findFrame, findPhoto, findSize, useCatalog } from '../../store/catalog';
import { lineKey, useCart } from '../../store/cart';
import { useQuote } from '../../hooks/useQuote';
import { useUI } from '../../store/ui';
import { Icon } from '../UI/Icon';
import { frameSwatch } from '../Product/PhotoDetail';

const FORMAT: Record<CartLine['format'], string> = { digital: 'Digital download', print: 'Fine-art print', framed: 'Framed photograph' };

export function CartLines({ editable = true }: { editable?: boolean }) {
  const lines = useCart((s) => s.lines);
  const { setQuantity, remove } = useCart();
  const catalog = useCatalog((s) => s.catalog);
  const { quote } = useQuote(lines);
  return (
    <ul className="divide-y divide-sand">
      {lines.map((l) => {
        const key = lineKey(l);
        const photo = findPhoto(catalog, l.photoId);
        const size = findSize(catalog, l.sizeId);
        const frame = findFrame(catalog, l.frameId);
        const priced = quote?.lines.find((p) => lineKey(p) === key);
        if (!photo) {
          return (
            <li key={key} className="flex items-center justify-between gap-3 py-4 text-[14px] text-muted">
              This photograph is no longer available.
              <button className="text-maroon underline" onClick={() => remove(key)}>Remove</button>
            </li>
          );
        }
        return (
          <li key={key} className="flex gap-4 py-4">
            <button className="shrink-0" onClick={() => useUI.getState().openPhoto(photo.id)} aria-label={`View ${photo.title}`}>
              <span className="block p-[5px]" style={l.format === 'framed' && frame ? frameSwatch(frame.finish, frame.color) : { background: '#f6f0e2', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
                <span className="block bg-ivory p-[4px]"><img src={photo.thumb_url} alt="" className="h-16 w-16 object-cover" /></span>
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[19px] font-semibold leading-tight">{photo.title}</p>
              <p className="text-[13px] text-muted">
                {FORMAT[l.format]}
                {size && ` · ${size.label}`}
                {frame && ` · ${frame.name}`}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                {editable ? (
                  <div className="flex items-center rounded-[3px] border border-sand bg-white/60">
                    <button className="p-1.5 disabled:opacity-40" onClick={() => setQuantity(key, l.quantity - 1)} disabled={l.quantity <= 1} aria-label="Decrease quantity"><Icon name="minus" size={14} /></button>
                    <span className="w-7 text-center text-[14px] tabular-nums">{l.quantity}</span>
                    <button className="p-1.5 disabled:opacity-40" onClick={() => setQuantity(key, l.quantity + 1)} disabled={l.quantity >= MAX_QUANTITY} aria-label="Increase quantity"><Icon name="plus" size={14} /></button>
                  </div>
                ) : (
                  <span className="text-[13px] text-muted">Qty {l.quantity}</span>
                )}
                <span className="font-medium tabular-nums">{priced ? formatINR(priced.line_total_paise) : '—'}</span>
              </div>
            </div>
            {editable && (
              <button className="self-start p-1 text-muted hover:text-maroon" onClick={() => remove(key)} aria-label={`Remove ${photo.title}`}>
                <Icon name="trash" size={18} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function CartSummary() {
  const lines = useCart((s) => s.lines);
  const { quote, error } = useQuote(lines);
  if (error) return <p className="rounded-[3px] bg-maroon/5 px-3 py-2 text-[13px] text-maroon">{error} Please remove it to continue.</p>;
  if (!quote) return null;
  const physical = quote.lines.filter((l) => l.format !== 'digital').reduce((s, l) => s + l.line_total_paise, 0);
  return (
    <dl className="space-y-1.5 text-[14px]">
      <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatINR(quote.subtotal_paise)}</dd></div>
      <div className="flex justify-between">
        <dt className="text-muted">Shipping</dt>
        <dd className="tabular-nums">{!quote.has_physical ? 'Not needed' : quote.shipping_paise ? formatINR(quote.shipping_paise) : 'Free'}</dd>
      </div>
      {quote.has_physical && quote.shipping_paise > 0 && (
        <p className="text-[12px] text-muted">Add {formatINR(FREE_SHIPPING_THRESHOLD_PAISE - physical)} more in prints for free shipping.</p>
      )}
      <div className="flex justify-between border-t border-sand pt-2.5 font-display text-[22px] font-semibold">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatINR(quote.total_paise)}</dd>
      </div>
      <p className="text-[12px] text-muted">Prices include GST.</p>
    </dl>
  );
}
