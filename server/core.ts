import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { timingSafeEqual } from 'node:crypto';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function equal(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new HttpError(503, 'This feature is awaiting server configuration.');
  return value;
}

export function field(value: unknown, name: string, max: number, min = 1) {
  if (value == null && min === 0) return '';
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) {
    throw new HttpError(400, `Enter a valid ${name}.`);
  }
  return value.trim();
}

export function uuid(value: unknown, name: string) {
  const id = field(value, name, 36);
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new HttpError(400, `Enter a valid ${name}.`);
  return id;
}

export function db(token?: string) {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_PUBLISHABLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
  });
}

export async function identity(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw new HttpError(401, 'Sign in to continue.');
  const client = db(token);
  const { data: { user }, error } = await client.auth.getUser(token);
  if (error || !user?.email_confirmed_at) throw new HttpError(401, 'Sign in with a verified email to continue.');
  return { user, client, token };
}

export type Identity = { user: User; client: SupabaseClient; token: string };

export async function rpc(operation: string, args: Record<string, unknown> = {}, actor: string | null = null) {
  const { data, error } = await db().rpc('vowii_hub', {
    p_secret: env('HUB_SERVER_KEY'), p_action: operation, p_actor: actor, p_data: args,
  });
  if (error) {
    if (error.code === 'P0001') throw new HttpError(409, error.message);
    console.error('Growth Hub database error', operation, error.code);
    throw new HttpError(502, 'The Growth Hub database did not complete the request.');
  }
  return data;
}
