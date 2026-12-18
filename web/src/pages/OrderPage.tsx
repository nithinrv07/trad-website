import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Order, OrderStatus } from '@shared/types';
import { formatINR } from '@shared/pricing';
import { downloadLink, getOrder, resumePayment } from '../services/orders';
import { usePayment } from '../hooks/usePayment';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { AddressText } from '../components/Checkout/AddressForm';
import { Icon } from '../components/UI/Icon';
import { Loading, Notice, PageShell } from '../components/UI/PageShell';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  processing: 'Being prepared',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  payment_failed: 'Payment failed',
  refunded: 'Refunded',
};
const PAID: OrderStatus[] = ['paid', 'processing', 'shipped', 'delivered'];

export default function OrderPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const confirming = params.get('confirm') === '1';
  const user = useAuth((s) => s.user);
  const authReady = useAuth((s) => s.ready);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [polls, setPolls] = useState(0);
  const { pay, phase } = usePayment();
  const timer = useRef<number | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const { order } = await getOrder(id);
      setOrder(order);
      setError(null);
      return order;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This order could not be loaded.');
      return null;
    }
  }, [id]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  // After checkout, keep asking the server until it has verified the payment (up to ~45 s).
  useEffect(() => {
    if (!confirming || !order || order.status !== 'pending_payment' || polls >= 15) return;
    timer.current = window.setTimeout(async () => {
      await load();
      setPolls((n) => n + 1);
    }, 3000);
    return () => clearTimeout(timer.current);
  }, [confirming, order, polls, load]);

  const retry = async () => {
    try {
      const created = await resumePayment(id);
      await pay(created, { clearCartOnSuccess: false });
    } catch (e) {
      useUI.getState().toast(e instanceof Error ? e.message : 'Payment could not be started.', 'error');
    }
  };

  const download = async (itemId: string) => {
    try {
      const { url } = await downloadLink(id, itemId);
      window.location.assign(url);
    } catch (e) {
      useUI.getState().toast(e instanceof Error ? e.message : 'The download link could not be created.', 'error');
    }
  };

  if (authReady && !user) {
    return (
      <PageShell eyebrow="Order" title="Sign in to view this order">
        <p className="mb-5 max-w-lg text-[15px] text-muted">Orders are kept with the account that placed them. Sign in with that account to see payment status, tracking and downloads.</p>
        <button className="btn-maroon" onClick={() => useUI.getState().openAuth('signin')}>Sign in</button>
      </PageShell>
    );
  }
  if (error && !order) return <PageShell eyebrow="Order" title="Order unavailable"><Notice tone="error">{error}</Notice></PageShell>;
  if (!order) return <PageShell eyebrow="Order" title="Your order"><Loading /></PageShell>;

  const paid = PAID.includes(order.status);
  const waiting = order.status === 'pending_payment' && confirming && polls < 15;
  const heading = paid ? 'Thank you — your payment is confirmed' : waiting ? 'Confirming your payment…' : order.status === 'payment_failed' ? 'Your payment didn’t go through' : order.status === 'pending_payment' ? 'Awaiting payment' : STATUS_LABEL[order.status];

  return (
    <PageShell eyebrow={`Order ${order.id.slice(0, 8).toUpperCase()}`} title={heading}>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {paid && <Notice tone="success">Nandri! A receipt is on its way to your email. {order.items?.some((i) => i.format !== 'digital') ? 'We’ll let you know when your prints ship.' : 'Your downloads are ready below.'}</Notice>}
          {waiting && <Notice><span className="inline-flex items-center gap-2"><span className="h-3 w-3 animate-spin rounded-full border-2 border-gold border-t-transparent" />We’re confirming the payment with Razorpay. This usually takes a few seconds; please keep this page open.</span></Notice>}
          {order.status === 'pending_payment' && !waiting && (
            <Notice>We haven’t received a confirmed payment for this order. If money left your account, it will be confirmed automatically or refunded by your bank.
              <button className="btn-maroon mt-3 flex" onClick={retry} disabled={phase !== 'idle'}>Pay {formatINR(order.total_paise)}</button></Notice>
          )}
          {order.status === 'payment_failed' && (
            <Notice tone="error">The bank declined or the payment was cancelled. No money has been taken for this order.
              <button className="btn-maroon mt-3 flex" onClick={retry} disabled={phase !== 'idle'}>Try again</button></Notice>
          )}

          <ul className="divide-y divide-sand rounded-[3px] bg-white/45 px-5 ring-1 ring-sand">
            {order.items?.map((it) => (
              <li key={it.id} className="flex items-center gap-4 py-4">
                {it.thumb_url && <img src={it.thumb_url} alt="" className="h-16 w-16 object-cover ring-4 ring-ivory" />}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[19px] font-semibold">{it.title}</p>
                  <p className="text-[13px] text-muted">{it.format === 'digital' ? 'Digital download' : it.format === 'print' ? 'Fine-art print' : 'Framed photograph'}{it.size_label ? ` · ${it.size_label}` : ''}{it.frame_name ? ` · ${it.frame_name}` : ''} · Qty {it.quantity}</p>
                  {paid && it.format === 'digital' && (
                    <button className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-maroon hover:underline" onClick={() => download(it.id)}><Icon name="download" size={15} /> Download full resolution</button>
                  )}
                </div>
                <span className="tabular-nums">{formatINR(it.line_total_paise)}</span>
              </li>
            ))}
          </ul>
        </div>
        <aside className="space-y-5">
          <div className="paper gilt-rule rounded-[4px] p-5">
            <dl className="space-y-1.5 text-[14px]">
              <div className="flex justify-between"><dt className="text-muted">Status</dt><dd className="font-medium">{STATUS_LABEL[order.status]}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Placed</dt><dd>{new Date(order.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatINR(order.subtotal_paise)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd className="tabular-nums">{order.shipping_paise ? formatINR(order.shipping_paise) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-sand pt-2 font-display text-[20px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatINR(order.total_paise)}</dd></div>
            </dl>
          </div>
          {order.shipping_address && <div className="rounded-[3px] bg-white/45 p-5 ring-1 ring-sand"><p className="label">Shipping to</p><AddressText a={order.shipping_address} /></div>}
          {order.events?.length ? (
            <div className="rounded-[3px] bg-white/45 p-5 ring-1 ring-sand">
              <p className="label">Tracking</p>
              <ol className="relative mt-2 space-y-3 border-l border-gold/50 pl-4">
                {order.events.map((e, i) => (
                  <li key={i} className="text-[13px]">
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-gold" />
                    <span className="font-medium">{STATUS_LABEL[e.status]}</span> · {new Date(e.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    {e.note && <span className="block text-muted">{e.note}</span>}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          <Link to="/account" className="btn-ghost w-full">All my orders</Link>
        </aside>
      </div>
    </PageShell>
  );
}
