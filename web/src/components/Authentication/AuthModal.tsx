import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from '../../services/supabase';
import { useUI, type AuthMode } from '../../store/ui';
import { Icon } from '../UI/Icon';

const titles: Record<AuthMode, { title: string; sub: string }> = {
  signin: { title: 'Welcome back', sub: 'Sign in to check out, track orders and keep your wishlist on every device.' },
  signup: { title: 'Create your account', sub: 'You only need an account to check out or save your wishlist.' },
  forgot: { title: 'Reset your password', sub: 'We’ll email you a link to choose a new password.' },
};

function AuthForm({ mode, setMode }: { mode: AuthMode; setMode: (m: AuthMode) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const { openAuth, toast } = useUI();

  if (!supabase) {
    return (
      <div className="rounded-[3px] border border-sand bg-white/50 p-4 text-[14px] text-ink/85">
        Accounts aren’t connected on this deployment yet, so signing in and checkout are unavailable. You can still explore the
        gallery, and your cart and wishlist are kept on this device.
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'signin') {
        const { error } = await supabase!.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast('Signed in. Welcome back.', 'success');
        openAuth(null);
      } else if (mode === 'signup') {
        const { data, error } = await supabase!.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${location.origin}/account` } });
        if (error) throw error;
        if (data.session) {
          toast('Your account is ready.', 'success');
          openAuth(null);
        } else setInfo('Check your inbox to confirm your email address, then sign in.');
      } else {
        const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` });
        if (error) throw error;
        setInfo('If an account exists for that address, a reset link is on its way.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate={false}>
      {mode === 'signup' && (
        <div>
          <label className="label" htmlFor="auth-name">Full name</label>
          <input id="auth-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="auth-email">Email</label>
        <input id="auth-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required autoFocus />
      </div>
      {mode !== 'forgot' && (
        <div>
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="auth-password">Password</label>
            {mode === 'signin' && <button type="button" className="text-[12px] text-maroon hover:underline" onClick={() => setMode('forgot')}>Forgot password?</button>}
          </div>
          <input id="auth-password" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 8 : undefined} required />
          {mode === 'signup' && <p className="mt-1 text-[12px] text-muted">At least 8 characters.</p>}
        </div>
      )}
      {error && <p className="rounded-[3px] bg-maroon/5 px-3 py-2 text-[13px] text-maroon" role="alert">{error}</p>}
      {info && <p className="rounded-[3px] bg-[#3f5a36]/10 px-3 py-2 text-[13px] text-[#3f5a36]" role="status">{info}</p>}
      <button className="btn-maroon w-full" disabled={busy}>
        {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
      </button>
    </form>
  );
}

export function AuthModal() {
  const mode = useUI((s) => s.authOpen);
  const openAuth = useUI((s) => s.openAuth);
  return (
    <AnimatePresence>
      {mode && (
        <motion.div className="fixed inset-0 z-[55] flex items-center justify-center bg-teak/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && openAuth(null)}>
          <motion.div className="paper gilt-rule relative w-full max-w-md rounded-[4px] px-8 pb-8 pt-9 shadow-2xl" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}
            role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="absolute right-4 top-4 rounded-full p-1.5 text-muted hover:text-ink" onClick={() => openAuth(null)} aria-label="Close"><Icon name="close" size={18} /></button>
            <p className="eyebrow text-center text-maroon">KARAIKUDI</p>
            <h2 id="auth-title" className="mt-1 text-center font-display text-[30px] font-semibold">{titles[mode].title}</h2>
            <p className="mb-6 mt-1 text-center text-[14px] text-muted">{titles[mode].sub}</p>
            <AuthForm key={mode} mode={mode} setMode={openAuth} />
            <p className="mt-5 text-center text-[13px] text-muted">
              {mode === 'signin' ? (
                <>New here? <button className="text-maroon hover:underline" onClick={() => openAuth('signup')}>Create an account</button></>
              ) : (
                <>Already have an account? <button className="text-maroon hover:underline" onClick={() => openAuth('signin')}>Sign in</button></>
              )}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
