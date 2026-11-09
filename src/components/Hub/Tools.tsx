import { useState, type FormEvent } from 'react';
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

export function ToolsView({ data, refresh, continueWithVowii }: { data: Snapshot; refresh: () => Promise<void>; continueWithVowii: (job: Job) => void }) {
  const [toolId, setToolId] = useState<(typeof tools)[number]['id']>('social');
  const [active, setActive] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const tool = tools.find(item => item.id === toolId)!;
  const total = data.wallet.monthly + data.wallet.purchased;

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const args = Object.fromEntries(new FormData(event.currentTarget));
    const id = crypto.randomUUID();
    setBusy(true);
    setError('');
    try {
      const { result } = await api<{ result: Output }>('generate', { ...args, workspace: data.workspace.id, id, tool: toolId });
      setActive({ id, tool: toolId, cost: tool.cost, status: 'completed', actor: null, campaign_id: String(args.campaign || '') || null, created_at: new Date().toISOString(), result });
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setBusy(false);
      await refresh();
    }
  }

  return <div className="space-y-5">
    <div className={panel}>
      <h2 className="text-xl font-bold">AI Tools</h2>
      <form onSubmit={run} className="mt-4 grid gap-4">
        <Field label="Choose a tool"><select className={input} value={toolId} onChange={e => setToolId(e.target.value as typeof toolId)}>
          {[...new Set(tools.map(item => item.group))].map(group => <optgroup key={group} label={group}>{tools.filter(item => item.group === group).map(item => <option key={item.id} value={item.id}>{item.name} · {item.cost} credits</option>)}</optgroup>)}
        </select></Field>
        <div className="rounded-xl bg-blue-500/10 p-4 text-sm text-blue-100">
          <p><strong>{data.workspace.name}</strong> · {tool.output} · {tool.cost} credits</p>
          <details className="mt-2"><summary className="cursor-pointer">Brand Kit used in this generation</summary><dl className="mt-2 grid gap-1">
            {Object.entries(data.workspace.brand).filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="inline capitalize">{label} </dt><dd className="inline text-neutral-300">{value}</dd></div>)}
            {!Object.values(data.workspace.brand).some(Boolean) && <p>Business name only. Add details in Brand Kit.</p>}
          </dl></details>
        </div>
        <Field label="Brief"><textarea className={input} name="brief" rows={5} placeholder={tool.brief} required minLength={8} maxLength={10000} /></Field>
        {toolId === 'photo' && <Field label="Reference photo"><select className={input} name="reference" required><option value="">Choose an image from the Asset Library</option>{data.assets.filter(item => /\.(jpg|jpeg|png|webp)$/i.test(item.path)).map(item => <option key={item.path} value={item.path}>{item.label}</option>)}</select></Field>}
        <Field label="Campaign (optional)"><select className={input} name="campaign"><option value="">No campaign</option>{data.campaigns.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>
        <ErrorNotice message={error} />
        <button className={primary} disabled={busy || total < tool.cost}>{busy ? 'Generating…' : `Generate for ${tool.cost} credits`}</button>
      </form>
    </div>
    {active?.result && <section className={panel}>
      <h3 className="font-bold">Generation result</h3>
      <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-black/30 p-4 text-sm text-neutral-200">{active.result.text || 'Your image is ready to download.'}</pre>
      {active.result.sources.length > 0 && <ul className="mt-3 flex flex-wrap gap-3 text-sm text-blue-300">{active.result.sources.map((source, i) => <li key={i}><a href={source.url} rel="noreferrer" target="_blank">{source.title}</a></li>)}</ul>}
      <div className="mt-4 flex flex-wrap gap-3">
        {active.result.asset ? <button className={secondary} onClick={() => openAsset(active.result!.asset!).catch(error => setError(messageOf(error)))}>Download image</button>
          : <button className={secondary} onClick={() => downloadText(active.result!)}>Download result</button>}
        <button className={primary} onClick={() => continueWithVowii(active)}>Continue this with VOWII</button>
      </div>
    </section>}
    <section className={panel}><h3 className="font-bold">Generation history</h3>
      <ul className="mt-3 divide-y divide-white/10">{data.jobs.map(job => <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
        <div><p>{tools.find(item => item.id === job.tool)?.name || job.tool}</p><p className="text-neutral-400">{date(job.created_at)} · {job.actor || 'Account user'} · {job.status} · {job.cost} credits</p></div>
        {job.result && <button className={secondary} onClick={() => setActive(job)}>View result</button>}
      </li>)}</ul>
      {!data.jobs.length && <p className="mt-3 text-sm text-neutral-400">Your generations will appear here.</p>}
    </section>
  </div>;
}
