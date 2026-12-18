import type { CategorySlug } from './categories';

export type Format = 'digital' | 'print' | 'framed';

export interface Photo {
  id: string;
  slug: string;
  title: string;
  photographer: string;
  photographer_bio?: string | null;
  description: string;
  story: string;
  category: CategorySlug;
  location?: string | null;
  year?: number | null;
  /** Base price for a print at multiplier 1.0, in paise. */
  base_price_paise: number;
  /** Flat price for a digital download licence, in paise. */
  digital_price_paise: number;
  formats: Format[];
  width: number;
  height: number;
  thumb_url: string;
  preview_url: string;
  is_featured: boolean;
  is_sample: boolean;
  is_published: boolean;
  created_at?: string;
}

export interface PrintSize {
  id: string;
  label: string;
  width_in: number;
  height_in: number;
  price_multiplier: number;
  frame_multiplier: number;
  sort: number;
  active: boolean;
}

export interface FrameOption {
  id: string;
  name: string;
  description: string;
  /** CSS colour / gradient seed used by the preview renderer. */
  color: string;
  finish: 'wood' | 'gold' | 'black' | 'ivory' | 'rosewood';
  moulding_cm: number;
  base_price_paise: number;
  sort: number;
  active: boolean;
}

export interface Catalog {
  photos: Photo[];
  sizes: PrintSize[];
  frames: FrameOption[];
  /** True when the catalogue is the bundled sample set, not real inventory. */
  sample_mode: boolean;
}

export interface CartLine {
  photoId: string;
  format: Format;
  sizeId: string | null;
  frameId: string | null;
  quantity: number;
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'payment_failed'
  | 'refunded';

export const ORDER_STATUSES: OrderStatus[] = [
  'pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'payment_failed', 'refunded',
];

export interface Address {
  id?: string;
  label?: string | null;
  full_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default?: boolean;
}

export interface OrderItem {
  id: string;
  photo_id: string | null;
  title: string;
  thumb_url: string | null;
  format: Format;
  size_id: string | null;
  size_label: string | null;
  frame_id: string | null;
  frame_name: string | null;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
}

export interface OrderEvent {
  status: OrderStatus;
  note: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  status: OrderStatus;
  subtotal_paise: number;
  shipping_paise: number;
  total_paise: number;
  currency: string;
  shipping_address: Address | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
  paid_at: string | null;
  items?: OrderItem[];
  events?: OrderEvent[];
}
