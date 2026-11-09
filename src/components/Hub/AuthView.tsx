import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, Coins, Megaphone, Sparkles, WandSparkles } from 'lucide-react';
import { VowiiLogo } from '@/components/VowiiLogo';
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

export function AuthView({ admin = false, recover = false, workspace = false, onComplete }: { admin?: boolean; recover?: boolean; workspace?: boolean; onComplete?: () => void }) {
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
  const form = <div className={panel}>
      <p className="text-xs font-bold uppercase tracking-widest text-blue-200">VOWII AI Growth Hub</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">{title}</h1>
      <p className="mt-3 text-sm text-neutral-400">{admin ? 'Use the verified email assigned to the admin portal.' : 'Create marketing, manage projects and track VOWII service orders.'}</p>
      {showGoogle && <button type="button" onClick={signInWithGoogle} disabled={!!busy || !supabase}
        className="mt-6 flex min-h-10 w-full items-center justify-center gap-3 rounded-xl border border-neutral-500 bg-white px-4 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-neutral-100 disabled:opacity-60">
        <img src="https://www.gstatic.com/images/branding/product/1x/googleg_48dp.png" width="18" height="18" alt="" />
        {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
      </button>}
      {workspace && showGoogle && <div className="mt-5 flex items-center gap-3 text-xs font-semibold text-slate-400"><span className="h-px flex-1 bg-[var(--hub-border)]" /> Or continue with email <span className="h-px flex-1 bg-[var(--hub-border)]" /></div>}
      <form className="mt-6 grid gap-4" onSubmit={submit}>
        {mode !== 'reset' && <Field label="Email"><input className={input} name="email" type="email" autoComplete="email" required /></Field>}
        {mode !== 'forgot' && <Field label="Password"><input className={input} name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 10} required /></Field>}
        <ErrorNotice message={error || (!supabase ? 'Account sign-in is awaiting configuration.' : '')} />
        {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
        <button disabled={!!busy || !supabase} className={primary}>{busy === 'email' ? 'Working…' : { login: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Save password' }[mode]}</button>
      </form>
      {mode !== 'reset' && <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-blue-200">
        {mode !== 'login' && <button onClick={() => { setMode('login'); setError(''); setNotice(''); }}>Sign in</button>}
        {mode === 'login' && !admin && <button onClick={() => { setMode('signup'); setError(''); }}>Create an account</button>}
        {mode === 'login' && <button onClick={() => { setMode('forgot'); setError(''); }}>Forgot password?</button>}
      </div>}
    </div>;

  if (!workspace) return <section className="mx-auto max-w-lg px-5 pb-20 pt-32">{form}</section>;

  return <main className="growth-hub flex min-h-dvh flex-col text-slate-100">
    <header className="border-b border-[var(--hub-border)] bg-[var(--hub-sidebar)]">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <a href="/" className="flex items-center gap-2 rounded-lg font-bold text-white"><VowiiLogo size="sm" showText={false} /> Growth Hub</a>
        <a href="/" className="inline-flex min-h-10 items-center gap-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white sm:text-sm"><ArrowLeft size={15} aria-hidden="true" /> Back to website</a>
      </div>
    </header>
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
      <section className="hub-hero relative isolate hidden overflow-hidden rounded-3xl border border-blue-300/20 p-10 lg:block">
        <div className="pointer-events-none absolute -right-20 -top-32 size-96 rounded-full border border-blue-300/20 shadow-[0_0_0_35px_#60a5fa0d,0_0_0_72px_#60a5fa0d]" aria-hidden="true" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-blue-300/10 px-3 py-1 text-xs font-semibold text-blue-100"><Sparkles size={14} aria-hidden="true" /> AI marketing workspace</p>
          <h2 className="mt-5 max-w-xs text-4xl font-bold tracking-tight text-white">Plan and create your marketing in one place</h2>
          <ul className="mt-8 space-y-4 text-sm text-slate-100">
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-blue-300/15 text-blue-100"><WandSparkles size={17} aria-hidden="true" /></span> Create content and assets with AI</li>
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-violet-300/15 text-violet-100"><Megaphone size={17} aria-hidden="true" /></span> Keep briefs and campaigns organised</li>
            <li className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-teal-300/15 text-teal-100"><Coins size={17} aria-hidden="true" /></span> See the credit cost before every run</li>
          </ul>
        </div>
      </section>
      <div className="mx-auto w-full max-w-md">{form}</div>
    </div>
  </main>;
}
