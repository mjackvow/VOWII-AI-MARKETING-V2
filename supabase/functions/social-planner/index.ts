import { appUrl, callbackFor, db, decrypt, encrypt, encoder, encryptionReady, instant, PlannerError, read, requireEncryption, rpc, text, uuid } from './runtime.ts';
import { connectVideo, creatorInfo, publishVideo, requireVideo, revokeVideo, serveMedia, tiktokMediaReady,
  validateTikTok, validateYouTube, videoAccess, videoAuthUrl, videoOptions, videoReady,
  type VideoPlatform, type VideoTask } from './video-platforms.ts';

const metaId = read('META_APP_ID') || '4269870973310226';
const metaSecret = read('META_APP_SECRET');
const version = read('META_GRAPH_VERSION') || 'v27.0';
const metaConfigured = !!metaSecret && /^v\d+\.0$/.test(version);
const scopes = ['pages_show_list', 'pages_manage_metadata', 'pages_read_engagement', 'pages_manage_posts', 'instagram_basic', 'instagram_content_publish'];
const callback = callbackFor('meta');

type Provider = 'meta' | VideoPlatform;
function providerOf(value: unknown): Provider {
  if (value == null || value === 'meta') return 'meta';
  if (value === 'tiktok' || value === 'youtube') return value;
  throw new PlannerError(400, 'Choose a supported publishing platform.');
}
function requireMeta() {
  if (!metaConfigured) throw new PlannerError(503, 'Meta publishing is awaiting server configuration.');
}
async function readiness() {
  const encryption = await encryptionReady();
  return { meta_ready: encryption && metaConfigured, tiktok_ready: encryption && videoReady('tiktok'),
    youtube_ready: encryption && videoReady('youtube'), tiktok_media_ready: tiktokMediaReady() };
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
async function connectMeta(code: string, workspace: string, actor: string) {
  requireMeta();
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

type MetaTask = { id: string; caption: string; asset_path: string | null; platform: 'instagram' | 'facebook'; remote_id: string; encrypted_token: string | null };
async function publishMeta(task: MetaTask) {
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

type Task = (MetaTask | VideoTask) & { claim_token: string };

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

Deno.serve(async request => {
  try {
    const url = new URL(request.url);
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.includes('/media/')) {
      return await serveMedia(request, url);
    }
    if (request.method === 'GET' && url.pathname.endsWith('/callback')) {
      const suffix = url.pathname.split('/').at(-2);
      const provider = providerOf(suffix === 'social-planner' ? 'meta' : suffix);
      const target = new URL('/dashboard?view=planner', appUrl);
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      target.hash = new URLSearchParams(code && state && !url.searchParams.has('error')
        ? { social_code: code, social_state: state, social_provider: provider } : { social_cancelled: '1' }).toString();
      return new Response(null, { status: 303, headers: { Location: target.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    const payload = await request.text();
    if (payload.length > 12000) return json({ error: 'The planner request is too large.' }, 413);
    let body;
    try { body = JSON.parse(payload); } catch { return json({ error: 'Invalid planner request.' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid planner request.' }, 400);
    if (body.op === 'publish_due' || body.op === 'worker_health') {
      const key = request.headers.get('x-planner-worker');
      if (!key || !/^[a-f\d]{64}$/.test(key) || !await rpc('worker_auth', { key })) return json({ error: 'Unauthorized.' }, 401);
      const state = await readiness();
      if (body.op === 'worker_health') return json({ ...state, encryption_ready: await encryptionReady(),
        meta_credentials: metaConfigured, tiktok_credentials: videoReady('tiktok'), youtube_credentials: videoReady('youtube') });
      const platforms = [...(state.meta_ready ? ['facebook','instagram'] : []), ...(state.tiktok_ready ? ['tiktok'] : []),
        ...(state.youtube_ready ? ['youtube'] : [])];
      const tasks: Task[] = await rpc('claim', { platforms });
      await Promise.all(tasks.map(async task => {
        const result = task.platform === 'tiktok' || task.platform === 'youtube'
          ? await publishVideo(task as VideoTask) : await publishMeta(task as MetaTask);
        await rpc('settle', { ...result, id: task.id, claim_token: task.claim_token });
      }));
      return json({ processed: tasks.length });
    }
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return json({ error: 'Sign in to continue.' }, 401);
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user?.email_confirmed_at) return json({ error: 'Sign in with a verified email.' }, 401);
    if (body.op === 'oauth_finish') {
      const provider = providerOf(body.provider);
      const code = text(body.code, 4096, true);
      const workspace = await rpc('oauth_consume', { state: uuid(body.state), provider }, user.id);
      return json(provider === 'meta' ? await connectMeta(code, workspace, user.id) : await connectVideo(provider, workspace, code, user.id));
    }

    const workspace = uuid(body.workspace);
    switch (body.op) {
      case 'list': {
        const data = await rpc('list', { workspace, from: instant(body.from), until: instant(body.until) }, user.id);
        return json({ ...data, ...await readiness() });
      }
      case 'oauth_begin': {
        const provider = providerOf(body.provider);
        if (provider === 'meta') requireMeta(); else requireVideo(provider);
        await requireEncryption();
        const state = await rpc('oauth_begin', { workspace, provider }, user.id);
        if (provider !== 'meta') return json({ url: videoAuthUrl(provider, state) });
        const auth = new URL('https://www.facebook.com/' + version + '/dialog/oauth');
        auth.search = new URLSearchParams({ client_id: metaId, redirect_uri: callback, response_type: 'code', state,
          auth_type: 'rerequest', ...(read('META_LOGIN_CONFIG_ID') ? { config_id: read('META_LOGIN_CONFIG_ID'), override_default_response_type: 'true' } : { scope: scopes.join(',') }),
        }).toString();
        return json({ url: auth.href });
      }
      case 'creator_info': {
        const account = await rpc('credentials', { workspace, account: uuid(body.account) }, user.id);
        if (account.platform !== 'tiktok') throw new PlannerError(400, 'Choose a TikTok account.');
        return json(await creatorInfo(await videoAccess(account)));
      }
      case 'save': {
        const scheduled = body.scheduled_at ? instant(body.scheduled_at) : null;
        const accountId = body.account ? uuid(body.account) : null;
        const title = text(body.title, 140, true);
        const caption = text(body.caption, 2200);
        const video_path = body.video_path ? text(body.video_path, 512) : null;
        const options = videoOptions(body.options);
        if (scheduled && accountId) {
          await requireEncryption();
          const account = await rpc('credentials', { workspace, account: accountId }, user.id);
          if (account.platform === 'tiktok' || account.platform === 'youtube') {
            requireVideo(account.platform, true);
            if (!video_path) throw new PlannerError(400, 'Attach the video before scheduling.');
            if (account.platform === 'tiktok') {
              if (caption.length > 2200) throw new PlannerError(400, 'Shorten the TikTok caption.');
              validateTikTok(options, await creatorInfo(await videoAccess(account)));
            } else validateYouTube(options, title, caption);
          } else requireMeta();
        }
        return json(await rpc('save', { workspace, id: uuid(body.id), title, caption, account: accountId,
          scheduled_at: scheduled, asset_path: body.asset_path ? text(body.asset_path, 512) : null,
          video_path, options: video_path ? options : {},
          updated_at: body.updated_at ? instant(body.updated_at) : null,
        }, user.id));
      }
      case 'disconnect': {
        const result = await rpc('disconnect', { workspace, account: uuid(body.account), revoke: true }, user.id);
        if (result?.encrypted_token) await revokeVideo(result.platform, result.encrypted_token).catch(() => {});
        return json({ ok: true });
      }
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
