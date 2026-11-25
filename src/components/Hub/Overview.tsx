import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, CalendarDays, Coins, LayoutTemplate, Megaphone, MessageSquare, PackageCheck, Plus } from 'lucide-react';
import { tools } from '@/data/toolCatalog';
import { OutputPreview } from './OutputPreview';
import { PlannerAgenda, usePlanner } from './WeeklyPlanner';
import type { ToolId } from './Tools';
import type { Job, Snapshot } from './types';
import { date, panel, primary, secondary } from './ui';

type OverviewProps = {
  data: Snapshot;
  openTools: (tool?: ToolId) => void;
  openResult: (job: Job) => void;
  openBrand: () => void;
  openBilling: () => void;
  openCampaigns: () => void;
  openOrders: () => void;
  openPlanner: (create?: boolean, caption?: string) => void;
};

const quickTools = [
  { id: 'social', label: 'Write a social post', Icon: MessageSquare },
  { id: 'campaign', label: 'Build a campaign', Icon: Megaphone },
  { id: 'landing', label: 'Create a landing page', Icon: LayoutTemplate },
] as const;

function jobLabel(job: Job) {
  return tools.find(tool => tool.id === job.tool)?.name ?? job.tool;
}

function ProofDesk({ job, data, back, openBrand, openResult, schedule }: {
  job: Job; data: Snapshot; back: () => void; openBrand: () => void; openResult: (job: Job) => void; schedule: (caption: string) => void;
}) {
  const related = job.campaign_id ? data.jobs.filter(item => item.campaign_id === job.campaign_id && item.result) : [job];
  const jobs = [...new Map([job, ...related].map(item => [item.id, item])).values()];
  const groups = [...new Set(jobs.map(item => item.tool))];
  const [activeId, setActive] = useState(job.id);
  const [compare, setCompare] = useState(false);
  const active = jobs.find(item => item.id === activeId) ?? job;
  const versions = jobs.filter(item => item.tool === active.tool).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const alternate = versions.find(item => item.id !== active.id);
  const campaign = data.campaigns.find(item => item.id === job.campaign_id);

  return <section className="space-y-4">
    <button className={secondary} onClick={back}><ArrowLeft size={16} /> Overview</button>
    <div><h1 className="text-3xl font-bold tracking-tight">Campaign proof desk</h1>
      <p className="mt-1 text-sm text-slate-400">{campaign?.title ?? jobLabel(job)}</p>
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Available deliverables">
      {groups.map(tool => {
        const first = jobs.find(item => item.tool === tool)!;
        return <button key={tool} aria-pressed={active.tool === tool} className={active.tool === tool ? primary : secondary}
          onClick={() => { setActive(first.id); setCompare(false); }}>{jobLabel(first)}</button>;
      })}
    </div>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className={panel}>
        <h2 className="mb-3 text-lg font-bold">{jobLabel(active)}</h2>
        <div className={compare && alternate ? 'grid gap-3 lg:grid-cols-2' : ''}>
          <OutputPreview key={active.id} result={active.result!} onSchedule={active.tool === 'social' ? schedule : undefined} />
          {compare && alternate && <div><p className="mb-2 text-xs text-blue-200">Compare with {date(alternate.created_at)}</p>
            <OutputPreview key={alternate.id} result={alternate.result!} /></div>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {active.tool === 'social' && !active.result?.deliverable?.sections.some(section => section.type === 'copy') && <button className={primary} onClick={() => schedule(active.result!.text)}><CalendarDays size={16} /> Plan this post</button>}
          <button className={secondary} onClick={() => openResult(active)}>Open in AI tools <ArrowUpRight size={15} /></button>
        </div>
      </div>
      <aside className="space-y-4">
        <section className={panel}><h2 className="text-lg font-bold">Generation history</h2>
          <ul className="my-3 grid gap-2">{versions.map(item => <li key={item.id}><button className={item.id === active.id ? primary : secondary}
            aria-pressed={item.id === active.id} onClick={() => setActive(item.id)}>{date(item.created_at)}</button></li>)}</ul>
          {alternate && <button className={secondary} aria-pressed={compare} onClick={() => setCompare(value => !value)}>{compare ? 'Close comparison' : 'Compare versions'}</button>}
        </section>
        <section className={panel}><h2 className="text-lg font-bold">Brand Kit</h2>
          <dl className="my-3 grid gap-2 text-sm">{Object.entries(data.workspace.brand).filter(([, value]) => value).slice(0, 4)
            .map(([label, value]) => <div key={label}><dt className="capitalize text-slate-400">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>
          <button className={secondary} onClick={openBrand}>Open Brand Kit</button>
        </section>
      </aside>
    </div>
  </section>;
}

export function Overview({ data, openTools, openResult, openBrand, openBilling, openCampaigns, openOrders, openPlanner }: OverviewProps) {
  const planner = usePlanner(data.workspace.id);
  const [proof, setProof] = useState<Job>();
  const latest = data.jobs.find(job => job.result);
  const campaign = data.campaigns.find(item => item.id === latest?.campaign_id);
  const stats = [
    { label: 'Campaigns', value: data.campaigns.length, Icon: Megaphone, open: openCampaigns },
    { label: 'Scheduled posts', value: planner.data?.scheduled_count ?? '…', Icon: CalendarDays, open: () => openPlanner() },
    { label: 'Awaiting approval', value: data.orders.filter(order => order.status === 'Client Review').length, Icon: PackageCheck, open: openOrders },
    { label: 'Available credits', value: data.wallet.monthly + data.wallet.purchased, Icon: Coins, open: openBilling },
  ];

  if (proof) return <ProofDesk job={proof} data={data} back={() => setProof(undefined)} openBrand={openBrand}
    openResult={openResult} schedule={caption => openPlanner(true, caption)} />;

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-sm font-medium text-slate-400">{data.workspace.name} / Overview</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">Workspace overview</h1></div>
      <button className={primary} onClick={() => openPlanner(true)}><Plus size={17} /> Create post</button>
    </header>
    <section aria-label="Workspace information" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--hub-border)] bg-[var(--hub-border)] xl:grid-cols-4">
      {stats.map(({ label, value, Icon, open }) => <button key={label} onClick={open}
        className="flex items-start gap-3 bg-[var(--hub-surface)] px-3 py-4 text-left hover:bg-[#17243a] focus-visible:z-10 sm:px-5">
        <Icon size={19} className={label === 'Awaiting approval' && value ? 'mt-0.5 shrink-0 text-amber-300' : 'mt-0.5 shrink-0 text-blue-200'} aria-hidden="true" />
        <span><span className="block text-sm text-slate-300">{label}</span><span className="block text-3xl font-bold tabular-nums">{value}</span></span>
      </button>)}
    </section>
    <section aria-labelledby="quick-tools">
      <h2 id="quick-tools" className="mb-2 text-lg font-bold">AI tools</h2>
      <div className="grid gap-2 sm:grid-cols-3">{quickTools.map(({ id, label, Icon }) =>
        <button key={id} className={(id === 'social' ? primary : secondary) + ' justify-center'} onClick={() => openTools(id)}><Icon size={18} />{label}</button>)}</div>
    </section>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section className={panel}>
        <h2 className="mb-3 text-lg font-bold">Latest creative</h2>
        {latest ? <>
          <OutputPreview result={latest.result!} compact />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-300">{campaign?.title ? campaign.title + ' · ' : ''}{jobLabel(latest)}</p>
            <button className={primary} onClick={() => setProof(latest)}>Open proof desk <ArrowUpRight size={15} /></button>
          </div>
        </> : <div className="grid min-h-48 content-center justify-items-start gap-3 rounded-lg border border-dashed border-[var(--hub-border)] p-4">
          <p className="text-sm text-slate-300">Your latest AI output will appear here.</p>
          <button className={secondary} onClick={() => openTools()}>Explore AI tools <ArrowUpRight size={15} /></button>
        </div>}
      </section>
      <PlannerAgenda data={planner.data} error={planner.error} open={() => openPlanner()} create={() => openPlanner(true)} />
    </div>
  </div>;
}
