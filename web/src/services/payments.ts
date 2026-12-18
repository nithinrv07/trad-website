export interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
export interface RazorpayFailure {
  error: { code?: string; description?: string; reason?: string; metadata?: { payment_id?: string } };
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', cb: (r: RazorpayFailure) => void): void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error('The Razorpay checkout could not be loaded. Check your connection and try again.'));
    };
    document.body.appendChild(s);
  });
  return loading;
}

/**
 * Opens Razorpay Checkout. Resolves with the signed response on success; the caller must
 * send it to the server for verification. Never treat this resolution as "paid".
 */
export async function openRazorpay(opts: {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
  onFailure: (r: RazorpayFailure) => void;
}): Promise<RazorpaySuccess | 'dismissed'> {
  await loadRazorpay();
  return new Promise((resolve) => {
    const rz = new window.Razorpay!({
      key: opts.keyId,
      order_id: opts.orderId,
      amount: opts.amountPaise,
      currency: opts.currency,
      name: opts.name,
      description: opts.description,
      prefill: opts.prefill,
      theme: { color: '#6e1d1d' },
      handler: (r: RazorpaySuccess) => resolve(r),
      modal: { ondismiss: () => resolve('dismissed'), escape: true },
    });
    rz.on('payment.failed', opts.onFailure);
    rz.open();
  });
}
