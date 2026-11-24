import { generate } from '../server/ai.js';
import { admin, lock, requireAdminEmail, unlock } from '../server/admin.js';
import { contact, customer } from '../server/customer.js';
import { env, HttpError, identity } from '../server/core.js';
import { checkout, notification, paymentHealth, sandboxTopup } from '../server/payfast.js';

function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export async function handle(request: Request) {
  const action = new URL(request.url).pathname.split('/').at(-1);
  if (action === 'health' && request.method === 'GET') {
    return json({ status: 'ok', auth: !!process.env.SUPABASE_URL, ai: !!process.env.UNOROUTER_API_KEY, aiProvider: 'unorouter',
      ...paymentHealth() });
  }
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  try {
    if (action === 'payfast-itn') {
      await notification(request);
      return new Response('OK', { headers: { 'Cache-Control': 'no-store' } });
    }
    if (action === 'admin-lock') return json({ ok: true }, 200, { 'Set-Cookie': lock() });
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Send a JSON request.');
    const payload = await request.text();
    if (payload.length > 48000) throw new HttpError(413, 'The request is too large.');
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(payload);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Not an object');
    } catch {
      throw new HttpError(400, 'Send valid request details.');
    }
    if (action === 'contact') return json(await contact(request, body));
    const actor = await identity(request);
    switch (action) {
      case 'workspace': return json(await customer(body, actor));
      case 'social-planner': {
        const response = await fetch(new URL('/functions/v1/social-planner', env('SUPABASE_URL')), {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + actor.token, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(80000),
        }).catch(() => null);
        const result = await response?.json().catch(() => null);
        return result && response ? json(result, response.status) : json({ error: 'The Weekly Planner is temporarily unavailable.' }, 503);
      }
      case 'generate': return json(await generate(body, actor));
      case 'checkout': return json(await checkout(body, actor));
      case 'sandbox-topup': return json(await sandboxTopup(body, actor));
      case 'admin-check': requireAdminEmail(actor); return json({ ok: true });
      case 'admin-unlock': return json({ ok: true }, 200, { 'Set-Cookie': unlock(body, actor) });
      case 'admin': return json(await admin(request, body, actor));
      default: return json({ error: 'This endpoint does not exist.' }, 404);
    }
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error('Unhandled Growth Hub error', action, error instanceof Error ? error.name : 'unknown');
    return json({ error: 'The Growth Hub could not complete the request.' }, 500);
  }
}

export default { fetch: handle };
