import { useRef, useState, type FormEvent } from 'react';
import { Coins, Download, FolderOpen, PackageCheck, Sparkles, Wallet } from 'lucide-react';
import { VOWII_SERVICES } from '@/data/servicesData';
import { billing } from '@/data/toolCatalog';
import { api, submitCheckout, supabase, type Checkout } from '@/lib/supabase';
import { openAsset } from './Tools';
import type { Mutate, Snapshot } from './types';
import { date, ErrorNotice, Field, input, messageOf, money, panel, primary, secondary } from './ui';

export function DataForm({ children, action, label }: { children: React.ReactNode; action: (data: FormData) => Promise<void>; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setNotice('');
    try { await action(values); setNotice('Saved.'); }
    catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="grid gap-4">
    {children}
    <ErrorNotice message={error} />
    {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
    <button className={primary} disabled={busy}>{busy ? 'Working…' : label}</button>
  </form>;
}

export function Brand({ data, mutate }: { data: Snapshot; mutate: Mutate }) {
  return <section className={panel}>
    <h2 className="mb-4 text-xl font-bold">Business profile & Brand Kit</h2>
    <DataForm label="Save Brand Kit" action={values => mutate('brand', Object.fromEntries(values))}>
      <Field label="Business name"><input className={input} name="name" defaultValue={data.workspace.name} maxLength={100} required /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.entries({ industry: 'Industry', audience: 'Target audience', offer: 'Products and offers', tone: 'Brand voice', colours: 'Brand colours', website: 'Website URL', location: 'Locations served' }).map(([key, label]) =>
          <Field key={key} label={label}><input className={input} name={key} defaultValue={data.workspace.brand[key] ?? ''} maxLength={800} /></Field>)}
      </div>
    </DataForm>
  </section>;
}

export function Campaigns({ data, mutate }: { data: Snapshot; mutate: Mutate }) {
  return <div className="grid gap-5 lg:grid-cols-2">
    <section className={panel}><h2 className="mb-4 text-xl font-bold">New campaign</h2>
      <DataForm label="Create campaign" action={values => mutate('campaign', Object.fromEntries(values))}>
        <Field label="Campaign name"><input className={input} name="title" maxLength={120} required /></Field>
        <Field label="Goal and brief"><textarea className={input} name="brief" minLength={8} required /></Field>
        <Field label="Due date (optional)"><input className={input} name="due_date" type="date" /></Field>
      </DataForm>
    </section>
    <section className={panel}><h2 className="text-xl font-bold">Projects</h2>
      {!data.campaigns.length && <p className="mt-3 text-sm text-neutral-400">Create a campaign to organise related generations.</p>}
      {data.campaigns.map(item => <article key={item.id} className="mt-4 border-t border-white/10 pt-4">
        <h3 className="font-semibold">{item.title}</h3>
        <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-300">{item.brief}</p>
        <p className="mt-1 text-xs text-neutral-400">{item.due_date || 'No due date'} · {data.jobs.filter(job => job.campaign_id === item.id).length} recent generations</p>
      </article>)}
    </section>
  </div>;
}

export function Assets({ data, mutate, actor }: { data: Snapshot; mutate: Mutate; actor: string }) {
  const [error, setError] = useState('');
  async function upload(values: FormData) {
    const file = values.get('file');
    if (!(file instanceof File) || !file.size || file.size > 5_242_880) throw new Error('Choose a file up to 5 MB.');
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'text/plain': 'txt' }[file.type];
    if (!ext) throw new Error('Choose a JPEG, PNG, WebP, PDF or text file.');
    const path = `${data.workspace.id}/${actor}/${crypto.randomUUID()}.${ext}`;
    const bucket = supabase!.storage.from('hub-assets');
    const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    try { await mutate('asset', { path, label: file.name.slice(0, 160) }); }
    catch (error) { await bucket.remove([path]); throw error; }
  }
  const generated = data.jobs.filter(job => job.result?.asset).map(job => ({ path: job.result!.asset!, label: `Generated ${job.tool} image`, created_at: job.created_at }));
  const assets = [...data.assets, ...generated];
  return <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
    <section className={panel}><h2 className="mb-4 text-xl font-bold">Upload a file</h2>
      <DataForm label="Upload to workspace" action={upload}>
        <Field label="JPEG, PNG, WebP, PDF or text, up to 5 MB"><input className={input} type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf,text/plain" required /></Field>
      </DataForm>
    </section>
    <section className={panel}><h2 className="text-xl font-bold">Workspace files</h2>
      <ErrorNotice message={error} />
      {assets.length ? <ul className="mt-4 divide-y divide-[var(--hub-border)]">{assets.map(asset => <li key={asset.path} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <div className="min-w-0"><p className="break-words text-sm font-semibold">{asset.label}</p><p className="mt-1 text-xs text-slate-400">{date(asset.created_at)}</p></div>
        <button className={secondary} onClick={() => openAsset(asset.path).catch(error => setError(messageOf(error)))}><Download size={15} aria-hidden="true" /> Download</button>
      </li>)}</ul> : <div className="mt-4 rounded-xl border border-dashed border-[var(--hub-border)] p-5 text-center text-sm text-slate-300"><FolderOpen size={20} className="mx-auto mb-2 text-blue-200" aria-hidden="true" /> Uploads and generated images will appear here.</div>}
    </section>
  </div>;
}

export function Leads({ data, mutate }: { data: Snapshot; mutate: Mutate }) {
  const [error, setError] = useState('');
  return <div className="grid gap-5 lg:grid-cols-2">
    <section className={panel}><h2 className="mb-4 text-xl font-bold">Record an enquiry</h2>
      <DataForm label="Add lead" action={values => mutate('lead', Object.fromEntries(values))}>
        <Field label="Name"><input className={input} name="name" maxLength={100} required /></Field>
        <Field label="Email"><input className={input} type="email" name="email" required /></Field>
        <Field label="Enquiry"><textarea className={input} name="enquiry" minLength={4} required /></Field>
      </DataForm>
    </section>
    <section className={panel}><h2 className="text-xl font-bold">Leads</h2><ErrorNotice message={error} />
      {!data.leads.length && <p className="mt-3 text-sm text-neutral-400">Your workspace has no leads yet.</p>}
      {data.leads.map(lead => <article key={lead.id} className="mt-4 grid gap-2 border-t border-white/10 pt-4">
        <h3 className="font-semibold">{lead.name}</h3><p className="text-sm text-neutral-300">{lead.email} · {lead.enquiry}</p>
        <Field label="Stage"><select className={input} value={lead.stage} onChange={event => mutate('lead_stage', { id: lead.id, stage: event.target.value }).catch(error => setError(messageOf(error)))}>
          {['New','Contacted','Won','Closed'].map(status => <option key={status}>{status}</option>)}
        </select></Field>
      </article>)}
    </section>
  </div>;
}

export function Services({ data, selected, job }: { data: Snapshot; selected: string; job: string }) {
  const [serviceId, setServiceId] = useState(selected || 'web');
  const service = VOWII_SERVICES.find(item => item.id === serviceId) ?? VOWII_SERVICES[0];
  return <section className={panel}><h2 className="mb-4 text-xl font-bold">Request a service</h2>
    <DataForm label={`Continue to PayFast · ${money(service.priceZAR * 100)}`} action={async values => {
      submitCheckout(await api<Checkout>('checkout', { ...Object.fromEntries(values), assets: values.getAll('assets'), workspace: data.workspace.id, kind: 'service', service_id: service.id, job }));
    }}>
      <Field label="Service"><select className={input} value={service.id} onChange={e => setServiceId(e.target.value)}>{VOWII_SERVICES.map(item => <option key={item.id} value={item.id}>{item.title} · {item.priceLabel}</option>)}</select></Field>
      <div className="rounded-xl bg-black/25 p-4 text-sm text-neutral-300">
        <p>{service.shortDesc}</p><p className="mt-2">Typical turnaround {service.turnaround}</p>
        <ul className="mt-2 list-disc pl-5">{service.included.map(item => <li key={item}>{item}</li>)}</ul>
      </div>
      {job && <p className="text-sm text-blue-200">The selected AI result and Brand Kit will be attached to this brief.</p>}
      <Field label="Contact name"><input className={input} name="contact" required maxLength={100} /></Field>
      <Field label="Phone or WhatsApp (optional)"><input className={input} type="tel" name="phone" maxLength={40} /></Field>
      <Field label="Project brief"><textarea className={input} name="description" rows={5} minLength={15} required maxLength={6000} /></Field>
      {data.assets.length > 0 && <Field label="Attach workspace files (optional)"><select className={input} name="assets" multiple>{data.assets.map(asset => <option key={asset.path} value={asset.path}>{asset.label}</option>)}</select></Field>}
      {!data.owner && <p className="text-sm text-amber-200">The account owner completes checkout.</p>}
    </DataForm>
  </section>;
}

export function Orders({ data, mutate }: { data: Snapshot; mutate: Mutate }) {
  return <section className={panel}><h2 className="text-xl font-bold">Service orders</h2>
    {!data.orders.length && <div className="mt-4 rounded-xl border border-dashed border-[var(--hub-border)] p-5 text-center text-sm text-slate-300"><PackageCheck size={20} className="mx-auto mb-2 text-blue-200" aria-hidden="true" /> Managed-service orders will appear here.</div>}
    {data.orders.map(order => <article key={order.id} className="mt-4 grid gap-3 border-t border-white/10 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{VOWII_SERVICES.find(item => item.id === order.service_id)?.title || order.service_id}</h3>
        <p className="mt-1 text-sm text-slate-400">{date(order.created_at)}</p></div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${order.status === 'Client Review' ? 'bg-amber-300/12 text-amber-100' : 'bg-blue-300/12 text-blue-100'}`}>{order.status}</span></div>
      {order.public_update && <p className="whitespace-pre-wrap text-sm text-neutral-200">{order.public_update}</p>}
      {order.status === 'Client Review' && <DataForm label="Submit review" action={values => mutate('order_review', { id: order.id, approve: values.get('decision') === 'approve', feedback: values.get('feedback') })}>
        <Field label="Decision"><select className={input} name="decision"><option value="approve">Approve delivery</option><option value="revision">Request revision</option></select></Field>
        <Field label="Feedback"><textarea className={input} name="feedback" maxLength={2000} /></Field>
      </DataForm>}
    </article>)}
  </section>;
}

export function Billing({ data, sandbox, refresh }: { data: Snapshot; sandbox: boolean; refresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const simulationRequest = useRef<string | null>(null);

  async function simulate() {
    setError('');
    setNotice('');
    setBusy(true);
    simulationRequest.current ??= crypto.randomUUID();
    try {
      await api('sandbox-topup', { workspace: data.workspace.id, request_id: simulationRequest.current });
      await refresh();
      simulationRequest.current = null;
      setNotice('Added ' + billing.topup.credits + ' test credits.');
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
    }
  }
  async function start(kind: 'topup' | 'premium') {
    setError('');
    setBusy(true);
    try { submitCheckout(await api<Checkout>('checkout', { kind, workspace: data.workspace.id })); }
    catch (error) { setError(messageOf(error)); setBusy(false); }
  }
  return <div className="space-y-4">
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Credit balance</h2><span className="rounded-full bg-blue-300/12 px-3 py-1 text-xs font-semibold text-blue-100">{data.wallet.premium ? 'Premium' : 'Free plan'}</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Total available', count: data.wallet.monthly + data.wallet.purchased, detail: 'Ready to use', Icon: Coins },
          { label: 'Monthly credits', count: data.wallet.monthly, detail: `Refreshes ${date(data.wallet.ends)}`, Icon: Sparkles },
          { label: 'Purchased credits', count: data.wallet.purchased, detail: 'Carry forward', Icon: Wallet },
        ].map(({ label, count, detail, Icon }) => <div key={label} className="rounded-xl border border-[var(--hub-border)] bg-[#0b1220] p-4">
          <Icon size={18} className="text-blue-200" aria-hidden="true" /><p className="mt-2 text-2xl font-bold tabular-nums">{count}</p><p className="mt-1 text-sm font-semibold">{label}</p><p className="mt-1 text-xs text-slate-400">{detail}</p>
        </div>)}
      </div>
      <p className="mt-4 text-sm text-slate-400">Monthly credits are used first. Free accounts receive {billing.freeCredits} credits per month.</p>
    </section>
    {data.owner && <section className={panel}><h2 className="text-xl font-bold">Add credits or change plan</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className={secondary} disabled={busy} onClick={() => start('topup')}>Add {billing.topup.credits} credits · {money(billing.topup.amountCents)}</button>
        <button className={primary} disabled={busy || data.wallet.premium} onClick={() => start('premium')}>Premium · {money(billing.premium.amountCents)}/month · {billing.premium.credits} credits</button>
      </div>
      {data.wallet.premium && <p className="mt-3 text-sm text-slate-400">Premium renews monthly. Contact support for help managing the PayFast subscription.</p>}
      {sandbox && <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/8 p-4">
        <button className={secondary} disabled={busy} onClick={simulate}>Simulate {billing.topup.credits}-credit top-up</button>
        <p className="mt-2 text-sm text-slate-300">Adds test credits and records a simulated receipt.</p>
      </div>}
      {error && <div className="mt-3"><ErrorNotice message={error} /></div>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-300">{notice}</p>}
    </section>}
    <section className={panel}><h2 className="text-xl font-bold">Confirmed payments</h2>
      {data.payments.length ? <ul className="mt-2 divide-y divide-[var(--hub-border)]">{data.payments.map(payment => <li key={payment.external_id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
        <div className="min-w-0"><p className="font-semibold">{payment.label}</p><p className="mt-1 break-all text-xs text-slate-400">{date(payment.created_at)} · Ref {payment.external_id}</p></div><span className="font-semibold tabular-nums">{money(payment.cents)}</span>
      </li>)}</ul> : <p className="mt-2 text-sm text-slate-400">{data.owner ? 'Your verified transactions will appear here.' : 'Billing records are available to the account owner.'}</p>}
    </section>
  </div>;
}

export function Team({ data, mutate, email }: { data: Snapshot; mutate: Mutate; email: string }) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  return <section className={panel}><h2 className="text-xl font-bold">Workspace access</h2>
    <p className="mt-2 text-sm text-neutral-400">Signed in as {email} · {data.owner ? 'Account owner' : 'Workspace member'}</p>
    {data.owner && <div className="mt-5 space-y-4">
      <DataForm label="Create invitation link" action={async values => {
        const result = await api<{ url: string }>('workspace', { ...Object.fromEntries(values), op: 'invite', workspace: data.workspace.id });
        setLink(result.url);
      }}>
        <Field label="Teammate email"><input className={input} type="email" name="email" required /></Field>
        <Field label="Monthly credit cap (optional)"><input className={input} type="number" name="cap" min={0} max={10000} /></Field>
      </DataForm>
      {link && <Field label="Share this link with the invited teammate. It expires in seven days."><input className={input} value={link} readOnly onFocus={e => e.target.select()} /></Field>}
      <ErrorNotice message={error} />
      {data.members.map(member => <div key={member.user_id} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-sm">
        <span>{member.email} · {member.monthly_cap ?? 'No'} credit cap</span>
        <button className={secondary} onClick={() => mutate('member_remove', { id: member.user_id }).catch(error => setError(messageOf(error)))}>Remove access</button>
      </div>)}
    </div>}
  </section>;
}
