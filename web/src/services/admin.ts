import type { FrameOption, Order, OrderStatus, Photo, PrintSize } from '@shared/types';
import { api } from './api';

export interface AdminPhoto extends Photo {
  sort: number;
  original_path: string | null;
}
export interface PaymentRecord {
  id: string;
  order_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount_paise: number;
  status: string;
  method: string | null;
  verified_via: string;
  error_description: string | null;
  created_at: string;
}
export interface Customer {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: 'customer' | 'admin';
  created_at: string;
  order_count: number;
  total_spent_paise: number;
}
export interface Analytics {
  revenue_paise: number;
  paid_orders: number;
  average_order_paise: number;
  customers: number;
  by_status: Record<string, number>;
  by_category: { category: string; revenue_paise: number; units: number }[];
  top_photos: { photo_id: string; title: string; units: number; revenue_paise: number }[];
  daily: { date: string; revenue_paise: number; orders: number }[];
}

export const adminApi = {
  me: () => api<{ user: { id: string; email: string | null; role: string } }>('/api/admin/me', { auth: true }),
  analytics: () => api<Analytics>('/api/admin/analytics', { auth: true }),
  photos: () => api<{ photos: AdminPhoto[] }>('/api/admin/photos', { auth: true }),
  createPhoto: (form: FormData) => api<{ photo: AdminPhoto }>('/api/admin/photos', { auth: true, body: form, timeoutMs: 120000 }),
  updatePhoto: (id: string, form: FormData) => api<{ photo: AdminPhoto }>(`/api/admin/photos/${id}`, { method: 'PATCH', auth: true, body: form, timeoutMs: 120000 }),
  deletePhoto: (id: string) => api<{ ok: true }>(`/api/admin/photos/${id}`, { method: 'DELETE', auth: true }),
  sizes: () => api<{ sizes: PrintSize[] }>('/api/admin/sizes', { auth: true }),
  saveSize: (s: PrintSize) => api<{ size: PrintSize }>(`/api/admin/sizes/${encodeURIComponent(s.id)}`, { method: 'PUT', auth: true, body: s }),
  deleteSize: (id: string) => api<{ ok: true }>(`/api/admin/sizes/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),
  frames: () => api<{ frames: FrameOption[] }>('/api/admin/frames', { auth: true }),
  saveFrame: (f: FrameOption) => api<{ frame: FrameOption }>(`/api/admin/frames/${encodeURIComponent(f.id)}`, { method: 'PUT', auth: true, body: f }),
  deleteFrame: (id: string) => api<{ ok: true }>(`/api/admin/frames/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),
  orders: (status?: string) => api<{ orders: (Order & { customer_email?: string | null })[] }>(`/api/admin/orders${status ? `?status=${status}` : ''}`, { auth: true }),
  order: (id: string) => api<{ order: Order & { customer_email?: string | null } }>(`/api/admin/orders/${id}`, { auth: true }),
  setOrderStatus: (id: string, status: OrderStatus, note: string) =>
    api<{ order: Order }>(`/api/admin/orders/${id}/status`, { method: 'PATCH', auth: true, body: { status, note } }),
  payments: () => api<{ payments: PaymentRecord[] }>('/api/admin/payments', { auth: true }),
  customers: () => api<{ customers: Customer[] }>('/api/admin/customers', { auth: true }),
  setRole: (id: string, role: 'customer' | 'admin') => api<{ ok: true }>(`/api/admin/customers/${id}/role`, { method: 'PATCH', auth: true, body: { role } }),
};
