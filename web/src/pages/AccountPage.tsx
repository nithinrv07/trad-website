import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Address, Order } from '@shared/types';
import { formatINR } from '@shared/pricing';
import { authConfigured } from '../config';
import { supabase } from '../services/supabase';
import { deleteAddress, listAddresses, saveAddress, updateProfile } from '../services/account';
import { listOrders } from '../services/orders';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { useWishlist } from '../store/wishlist';
import { AddressForm, AddressText } from '../components/Checkout/AddressForm';
import { Loading, Notice, PageShell } from '../components/UI/PageShell';
import { STATUS_LABEL } from './OrderPage';

function Profile() {
  const user = useAuth((s) => s.user)!;
  const profile = useAuth((s) => s.profile);
  const refresh = useAuth((s) => s.refreshProfile);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setName(profile?.full_name ?? '');
    setPhone(profile?.phone ?? '');
  }, [profile]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(user.id, { full_name: name.trim(), phone: phone.trim() });
      await refresh();
      useUI.getState().toast('Profile saved', 'success');
    } catch (err) {
      useUI.getState().toast(err instanceof Error ? err.message : 'Could not save your profile', 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <div><label className="label" htmlFor="p-name">Full name</label><input id="p-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
      <div><label className="label" htmlFor="p-phone">Mobile number</label><input id="p-phone" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" /></div>
      <div className="sm:col-span-2"><label className="label">Email</label><p className="text-[15px]">{user.email}</p></div>
      <div><button className="btn-maroon" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div>
    </form>
  );
}

function Addresses() {
  const user = useAuth((s) => s.user)!;
  const [list, setList] = useState<Address[] | null>(null);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const reload = () => listAddresses().then(setList).catch(() => setList([]));
  useEffect(() => void reload(), []);
  const save = async (a: Address) => {
    setBusy(true);
    try {
      await saveAddress(user.id, editing && editing !== 'new' ? { ...a, id: editing.id } : a);
      setEditing(null);
      await reload();
      useUI.getState().toast('Address saved', 'success');
    } catch (e) {
      useUI.getState().toast(e instanceof Error ? e.message : 'Could not save the address', 'error');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (a: Address) => {
    if (!confirm(`Delete the address for ${a.full_name}, ${a.city}?`)) return;
    try {
      await deleteAddress(a.id!);
      await reload();
    } catch (e) {
      useUI.getState().toast(e instanceof Error ? e.message : 'Could not delete the address', 'error');
    }
  };
  if (!list) return <Loading />;
  if (editing) return <AddressForm initial={editing === 'new' ? undefined : editing} submitLabel="Save address" onSubmit={save} onCancel={() => setEditing(null)} busy={busy} />;
  return (
    <div className="space-y-3">
      {list.length === 0 && <p className="text-[14px] text-muted">No saved addresses yet.</p>}
      {list.map((a) => (
        <div key={a.id} className="flex items-start justify-between gap-4 rounded-[3px] border border-sand bg-white/50 p-4">
          <div>{a.is_default && <p className="eyebrow mb-1 text-maroon">Default</p>}<AddressText a={a} /></div>
          <div className="flex shrink-0 gap-3 text-[13px]"><button className="text-maroon hover:underline" onClick={() => setEditing(a)}>Edit</button><button className="text-muted hover:text-maroon" onClick={() => remove(a)}>Delete</button></div>
        </div>
      ))}
      <button className="btn-ghost" onClick={() => setEditing('new')}>Add an address</button>
    </div>
  );
}

function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    listOrders().then((r) => setOrders(r.orders)).catch((e) => setError(e instanceof Error ? e.message : 'Orders could not be loaded.'));
  }, []);
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!orders) return <Loading />;
  if (!orders.length) return <p className="text-[14px] text-muted">No orders yet. <Link to="/gallery" className="text-maroon underline">Find a photograph to take home.</Link></p>;
  return (
    <ul className="divide-y divide-sand">
      {orders.map((o) => (
        <li key={o.id}>
          <Link to={`/orders/${o.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-maroon">
            <span><span className="font-medium">#{o.id.slice(0, 8).toUpperCase()}</span><span className="ml-3 text-[13px] text-muted">{new Date(o.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span></span>
            <span className="flex items-center gap-4"><span className="text-[13px]">{STATUS_LABEL[o.status]}</span><span className="tabular-nums">{formatINR(o.total_paise)}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AccountPage() {
  const user = useAuth((s) => s.user);
  const ready = useAuth((s) => s.ready);
  const profile = useAuth((s) => s.profile);
  const wishCount = useWishlist((s) => s.ids.length);
  const [tab, setTab] = useState<'profile' | 'addresses' | 'orders'>('orders');

  if (!authConfigured) {
    return <PageShell eyebrow="Account" title="Your account"><Notice>Accounts aren’t connected on this deployment yet. Your cart and wishlist are kept on this device in the meantime.</Notice></PageShell>;
  }
  if (!ready) return <PageShell eyebrow="Account" title="Your account"><Loading /></PageShell>;
  if (!user) {
    return (
      <PageShell eyebrow="Account" title="Your account" tamil="கணக்கு">
        <p className="max-w-lg text-[15px] text-muted">Sign in to see your orders, manage addresses and keep your wishlist on every device. Exploring the gallery never needs an account.</p>
        <div className="mt-6 flex gap-3">
          <button className="btn-maroon" onClick={() => useUI.getState().openAuth('signin')}>Sign in</button>
          <button className="btn-ghost" onClick={() => useUI.getState().openAuth('signup')}>Create account</button>
        </div>
      </PageShell>
    );
  }
  const tabs = [['orders', 'Orders'], ['addresses', 'Addresses'], ['profile', 'Profile']] as const;
  return (
    <PageShell eyebrow="Account" title={`Vanakkam${profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}`} tamil="வணக்கம்"
      actions={<div className="flex gap-3">
        {profile?.role === 'admin' && <Link to="/admin" className="btn-gold">Admin</Link>}
        <button className="btn-ghost text-ivory" onClick={() => supabase?.auth.signOut().then(() => useUI.getState().toast('Signed out', 'info'))}>Sign out</button>
      </div>}>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} aria-pressed={tab === k} className="chip" onClick={() => setTab(k)}>{l}</button>)}
        <Link to="/wishlist" className="chip">Wishlist ({wishCount})</Link>
      </div>
      <div className="rounded-[3px] bg-white/45 p-6 ring-1 ring-sand">
        {tab === 'orders' ? <Orders /> : tab === 'addresses' ? <Addresses /> : <Profile />}
      </div>
    </PageShell>
  );
}
