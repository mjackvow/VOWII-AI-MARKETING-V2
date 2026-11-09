import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Building2, Coins, Sparkles } from 'lucide-react';
import { api, supabase } from '@/lib/supabase';
import { VOWII_SERVICES } from '@/data/servicesData';
import { AuthView, useSession } from './AuthView';
import { Assets, Billing, Brand, Campaigns, DataForm, Leads, Orders, Services, Team } from './WorkspacePanels';
import { ToolsView } from './Tools';
import type { Job, Snapshot, Workspace } from './types';
import { ErrorNotice, Field, input, messageOf, panel, primary, secondary } from './ui';

const tabs = ['Overview','AI Tools','Brand Kit','Campaigns','Asset Library','Leads & VOW Agent','Managed Services','Orders & Approvals','Credits & Billing','Team & Settings'] as const;
type Tab = typeof tabs[number];

function Overview({ data, navigate }: { data: Snapshot; navigate: (tab: Tab) => void }) {
  const active = data.orders.filter(order => !['Completed','Cancelled'].includes(order.status));
  const stats: { title: string; value: number; tab: Tab }[] = [
    { title: 'Available credits', value: data.wallet.monthly + data.wallet.purchased, tab: 'Credits & Billing' },
    { title: 'Recent campaigns', value: data.campaigns.length, tab: 'Campaigns' },
    { title: 'New leads', value: data.leads.filter(lead => lead.stage === 'New').length, tab: 'Leads & VOW Agent' },
    { title: 'Active orders', value: active.length, tab: 'Orders & Approvals' },
    { title: 'Awaiting approval', value: active.filter(order => order.status === 'Client Review').length, tab: 'Orders & Approvals' },
  ];
  return <div className="space-y-5">
    <section className="rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-600/20 to-transparent p-6 sm:p-8">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-200"><Sparkles size={16} /> Growth Hub</p>
      <h2 className="mt-2 text-3xl font-bold">Grow {data.workspace.name}</h2>
      <p className="mt-2 max-w-xl text-sm text-neutral-300">Save the details of your business once, create campaigns with AI, and hand selected work to the VOWII team.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button className={primary} onClick={() => navigate('AI Tools')}>Explore AI Tools <ArrowRight className="ml-2" size={16} /></button>
        <button className={secondary} onClick={() => navigate('Brand Kit')}>Edit Brand Kit</button>
      </div>
    </section>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map(item => <button key={item.title} className={`${panel} text-left hover:border-blue-400/40`} onClick={() => navigate(item.tab)}>
        <span className="block text-2xl font-semibold text-white">{item.value}</span><span className="text-sm text-neutral-400">{item.title}</span>
      </button>)}
    </div>
    <section className={panel}><h3 className="font-semibold">Recent campaign projects</h3>
      {data.campaigns.length ? <ul className="mt-3 space-y-2 text-sm text-neutral-300">{data.campaigns.slice(0, 4).map(item => <li key={item.id}>{item.title}</li>)}</ul> : <p className="mt-3 text-sm text-neutral-400">Campaigns group your briefs, due dates and generated work.</p>}
    </section>
  </div>;
}

function SignedInHub({ actor, email }: { actor: string; email: string }) {
  const params = new URLSearchParams(location.search);
  const serviceParam = params.get('service') ?? '';
  const payment = params.get('payment');
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selected, setSelected] = useState('');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [tab, setTab] = useState<Tab>(serviceParam ? 'Managed Services' : payment ? 'Credits & Billing' : 'Overview');
  const [service, setService] = useState(serviceParam);
  const [job, setJob] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sandboxPayments, setSandboxPayments] = useState(false);
  const [error, setError] = useState('');
  const [invite, setInvite] = useState(params.get('invite') ?? '');

  const loadWorkspaces = useCallback(async (preferred?: string) => {
    const result = await api<{ workspaces: Workspace[] }>('workspace', { op: 'list' });
    setWorkspaces(result.workspaces);
    setSelected(current => result.workspaces.find(item => item.id === (preferred || current))?.id ?? result.workspaces[0]?.id ?? '');
  }, []);

  useEffect(() => {
    let current = true;
    api<{ workspaces: Workspace[] }>('workspace', { op: 'list' }).then(result => {
      if (!current) return;
      setWorkspaces(result.workspaces);
      setSelected(result.workspaces[0]?.id ?? '');
    }).catch(error => { if (current) setError(messageOf(error)); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(health => { if (!controller.signal.aborted) setSandboxPayments(health?.paymentMode === 'sandbox'); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const refresh = useCallback(async () => {
    if (!selected) return;
    const next = await api<Snapshot>('workspace', { op: 'snapshot', workspace: selected });
    setSnapshot(current => current?.workspace.id === next.workspace.id ? next : current);
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    let current = true;
    setError('');
    api<Snapshot>('workspace', { op: 'snapshot', workspace: selected }).then(data => {
      if (current) setSnapshot(data);
    }).catch(error => { if (current) setError(messageOf(error)); });
    return () => { current = false; };
  }, [selected]);

  useEffect(() => {
    if (payment !== 'submitted' || !selected) return;
    const timer = window.setInterval(() => refresh().catch(error => setError(messageOf(error))), 5000);
    const stop = window.setTimeout(() => clearInterval(timer), 30000);
    return () => { clearInterval(timer); clearTimeout(stop); };
  }, [payment, refresh, selected]);

  async function mutate(op: string, args: Record<string, unknown>) {
    await api('workspace', { ...args, op, workspace: selected });
    await refresh();
    if (op === 'brand') await loadWorkspaces(selected);
  }
  async function create(values: FormData) {
    const result = await api<{ id: string }>('workspace', { op: 'workspace_create', name: values.get('name') });
    await loadWorkspaces(result.id);
    setCreating(false);
    setTab('Brand Kit');
  }
  async function acceptInvite() {
    const result = await api<{ id: string }>('workspace', { op: 'invite_accept', token: invite });
    await loadWorkspaces(result.id);
    setInvite('');
    const url = new URL(location.href);
    url.searchParams.delete('invite');
    history.replaceState(null, '', url);
  }
  function handoff(result: Job) {
    const mapping: Record<string, string> = { landing: 'web', ads: 'ads', photo: 'photos', poster: 'outdoor', agent: 'agent', niche: 'niche', 'google-business': 'maps' };
    setService(mapping[result.tool] || 'content');
    setJob(result.id);
    setTab('Managed Services');
  }

  const data = snapshot?.workspace.id === selected ? snapshot : null;
  return <section className="mx-auto max-w-[1440px] px-5 pb-20 pt-28 sm:px-8">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
      <div className="flex items-center gap-3"><Building2 className="text-blue-300" aria-hidden /><div>
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Growth Hub</p><h1 className="text-xl font-bold">{data?.workspace.name ?? 'Your workspaces'}</h1>
      </div></div>
      <div className="flex flex-wrap items-center gap-3">
        {workspaces.length > 0 && <select className={`${input} w-auto max-w-48`} aria-label="Business workspace" value={selected} onChange={event => {
          setSelected(event.target.value); setTab('Overview'); setJob('');
        }}>{workspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}
        {data && <span className="flex items-center gap-2 rounded-xl bg-blue-500/10 px-3 py-2 text-sm text-blue-100"><Coins size={16} /> {data.wallet.monthly + data.wallet.purchased} credits</span>}
        <button className={secondary} onClick={() => setCreating(current => !current)}>{creating ? 'Close form' : 'New workspace'}</button>
        <button className={secondary} onClick={() => supabase?.auth.signOut().then(({ error }) => { if (error) setError(error.message); })}>Sign out</button>
      </div>
    </header>
    <ErrorNotice message={error} />
    {sandboxPayments && <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200"><strong>PayFast Sandbox.</strong> Use a simulated top-up in Credits &amp; Billing, or open PayFast’s hosted Sandbox checkout.</p>}
    {payment && <p role="status" className="mb-4 rounded-xl bg-blue-500/10 p-3 text-sm text-blue-100">{payment === 'cancelled' ? 'You returned from a cancelled checkout. Check Orders or Billing for the latest status.' : 'You returned from PayFast. Your purchase will appear after PayFast confirms it.'}</p>}
    {invite && <div className={`${panel} mb-4`}>
      <DataForm label="Accept workspace invitation" action={acceptInvite}><p className="text-sm text-neutral-300">Accept the invitation sent to {email}.</p></DataForm>
    </div>}
    {loading && <p role="status">Loading workspaces…</p>}
    {(creating || (!loading && !selected && !invite && !error)) && <div className={`${panel} mb-5 max-w-xl`}>
      <h2 className="mb-4 text-xl font-bold">Create a business workspace</h2>
      <DataForm label="Create workspace" action={create}><Field label="Business name"><input className={input} name="name" maxLength={100} required /></Field></DataForm>
    </div>}
    {selected && !data && !error && <p role="status">Loading business workspace…</p>}
    {data && <div className="grid gap-5 lg:grid-cols-[215px_minmax(0,1fr)]">
      <nav aria-label="Growth Hub" className="flex gap-2 overflow-auto rounded-2xl border border-white/10 bg-white/[0.025] p-2 lg:flex-col lg:self-start">
        {tabs.map(item => <button key={item} className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm ${tab === item ? 'bg-blue-600/25 font-semibold text-blue-100' : 'text-neutral-300 hover:bg-white/10'}`} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item}</button>)}
      </nav>
      <div key={data.workspace.id} className="min-w-0">
        {tab === 'Overview' && <Overview data={data} navigate={setTab} />}
        {tab === 'AI Tools' && <ToolsView data={data} refresh={async () => { try { await refresh(); } catch (error) { setError(messageOf(error)); } }} continueWithVowii={handoff} />}
        {tab === 'Brand Kit' && <Brand data={data} mutate={mutate} />}
        {tab === 'Campaigns' && <Campaigns data={data} mutate={mutate} />}
        {tab === 'Asset Library' && <Assets data={data} mutate={mutate} actor={actor} />}
        {tab === 'Leads & VOW Agent' && <><div className="mb-4"><button className={secondary} onClick={() => setTab('AI Tools')}>Open VOW Agent and lead tools</button></div><Leads data={data} mutate={mutate} /></>}
        {tab === 'Managed Services' && <Services key={`${service}:${job}`} data={data} selected={VOWII_SERVICES.some(item => item.id === service) ? service : 'web'} job={job} />}
        {tab === 'Orders & Approvals' && <Orders data={data} mutate={mutate} />}
        {tab === 'Credits & Billing' && <Billing data={data} sandbox={sandboxPayments} refresh={refresh} />}
        {tab === 'Team & Settings' && <Team data={data} mutate={mutate} email={email} />}
      </div>
    </div>}
  </section>;
}

export default function Dashboard() {
  const session = useSession();
  if (session === undefined) return <p className="px-5 pt-32" role="status">Checking your session…</p>;
  if (!session) return <AuthView />;
  return <SignedInHub key={session.user.id} actor={session.user.id} email={session.user.email ?? ''} />;
}
