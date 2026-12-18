import type { Address, CartLine, Order } from '@shared/types';
import { api } from './api';

export interface CreatedOrder {
  order: Order;
  payment: { key_id: string; razorpay_order_id: string; amount_paise: number; currency: string; name: string };
}

export const createOrder = (lines: CartLine[], address: Address | null, saveAddress: boolean) =>
  api<CreatedOrder>('/api/orders', { auth: true, body: { items: lines, address, save_address: saveAddress } });

export const resumePayment = (orderId: string) =>
  api<CreatedOrder>(`/api/orders/${orderId}/payment`, { auth: true });

export const listOrders = () => api<{ orders: Order[] }>('/api/orders', { auth: true });

export const getOrder = (id: string) => api<{ order: Order }>(`/api/orders/${id}`, { auth: true });

export const downloadLink = (orderId: string, itemId: string) =>
  api<{ url: string }>(`/api/orders/${orderId}/items/${itemId}/download`, { auth: true });

/** Sends Razorpay's checkout response to the server, which verifies the signature and the payment itself. */
export const verifyPayment = (orderId: string, r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
  api<{ order: Order }>('/api/payments/verify', { auth: true, body: { order_id: orderId, ...r } });

/** Records a failed attempt. This can only move a pending order to payment_failed, never to paid. */
export const reportPaymentFailure = (orderId: string, error: { code?: string; description?: string; payment_id?: string }) =>
  api<{ ok: true }>('/api/payments/failed', { auth: true, body: { order_id: orderId, ...error } });
