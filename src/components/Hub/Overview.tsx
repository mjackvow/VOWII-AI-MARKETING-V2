import { ArrowDownRight, ArrowRight, ArrowUpRight, Coins, Megaphone, PackageCheck, Palette, Sparkles, Users, WandSparkles } from 'lucide-react';
import { tools } from '@/data/toolCatalog';
import type { Job, Snapshot } from './types';
import { ToolCard, type ToolId } from './Tools';
import { date, panel, primary, secondary } from './ui';

const featuredTools = ['social', 'campaign', 'landing'] as const;

export function WorkspaceOrbits() {
  return <svg aria-hidden="true" className="hub-orbits pointer-events-none absolute inset-y-0 right-0 h-full w-[60%] text-blue-300/40" viewBox="0 0 480 240" preserveAspectRatio="xMaxYMid slice" fill="none">
    <g stroke="currentColor" strokeWidth="1">
      <circle cx="342" cy="121" r="42" />
      <circle cx="342" cy="121" r="67" />
      <circle cx="342" cy="121" r="94" />
      <circle cx="342" cy="121" r="123" strokeDasharray="3 7" />
      <ellipse cx="342" cy="121" rx="142" ry="43" transform="rotate(-29 342 121)" />
      <path d="M180 121h300M342 0v240" opacity=".5" />
    </g>
    <circle cx="286" cy="83" r="4" fill="#82b7ff" />
    <circle cx="398" cy="160" r="3" fill="#7dd3fc" />
    <circle cx="423" cy="73" r="4" fill="#bfdbfe" />
    <path d="M342 98c3 15 8 20 23 23-15 3-20 8-23 23-3-15-8-20-23-23 15-3 20-8 23-23Z" fill="#bfdbfe" />
  </svg>;
}

type OverviewProps = {
  data: Snapshot;
  openTools: (tool?: ToolId) => void;
  openResult: (job: Job) => void;
  openBrand: () => void;
  openBilling: () => void;
  openCampaigns: () => void;
  openLeads: () => void;
  openOrders: () => void;
};

export function Overview({ data, openTools, openResult, openBrand, openBilling, openCampaigns, openLeads, openOrders }: OverviewProps) {
  const activeOrders = data.orders.filter(order => !['Completed', 'Cancelled'].includes(order.status));
  const approvals = activeOrders.filter(order => order.status === 'Client Review').length;
  const recentJobs = data.jobs.slice(0, 4);
  const stats = [
    { title: 'Available credits', value: data.wallet.monthly + data.wallet.purchased, detail: `${data.wallet.premium ? 'Premium' : 'Free'} plan`, Icon: Coins, tone: 'bg-blue-400/12 text-blue-200', open: openBilling },
    { title: 'Campaign projects', value: data.campaigns.length, detail: 'In this workspace', Icon: Megaphone, tone: 'bg-violet-400/12 text-violet-200', open: openCampaigns },
    { title: 'New leads', value: data.leads.filter(lead => lead.stage === 'New').length, detail: 'Ready for follow-up', Icon: Users, tone: 'bg-teal-400/12 text-teal-200', open: openLeads },
    { title: 'Active orders', value: activeOrders.length, detail: `${approvals} awaiting approval`, Icon: PackageCheck, tone: 'bg-amber-400/12 text-amber-200', open: openOrders },
  ];

  return <div className="space-y-7">
    <section className="hub-hero relative isolate overflow-hidden rounded-3xl border border-blue-300/20 p-6 sm:p-9">
      <WorkspaceOrbits />
      <div className="relative max-w-xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-blue-300/10 px-3 py-1 text-xs font-semibold text-blue-100"><Sparkles size={13} aria-hidden="true" /> AI marketing workspace</p>
        <h2 className="mt-4 max-w-[19ch] text-3xl font-bold tracking-tight text-white sm:text-4xl">What will you create today?</h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-200">Create content, build campaigns, and keep your team’s marketing work together.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className={primary} onClick={() => openTools()}><WandSparkles size={16} aria-hidden="true" /> Explore AI tools <ArrowRight size={15} aria-hidden="true" /></button>
          <button className={secondary} onClick={openBrand}><Palette size={16} aria-hidden="true" /> Edit Brand Kit</button>
        </div>
      </div>
    </section>

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ title, value, detail, Icon, tone, open }) => <button key={title} className="group min-w-0 rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] p-3.5 text-left transition-colors hover:border-blue-400/60 sm:p-4" onClick={open}>
        <span className="flex items-center justify-between gap-1"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={17} aria-hidden="true" /></span><ArrowUpRight size={15} className="text-slate-400 group-hover:text-blue-200" aria-hidden="true" /></span>
        <span className="mt-3 block text-2xl font-bold tabular-nums text-white">{value}</span>
        <span className="mt-1 block text-sm font-semibold text-slate-200">{title}</span>
        <span className="mt-1 block text-xs text-slate-400">{detail}</span>
      </button>)}
    </div>

    <section aria-labelledby="quick-launch">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div><h2 id="quick-launch" className="text-lg font-bold text-white">Quick launch</h2><p className="mt-1 text-sm text-slate-400">Start with one of these AI tools.</p></div>
        <button className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-blue-200 hover:text-white" onClick={() => openTools()}>All AI tools <ArrowRight size={15} aria-hidden="true" /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {featuredTools.map(id => <ToolCard key={id} tool={tools.find(tool => tool.id === id)!} onOpen={() => openTools(id)} />)}
      </div>
    </section>

    <div className="grid items-start gap-4 xl:grid-cols-2">
    <section className={panel} aria-labelledby="recent-activity">
      <h2 id="recent-activity" className="text-lg font-bold text-white">Recent generations</h2>
      {recentJobs.length ? <ul className="mt-2 divide-y divide-[var(--hub-border)]">
        {recentJobs.map(job => <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0"><p className="text-sm font-semibold text-slate-100">{tools.find(tool => tool.id === job.tool)?.name ?? job.tool}</p><p className="mt-1 text-xs text-slate-400">{date(job.created_at)} · <span className="capitalize">{job.status}</span></p></div>
          {job.result && <button className={secondary} onClick={() => openResult(job)}>View result <ArrowDownRight size={15} aria-hidden="true" /></button>}
        </li>)}
      </ul> : <div className="mt-4 rounded-xl border border-dashed border-[var(--hub-border)] p-5 text-center">
        <Sparkles size={19} className="mx-auto mb-2 text-blue-200" aria-hidden="true" />
        <p className="text-sm text-slate-300">Your AI generations will appear here.</p>
      </div>}
    </section>
    <section className={panel} aria-labelledby="recent-campaigns">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="recent-campaigns" className="text-lg font-bold text-white">Recent campaigns</h2>
        <button className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-blue-200 hover:text-white" onClick={openCampaigns}>Open campaigns <ArrowRight size={14} aria-hidden="true" /></button>
      </div>
      {data.campaigns.length ? <ul className="mt-2 divide-y divide-[var(--hub-border)]">
        {data.campaigns.slice(0, 4).map(campaign => <li key={campaign.id} className="py-3">
          <p className="break-words text-sm font-semibold text-slate-100">{campaign.title}</p>
          <p className="mt-1 text-xs text-slate-400">{campaign.due_date ? `Due ${date(campaign.due_date)}` : 'No due date'}</p>
        </li>)}
      </ul> : <div className="mt-3 rounded-xl border border-dashed border-[var(--hub-border)] p-5 text-center">
        <Megaphone size={19} className="mx-auto mb-2 text-blue-200" aria-hidden="true" />
        <p className="text-sm text-slate-300">Create a campaign to group briefs and generated work.</p>
      </div>}
    </section>
    </div>
  </div>;
}
