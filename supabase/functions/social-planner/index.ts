import { createClient } from 'npm:@supabase/supabase-js@2.96.0';

const read = (name: string) => Deno.env.get(name) ?? '';
const supabaseUrl = read('SUPABASE_URL');
const db = createClient(supabaseUrl, read('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const appUrl = read('SOCIAL_APP_URL') || 'https://vowii-ai-growth-hub.vercel.app';
const callback = new URL('/functions/v1/social-planner/callback', supabaseUrl).href;
const metaId = read('META_APP_ID') || '4269870973310226';
const metaSecret = read('META_APP_SECRET');
const version = read('META_GRAPH_VERSION') || 'v27.0';
const tokenKey = read('SOCIAL_TOKEN_KEY');
const configured = !!metaSecret && /^[0-9a-f]{64}$/i.test(tokenKey) && /^v\d+\.0$/.test(version);
const scopes = ['pages_show_list', 'pages_manage_metadata', 'pages_read_engagement', 'pages_manage_posts', 'instagram_basic', 'instagram_content_publish'];
const encoder = new TextEncoder();

class PlannerError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function uuid(value: unknown) {
  if (typeof value === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value)) return value;
  throw new PlannerError(400, 'Invalid planner reference.');
}
function text(value: unknown, max: number, required = false) {
  if (typeof value !== 'string' || [...value].length > max || (required && !value.trim())) {
    throw new PlannerError(400, 'Check the post title, caption and attachment.');
  }
  return value.trim();
}
function instant(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new PlannerError(400, 'Choose a valid date and time.');
  }
  return value;
}
async function rpc(action: string, data: Record<string, unknown>, actor: string | null = null) {
  const response = await db.rpc('vowii_social', { p_action: action, p_actor: actor, p_data: data });
  if (response.error?.code === 'P0001') throw new PlannerError(409, response.error.message);
  if (response.error) {
    console.error('Planner database operation failed', action, response.error.code);
    throw new PlannerError(503, 'The planner database could not complete the request.');
  }
  return response.data;
}
function requireConfigured() {
  if (!configured) throw new PlannerError(503, 'Meta publishing is awaiting server configuration.');
}

async function aesKey() {
  const bytes = Uint8Array.from(tokenKey.match(/.{2}/g) ?? [], value => Number.parseInt(value, 16));
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function encrypt(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(), encoder.encode(value)));
  return btoa(String.fromCharCode(...iv, ...bytes));
}
async function decrypt(value: string) {
  const bytes = Uint8Array.from(atob(value), char => char.charCodeAt(0));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, await aesKey(), bytes.slice(12)));
}

async function graph<T>(path: string, params: Record<string, string>, token?: string, post = false, publishing = false): Promise<T> {
  const url = new URL('https://graph.facebook.com/' + version + '/' + path);
  const values = new URLSearchParams(params);
  if (token) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(metaSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(token));
    values.set('appsecret_proof', Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join(''));
  }
  if (!post) url.search = values.toString();
  const headers = token ? { Authorization: 'Bearer ' + token } : undefined;
  const response = await fetch(url, { method: post ? 'POST' : 'GET', headers, body: post ? values : undefined,
    redirect: 'error', signal: AbortSignal.timeout(8000) }).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (!response || (publishing && (response.status >= 500 || (response.ok && !body?.id)))) {
    throw new PlannerError(publishing ? 504 : 502, publishing
      ? 'Meta did not confirm publishing. Check the destination account before scheduling another copy.'
      : 'Meta did not respond. Try again.');
  }
  if (!response.ok || body?.error || !body) {
    const code = body?.error?.code;
    throw new PlannerError(422, code === 190 || code === 10 || code === 200
      ? 'Meta access expired or is missing permissions. Reconnect the account and try again.'
      : 'Meta rejected the request' + (typeof code === 'number' ? ' (code ' + code + ')' : '') + '. Check the account and post format.');
  }
  return body as T;
}

type Page = { id: string; name: string; access_token: string; tasks?: string[]; instagram_business_account?: { id: string; username: string } };
async function connect(code: string, state: string, actor: string) {
  requireConfigured();
  const workspace = await rpc('oauth_consume', { state }, actor);
  const first = await graph<{ access_token: string }>('oauth/access_token', {
    client_id: metaId, client_secret: metaSecret, redirect_uri: callback, code,
  });
  const long = await graph<{ access_token: string }>('oauth/access_token', {
    client_id: metaId, client_secret: metaSecret, grant_type: 'fb_exchange_token', fb_exchange_token: first.access_token,
  });
  const access = long.access_token;
  const permissions = await graph<{ data: { permission: string; status: string }[] }>('me/permissions', {}, access);
  const granted = new Set(permissions.data.filter(item => item.status === 'granted').map(item => item.permission));
  const pages: Page[] = [];
  let after: string | undefined;
  for (let index = 0; index < 10; index++) {
    const result = await graph<{ data: Page[]; paging?: { next?: string; cursors?: { after?: string } } }>('me/accounts', {
      fields: 'id,name,tasks,access_token,instagram_business_account{id,username}', limit: '50', ...(after ? { after } : {}),
    }, access);
    pages.push(...result.data);
    after = result.paging?.next ? result.paging.cursors?.after : undefined;
    if (!after) break;
  }
  const accounts = [];
  for (const page of pages) {
    if (!page.access_token || !page.tasks?.some(task => ['CREATE_CONTENT', 'MANAGE', 'PROFILE_PLUS_CREATE_CONTENT', 'PROFILE_PLUS_FULL_CONTROL'].includes(task))) continue;
    const encrypted_token = await encrypt(page.access_token);
    if (granted.has('pages_manage_posts')) accounts.push({ platform: 'facebook', remote_id: page.id, label: page.name, encrypted_token });
    const instagram = page.instagram_business_account;
    if (instagram && granted.has('instagram_content_publish')) {
      accounts.push({ platform: 'instagram', remote_id: instagram.id, label: '@' + instagram.username, encrypted_token });
    }
  }
  if (!accounts.length) throw new PlannerError(422, 'No publishing accounts were granted. Select a Facebook Page you can publish to and link an Instagram professional account if needed.');
  await rpc('accounts_save', { workspace, accounts }, actor);
  return { workspace, count: accounts.length };
}

type Task = { id: string; caption: string; asset_path: string | null; platform: string; remote_id: string; encrypted_token: string | null };
async function publish(task: Task) {
  try {
    if (!task.encrypted_token) throw new PlannerError(422, 'This account has been disconnected.');
    const token = await decrypt(task.encrypted_token).catch(() => {
      throw new PlannerError(422, 'Reconnect this account to refresh its publishing credentials.');
    });
    let url = '';
    if (task.asset_path) {
      const { data, error } = await db.storage.from('hub-assets').createSignedUrl(task.asset_path, 600);
      if (error || !data?.signedUrl) throw new PlannerError(422, 'The attached image is unavailable. Choose another image.');
      url = data.signedUrl;
    }
    let published: { id: string; post_id?: string };
    if (task.platform === 'instagram') {
      const container = await graph<{ id: string }>(task.remote_id + '/media', { image_url: url, caption: task.caption }, token, true);
      // A successful container request does not guarantee the image has finished processing.
      let ready = false;
      for (let attempt = 0; attempt < 4; attempt++) {
        const status = await graph<{ status_code: string }>(container.id, { fields: 'status_code' }, token);
        if (status.status_code === 'FINISHED') { ready = true; break; }
        if (status.status_code !== 'IN_PROGRESS') break;
        if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 1500));
      }
      if (!ready) throw new PlannerError(422, 'Instagram could not prepare the image. Check the JPEG format and try again.');
      published = await graph(task.remote_id + '/media_publish', { creation_id: container.id }, token, true, true);
    } else {
      published = await graph(task.remote_id + (url ? '/photos' : '/feed'),
        url ? { url, caption: task.caption } : { message: task.caption }, token, true, true);
    }
    return { id: task.id, status: 'published', remote_post_id: published.post_id || published.id };
  } catch (error) {
    return { id: task.id, status: error instanceof PlannerError && error.status !== 504 ? 'failed' : 'unconfirmed',
      failure: error instanceof PlannerError ? error.message : 'Publishing could not be confirmed. Check the destination account before scheduling another copy.' };
  }
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
Deno.serve(async request => {
  try {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname.endsWith('/callback')) {
      const target = new URL('/dashboard?view=planner', appUrl);
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      target.hash = new URLSearchParams(code && state && !url.searchParams.has('error')
        ? { social_code: code, social_state: state } : { social_cancelled: '1' }).toString();
      return new Response(null, { status: 303, headers: { Location: target.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    const payload = await request.text();
    if (payload.length > 12000) return json({ error: 'The planner request is too large.' }, 413);
    let body;
    try { body = JSON.parse(payload); } catch { return json({ error: 'Invalid planner request.' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid planner request.' }, 400);
    if (body.op === 'publish_due') {
      const key = request.headers.get('x-planner-worker');
      if (!key || !/^[a-f\d]{64}$/.test(key) || !await rpc('worker_auth', { key })) return json({ error: 'Unauthorized.' }, 401);
      requireConfigured();
      const tasks: Task[] = await rpc('claim', {});
      await Promise.all(tasks.map(async task => rpc('settle', await publish(task))));
      return json({ processed: tasks.length });
    }
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return json({ error: 'Sign in to continue.' }, 401);
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user?.email_confirmed_at) return json({ error: 'Sign in with a verified email.' }, 401);
    if (body.op === 'oauth_finish') return json(await connect(text(body.code, 4096, true), uuid(body.state), user.id));

    const workspace = uuid(body.workspace);
    switch (body.op) {
      case 'list': {
        const data = await rpc('list', { workspace, from: instant(body.from), until: instant(body.until) }, user.id);
        return json({ ...data, meta_ready: configured });
      }
      case 'oauth_begin': {
        requireConfigured();
        const state = await rpc('oauth_begin', { workspace }, user.id);
        const auth = new URL('https://www.facebook.com/' + version + '/dialog/oauth');
        auth.search = new URLSearchParams({ client_id: metaId, redirect_uri: callback, response_type: 'code', state,
          auth_type: 'rerequest', ...(read('META_LOGIN_CONFIG_ID') ? { config_id: read('META_LOGIN_CONFIG_ID'), override_default_response_type: 'true' } : { scope: scopes.join(',') }),
        }).toString();
        return json({ url: auth.href });
      }
      case 'save': {
        if (body.scheduled_at) requireConfigured();
        const scheduled = body.scheduled_at ? instant(body.scheduled_at) : null;
        return json(await rpc('save', { workspace, id: uuid(body.id), title: text(body.title, 140, true),
          caption: text(body.caption, 2200), account: body.account ? uuid(body.account) : null,
          scheduled_at: scheduled, asset_path: body.asset_path ? text(body.asset_path, 512) : null,
          updated_at: body.updated_at ? instant(body.updated_at) : null,
        }, user.id));
      }
      case 'disconnect': return json(await rpc('disconnect', { workspace, account: uuid(body.account) }, user.id));
      case 'delete':
      case 'unschedule': return json(await rpc(body.op, { workspace, id: uuid(body.id), updated_at: instant(body.updated_at) }, user.id));
      default: return json({ error: 'Unknown planner operation.' }, 400);
    }
  } catch (error) {
    if (error instanceof PlannerError) return json({ error: error.message }, error.status);
    console.error('Unexpected social planner error', error instanceof Error ? error.name : 'unknown');
    return json({ error: 'The Weekly Planner could not complete the request.' }, 500);
  }
});
