import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock3, Coins, Copy, Download, LayoutGrid, LoaderCircle, Search, Sparkles, WandSparkles } from 'lucide-react';
import { tools } from '@/data/toolCatalog';
import { api, supabase } from '@/lib/supabase';
import type { Job, Output, Snapshot } from './types';
import { date, ErrorNotice, Field, input, messageOf, panel, primary, secondary } from './ui';

export async function openAsset(path: string) {
  const response = await supabase?.storage.from('hub-assets').createSignedUrl(path, 120, { download: true });
  if (!response?.data?.signedUrl) throw new Error('This asset is unavailable.');
  window.location.assign(response.data.signedUrl);
}

function downloadText(result: Output) {
  const html = result.kind === 'html';
  const restrictedHtml = result.text.replace(/<head[^>]*>/i, match =>
    `${match}<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`);
  const content = html ? restrictedHtml : result.text + result.sources.map(source => `\n${source.title} - ${source.url}`).join('');
  const url = URL.createObjectURL(new Blob([content], { type: html ? 'text/html' : 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = html ? 'vowii-landing-page.html' : 'vowii-marketing-draft.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

type Tool = typeof tools[number];
export type ToolId = Tool['id'];

const groups = [...new Set(tools.map(tool => tool.group))];
const formats = { text: 'Text', html: 'HTML', image: 'Image', research: 'Research' };
const formatColors = { text: 'bg-blue-400/12 text-blue-200', html: 'bg-teal-400/12 text-teal-200', image: 'bg-violet-400/12 text-violet-200', research: 'bg-amber-400/12 text-amber-200' };

export function ToolCard({ tool, onOpen }: { tool: Tool; onOpen: () => void }) {
  return <button onClick={onOpen} className="group flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-surface)] p-4 text-left transition-colors hover:border-blue-400/60 hover:bg-[#152039]">
    <span className="flex w-full items-center justify-between gap-2">
      <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${formatColors[tool.kind]}`}>{formats[tool.kind]}</span>
      <ArrowUpRight size={16} className="text-slate-400 group-hover:text-blue-200" aria-hidden="true" />
    </span>
    <span className="block"><span className="block font-semibold text-white">{tool.name}</span><span className="mt-1 block text-sm leading-relaxed text-slate-400">{tool.output}</span></span>
    <span className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-medium text-slate-300"><Coins size={14} aria-hidden="true" /> {tool.cost} credits</span>
  </button>;
}

function ResultPanel({ active, busy = false, handoff }: { active: Job | null; busy?: boolean; handoff: (job: Job) => void }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const result = active?.result;

  async function copy() {
    if (!result) return;
    setError('');
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
    } catch (error) { setError(messageOf(error)); }
  }

  return <section className={`${panel} min-w-0`} aria-labelledby="studio-output">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="studio-output" className="text-lg font-bold">Output</h2>
      {result && <span className="rounded-full bg-teal-400/10 px-2.5 py-1 text-xs font-semibold text-teal-200">{tools.find(tool => tool.id === active.tool)?.name ?? active.tool}</span>}
    </div>
    {busy && <p role="status" className="mt-3 flex items-center gap-2 text-sm text-blue-200"><LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> Generating your result…</p>}
    {result && active ? <>
      <pre tabIndex={0} aria-label="Generated output" className="mt-4 max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--hub-border)] bg-[#0b1220] p-4 text-sm leading-relaxed text-slate-100">{result.text || 'Your image is ready to download.'}</pre>
      {result.sources.length > 0 && <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-blue-200">{result.sources.map((source, i) => <li key={i} className="break-words"><a className="underline underline-offset-4" href={source.url} rel="noreferrer" target="_blank">{source.title}</a></li>)}</ul>}
      <div className="mt-4 flex flex-wrap gap-2">
        {result.text && !result.asset && <button className={secondary} onClick={copy}>{copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}{copied ? 'Copied' : 'Copy'}</button>}
        <button className={secondary} onClick={() => result.asset ? openAsset(result.asset).catch(error => setError(messageOf(error))) : downloadText(result)}><Download size={15} aria-hidden="true" /> {result.asset ? 'Download image' : 'Download result'}</button>
      </div>
      {error && <div className="mt-4"><ErrorNotice message={error} /></div>}
      <div className="mt-4 border-t border-[var(--hub-border)] pt-4"><button className={primary} onClick={() => handoff(active)}>Continue this with VOWII <ArrowRight size={15} aria-hidden="true" /></button></div>
    </> : !busy && <div className="mt-4 grid min-h-52 content-center justify-items-center rounded-xl border border-dashed border-[var(--hub-border)] px-4 py-8 text-center">
      <span className="grid size-11 place-items-center rounded-xl bg-blue-400/10 text-blue-200"><Sparkles size={20} aria-hidden="true" /></span>
      <p className="mt-3 text-sm font-semibold text-slate-200">Your result will appear here</p>
      <p className="mt-1 text-sm text-slate-400">Add a brief and run the tool to get started.</p>
    </div>}
  </section>;
}

type ToolsProps = {
  data: Snapshot;
  refresh: () => Promise<void>;
  continueWithVowii: (job: Job) => void;
  openBilling: () => void;
  openAssets: () => void;
  entry: ToolId | Job | null;
};

export function ToolsView({ data, refresh, continueWithVowii, openBilling, openAssets, entry }: ToolsProps) {
  const [toolId, setToolId] = useState<ToolId | null>(typeof entry === 'string' ? entry : null);
  const [active, setActive] = useState<Job | null>(typeof entry === 'object' ? entry : null);
  const [view, setView] = useState<'library' | 'history'>(entry && typeof entry === 'object' ? 'history' : 'library');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const studio = useRef<HTMLDivElement>(null);
  const tool = tools.find(item => item.id === toolId);
  const total = data.wallet.monthly + data.wallet.purchased;
  const term = query.trim().toLowerCase();
  const matching = tools.filter(item => (!group || item.group === group) && (!term || `${item.name} ${item.output} ${item.group}`.toLowerCase().includes(term)));
  const referencePhotos = toolId === 'photo' ? data.assets.filter(item => /\.(jpg|jpeg|png|webp)$/i.test(item.path)) : [];
  const needsPhoto = toolId === 'photo' && !referencePhotos.length;
  const shortOnCredits = !!tool && total < tool.cost;

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !tool || needsPhoto || shortOnCredits) return;
    const args = Object.fromEntries(new FormData(event.currentTarget));
    const id = crypto.randomUUID();
    setBusy(true);
    setError('');
    try {
      const { result } = await api<{ result: Output }>('generate', { ...args, workspace: data.workspace.id, id, tool: tool.id });
      setActive({ id, tool: tool.id, cost: tool.cost, status: 'completed', actor: null, campaign_id: String(args.campaign || '') || null, created_at: new Date().toISOString(), result });
    } catch (error) {
      setError(messageOf(error));
    } finally {
      await refresh().catch(error => setError(current => current || messageOf(error)));
      setBusy(false);
    }
  }

  function openTool(id: ToolId | null) {
    setError('');
    setToolId(id);
    setActive(null);
    studio.current?.scrollIntoView({ block: 'start' });
    studio.current?.focus({ preventScroll: true });
  }

  const shownResult = view === 'library' && active?.tool !== toolId ? null : active;
  return <div ref={studio} tabIndex={-1} aria-label="AI studio" className="scroll-mt-24 space-y-4 outline-none">
    <div className="flex flex-wrap gap-2" aria-label="AI studio views">
      <button className={view === 'library' ? primary : secondary} aria-pressed={view === 'library'} disabled={busy} onClick={() => setView('library')}><LayoutGrid size={16} aria-hidden="true" /> Tool library</button>
      <button className={view === 'history' ? primary : secondary} aria-pressed={view === 'history'} disabled={busy} onClick={() => setView('history')}><Clock3 size={16} aria-hidden="true" /> History</button>
    </div>
    {view === 'library' && !tool && <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">Search AI tools</span><Search className="pointer-events-none absolute left-3 top-3 text-slate-400" size={17} aria-hidden="true" />
          <input className={`${input} pl-10`} type="search" placeholder="Search AI tools" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <select className={`${input} sm:w-64`} aria-label="Tool category" value={group} onChange={event => setGroup(event.target.value)}><option value="">All categories</option>{groups.map(name => <option key={name}>{name}</option>)}</select>
      </div>
      <p className="text-sm text-slate-400" role="status">{matching.length} {matching.length === 1 ? 'tool' : 'tools'}</p>
      {matching.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {matching.map(item => <ToolCard key={item.id} tool={item} onOpen={() => openTool(item.id)} />)}
      </div> : <section className={panel}><h2 className="font-semibold">No matching tools</h2><p className="mt-1 text-sm text-slate-400">Try another search or clear the filters.</p><button className={`${secondary} mt-4`} onClick={() => { setGroup(''); setQuery(''); }}>Clear filters</button></section>}
    </>}
    {view === 'library' && tool && <>
      <button className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-blue-200 hover:text-white disabled:opacity-60" onClick={() => openTool(null)} disabled={busy}><ArrowLeft size={16} aria-hidden="true" /> All tools</button>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className={panel}>
          <p className="text-xs font-semibold text-blue-200">{tool.group}</p>
          <h2 className="mt-1 text-xl font-bold">{tool.name}</h2>
          <p className="mt-2 text-sm text-slate-400">{tool.output} · {tool.cost} credits per run</p>
          <form key={tool.id} onSubmit={run} className="mt-5 grid gap-4">
            <Field label="Brief"><textarea className={input} name="brief" rows={5} placeholder={tool.brief} required minLength={8} maxLength={10000} /></Field>
            {toolId === 'photo' && <Field label="Reference photo"><select className={input} name="reference" required><option value="">Choose an image from the Asset Library</option>{referencePhotos.map(item => <option key={item.path} value={item.path}>{item.label}</option>)}</select></Field>}
            {needsPhoto && <button className="justify-self-start text-sm font-semibold text-blue-200 underline underline-offset-4" type="button" onClick={openAssets}>Add a reference photo in the Asset Library</button>}
            <Field label="Campaign (optional)"><select className={input} name="campaign"><option value="">No campaign</option>{data.campaigns.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>
            <details className="rounded-xl border border-[var(--hub-border)] bg-[#0b1220] p-3 text-sm text-slate-300"><summary className="cursor-pointer font-semibold text-slate-200">Brand Kit context</summary>
              {Object.values(data.workspace.brand).some(Boolean) ? <dl className="mt-2 grid gap-1">
                {Object.entries(data.workspace.brand).filter(([, value]) => value).map(([label, value]) => <div key={label} className="break-words"><dt className="inline font-semibold capitalize">{label} </dt><dd className="inline">{value}</dd></div>)}
              </dl> : <p className="mt-2">Using your business name. Add more details in Brand Kit.</p>}
            </details>
            {shortOnCredits && <div className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100">You have {total} credits available. <button className="font-semibold underline underline-offset-4" type="button" onClick={openBilling}>Open Credits &amp; Billing</button></div>}
            <ErrorNotice message={error} />
            <button className={primary} disabled={busy || shortOnCredits || needsPhoto}>{busy ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <WandSparkles size={16} aria-hidden="true" />}{busy ? 'Generating…' : `Generate for ${tool.cost} credits`}</button>
          </form>
        </section>
        <ResultPanel key={shownResult?.id ?? tool.id} active={shownResult} busy={busy} handoff={continueWithVowii} />
      </div>
    </>}
    {view === 'history' && <div className={shownResult ? 'grid items-start gap-4 xl:grid-cols-2' : ''}>
      <section className={panel}><h2 className="text-lg font-bold">Generation history</h2>
        {data.jobs.length ? <ul className="mt-3 divide-y divide-[var(--hub-border)]">{data.jobs.map(job => <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <div><p className="font-semibold">{tools.find(item => item.id === job.tool)?.name ?? job.tool}</p><p className="mt-1 text-xs text-slate-400">{date(job.created_at)} · <span className="capitalize">{job.status}</span> · {job.cost} credits</p></div>
          {job.result && <button className={secondary} aria-pressed={active?.id === job.id} onClick={() => setActive(job)}>View result</button>}
        </li>)}</ul> : <p className="mt-3 text-sm text-slate-400">Your generations will appear here.</p>}
      </section>
      {shownResult && <ResultPanel key={shownResult.id} active={shownResult} handoff={continueWithVowii} />}
    </div>}
  </div>;
}
