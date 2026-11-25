import type { Deliverable } from '@/data/generatedOutput';

export type Workspace = { id: string; name: string; owner: boolean };
export type Asset = { path: string; label: string; created_at: string };
export type Campaign = { id: string; title: string; brief: string; due_date?: string };
export type Output = { text: string; kind: string; asset?: string; deliverable?: Deliverable; sources: { url: string; title: string }[] };
export type Job = { id: string; tool: string; cost: number; status: string; actor: string | null; campaign_id: string | null; created_at: string; result: Output | null };
export type Snapshot = {
  workspace: Workspace & { brand: Record<string, string> };
  owner: boolean;
  wallet: { monthly: number; purchased: number; ends: string; premium: boolean };
  jobs: Job[];
  assets: Asset[];
  campaigns: Campaign[];
  leads: { id: string; name: string; email: string; enquiry: string; stage: string }[];
  orders: { id: string; service_id: string; status: string; public_update: string; created_at: string }[];
  payments: { external_id: string; id: string; label: string; cents: number; created_at: string }[];
  members: { user_id: string; email: string; monthly_cap: number | null }[];
};
export type Mutate = (op: string, args: Record<string, unknown>) => Promise<void>;
