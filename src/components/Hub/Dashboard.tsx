import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, ChevronRight, Coins, FolderOpen, LayoutDashboard, LogOut, Megaphone, Menu, PackageCheck, Palette, Plus, Settings, Users, WandSparkles, X } from 'lucide-react';
import { api, supabase } from '@/lib/supabase';
import { VOWII_SERVICES } from '@/data/servicesData';
import { VowiiLogo } from '@/components/VowiiLogo';
import { AuthView, useSession } from './AuthView';
import { Overview } from './Overview';
import { WeeklyPlanner } from './WeeklyPlanner';
import { Assets, Billing, Brand, Campaigns, DataForm, Leads, Orders, Services, Team } from './WorkspacePanels';
import { ToolsView, type ToolId } from './Tools';
import type { Job, Snapshot, Workspace } from './types';
import { ErrorNotice, Field, input, messageOf, panel } from './ui';
import './hub.css';

const navGroups = [
  { name: 'Workspace', items: [
    { title: 'Overview', Icon: LayoutDashboard, description: 'Your credits, projects, leads and recent AI work at a glance.' },
    { title: 'AI Tools', Icon: WandSparkles, description: 'Generate content, creative assets and strategies for your business.' },
    { title: 'Brand Kit', Icon: Palette, description: 'Set the business details and brand voice your AI tools use.' },
    { title: 'Campaigns', Icon: Megaphone, description: 'Organise your briefs, deadlines and AI generations by project.' },
    { title: 'Weekly Planner', Icon: CalendarDays, description: 'Create posts and schedule publishing to connected social accounts.' },
    { title: 'Asset Library', Icon: FolderOpen, description: 'Upload reference files and find the assets your workspace has created.' },
  ] },
  { name: 'Growth operations', items: [
    { title: 'Leads & VOW Agent', Icon: Users, description: 'Track enquiries and use AI to prepare replies or design your lead agent.' },
    { title: 'Managed Services', Icon: BriefcaseBusiness, description: 'Send a project brief to the VOWII team for hands-on delivery.' },
    { title: 'Orders & Approvals', Icon: PackageCheck, description: 'Follow service orders, review deliveries and request revisions.' },
  ] },
  { name: 'Account', items: [
    { title: 'Credits & Billing', Icon: Coins, description: 'Review your balance, add credits and manage your plan.' },
    { title: 'Team & Settings', Icon: Settings, description: 'Manage workspace access and team credit limits.' },
  ] },
] as const;

type NavItem = typeof navGroups[number]['items'][number];
type Tab = NavItem['title'];
const navItems: readonly NavItem[] = [...navGroups[0].items, ...navGroups[1].items, ...navGroups[2].items];

function LoadingWorkspace({ message }: { message: string }) {
  return <div className="grid gap-4" role="status">
    <p className="text-sm text-slate-300">{message}</p>
    <div className="h-40 rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] motion-safe:animate-pulse" aria-hidden="true" />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-20 rounded-xl border border-[var(--hub-border)] bg-[var(--hub-surface)] motion-safe:animate-pulse" />)}
    </div>
  </div>;
}

function SignedInHub({ actor, email }: { actor: string; email: string }) {
  const params = new URLSearchParams(location.search);
  const serviceParam = params.get('service') ?? '';
  const payment = params.get('payment');
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selected, setSelected] = useState('');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [tab, setTab] = useState<Tab>(params.get('view') === 'planner' ? 'Weekly Planner' : serviceParam ? 'Managed Services' : payment ? 'Credits & Billing' : 'Overview');
  const [plannerEntry, setPlannerEntry] = useState<{ create: boolean; caption?: string }>({ create: false });
  const [plannerNotice, setPlannerNotice] = useState('');
  const [service, setService] = useState(serviceParam);
  const [job, setJob] = useState('');
  const [studioEntry, setStudioEntry] = useState<ToolId | Job | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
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
    const fragment = new URLSearchParams(location.hash.slice(1));
    const provider = fragment.get('social_provider') ?? 'meta';
    const code = fragment.get('social_code');
    const state = fragment.get('social_state');
    if (!code && !fragment.has('social_cancelled')) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    const expected = sessionStorage.getItem('vowii-social-state') ?? sessionStorage.getItem('vowii-meta-state');
    sessionStorage.removeItem('vowii-social-state');
    sessionStorage.removeItem('vowii-meta-state');
    if (!code || !state || state !== expected) {
      setPlannerNotice(code ? 'Start the connection again in this tab.' : 'Account connection cancelled.');
      return;
    }
    api<{ workspace: string; count: number }>('social-planner', { op: 'oauth_finish', code, state, provider })
      .then(async result => {
        await loadWorkspaces(result.workspace);
        setPlannerNotice(`${result.count} social ${result.count === 1 ? 'account connected' : 'accounts connected'}.`);
      })
      .catch(error => setPlannerNotice(messageOf(error)));
  }, [loadWorkspaces]);

  useEffect(() => {
    let current = true;
    api<{ workspaces: Workspace[] }>('workspace', { op: 'list' }).then(result => {
      if (!current) return;
      setWorkspaces(result.workspaces);
      setSelected(current => current || result.workspaces[0]?.id || '');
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
    navigate('Brand Kit');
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
    navigate('Managed Services');
  }

  function navigate(next: Tab, entry: ToolId | Job | null = null) {
    if (next === 'Weekly Planner') setPlannerEntry({ create: false });
    setStudioEntry(entry);
    setMobileNav(false);
    setTab(next);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => document.getElementById('hub-main')?.focus({ preventScroll: true }));
  }

  function openPlanner(create = false, caption?: string) {
    navigate('Weekly Planner');
    setPlannerEntry({ create, caption });
  }

  const data = snapshot?.workspace.id === selected ? snapshot : null;
  const page = navItems.find(item => item.title === tab)!;
  const workspaceName = workspaces.find(item => item.id === selected)?.name;
  const studioKey = typeof studioEntry === 'string' ? studioEntry : studioEntry?.id;

  return <div className="growth-hub min-h-dvh text-slate-100">
    <a className="sr-only fixed left-4 top-2 z-50 rounded-lg bg-white px-4 py-2 text-slate-900 focus:not-sr-only" href="#hub-main">Skip to workspace content</a>
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[var(--hub-border)] bg-[#0d1320] px-3 sm:gap-5 sm:px-6">
      <button className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-200 hover:bg-white/10 lg:hidden" aria-expanded={mobileNav} aria-controls="hub-navigation" aria-label={mobileNav ? 'Close workspace menu' : 'Open workspace menu'} onClick={() => setMobileNav(open => !open)}>{mobileNav ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}</button>
      <a href="/" aria-label="VOWII marketing home" className="flex shrink-0 items-center gap-1.5 rounded-lg sm:gap-2.5 lg:w-48"><VowiiLogo size="sm" showText={false} /><span className="text-sm font-bold tracking-tight text-white sm:text-base">Growth Hub</span></a>
      <div className="hidden min-w-0 flex-1 items-center gap-2 text-sm text-slate-400 md:flex">
        <span className="truncate">{workspaceName ?? 'Workspaces'}</span><ChevronRight size={14} className="shrink-0" aria-hidden="true" /><span className="shrink-0 font-medium text-slate-200">{data ? tab : 'Setup'}</span>
      </div>
      {data && <button className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-blue-300/20 bg-blue-400/10 px-2.5 text-xs font-semibold text-blue-100 hover:bg-blue-400/20 sm:px-3 sm:text-sm" onClick={() => navigate('Credits & Billing')}><Coins size={15} aria-hidden="true" /> {data.wallet.monthly + data.wallet.purchased} credits</button>}
    </header>
    <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside id="hub-navigation" className={`${mobileNav ? 'flex' : 'hidden'} sticky top-16 z-20 max-h-[calc(100dvh-4rem)] flex-col gap-5 overflow-auto border-b border-[var(--hub-border)] bg-[var(--hub-sidebar)] p-4 lg:flex lg:h-[calc(100dvh-4rem)] lg:self-start lg:border-r lg:border-b-0`}>
        <div className="space-y-2">
          {workspaces.length > 0 && <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-400">Business workspace</span>
            <select className={input} value={selected} onChange={event => {
              setSelected(event.target.value); setJob(''); navigate('Overview');
            }}>{workspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          </label>}
          <button className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white" aria-expanded={creating} onClick={() => { setCreating(open => !open); setMobileNav(false); window.scrollTo({ top: 0 }); }}><Plus size={16} aria-hidden="true" /> {creating ? 'Close workspace form' : 'New workspace'}</button>
        </div>
        {data && <nav aria-label="Growth Hub" className="grid gap-4">
          {navGroups.map(group => <div key={group.name}>
            <p className="mb-1.5 px-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{group.name}</p>
            <div className="grid gap-0.5">{group.items.map(({ title, Icon }) => <button key={title} aria-current={tab === title ? 'page' : undefined} onClick={() => navigate(title)} className={`flex min-h-10 items-center gap-2.5 rounded-lg border px-2.5 text-left text-sm ${tab === title ? 'border-blue-300 bg-blue-300 font-semibold text-slate-950' : 'border-transparent text-slate-300 hover:bg-white/7 hover:text-white'}`}><Icon size={17} className="shrink-0" aria-hidden="true" /> {title}</button>)}</div>
          </div>)}
        </nav>}
        <div className="mt-auto border-t border-[var(--hub-border)] pt-3">
          <div className="flex min-w-0 items-center gap-2.5 px-2 py-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-400/15 text-xs font-bold text-blue-100" aria-hidden="true">{email.slice(0, 2).toUpperCase() || 'V'}</span>
            <div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-200" title={email}>{email || 'Your account'}</p><p className="mt-0.5 text-xs text-slate-400">{data?.owner ? 'Workspace owner' : 'Signed in'}</p></div>
          </div>
          <button className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white" onClick={() => supabase?.auth.signOut().then(({ error }) => { if (error) setError(error.message); })}><LogOut size={16} aria-hidden="true" /> Sign out</button>
        </div>
      </aside>
      <main id="hub-main" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1440px] space-y-5 px-4 pt-6 pb-12 outline-none sm:px-7 lg:px-8 lg:pt-8">
        {(!data || tab !== 'Overview') && <header>
          <p className="text-xs font-semibold tracking-wider text-blue-200 uppercase">{workspaceName ?? 'VOWII Growth Hub'}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{data ? tab : 'Your workspaces'}</h1>
          <p className="mt-2 text-sm text-slate-400">{data ? page.description : 'Choose a workspace or create one for your business.'}</p>
        </header>}
        <ErrorNotice message={error} />
        {sandboxPayments && (tab === 'Credits & Billing' || tab === 'Managed Services') && <p className="rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 text-sm text-amber-100"><strong>PayFast Sandbox.</strong> Checkout is in test mode.</p>}
        {payment && <p role="status" className="rounded-xl bg-blue-400/10 p-3 text-sm text-blue-100">{payment === 'cancelled' ? 'You returned from a cancelled checkout. Check Orders or Billing for the latest status.' : 'You returned from PayFast. Your purchase will appear after PayFast confirms it.'}</p>}
        {invite && <div className={panel}><DataForm label="Accept workspace invitation" action={acceptInvite}><p className="text-sm text-slate-300">Accept the invitation sent to {email}.</p></DataForm></div>}
        {loading && <LoadingWorkspace message="Loading workspaces…" />}
        {(creating || (!loading && !selected && !invite && !error)) && <div className={`${panel} max-w-xl`}>
          <h2 className="text-xl font-bold">Create a business workspace</h2>
          <p className="mt-2 mb-4 text-sm text-slate-400">Keep this business’s campaigns, credits and assets together.</p>
          <DataForm label="Create workspace" action={create}><Field label="Business name"><input className={input} name="name" maxLength={100} required /></Field></DataForm>
        </div>}
        {selected && !data && !error && <LoadingWorkspace message="Loading business workspace…" />}
        {data && <div key={data.workspace.id} className="min-w-0">
        {tab === 'Overview' && <Overview data={data}
          openTools={tool => navigate('AI Tools', tool)} openResult={result => navigate('AI Tools', result)}
          openBrand={() => navigate('Brand Kit')} openBilling={() => navigate('Credits & Billing')}
          openCampaigns={() => navigate('Campaigns')} openOrders={() => navigate('Orders & Approvals')} openPlanner={openPlanner} />}
        {tab === 'AI Tools' && <ToolsView key={studioKey} data={data} entry={studioEntry} refresh={refresh} continueWithVowii={handoff} planPost={caption => openPlanner(true, caption)} openBilling={() => navigate('Credits & Billing')} openAssets={() => navigate('Asset Library')} />}
        {tab === 'Brand Kit' && <Brand data={data} mutate={mutate} />}
        {tab === 'Campaigns' && <Campaigns data={data} mutate={mutate} />}
        {tab === 'Weekly Planner' && <WeeklyPlanner key={String(plannerEntry.create) + plannerNotice} data={data} actor={actor}
          create={plannerEntry.create} caption={plannerEntry.caption} notice={plannerNotice} refreshWorkspace={refresh} />}
        {tab === 'Asset Library' && <Assets data={data} mutate={mutate} actor={actor} />}
        {tab === 'Leads & VOW Agent' && <><div className="mb-4"><button className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-blue-200 hover:text-white" onClick={() => navigate('AI Tools', 'agent')}>Open VOW Agent Builder <ArrowUpRight size={16} aria-hidden="true" /></button></div><Leads data={data} mutate={mutate} /></>}
        {tab === 'Managed Services' && <Services key={`${service}:${job}`} data={data} selected={VOWII_SERVICES.some(item => item.id === service) ? service : 'web'} job={job} />}
        {tab === 'Orders & Approvals' && <Orders data={data} mutate={mutate} />}
        {tab === 'Credits & Billing' && <Billing data={data} sandbox={sandboxPayments} refresh={refresh} />}
        {tab === 'Team & Settings' && <Team data={data} mutate={mutate} email={email} />}
        </div>}
      </main>
    </div>
  </div>;
}

export default function Dashboard() {
  const session = useSession();
  if (session === undefined) return <div className="growth-hub min-h-dvh p-6 text-slate-100"><LoadingWorkspace message="Checking your session…" /></div>;
  if (!session) return <AuthView workspace />;
  return <SignedInHub key={session.user.id} actor={session.user.id} email={session.user.email ?? ''} />;
}
