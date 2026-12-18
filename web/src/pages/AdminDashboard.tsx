import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authConfigured } from '../config';
import { ApiError } from '../services/api';
import { adminApi } from '../services/admin';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { Loading, Notice } from '../components/UI/PageShell';
import { Overview } from './admin/Overview';
import { Photos } from './admin/Photos';
import { Options } from './admin/Options';
import { Orders } from './admin/Orders';
import { Customers, Payments } from './admin/People';

const TABS = [
  ['overview', 'Overview'],
  ['photos', 'Photographs'],
  ['options', 'Sizes & frames'],
  ['orders', 'Orders'],
  ['payments', 'Payments'],
  ['customers', 'Customers'],
] as const;
type Tab = (typeof TABS)[number][0];

export default function AdminDashboard() {
  const user = useAuth((s) => s.user);
  const ready = useAuth((s) => s.ready);
  const [access, setAccess] = useState<'checking' | 'ok' | 'denied' | 'unavailable'>('checking');
  const [tab, setTab] = useState<Tab>(() => (TABS.some(([k]) => k === location.hash.slice(1)) ? (location.hash.slice(1) as Tab) : 'overview'));

  useEffect(() => {
    if (!user) return;
    setAccess('checking');
    adminApi.me()
      .then((r) => setAccess(r.user.role === 'admin' ? 'ok' : 'denied'))
      .catch((e) => setAccess(e instanceof ApiError && e.unavailable ? 'unavailable' : 'denied'));
  }, [user]);
  useEffect(() => { history.replaceState(null, '', `#${tab}`); }, [tab]);

  let body: React.ReactNode;
  if (!authConfigured) body = <Notice>Accounts aren’t connected on this deployment yet. Set the Supabase keys (see README), then sign in with an account whose role is admin.</Notice>;
  else if (!ready) body = <Loading />;
  else if (!user) body = <div className="space-y-4"><p>Sign in with an admin account to continue.</p><button className="btn-maroon" onClick={() => useUI.getState().openAuth('signin')}>Sign in</button></div>;
  else if (access === 'checking') body = <Loading label="Checking access…" />;
  else if (access === 'unavailable') body = <Notice tone="error">The store API isn’t reachable on this deployment, so the dashboard can’t load. Start the server (see README) and refresh.</Notice>;
  else if (access === 'denied') body = <Notice tone="error">This account doesn’t have admin access.</Notice>;
  else body = tab === 'overview' ? <Overview /> : tab === 'photos' ? <Photos /> : tab === 'options' ? <Options /> : tab === 'orders' ? <Orders /> : tab === 'payments' ? <Payments /> : <Customers />;

  return (
    <div className="paper min-h-full">
      <header className="border-b-[3px] border-gold-2 bg-teak text-ivory">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-baseline gap-4"><Link to="/" className="font-display text-[20px] font-semibold tracking-[0.3em] text-gold-2">KARAIKUDI</Link><span className="eyebrow text-gold/80">Gallery office</span></div>
          <div className="flex items-center gap-4 text-[14px]"><span className="text-ivory/70">{user?.email}</span><Link to="/account" className="text-gold-2 hover:underline">My account</Link></div>
        </div>
        {access === 'ok' && (
          <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5 sm:px-8" role="tablist">
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`whitespace-nowrap border-b-2 px-4 py-3 font-label text-[13px] uppercase tracking-[0.14em] transition-colors ${tab === k ? 'border-gold-2 text-gold-2' : 'border-transparent text-ivory/70 hover:text-ivory'}`}>{l}</button>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">{body}</main>
    </div>
  );
}
