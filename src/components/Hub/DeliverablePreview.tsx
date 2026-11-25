import { useState } from 'react';
import { CalendarDays, Check, Copy } from 'lucide-react';
import { sectionText, type Deliverable, type OutputSection } from '@/data/generatedOutput';
import { ErrorNotice, messageOf, secondary } from './ui';

function DeliverableSection({ section, onSchedule }: { section: OutputSection; onSchedule?: (caption: string) => void }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const copySection = section.type === 'copy' || section.type === 'table';

  async function copy() {
    setError('');
    try {
      await navigator.clipboard.writeText(sectionText(section));
      setCopied(true);
    } catch (error) {
      setError(messageOf(error));
    }
  }

  return <section className={section.type === 'copy' ? 'overflow-hidden rounded-lg border border-[var(--hub-border)] bg-[#0c1422]' : 'border-t border-[var(--hub-border)] pt-4'}>
    <div className={'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 ' + (section.type === 'copy' ? 'p-3' : 'mb-2')}>
      <h4 className="min-w-0 break-words text-sm font-semibold text-slate-100">{section.title}</h4>
      {copySection && <div className="flex flex-wrap gap-1">
        {section.type === 'copy' && onSchedule && <button className={secondary} onClick={() => onSchedule(section.text)} aria-label={'Plan ' + section.title}>
          <CalendarDays size={14} aria-hidden="true" /> Plan post
        </button>}
        <button className={secondary} onClick={copy} aria-label={copied ? section.title + ' copied' : 'Copy ' + section.title}>
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copied ? 'Copied' : 'Copy'}
        </button>
      </div>}
      <span className="sr-only" role="status">{copied ? section.title + ' copied.' : ''}</span>
    </div>
    <ErrorNotice message={error} />
    {section.type === 'table' ? <div className="overflow-x-auto rounded-lg border border-[var(--hub-border)]" role="region" aria-label={section.title} tabIndex={0}>
      <table className="w-full text-left text-sm">
        <thead className="bg-[#192438] text-slate-200"><tr>{section.columns.map((column, index) =>
          <th scope="col" key={index} className="px-3 py-2 font-semibold">{column}</th>)}</tr></thead>
        <tbody className="divide-y divide-[var(--hub-border)]">
          {section.rows.map((row, rowIndex) => <tr key={rowIndex} className="even:bg-white/3">{row.map((cell, columnIndex) =>
            <td key={columnIndex} className="min-w-24 break-words px-3 py-2 align-top text-slate-300">{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div> : <p className={section.type === 'copy'
      ? 'whitespace-pre-wrap break-words bg-[#f5f4f0] px-4 py-5 text-sm leading-7 text-[#131c29] sm:px-5'
      : 'max-w-[72ch] whitespace-pre-wrap break-words text-sm leading-7 text-slate-300'}>{section.text}</p>}
  </section>;
}

export function DeliverablePreview({ deliverable, compact, onSchedule }: {
  deliverable: Deliverable;
  compact: boolean;
  onSchedule?: (caption: string) => void;
}) {
  const first = deliverable.sections[0];
  return <article className="min-w-0 space-y-4 rounded-lg border border-[var(--hub-border)] bg-[#0b1220] p-4 sm:p-5">
    <h3 className="break-words text-xl font-semibold leading-tight tracking-tight text-white sm:text-2xl">{deliverable.title}</h3>
    {compact ? <p className="line-clamp-4 max-w-[72ch] whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
      {first.type === 'table' ? first.title + ' · ' + first.rows.length + (first.rows.length === 1 ? ' row' : ' rows') : first.text}
    </p> : deliverable.sections.map((section, index) =>
      <DeliverableSection key={index} section={section} onSchedule={onSchedule} />)}
  </article>;
}
