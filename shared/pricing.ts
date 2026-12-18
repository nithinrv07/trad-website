import type { CartLine, FrameOption, Format, Photo, PrintSize } from './types';

/** Physical orders below this subtotal pay a flat shipping fee (paise). */
export const FREE_SHIPPING_THRESHOLD_PAISE = 500_000; // ₹5,000
export const SHIPPING_FEE_PAISE = 15_000; // ₹150
export const MAX_QUANTITY = 10;

/** Round to the nearest whole rupee so prices look intentional. */
const roundRupee = (paise: number) => Math.round(paise / 100) * 100;

export class PricingError extends Error {}

/**
 * The single pricing rule, used by the browser for display and by the API as
 * the authoritative source when an order is created.
 */
export function unitPricePaise(
  photo: Pick<Photo, 'base_price_paise' | 'digital_price_paise' | 'formats'>,
  format: Format,
  size: PrintSize | null | undefined,
  frame: FrameOption | null | undefined,
): number {
  if (!photo.formats.includes(format)) throw new PricingError(`Format ${format} is not offered for this photograph`);
  if (format === 'digital') return photo.digital_price_paise;
  if (!size || !size.active) throw new PricingError('A valid print size is required');
  const print = photo.base_price_paise * size.price_multiplier;
  if (format === 'print') return roundRupee(print);
  if (!frame || !frame.active) throw new PricingError('A valid frame is required');
  return roundRupee(print + frame.base_price_paise * size.frame_multiplier);
}

export const isPhysical = (format: Format) => format !== 'digital';

export interface PricedLine extends CartLine {
  unit_price_paise: number;
  line_total_paise: number;
}

export interface Quote {
  lines: PricedLine[];
  subtotal_paise: number;
  shipping_paise: number;
  total_paise: number;
  has_physical: boolean;
}

export function quote(
  lines: CartLine[],
  lookup: {
    photo: (id: string) => Photo | undefined;
    size: (id: string) => PrintSize | undefined;
    frame: (id: string) => FrameOption | undefined;
  },
): Quote {
  const priced: PricedLine[] = lines.map((line) => {
    const photo = lookup.photo(line.photoId);
    if (!photo || !photo.is_published) throw new PricingError('A photograph in the cart is no longer available');
    const qty = Math.trunc(line.quantity);
    if (!(qty >= 1 && qty <= MAX_QUANTITY)) throw new PricingError(`Quantity must be between 1 and ${MAX_QUANTITY}`);
    const size = line.sizeId ? lookup.size(line.sizeId) : undefined;
    const frame = line.frameId ? lookup.frame(line.frameId) : undefined;
    const unit = unitPricePaise(photo, line.format, size, frame);
    return {
      ...line,
      sizeId: line.format === 'digital' ? null : line.sizeId,
      frameId: line.format === 'framed' ? line.frameId : null,
      quantity: qty,
      unit_price_paise: unit,
      line_total_paise: unit * qty,
    };
  });
  const subtotal = priced.reduce((s, l) => s + l.line_total_paise, 0);
  const physicalSubtotal = priced.filter((l) => isPhysical(l.format)).reduce((s, l) => s + l.line_total_paise, 0);
  const hasPhysical = priced.some((l) => isPhysical(l.format));
  const shipping = hasPhysical && physicalSubtotal < FREE_SHIPPING_THRESHOLD_PAISE ? SHIPPING_FEE_PAISE : 0;
  return { lines: priced, subtotal_paise: subtotal, shipping_paise: shipping, total_paise: subtotal + shipping, has_physical: hasPhysical };
}

export const formatINR = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);

/** Cheapest price a photograph can be bought for, for "from ₹" labels. */
export function fromPricePaise(photo: Photo, sizes: PrintSize[]): number {
  const candidates: number[] = [];
  if (photo.formats.includes('digital')) candidates.push(photo.digital_price_paise);
  const smallest = sizes.filter((s) => s.active).sort((a, b) => a.price_multiplier - b.price_multiplier)[0];
  if (smallest && photo.formats.includes('print')) candidates.push(roundRupee(photo.base_price_paise * smallest.price_multiplier));
  return candidates.length ? Math.min(...candidates) : photo.base_price_paise;
}
