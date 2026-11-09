import { createHmac } from 'node:crypto';
import { env, equal, field, HttpError, rpc, uuid, type Identity } from './core.js';

const maxAge = 900;
const cookieName = 'vowii_admin';

export function requireAdminEmail(identity: Identity) {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  if (!email || identity.user.email?.toLowerCase() !== email) throw new HttpError(403, 'This account does not have admin access.');
}

function session(identity: Identity) {
  requireAdminEmail(identity);
  const claims = JSON.parse(Buffer.from(identity.token.split('.')[1], 'base64url').toString('utf8'));
  if (claims.aal !== 'aal2' || !claims.session_id) {
    throw new HttpError(403, 'Sign in with the authorised admin email and verify your authenticator code.');
  }
  return String(claims.session_id);
}

function signature(payload: string, sessionId: string, actor: string) {
  return createHmac('sha256', env('HUB_SERVER_KEY')).update(`admin:${sessionId}:${actor}:${payload}`).digest('hex');
}

export function unlock(body: Record<string, unknown>, identity: Identity) {
  const id = session(identity);
  const login = field(body.login, 'login ID', 100);
  const password = field(body.password, 'security password', 256);
  if (!equal(login, env('ADMIN_LOGIN_ID')) || !equal(password, env('ADMIN_SECURITY_PASSWORD'))) {
    throw new HttpError(403, 'The admin credentials do not match.');
  }
  const expires = String(Math.floor(Date.now() / 1000) + maxAge);
  return `${cookieName}=${expires}.${signature(expires, id, identity.user.id)}; Path=/api; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Strict`;
}

export function lock() {
  return `${cookieName}=; Path=/api; Max-Age=0; Secure; HttpOnly; SameSite=Strict`;
}

export async function admin(request: Request, body: Record<string, unknown>, identity: Identity) {
  const id = session(identity);
  const value = request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  const [expires, mac] = value?.split('.') ?? [];
  if (!expires || !mac || !/^\d+$/.test(expires) || Number(expires) <= Date.now() / 1000 || !equal(signature(expires, id, identity.user.id), mac)) {
    throw new HttpError(403, 'Unlock the admin dashboard to continue.');
  }

  const actor = identity.user.id;
  const author = env('ADMIN_LOGIN_ID');
  if (body.op === 'list') return rpc('admin_list', {}, actor);
  const resource = uuid(body.id, 'record');
  if (body.op === 'credit') {
    const delta = Number(body.delta);
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 1000) throw new HttpError(400, 'Enter a credit adjustment between -1,000 and 1,000.');
    return rpc('admin_credit', { id: resource, delta, author }, actor);
  }
  if (body.op === 'order' || body.op === 'ticket') {
    const status = field(body.status, 'status', 40);
    const statuses = body.op === 'order'
      ? ['Pending PayFast','Cancelled','Payment Confirmed','In Discovery','In AI Production','Client Review','Revision Requested']
      : ['New','In Review','Contacted','Resolved'];
    if (!statuses.includes(status)) throw new HttpError(400, 'Select a valid status.');
    return rpc(`admin_${body.op}`, {
      id: resource, status, author, note: field(body.note, 'internal note', 3000, 0),
      update: field(body.update, 'customer update', 3000, 0),
    }, actor);
  }
  throw new HttpError(400, 'Choose an admin operation.');
}
