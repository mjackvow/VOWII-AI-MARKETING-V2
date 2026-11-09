import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key ? createClient(url, key, {
  auth: { flowType: 'pkce', detectSessionInUrl: true },
}) : null;

export async function isGoogleSignInEnabled() {
  if (!url || !key) return false;
  const response = await fetch(new URL('/auth/v1/settings', url), {
    headers: { apikey: key },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Google sign-in could not be checked. Try again.');
  const settings = await response.json();
  return settings.external?.google === true;
}

export async function api<T>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data } = await supabase?.auth.getSession() ?? {};
  const response = await fetch(`/api/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(data?.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'The Growth Hub could not complete the request.');
  return result as T;
}

export type Checkout = { action: string; fields: Record<string, string> };
export function submitCheckout(checkout: Checkout) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkout.action;
  for (const [name, value] of Object.entries(checkout.fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
  form.remove();
}
