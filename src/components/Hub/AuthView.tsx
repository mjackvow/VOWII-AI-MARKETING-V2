import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isGoogleSignInEnabled, supabase } from '@/lib/supabase';
import { ErrorNotice, Field, input, messageOf, panel, primary } from './ui';

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

function dashboardRedirect() {
  const redirect = new URL('/dashboard', location.origin);
  const current = new URLSearchParams(location.search);
  for (const name of ['invite', 'service', 'payment']) {
    const value = current.get(name);
    if (value) redirect.searchParams.set(name, value);
  }
  return redirect.href;
}

export function AuthView({ admin = false, recover = false, onComplete }: { admin?: boolean; recover?: boolean; onComplete?: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>(recover ? 'reset' : 'login');
  const [error, setError] = useState(() => {
    const failed = new URLSearchParams(location.search).has('error') || new URLSearchParams(location.hash.slice(1)).has('error');
    return !admin && !recover && failed ? 'Sign-in could not finish. Try again.' : '';
  });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get('email') ?? '').trim();
    const password = String(values.get('password') ?? '');
    setError('');
    setNotice('');
    setBusy('email');
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: dashboardRedirect() } });
        if (error) throw error;
        setNotice('Check your inbox and confirm your email to open your workspace.');
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth?mode=recovery` });
        if (error) throw error;
        setNotice('If an account exists, its password reset link will arrive by email.');
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        onComplete?.();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onComplete?.();
      }
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(null);
    }
  }

  async function signInWithGoogle() {
    if (!supabase || busy) return;
    setError('');
    setNotice('');
    setBusy('google');
    try {
      if (!await isGoogleSignInEnabled()) throw new Error('Google sign-in is awaiting setup.');
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: dashboardRedirect() },
      });
      if (error) throw error;
    } catch (error) {
      setError(messageOf(error));
      setBusy(null);
    }
  }

  const showGoogle = !admin && (mode === 'login' || mode === 'signup');
  const title = { login: admin ? 'Admin account' : 'Sign in to Growth Hub', signup: 'Create your Growth Hub account', forgot: 'Reset your password', reset: 'Choose a new password' }[mode];
  return <section className="mx-auto max-w-lg px-5 pb-20 pt-32">
    <div className={panel}>
      <p className="text-xs font-bold uppercase tracking-widest text-blue-300">VOWII AI Growth Hub</p>
      <h1 className="mt-2 text-3xl font-bold text-white">{title}</h1>
      <p className="mt-3 text-sm text-neutral-400">{admin ? 'Use the verified email assigned to the admin portal.' : 'Create marketing, manage projects and track VOWII service orders.'}</p>
      {showGoogle && <button type="button" onClick={signInWithGoogle} disabled={!!busy || !supabase}
        className="mt-6 flex min-h-10 w-full items-center justify-center gap-3 rounded-xl border border-neutral-500 bg-white px-4 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-neutral-100 disabled:opacity-60">
        <img src="https://www.gstatic.com/images/branding/product/1x/googleg_48dp.png" width="18" height="18" alt="" />
        {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
      </button>}
      <form className="mt-6 grid gap-4" onSubmit={submit}>
        {mode !== 'reset' && <Field label="Email"><input className={input} name="email" type="email" autoComplete="email" required /></Field>}
        {mode !== 'forgot' && <Field label="Password"><input className={input} name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 10} required /></Field>}
        <ErrorNotice message={error || (!supabase ? 'Account sign-in is awaiting configuration.' : '')} />
        {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
        <button disabled={!!busy || !supabase} className={primary}>{busy === 'email' ? 'Working…' : { login: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Save password' }[mode]}</button>
      </form>
      {mode !== 'reset' && <div className="mt-4 flex flex-wrap gap-4 text-sm text-blue-300">
        {mode !== 'login' && <button onClick={() => { setMode('login'); setError(''); setNotice(''); }}>Sign in</button>}
        {mode === 'login' && !admin && <button onClick={() => { setMode('signup'); setError(''); }}>Create an account</button>}
        {mode === 'login' && <button onClick={() => { setMode('forgot'); setError(''); }}>Forgot password?</button>}
      </div>}
    </div>
  </section>;
}
