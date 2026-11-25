import { useEffect, useMemo, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Output } from './types';
import { DeliverablePreview } from './DeliverablePreview';

export function WorkspaceImage({ path, alt, className }: { path: string; alt: string; className: string }) {
  const [image, setImage] = useState<{ path: string; url: string }>();
  useEffect(() => {
    let current = true;
    supabase?.storage.from('hub-assets').createSignedUrl(path, 300).then(({ data }) => {
      if (current && data) setImage({ path, url: data.signedUrl });
    }).catch(() => {});
    return () => { current = false; };
  }, [path]);
  return image?.path === path
    ? <img src={image.url} alt={alt} className={className} />
    : <div className="grid min-h-24 place-items-center bg-[#0b1220] text-slate-400"><ImageIcon size={24} aria-label={alt} /></div>;
}

function DraftText({ text }: { text: string }) {
  let fenced = false;
  const lines = text.split(/\r?\n/);
  const renderInline = (value: string) => value.split(/(\*\*[^*]+\*\*)/).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : part);
  return <div className="space-y-2.5 break-words">{lines.map((line, i) => {
    if (line.startsWith('```')) { fenced = !fenced; return null; }
    if (!line.trim()) return null;
    if (fenced) return <p key={i} className="whitespace-pre-wrap font-mono">{line}</p>;
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) return <h3 key={i} className="mt-4 text-base font-bold text-white">{renderInline(heading[1])}</h3>;
    return <p key={i} className="whitespace-pre-wrap">{renderInline(line.replace(/^\s*[-*]\s+/, '• '))}</p>;
  })}</div>;
}

function PagePreview({ html, compact }: { html: string; compact: boolean }) {
  const [mobile, setMobile] = useState(false);
  const markup = useMemo(() => {
    const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">';
    const template = document.createElement('template');
    template.innerHTML = html;
    template.content.querySelectorAll('script, iframe, object, embed, link, meta, base, template').forEach(element => element.remove());
    template.content.querySelectorAll('a, area').forEach(element => {
      element.removeAttribute('href');
      element.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
    });
    return '<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + csp + template.innerHTML;
  }, [html]);
  return <div className="grid justify-items-center gap-2 overflow-hidden rounded-lg bg-[#0b1220]">
      {!compact && <div className="flex gap-2 p-2 text-sm">{['Desktop', 'Mobile'].map(label => <button key={label}
        aria-pressed={mobile === (label === 'Mobile')} onClick={() => setMobile(label === 'Mobile')}
        className="rounded-md px-3 py-1 aria-pressed:bg-blue-300 aria-pressed:text-slate-950">{label}</button>)}</div>}
      <iframe title="Generated landing page preview" srcDoc={markup}
        sandbox="" referrerPolicy="no-referrer" className={`w-full bg-white ${compact ? 'pointer-events-none h-64' : 'h-[28rem]'} ${mobile && !compact ? 'max-w-[390px]' : ''}`}
        tabIndex={compact ? -1 : undefined} />
  </div>;
}

export function OutputPreview({ result, compact = false, onSchedule }: { result: Output; compact?: boolean; onSchedule?: (caption: string) => void }) {
  if (result.asset) return <WorkspaceImage path={result.asset} alt="Generated campaign creative" className={`w-full rounded-lg ${compact ? 'max-h-72 object-cover' : 'max-h-[36rem] object-contain'}`} />;
  if (result.kind === 'html') return <PagePreview html={result.text} compact={compact} />;
  const sources = compact ? [] : result.sources.filter(source => source.url.startsWith('https://'));
  return <div className="space-y-4">
    {result.deliverable ? <DeliverablePreview deliverable={result.deliverable} compact={compact} onSchedule={onSchedule} />
      : <article tabIndex={compact ? 0 : undefined} className={`overflow-auto rounded-lg border border-[var(--hub-border)] bg-[#0b1220] p-5 text-sm leading-relaxed text-slate-200 ${compact ? 'max-h-52' : ''}`}>
        <DraftText text={result.text} />
      </article>}
    {sources.length > 0 && <section aria-label="Research sources" className="rounded-lg border border-[var(--hub-border)] p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-200">Sources</h3>
      <ul className="grid gap-1.5 text-sm text-blue-200">{sources.map(source => <li key={source.url} className="break-words">
        <a className="underline underline-offset-4" href={source.url} rel="noreferrer" target="_blank">{source.title}</a>
      </li>)}</ul>
    </section>}
  </div>;
}
