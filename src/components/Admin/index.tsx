import { useEffect, useState, type FormEvent } from 'react';
import { LockKeyhole } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { api, supabase } from '@/lib/supabase';
import { AuthView, useSession } from '../Hub/AuthView';
import { date, ErrorNotice, Field, input, messageOf, money, panel, primary, secondary } from '../Hub/ui';
import { DataForm } from '../Hub/WorkspacePanels';
import { VOWII_SERVICES } from '@/data/servicesData';

type Order = { id: string; service_id: string; status: string; paid_at: string | null; created_at: string; cents: number; public_update: string; data: Record<string, unknown>; notes: { author: string; text: string; date: string }[] };
type Ticket = { id: string; data: Record<string, string>; status: string; created_at: string; notes: Order['notes'] };
type Account = { id: string; email: string; name: string | null; monthly_left: number; purchased_left: number; premium_until: string | null };
type AdminData = { orders: Order[]; tickets: Ticket[]; accounts: Account[]; metrics: { organizations: number; premium: number } };

function Notes({ notes }: { notes: Order['notes'] }) {
  return notes.length ? <ul className="space-y-2 border-l border-white/15 pl-3 text-sm text-neutral-300">
    {notes.map((note, index) => <li key={index}>{note.text} <span className="text-neutral-500">· {note.author}, {date(note.date)}</span></li>)}
  </ul> : null;
}

function OpsDashboard({ data, update }: { data: AdminData; update: (args?: Record<string, unknown>) => Promise<void> }) {
  const [tab, setTab] = useState<'Orders' | 'Support' | 'Accounts'>('Orders');
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-4">
      {Object.entries({ Organizations: data.metrics.organizations, Premium: data.metrics.premium, Orders: data.orders.length, Tickets: data.tickets.length }).map(([label, value]) =>
        <div key={label} className={panel}><p className="text-2xl font-bold">{value}</p><p className="text-sm text-neutral-400">{label}</p></div>)}
    </div>
    <nav aria-label="Admin dashboard" className="flex flex-wrap gap-2">
      {(['Orders','Support','Accounts'] as const).map(item => <button key={item} aria-current={tab === item ? 'page' : undefined} className={tab === item ? primary : secondary} onClick={() => setTab(item)}>{item}</button>)}
    </nav>
    {tab === 'Orders' && <section className={panel}><h2 className="text-xl font-bold">Managed-service orders</h2>
      {!data.orders.length && <p className="mt-4 text-neutral-400">Orders will appear when customers start checkout.</p>}
      {data.orders.map(order => <details key={order.id} className="mt-4 border-t border-white/10 pt-4">
        <summary className="cursor-pointer"><strong>{VOWII_SERVICES.find(item => item.id === order.service_id)?.title || order.service_id}</strong> · {order.status} · {money(order.cents)}</summary>
        <div className="mt-3 space-y-4">
          <p className="break-words text-xs text-neutral-400">{order.id} · {date(order.created_at)} · {order.paid_at ? 'Verified PayFast payment' : 'Awaiting verified payment'}</p>
          <dl className="grid gap-2 text-sm">{Object.entries(order.data).filter(([,value]) => value && (!Array.isArray(value) || value.length)).map(([key, value]) => <div key={key}>
            <dt className="font-semibold capitalize">{key.replaceAll('_', ' ')}</dt><dd className="whitespace-pre-wrap break-all text-neutral-300">{typeof value === 'string' ? value : JSON.stringify(value, null, 2)}</dd>
          </div>)}</dl>
          <Notes notes={order.notes} />
          {!['Completed','Cancelled'].includes(order.status) && <DataForm label="Save order update" action={values => update({ op: 'order', id: order.id, ...Object.fromEntries(values) })}>
            <Field label="Order status"><select className={input} name="status" defaultValue={order.status}>{(order.paid_at ? ['Payment Confirmed','In Discovery','In AI Production','Client Review','Revision Requested'] : ['Pending PayFast','Cancelled']).map(status => <option key={status}>{status}</option>)}</select></Field>
            <Field label="Customer-visible update"><textarea className={input} name="update" defaultValue={order.public_update} maxLength={3000} /></Field>
            <Field label="Internal note (optional)"><textarea className={input} name="note" maxLength={3000} /></Field>
          </DataForm>}
        </div>
      </details>)}
    </section>}
    {tab === 'Support' && <section className={panel}><h2 className="text-xl font-bold">Support tickets</h2>
      {!data.tickets.length && <p className="mt-4 text-neutral-400">Contact submissions will appear here.</p>}
      {data.tickets.map(ticket => <details key={ticket.id} className="mt-4 border-t border-white/10 pt-4">
        <summary className="cursor-pointer"><strong>{ticket.data.companyName}</strong> · {ticket.status} · {ticket.data.priority}</summary>
        <div className="mt-3 space-y-4">
          <p className="text-xs text-neutral-400">{ticket.id} · {date(ticket.created_at)}</p>
          <p className="break-words text-sm">{ticket.data.fullName} · {ticket.data.email} · {ticket.data.phone}</p>
          <p className="whitespace-pre-wrap text-sm">{ticket.data.message}</p>
          <Notes notes={ticket.notes} />
          <DataForm label="Save ticket update" action={values => update({ op: 'ticket', id: ticket.id, ...Object.fromEntries(values) })}>
            <Field label="Ticket status"><select className={input} name="status" defaultValue={ticket.status}>{['New','In Review','Contacted','Resolved'].map(status => <option key={status}>{status}</option>)}</select></Field>
            <Field label="Internal note (optional)"><textarea className={input} name="note" maxLength={3000} /></Field>
          </DataForm>
        </div>
      </details>)}
    </section>}
    {tab === 'Accounts' && <section className={panel}><h2 className="text-xl font-bold">Customer accounts</h2>
      {!data.accounts.length && <p className="mt-4 text-neutral-400">No accounts have signed up yet.</p>}
      {data.accounts.map(account => <details key={account.id} className="mt-4 border-t border-white/10 pt-4">
        <summary className="cursor-pointer"><strong>{account.name || 'Account without a workspace'}</strong> · {account.email}</summary>
        {account.name && <div className="mt-3 space-y-3">
          <p className="text-sm text-neutral-400">{account.monthly_left} monthly · {account.purchased_left} purchased · {account.premium_until && new Date(account.premium_until) > new Date() ? 'Premium' : 'Free'}</p>
          <DataForm label="Apply wallet adjustment" action={values => update({ op: 'credit', id: account.id, delta: values.get('delta') })}>
            <Field label="Purchased credit adjustment"><input className={input} type="number" name="delta" min={-1000} max={1000} required /></Field>
          </DataForm>
        </div>}
      </details>)}
    </section>}
  </div>;
}

function AdminAccess({ session }: { session: Session }) {
  const [verified, setVerified] = useState(false);
  const [factor, setFactor] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [eligible, setEligible] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<AdminData | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api('admin-check'), supabase!.auth.mfa.getAuthenticatorAssuranceLevel(), supabase!.auth.mfa.listFactors()])
      .then(([, level, factors]) => {
        if (!active) return;
        if (level.error || factors.error) throw level.error || factors.error;
        setEligible(true);
        setVerified(level.data.currentLevel === 'aal2');
        setFactor(factors.data.totp[0]?.id ?? '');
        if (level.data.currentLevel === 'aal2') {
          api<AdminData>('admin', { op: 'list' }).then(result => { if (active) setData(result); }).catch(() => {});
        }
      })
      .catch(error => { if (active) setError(messageOf(error)); });
    return () => { active = false; };
  }, [session.user.id]);

  async function enroll() {
    setError('');
    const { data, error } = await supabase!.auth.mfa.enroll({ factorType: 'totp', issuer: 'VOWII Growth Hub' });
    if (error) { setError(error.message); return; }
    setQr(data.totp.qr_code);
    setSecret(data.totp.secret);
    setFactor(data.id);
  }
  async function verify(values: FormData) {
    const { error } = await supabase!.auth.mfa.challengeAndVerify({ factorId: factor, code: String(values.get('code')) });
    if (error) throw error;
    setVerified(true);
    setQr('');
    setSecret('');
  }
  async function update(args: Record<string, unknown> = { op: 'list' }) {
    if (args.op !== 'list') await api('admin', args);
    setData(await api<AdminData>('admin', { op: 'list' }));
  }
  async function signOut() {
    await api('admin-lock').catch(() => {});
    const { error } = await supabase!.auth.signOut();
    if (error) setError(error.message);
  }

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-300">
      <span>{session.user.email}</span><button className={secondary} onClick={signOut}>Sign out</button>
    </div>
    <ErrorNotice message={error} />
    {data && <OpsDashboard data={data} update={update} />}
    {eligible && !data && <div className={`${panel} max-w-xl`}>
      {!verified && <div className="space-y-4">
        <h2 className="text-xl font-bold">Verify your authenticator</h2>
        {!factor && <button className={primary} onClick={enroll}>Set up authenticator</button>}
        {qr && <><img src={qr} alt="Authenticator setup QR code" className="w-48 rounded bg-white p-2" /><p className="break-all text-sm">Setup key {secret}</p></>}
        {factor && <DataForm label="Verify code" action={verify}><Field label="Six-digit authenticator code"><input className={input} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></Field></DataForm>}
      </div>}
      {verified && <DataForm label="Unlock admin dashboard" action={async values => {
        await api('admin-unlock', Object.fromEntries(values));
        await update();
      }}>
        <Field label="Admin login ID"><input className={input} name="login" autoComplete="username" required /></Field>
        <Field label="Security password"><input className={input} name="password" type="password" autoComplete="current-password" required /></Field>
      </DataForm>}
    </div>}
  </div>;
}

export function AdminPortal({ onBackToSite }: { onBackToSite: () => void }) {
  const session = useSession();
  return <main className="min-h-screen bg-[#050505] px-5 py-8 text-neutral-100 sm:px-8">
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><LockKeyhole className="text-blue-400" /> VOWII Admin</h1>
        <button className={secondary} onClick={onBackToSite}>Back to site</button>
      </header>
      {session === undefined ? <p role="status">Checking your session…</p> : session ? <AdminAccess key={session.user.id} session={session} /> : <AuthView admin />}
    </div>
  </main>;
}
