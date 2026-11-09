import type { ReactNode } from 'react';

export const input = 'hub-input w-full rounded-xl border border-white/15 bg-[#080d17] px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500';
export const primary = 'hub-primary inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50';
export const secondary = 'hub-secondary inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-neutral-100 hover:bg-white/10 disabled:opacity-50';
export const panel = 'hub-panel rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-6';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm text-neutral-300"><span>{label}</span>{children}</label>;
}
export function ErrorNotice({ message }: { message: string }) {
  return message ? <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{message}</p> : null;
}
export const messageOf = (error: unknown) => error instanceof Error ? error.message : 'The request failed.';
export const date = (value: string) => new Intl.DateTimeFormat('en-ZA', { dateStyle: 'medium', timeZone: 'Africa/Johannesburg' }).format(new Date(value));
export const money = (cents: number) => new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(cents / 100);
