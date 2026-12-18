import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { Notice, PageShell } from '../components/UI/PageShell';

/** Landing page for the password-reset email link (Supabase signs the visitor in from the URL). */
export default function ResetPasswordPage() {
  const user = useAuth((s) => s.user);
  const ready = useAuth((s) => s.ready);
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirmPw) return setError('The two passwords don’t match.');
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    useUI.getState().toast('Your password has been changed', 'success');
    navigate('/account');
  };
  return (
    <PageShell eyebrow="Account" title="Choose a new password">
      {!supabase ? (
        <Notice>Accounts aren’t connected on this deployment yet.</Notice>
      ) : ready && !user ? (
        <Notice tone="error">This reset link has expired or was already used. <button className="underline" onClick={() => useUI.getState().openAuth('forgot')}>Request a new one</button></Notice>
      ) : (
        <form onSubmit={submit} className="max-w-sm space-y-4">
          <div><label className="label" htmlFor="np">New password</label><input id="np" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required /></div>
          <div><label className="label" htmlFor="np2">Confirm password</label><input id="np2" type="password" className="field" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} autoComplete="new-password" required /></div>
          {error && <Notice tone="error">{error}</Notice>}
          <button className="btn-maroon" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
    </PageShell>
  );
}
