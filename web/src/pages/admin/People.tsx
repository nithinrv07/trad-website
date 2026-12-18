import { useEffect, useState } from 'react';
import { formatINR } from '@shared/pricing';
import { adminApi, type Customer, type PaymentRecord } from '../../services/admin';
import { useAuth } from '../../store/auth';
import { useUI } from '../../store/ui';
import { Loading, Notice } from '../../components/UI/PageShell';

const th = 'p-3 text-left font-label text-[12px] uppercase tracking-[0.12em]';

export function Payments() {
  const [list, setList] = useState<PaymentRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { adminApi.payments().then((r) => setList(r.payments)).catch((e) => setError(e.message)); }, []);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!list) return <Loading />;
  if (!list.length) return <p className="text-[14px] text-muted">No payment attempts yet.</p>;
  return (
    <div className="overflow-x-auto rounded-[3px] ring-1 ring-sand">
      <table className="w-full min-w-[820px] bg-white/60 text-[14px]">
        <thead className="bg-sand/50"><tr>{['When', 'Order', 'Razorpay payment', 'Amount', 'Method', 'Status', 'Verified by'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{list.map((p) => (
          <tr key={p.id} className="border-t border-sand">
            <td className="p-3">{new Date(p.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>
            <td className="p-3">#{p.order_id.slice(0, 8).toUpperCase()}</td>
            <td className="p-3 font-mono text-[12px]">{p.razorpay_payment_id ?? p.razorpay_order_id}</td>
            <td className="p-3 tabular-nums">{formatINR(p.amount_paise)}</td>
            <td className="p-3">{p.method ?? '—'}</td>
            <td className="p-3">{p.status}{p.error_description && <span className="block text-[12px] text-maroon">{p.error_description}</span>}</td>
            <td className="p-3">{p.verified_via}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function Customers() {
  const me = useAuth((s) => s.user?.id);
  const [list, setList] = useState<Customer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => adminApi.customers().then((r) => setList(r.customers)).catch((e) => setError(e.message));
  useEffect(() => void load(), []);
  const setRole = async (c: Customer) => {
    const role = c.role === 'admin' ? 'customer' : 'admin';
    if (!confirm(role === 'admin' ? `Give ${c.email} full admin access to orders, payments and the catalogue?` : `Remove admin access from ${c.email}?`)) return;
    try { await adminApi.setRole(c.id, role); await load(); useUI.getState().toast('Role updated', 'success'); } catch (e) { useUI.getState().toast(e instanceof Error ? e.message : 'Update failed', 'error'); }
  };
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!list) return <Loading />;
  return (
    <div className="overflow-x-auto rounded-[3px] ring-1 ring-sand">
      <table className="w-full min-w-[760px] bg-white/60 text-[14px]">
        <thead className="bg-sand/50"><tr>{['Customer', 'Phone', 'Joined', 'Orders', 'Spent', 'Role'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{list.map((c) => (
          <tr key={c.id} className="border-t border-sand">
            <td className="p-3"><span className="font-medium">{c.full_name || '—'}</span><span className="block text-[12px] text-muted">{c.email}</span></td>
            <td className="p-3">{c.phone ?? '—'}</td>
            <td className="p-3">{new Date(c.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
            <td className="p-3 tabular-nums">{c.order_count}</td>
            <td className="p-3 tabular-nums">{formatINR(c.total_spent_paise)}</td>
            <td className="p-3">{c.role}{c.id !== me && <button className="ml-3 text-[13px] text-maroon hover:underline" onClick={() => setRole(c)}>{c.role === 'admin' ? 'Remove admin' : 'Make admin'}</button>}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
