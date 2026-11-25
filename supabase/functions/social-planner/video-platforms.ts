import { callbackFor, db, decrypt, encrypt, encryptionReady, mediaPrefix, PlannerError, read, rpc } from './runtime.ts';

export type VideoPlatform = 'tiktok' | 'youtube';
const youtubeUpload = 'https://www.googleapis.com/auth/youtube.upload';
const youtubeRead = 'https://www.googleapis.com/auth/youtube.readonly';
const tiktokToken = 'https://open.tiktokapis.com/v2/oauth/token/';
const googleToken = 'https://oauth2.googleapis.com/token';
const tiktokPrivacy = ['PUBLIC_TO_EVERYONE','MUTUAL_FOLLOW_FRIENDS','FOLLOWER_OF_CREATOR','SELF_ONLY'];
const youtubePrivacy = ['private','unlisted','public'];
const videoMimes = ['video/mp4','video/quicktime'];

type CredentialRow = { id: string; platform: VideoPlatform; remote_id: string; encrypted_token: string | null };
type Token = { access_token: string; refresh_token: string; expires_at: number };
type TokenReply = { access_token?: string; refresh_token?: string; scope?: string; expires_in?: number; open_id?: string; error?: string };
export type VideoOptions = {
  privacy: string; duration: number; comments: boolean; duet: boolean; stitch: boolean;
  own_brand: boolean; paid_partnership: boolean; synthetic: boolean; consent: boolean; made_for_kids?: boolean;
};
type Creator = { creator_nickname: string; creator_username: string; privacy_level_options: string[]; comment_disabled: boolean;
  duet_disabled: boolean; stitch_disabled: boolean; max_video_post_duration_sec: number };
export type VideoTask = { id: string; account_id: string; platform: VideoPlatform; remote_id: string; encrypted_token: string | null;
  video_path: string; title: string; caption: string; platform_options: VideoOptions; provider_job_id: string | null; provider_started_at: string | null };

export function label(provider: VideoPlatform) { return provider === 'tiktok' ? 'TikTok' : 'YouTube'; }
function client(platform: VideoPlatform) {
  return platform === 'tiktok'
    ? { id: read('TIK_TOK_APP_KEY'), secret: read('TIK_TOK_APP_SECRET') }
    : { id: read('GOOGLE_APP_ID'), secret: read('GOOGLE_APP_SECRET') };
}
export function videoReady(platform: VideoPlatform) {
  const credentials = client(platform);
  return encryptionReady && !!credentials.id && !!credentials.secret;
}
export function tiktokMediaReady() { return read('TIK_TOK_MEDIA_VERIFIED') === 'true'; }
export function requireVideo(platform: VideoPlatform, scheduling = false) {
  if (!videoReady(platform)) throw new PlannerError(503, label(platform) + ' is awaiting server configuration.');
  if (scheduling && platform === 'tiktok' && !tiktokMediaReady()) {
    throw new PlannerError(503, 'TikTok publishing is awaiting media URL verification.');
  }
}
export function videoAuthUrl(platform: VideoPlatform, state: string) {
  const { id } = client(platform);
  const url = new URL(platform === 'tiktok' ? 'https://www.tiktok.com/v2/auth/authorize/' : 'https://accounts.google.com/o/oauth2/v2/auth');
  const common = { state, redirect_uri: callbackFor(platform), response_type: 'code' };
  url.search = new URLSearchParams(platform === 'tiktok' ? { ...common, client_key: id, scope: 'video.publish' }
    : { ...common, client_id: id, scope: youtubeUpload + ' ' + youtubeRead, access_type: 'offline', prompt: 'consent select_account' }).toString();
  return url.href;
}

function external(url: string | URL, init: RequestInit, timeout = 6500) {
  return fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(timeout) }).catch(() => null);
}
async function exchange(platform: VideoPlatform, fields: Record<string, string>) {
  const { id, secret } = client(platform);
  const tiktok = platform === 'tiktok';
  const response = await external(tiktok ? tiktokToken : googleToken, {
    method: 'POST', body: new URLSearchParams({ ...fields, [tiktok ? 'client_key' : 'client_id']: id, client_secret: secret }),
  });
  const data: TokenReply | null = await response?.json().catch(() => null) ?? null;
  if (!response || response.status === 429 || response.status >= 500) throw new PlannerError(503, label(platform) + ' authorization is temporarily unavailable.');
  if (!response.ok || !data?.access_token || !data.expires_in) {
    throw new PlannerError(422, 'Reconnect ' + label(platform) + ' and allow publishing permissions.');
  }
  return data;
}
function tokenFrom(reply: TokenReply, previous?: string): Token {
  const refresh = reply.refresh_token || previous;
  if (!refresh || !reply.access_token || !reply.expires_in) throw new PlannerError(422, 'Reconnect this account and allow offline access.');
  return { access_token: reply.access_token, refresh_token: refresh, expires_at: Date.now() + reply.expires_in * 1000 };
}
async function storedToken(cipher: string | null): Promise<Token> {
  if (!cipher) throw new PlannerError(422, 'Reconnect the publishing account.');
  try { return JSON.parse(await decrypt(cipher)); }
  catch { throw new PlannerError(422, 'Reconnect this account to refresh its publishing credentials.'); }
}
export async function videoAccess(account: CredentialRow) {
  requireVideo(account.platform);
  const token = await storedToken(account.encrypted_token);
  if (token.expires_at > Date.now() + 60_000) return token.access_token;
  const lease = crypto.randomUUID();
  const gotLease = await rpc('refresh_take', { account: account.id, current: account.encrypted_token, lease });
  if (!gotLease) throw new PlannerError(503, 'This account is refreshing. Try again shortly.');
  let replacement: string | null = null;
  try {
    const updated = tokenFrom(await exchange(account.platform, { grant_type: 'refresh_token', refresh_token: token.refresh_token }), token.refresh_token);
    replacement = await encrypt(JSON.stringify(updated));
    if (!await rpc('refresh_finish', { account: account.id, lease, replacement })) {
      throw new PlannerError(409, 'This publishing account changed. Try again.');
    }
    return updated.access_token;
  } catch (error) {
    if (!replacement) await rpc('refresh_finish', { account: account.id, lease }).catch(() => {});
    throw error;
  }
}

async function tiktokApi<T>(path: string, token: string, payload: Record<string, unknown>, submitting = false): Promise<T> {
  const response = await external('https://open.tiktokapis.com/v2/post/publish/' + path, {
    method: 'POST', body: JSON.stringify(payload), headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json; charset=UTF-8' },
  });
  const body = await response?.json().catch(() => null);
  if (!response || response.status >= 500 || (response.ok && !body)) {
    throw new PlannerError(submitting ? 504 : 503, submitting
      ? 'TikTok did not confirm submission. Check the destination before scheduling another copy.'
      : 'TikTok is temporarily unavailable.');
  }
  if (!response.ok || body?.error?.code !== 'ok' || !body?.data) {
    const code = body?.error?.code;
    if (code === 'unaudited_client_can_only_post_to_private_accounts') throw new PlannerError(422, 'TikTok requires a private test account and Only me visibility until the app is audited.');
    if (['access_token_invalid','scope_not_authorized'].includes(code)) throw new PlannerError(422, 'Reconnect TikTok and allow Direct Post permissions.');
    if (code === 'url_ownership_unverified') throw new PlannerError(422, 'TikTok has not verified the media URL prefix.');
    if (response.status === 429 || ['spam_risk_too_many_posts','rate_limit_exceeded'].includes(code)) throw new PlannerError(429, 'TikTok’s posting limit has been reached. Try again later.');
    throw new PlannerError(422, 'TikTok rejected the request. Check the account settings and video format.');
  }
  return body.data as T;
}
export async function creatorInfo(access: string): Promise<Creator> {
  const creator = await tiktokApi<Creator>('creator_info/query/', access, {});
  const privacy = creator.privacy_level_options?.filter(option => tiktokPrivacy.includes(option)) ?? [];
  if (!privacy.length || !creator.max_video_post_duration_sec) throw new PlannerError(422, 'This TikTok account is currently unable to post videos.');
  return {
    creator_nickname: creator.creator_nickname, creator_username: creator.creator_username,
    privacy_level_options: privacy, max_video_post_duration_sec: creator.max_video_post_duration_sec,
    comment_disabled: !!creator.comment_disabled, duet_disabled: !!creator.duet_disabled, stitch_disabled: !!creator.stitch_disabled,
  };
}
function googleHeaders(token: string) { return { Authorization: 'Bearer ' + token }; }

export async function connectVideo(platform: VideoPlatform, workspace: string, code: string, actor: string) {
  requireVideo(platform);
  const response = await exchange(platform, { grant_type: 'authorization_code', code, redirect_uri: callbackFor(platform) });
  const token = tokenFrom(response);
  const permissions = new Set(response.scope?.split(/[\s,]+/) ?? []);
  let id: string;
  let name: string;
  if (platform === 'tiktok') {
    if (!permissions.has('video.publish') || !response.open_id) throw new PlannerError(422, 'Allow TikTok Direct Post permissions when connecting.');
    const creator = await creatorInfo(token.access_token);
    id = response.open_id;
    name = creator.creator_nickname || '@' + creator.creator_username;
  } else {
    if ((!permissions.has(youtubeUpload) || !permissions.has(youtubeRead)) && !permissions.has('https://www.googleapis.com/auth/youtube')) {
      throw new PlannerError(422, 'Allow YouTube upload and channel access when connecting.');
    }
    const channel = await external('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
      headers: googleHeaders(token.access_token),
    });
    const payload = await channel?.json().catch(() => null);
    if (!channel?.ok) throw new PlannerError(422, 'YouTube channel access failed. Enable YouTube Data API v3 and reconnect.');
    const item = payload?.items?.[0];
    if (payload?.items?.length !== 1 || !item?.id || !item?.snippet?.title) throw new PlannerError(422, 'Choose one Google account with a YouTube channel.');
    id = item.id;
    name = item.snippet.title;
  }
  await rpc('accounts_save', { workspace, accounts: [{
    platform, remote_id: id, label: name, encrypted_token: await encrypt(JSON.stringify(token)),
  }] }, actor);
  return { workspace, count: 1 };
}

export async function revokeVideo(platform: VideoPlatform, cipher: string) {
  const token = await storedToken(cipher);
  const credentials = client(platform);
  if (platform === 'youtube') {
    await external('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: token.refresh_token }) });
  } else {
    await external('https://open.tiktokapis.com/v2/oauth/revoke/', {
      method: 'POST', body: new URLSearchParams({ client_key: credentials.id, client_secret: credentials.secret, token: token.access_token }),
    });
  }
}

export function videoOptions(value: unknown): VideoOptions {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    privacy: typeof input.privacy === 'string' ? input.privacy.slice(0, 32) : '',
    duration: typeof input.duration === 'number' && Number.isFinite(input.duration) ? input.duration : 0,
    comments: input.comments === true, duet: input.duet === true, stitch: input.stitch === true,
    own_brand: input.own_brand === true, paid_partnership: input.paid_partnership === true,
    synthetic: input.synthetic === true, consent: input.consent === true,
    made_for_kids: typeof input.made_for_kids === 'boolean' ? input.made_for_kids : undefined,
  };
}
export function validateTikTok(options: VideoOptions, creator: Creator) {
  if (!options.consent) throw new PlannerError(400, 'Review the video and confirm consent to publish to TikTok.');
  if (options.duration <= 0 || options.duration > creator.max_video_post_duration_sec) {
    throw new PlannerError(400, 'This TikTok account accepts videos up to ' + creator.max_video_post_duration_sec + ' seconds.');
  }
  if (!creator.privacy_level_options.includes(options.privacy)) throw new PlannerError(400, 'Choose a visibility setting allowed by this TikTok account.');
  if (options.paid_partnership && !['PUBLIC_TO_EVERYONE','MUTUAL_FOLLOW_FRIENDS'].includes(options.privacy)) {
    throw new PlannerError(400, 'Choose public or friends visibility for paid partnerships.');
  }
  if ((options.comments && creator.comment_disabled) || (options.duet && creator.duet_disabled) || (options.stitch && creator.stitch_disabled)) {
    throw new PlannerError(400, 'The TikTok account no longer allows one of the selected interactions.');
  }
}
export function validateYouTube(options: VideoOptions, title: string, caption: string) {
  if (!youtubePrivacy.includes(options.privacy) || typeof options.made_for_kids !== 'boolean') throw new PlannerError(400, 'Choose YouTube visibility and whether the video is made for kids.');
  if (title.length > 100 || /[<>]/.test(title + caption) || new TextEncoder().encode(caption).length > 5000) {
    throw new PlannerError(400, 'YouTube titles allow up to 100 characters and descriptions up to 5,000 bytes. Remove angle brackets.');
  }
}

async function videoUrl(path: string) {
  const { data, error } = await db.storage.from('planner-videos').createSignedUrl(path, 90);
  if (error || !data?.signedUrl) throw new PlannerError(422, 'The scheduled video is unavailable.');
  return data.signedUrl;
}

export async function serveMedia(request: Request, url: URL) {
  const relative = url.pathname.split('/media/')[1] ?? '';
  const verificationName = read('TIK_TOK_VERIFICATION_FILENAME');
  if (verificationName && /^[a-zA-Z0-9._-]{1,200}$/.test(verificationName) && relative === verificationName && read('TIK_TOK_VERIFICATION_CONTENT')) {
    return new Response(request.method === 'HEAD' ? null : read('TIK_TOK_VERIFICATION_CONTENT'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' } });
  }
  const match = relative.match(/^([A-Za-z0-9_-]{20,1800})\/video\.(?:mp4|mov)$/);
  if (!match || !encryptionReady) return new Response(null, { status: 404 });
  let path: string;
  try {
    const bytes = match[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(await decrypt(bytes));
    if (payload.use !== 'tiktok-video' || typeof payload.path !== 'string' || !(payload.exp > Date.now())) return new Response(null, { status: 404 });
    path = payload.path;
  } catch { return new Response(null, { status: 404 }); }
  const range = request.headers.get('Range');
  if (range && !/^bytes=(?:\d{1,12}-\d{0,12}|-\d{1,12})$/.test(range)) return new Response(null, { status: 416 });
  const video = await external(await videoUrl(path), { method: request.method, headers: range ? { Range: range } : undefined }, 42000);
  if (!video?.ok) return new Response(null, { status: video?.status === 416 ? 416 : 404 });
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  for (const name of ['Content-Length','Content-Range','Accept-Ranges','Content-Type']) {
    const value = video.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!videoMimes.includes(headers.get('content-type') ?? '')) return new Response(null, { status: 404 });
  return new Response(video.body, { status: video.status, headers });
}

async function startTikTok(task: VideoTask, token: string) {
  requireVideo('tiktok', true);
  const options = task.platform_options;
  validateTikTok(options, await creatorInfo(token));
  const cipher = (await encrypt(JSON.stringify({ use: 'tiktok-video', path: task.video_path, exp: Date.now() + 70 * 60_000 })))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const video_url = mediaPrefix + cipher + '/video.' + (task.video_path.endsWith('.mov') ? 'mov' : 'mp4');
  const result = await tiktokApi<{ publish_id: string }>('video/init/', token, {
    post_info: { title: task.caption, privacy_level: options.privacy, disable_duet: !options.duet,
      disable_comment: !options.comments, disable_stitch: !options.stitch,
      brand_content_toggle: options.paid_partnership, brand_organic_toggle: options.own_brand, is_aigc: options.synthetic },
    source_info: { source: 'PULL_FROM_URL', video_url },
  }, true);
  if (!result.publish_id || !/^[A-Za-z0-9_./:-]{1,100}$/.test(result.publish_id)) throw new PlannerError(504, 'TikTok did not return a tracking ID. Check the destination before scheduling another copy.');
  return result.publish_id;
}

async function startYouTube(task: VideoTask, token: string) {
  const options = task.platform_options;
  validateYouTube(options, task.title, task.caption);
  const media = await external(await videoUrl(task.video_path), {}, 42000);
  const type = media?.headers.get('content-type') ?? '';
  const size = Number(media?.headers.get('content-length'));
  if (!media?.ok || !media.body || !videoMimes.includes(type) || !Number.isInteger(size) || size < 1 || size > 41943040) {
    await media?.body?.cancel();
    throw new PlannerError(422, 'The scheduled video could not be loaded.');
  }
  const session = await external('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=false', {
    method: 'POST', headers: { ...googleHeaders(token), 'Content-Type': 'application/json',
      'X-Upload-Content-Length': String(size), 'X-Upload-Content-Type': type },
    body: JSON.stringify({
      snippet: { title: task.title, description: task.caption, categoryId: '22' },
      status: { privacyStatus: options.privacy, selfDeclaredMadeForKids: options.made_for_kids, containsSyntheticMedia: options.synthetic },
    }),
  });
  const location = session?.headers.get('location');
  if (!session?.ok || !location || !/^https:\/\/(?:www|youtube)\.googleapis\.com\/upload\/youtube\/v3\/videos(?:\?|$)/.test(location)) {
    await media.body.cancel();
    throw new PlannerError(422, 'YouTube could not start this upload. Check your channel and upload permissions.');
  }
  const result = await external(location, { method: 'PUT',
    headers: { ...googleHeaders(token), 'Content-Type': type, 'Content-Length': String(size), 'Content-Range': 'bytes 0-' + (size - 1) + '/' + size },
    body: media.body,
  }, 36000);
  const body = await result?.json().catch(() => null);
  if (result?.ok && /^[A-Za-z0-9_-]{11}$/.test(body?.id ?? '')) return body.id as string;
  if (result && result.status >= 400 && result.status < 500) throw new PlannerError(422, 'YouTube rejected the video upload. Check the channel and video format.');
  throw new PlannerError(504, 'YouTube did not confirm the upload. Check YouTube Studio before scheduling another copy.');
}

type Progress = { status: 'processing' | 'published' | 'failed' | 'unconfirmed'; provider_job_id?: string; remote_post_id?: string; failure?: string };
export async function publishVideo(task: VideoTask): Promise<Progress> {
  const provider = task.platform;
  const poll = task.provider_job_id;
  const channelId = { id: task.account_id, platform: provider, remote_id: task.remote_id, encrypted_token: task.encrypted_token };
  try {
    const access = await videoAccess(channelId);
    if (!poll) return { status: 'processing', provider_job_id: await (provider === 'tiktok' ? startTikTok(task, access) : startYouTube(task, access)) };
    if (provider === 'tiktok') {
      const result = await tiktokApi<{ status: string }>('status/fetch/', access, { publish_id: poll });
      if (result.status === 'PUBLISH_COMPLETE') return { status: 'published' };
      if (result.status === 'FAILED') return { status: 'failed', failure: 'TikTok could not process the video. Check the account and media format.' };
    } else {
      const response = await external('https://www.googleapis.com/youtube/v3/videos?' + new URLSearchParams({ part: 'status', id: poll }), { headers: googleHeaders(access) });
      const item = (await response?.json().catch(() => null))?.items?.[0]?.status;
      if (response?.ok && item?.uploadStatus === 'processed') {
        if (item.privacyStatus !== task.platform_options.privacy) return {
          status: 'unconfirmed', remote_post_id: poll, failure: 'YouTube processed the upload with different visibility. Review the existing video in YouTube Studio.',
        };
        return { status: 'published', remote_post_id: poll };
      }
      if (response?.ok && ['failed','rejected','deleted'].includes(item?.uploadStatus)) return {
        status: 'unconfirmed', remote_post_id: poll, failure: 'YouTube could not complete processing. Review the existing upload in YouTube Studio.',
      };
    }
  } catch (error) {
    if (!poll) {
      if (error instanceof PlannerError && error.status !== 504) return { status: 'failed', failure: error.message };
      return { status: 'unconfirmed', failure: error instanceof PlannerError ? error.message : 'Check the destination before scheduling another copy.' };
    }
  }
  if (Date.now() - Date.parse(task.provider_started_at ?? '') > 12 * 60 * 60_000) return {
    status: 'unconfirmed', remote_post_id: provider === 'youtube' ? poll ?? undefined : undefined,
    failure: 'Processing could not be confirmed. Check the destination before scheduling another copy.',
  };
  return { status: 'processing' };
}
