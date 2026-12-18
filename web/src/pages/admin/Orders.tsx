import { useEffect, useState } from 'react';
import { ORDER_STATUSES, type Order, type OrderStatus } from '@shared/types';
import { formatINR } from '@shared/pricing';
import { adminApi } from '../../services/admin';
import { useUI } from '../../store/ui';
import { AddressText } from '../../components/Checkout/AddressForm';
import { Loading, Notice } from '../../components/UI/PageShell';
import { STATUS_LABEL } from '../OrderPage';

type AdminOrder = Order & { customer_email?: string | null };
/** Statuses an admin may set by hand. "Paid" only ever comes from a verified Razorpay payment. */
const MANUAL: OrderStatus[] = ['processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

function OrderDetail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [status, setStatus] = useState<OrderStatus>('processing');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => adminApi.order(id).then((r) => setOrder(r.order)).catch((e) => useUI.getState().toast(e.message, 'error'));
  useEffect(() => void load(), [id]);
  if (!order) return <tr><td colSpan={6} className="p-4"><Loading /></td></tr>;
  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((status === 'cancelled' || status === 'refunded') && !confirm(`Mark this order ${STATUS_LABEL[status].toLowerCase()}? Refunds themselves are issued in the Razorpay dashboard.`)) return;
    setBusy(true);
    try {
      await adminApi.setOrderStatus(order.id, status, note.trim());
      setNote('');
      useUI.getState().toast(`Order marked ${STATUS_LABEL[status].toLowerCase()}`, 'success');
      await load();
      onChanged();
    } catch (err) {
      useUI.getState().toast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <tr className="bg-ivory/70"><td colSpan={6} className="p-4">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <ul className="space-y-1 text-[14px]">{order.items?.map((it) => <li key={it.id} className="flex justify-between gap-3"><span>{it.quantity} × {it.title} · {it.format}{it.size_label ? ` ${it.size_label}` : ''}{it.frame_name ? ` · ${it.frame_name}` : ''}</span><span className="tabular-nums">{formatINR(it.line_total_paise)}</span></li>)}</ul>
          <p className="mt-2 text-[13px] text-muted">Razorpay order {order.razorpay_order_id ?? '—'} · payment {order.razorpay_payment_id ?? '—'}</p>
          <ol className="mt-3 space-y-1 text-[13px]">{order.events?.map((ev, i) => <li key={i}><span className="font-medium">{STATUS_LABEL[ev.status]}</span> · {new Date(ev.created_at).toLocaleString('en-IN')}{ev.note ? ` — ${ev.note}` : ''}</li>)}</ol>
        </div>
        <div className="space-y-4">
          {order.shipping_address ? <div className="text-[14px]"><p className="label">Ship to</p><AddressText a={order.shipping_address} /></div> : <p className="text-[13px] text-muted">Digital only — nothing to ship.</p>}
          {order.status === 'pending_payment' || order.status === 'payment_failed' ? (
            <p className="text-[13px] text-muted">Status changes unlock once Razorpay confirms payment.</p>
          ) : (
            <form onSubmit={update} className="space-y-2">
              <label className="label" htmlFor={`st-${order.id}`}>Update status</label>
              <select id={`st-${order.id}`} className="field" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>{MANUAL.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
              <input className="field" placeholder="Note for the customer, e.g. courier and tracking no." value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
              <button className="btn-maroon" disabled={busy}>{busy ? 'Saving…' : 'Update order'}</button>
            </form>
          )}
        </div>
      </div>
    </td></tr>
  );
}

export function Orders() {
  const [filter, setFilter] = useState('');
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = () => adminApi.orders(filter || undefined).then((r) => setOrders(r.orders)).catch((e) => setError(e.message));
  useEffect(() => { setOrders(null); void load(); }, [filter]);
  if (error) return <Notice tone="error">{error}</Notice>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="chip" aria-pressed={filter === ''} onClick={() => setFilter('')}>All</button>
        {ORDER_STATUSES.map((s) => <button key={s} className="chip" aria-pressed={filter === s} onClick={() => setFilter(s)}>{STATUS_LABEL[s]}</button>)}
      </div>
      {!orders ? <Loading /> : orders.length === 0 ? <p className="text-[14px] text-muted">No orders{filter ? ` with status “${STATUS_LABEL[filter as OrderStatus]}”` : ''}.</p> : (
        <div className="overflow-x-auto rounded-[3px] ring-1 ring-sand">
          <table className="w-full min-w-[720px] bg-white/60 text-[14px]">
            <thead className="bg-sand/50 text-left font-label text-[12px] uppercase tracking-[0.12em]"><tr><th className="p-3">Order</th><th>Customer</th><th>Placed</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {orders.flatMap((o) => [
                <tr key={o.id} className="cursor-pointer border-t border-sand hover:bg-sand/25" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
                  <td className="p-3 font-medium">#{o.id.slice(0, 8).toUpperCase()}</td><td>{o.customer_email ?? '—'}</td>
                  <td>{new Date(o.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td><td>{o.items?.length ?? '—'}</td>
                  <td className="tabular-nums">{formatINR(o.total_paise)}</td><td>{STATUS_LABEL[o.status]}</td>
                </tr>,
                open === o.id ? <OrderDetail key={`${o.id}-d`} id={o.id} onChanged={load} /> : null,
              ])}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
