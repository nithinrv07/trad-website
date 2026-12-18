import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Address } from '@shared/types';
import { formatINR } from '@shared/pricing';
import { useCart } from '../store/cart';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { useQuote } from '../hooks/useQuote';
import { usePayment } from '../hooks/usePayment';
import { authConfigured } from '../config';
import { listAddresses, saveAddress } from '../services/account';
import { createOrder } from '../services/orders';
import { ApiError } from '../services/api';
import { CartLines, CartSummary } from '../components/Cart/CartContents';
import { AddressForm, AddressText } from '../components/Checkout/AddressForm';
import { Loading, Notice, PageShell } from '../components/UI/PageShell';

function Step({ n, title, children, done }: { n: number; title: string; children: React.ReactNode; done?: boolean }) {
  return (
    <section className="rounded-[3px] bg-white/45 p-5 ring-1 ring-sand sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 font-display text-[24px] font-semibold">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full font-label text-[13px] ${done ? 'bg-maroon text-ivory' : 'border border-gold text-gold-3'}`}>{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function CheckoutPage() {
  const lines = useCart((s) => s.lines);
  const { quote, error: quoteError } = useQuote(lines);
  const user = useAuth((s) => s.user);
  const authReady = useAuth((s) => s.ready);
  const openAuth = useUI((s) => s.openAuth);
  const { pay, phase } = usePayment();

  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [selected, setSelected] = useState<string | 'new' | null>(null);
  const [newAddress, setNewAddress] = useState<Address | null>(null);
  const [saveNew, setSaveNew] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const needsAddress = quote?.has_physical ?? false;

  useEffect(() => {
    if (!user || !needsAddress) return;
    listAddresses()
      .then((list) => {
        setAddresses(list);
        setSelected(list.find((a) => a.is_default)?.id ?? list[0]?.id ?? 'new');
      })
      .catch(() => {
        setAddresses([]);
        setSelected('new');
      });
  }, [user, needsAddress]);

  const address: Address | null = !needsAddress ? null : selected === 'new' ? newAddress : addresses?.find((a) => a.id === selected) ?? null;
  const ready = Boolean(quote && user && (!needsAddress || address));

  const placeOrder = async () => {
    if (!quote || !user) return;
    setError(null);
    setCreating(true);
    try {
      if (selected === 'new' && address && saveNew) {
        try {
          await saveAddress(user.id, address);
        } catch {
          /* saving to the address book is optional */
        }
      }
      const created = await createOrder(lines, address, false);
      setCreating(false);
      await pay(created, { clearCartOnSuccess: true });
    } catch (e) {
      setCreating(false);
      if (e instanceof ApiError && e.unavailable) setError('Online payments aren’t connected on this deployment yet, so orders can’t be placed. Your cart is saved on this device.');
      else setError(e instanceof Error ? e.message : 'Your order could not be created. Please try again.');
    }
  };

  if (!lines.length) {
    return (
      <PageShell eyebrow="Checkout" title="Your cart is empty">
        <p className="text-[15px] text-muted">Choose a photograph in the mansion or the gallery, then come back here.</p>
        <div className="mt-6 flex gap-3"><Link to="/" className="btn-gold">Enter the mansion</Link><Link to="/gallery" className="btn-ghost">Browse the gallery</Link></div>
      </PageShell>
    );
  }

  return (
    <PageShell eyebrow="Checkout" title="Complete your order" tamil="கொள்முதல்">
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Step n={1} title="Your account" done={Boolean(user)}>
            {!authConfigured ? (
              <Notice>Accounts and payments aren’t connected on this deployment yet, so checkout is unavailable. Your cart is saved on this device.</Notice>
            ) : !authReady ? (
              <Loading />
            ) : user ? (
              <p className="text-[15px]">Signed in as <span className="font-medium">{user.email}</span></p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[15px] text-muted">Sign in so we can send your receipt and you can track this order.</p>
                <button className="btn-maroon" onClick={() => openAuth('signin')}>Sign in</button>
                <button className="btn-ghost" onClick={() => openAuth('signup')}>Create account</button>
              </div>
            )}
          </Step>

          {needsAddress && (
            <Step n={2} title="Shipping address" done={Boolean(address)}>
              {!user ? (
                <p className="text-[14px] text-muted">Sign in first to choose where your prints should go.</p>
              ) : addresses === null ? (
                <Loading />
              ) : (
                <div className="space-y-3">
                  {addresses.map((a) => (
                    <label key={a.id} className={`flex cursor-pointer gap-3 rounded-[3px] border p-3 transition ${selected === a.id ? 'border-maroon bg-maroon/5' : 'border-sand hover:border-gold'}`}>
                      <input type="radio" name="addr" checked={selected === a.id} onChange={() => setSelected(a.id!)} className="mt-1 accent-[#6e1d1d]" />
                      <AddressText a={a} />
                    </label>
                  ))}
                  {selected !== 'new' ? (
                    <button className="text-[14px] text-maroon hover:underline" onClick={() => setSelected('new')}>+ Use a different address</button>
                  ) : newAddress ? (
                    <div className="rounded-[3px] border border-maroon bg-maroon/5 p-3">
                      <AddressText a={newAddress} />
                      <button className="ml-3 text-[13px] text-maroon underline" onClick={() => setNewAddress(null)}>Edit</button>
                    </div>
                  ) : (
                    <AddressForm submitLabel="Use this address" onSubmit={(a) => setNewAddress(a)} onCancel={addresses.length ? () => setSelected(addresses[0].id!) : undefined}
                      extra={<label className="flex items-center gap-2 text-[14px] sm:col-span-2"><input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="accent-[#6e1d1d]" />Save to my address book</label>} />
                  )}
                </div>
              )}
            </Step>
          )}

          <Step n={needsAddress ? 3 : 2} title="Review your photographs">
            <CartLines />
          </Step>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="paper gilt-rule rounded-[4px] p-6 shadow-lg">
            <h2 className="mb-4 font-display text-[24px] font-semibold">Order summary</h2>
            <CartSummary />
            {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
            <button className="btn-maroon mt-5 w-full py-3.5" disabled={!ready || Boolean(quoteError) || creating || phase !== 'idle'} onClick={placeOrder}>
              {creating ? 'Creating your order…' : phase === 'paying' ? 'Waiting for payment…' : phase === 'verifying' ? 'Confirming payment…' : quote ? `Pay ${formatINR(quote.total_paise)} securely` : 'Pay securely'}
            </button>
            {!ready && !quoteError && authConfigured && (
              <p className="mt-2 text-center text-[12px] text-muted">{!user ? 'Sign in to continue.' : needsAddress && !address ? 'Add a shipping address to continue.' : ''}</p>
            )}
            <p className="mt-4 text-center text-[12px] text-muted">Payments are processed by Razorpay (UPI, cards, net banking). Your order is confirmed only after the payment is verified.</p>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
