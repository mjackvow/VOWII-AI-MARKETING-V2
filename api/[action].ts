import { generate } from '../server/ai.js';
import { admin, lock, requireAdminEmail, unlock } from '../server/admin.js';
import { contact, customer } from '../server/customer.js';
import { HttpError, identity } from '../server/core.js';
import { checkout, notification } from '../server/payfast.js';

function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export async function handle(request: Request) {
  const action = new URL(request.url).pathname.split('/').at(-1);
  if (action === 'health' && request.method === 'GET') {
    return json({ status: 'ok', auth: !!process.env.SUPABASE_URL, ai: !!process.env.UNOROUTER_API_KEY, aiProvider: 'unorouter',
      payments: ['PAYFAST_MODE','PAYFAST_MERCHANT_ID','PAYFAST_MERCHANT_KEY','PAYFAST_PASSPHRASE'].every(key => !!process.env[key]) });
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
      case 'generate': return json(await generate(body, actor));
      case 'checkout': return json(await checkout(body, actor));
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
