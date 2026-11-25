import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Link2, Plus } from 'lucide-react';
import { api, supabase } from '@/lib/supabase';
import { WorkspaceImage } from './OutputPreview';
import { readVideoOptions, VideoPostFields, VideoPreview, type VideoOptions, type VideoPlatform } from './VideoPostFields';
import type { Snapshot } from './types';
import { ErrorNotice, Field, input, messageOf, panel, primary, secondary } from './ui';

type Account = { id: string; label: string; platform: 'instagram' | 'facebook' | VideoPlatform; connected: boolean };
type Status = 'draft' | 'scheduled' | 'publishing' | 'processing' | 'published' | 'failed' | 'unconfirmed';
type Post = {
  id: string; account_id: string | null; title: string; caption: string; asset_path: string | null;
  scheduled_at: string | null; status: Status; failure: string | null; updated_at: string;
  video_path?: string | null; platform_options?: VideoOptions; remote_post_id?: string | null;
};
type PlannerData = {
  accounts: Account[]; posts: Post[]; upcoming: Post[]; scheduled_count: number;
  worker_ready: boolean; meta_ready: boolean; tiktok_ready?: boolean; youtube_ready?: boolean; tiktok_media_ready?: boolean;
};

const statusLabels: Record<Status, string> = {
  draft: 'Draft', scheduled: 'Scheduled', publishing: 'Publishing', processing: 'Processing at destination',
  published: 'Published', failed: 'Failed', unconfirmed: 'Unconfirmed',
};
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric' });
const dateAndTime = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const platform = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube' };
const connections = [
  { id: 'meta', label: 'Meta', flag: 'meta_ready' },
  { id: 'tiktok', label: 'TikTok', flag: 'tiktok_ready' },
  { id: 'youtube', label: 'YouTube', flag: 'youtube_ready' },
] as const;

function addDays(day: Date, count: number) {
  const next = new Date(day);
  next.setDate(next.getDate() + count);
  return next;
}
function weekStart() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return addDays(now, -((now.getDay() + 6) % 7));
}
function localField(value: Date) {
  const pad = (number: number) => String(number).padStart(2, '0');
  return value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate())
    + 'T' + pad(value.getHours()) + ':' + pad(value.getMinutes());
}

function request<T>(workspace: string, op: string, fields: Record<string, unknown> = {}) {
  return api<T>('social-planner', { ...fields, workspace, op });
}

export function usePlanner(workspace: string, start?: Date) {
  const [state, setState] = useState<{ data?: PlannerData; error?: string }>({});
  const [revision, setRevision] = useState(0);
  const from = start?.toISOString() ?? new Date(0).toISOString();
  const until = start ? new Date(addDays(start, 7).getTime() - 1).toISOString() : from;
  useEffect(() => {
    let current = true;
    request<PlannerData>(workspace, 'list', { from, until }).then(data => {
      if (current) setState({ data });
    }).catch(error => {
      if (current) setState(previous => ({ ...previous, error: messageOf(error) }));
    });
    return () => { current = false; };
  }, [workspace, from, until, revision]);
  const processing = !!start && !!state.data?.posts.some(post => ['scheduled','publishing','processing'].includes(post.status));
  useEffect(() => {
    if (!processing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setRevision(value => value + 1);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [processing]);
  return { ...state, reload: () => setRevision(value => value + 1) };
}

export function accountLabel(accounts: Account[], id: string | null) {
  const account = accounts.find(item => item.id === id);
  return account ? platform[account.platform] + ' · ' + account.label : 'No account selected';
}

export function PlannerAgenda({ data, error, open, create }: {
  data?: PlannerData; error?: string; open: () => void; create: () => void;
}) {
  const connected = data?.accounts.filter(account => account.connected).length;
  return <section className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-bold">Weekly Planner</h2>
      <button className="min-h-10 text-sm font-semibold text-blue-200 hover:text-white" onClick={open}>Open planner ↗</button>
    </div>
    <ErrorNotice message={error ?? ''} />
    {!data && !error && <p role="status" className="py-4 text-sm text-slate-400">Loading upcoming posts…</p>}
    {data && (data.upcoming.length ? <ul className="divide-y divide-[var(--hub-border)]">
      {data.upcoming.map(post => <li key={post.id} className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0"><p className="break-words font-semibold">{post.title}</p><p className="text-xs text-slate-400">{accountLabel(data.accounts, post.account_id)}</p></div>
        <time className="max-w-28 text-right text-xs font-semibold text-blue-100" dateTime={post.scheduled_at!}>{dateAndTime.format(new Date(post.scheduled_at!))}</time>
      </li>)}
    </ul> : <p className="py-5 text-sm text-slate-400">Your next scheduled posts will appear here.</p>)}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hub-border)] pt-4">
      {connected !== undefined && <span className="text-sm text-slate-300">{connected} connected {connected === 1 ? 'account' : 'accounts'}</span>}
      <button className={primary} onClick={create}><Plus size={15} /> Create & schedule</button>
    </div>
  </section>;
}

function Composer({ workspace, actor, data, accounts, readiness, post, initialDate, initialCaption, onSaved, close }: {
  workspace: string; actor: string; data: Snapshot; accounts: Account[]; readiness?: PlannerData; post?: Post;
  initialDate?: Date; initialCaption?: string; onSaved: (scheduled: boolean, when: Date | null) => void; close: () => void;
}) {
  const connected = accounts.filter(account => account.connected);
  const [accountId, setAccountId] = useState(connected.some(account => account.id === post?.account_id) ? post!.account_id! : '');
  const [asset, setAsset] = useState(post?.asset_path ?? '');
  const [videoFile, setVideoFile] = useState<File>();
  const [videoUpload, setVideoUpload] = useState<{ file: File; path: string }>();
  const [duration, setDuration] = useState(0);
  const [id] = useState(() => post?.id ?? crypto.randomUUID());
  const [uploaded, setUploaded] = useState<{ file: File; path: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const assets = [
    ...data.assets.filter(item => /\.(jpe?g|png|webp)$/i.test(item.path)),
    ...data.jobs.flatMap(job => job.result?.asset ? [{ path: job.result.asset, label: 'Generated ' + job.tool + ' image' }] : []),
  ];
  const selectedPlatform = connected.find(account => account.id === accountId)?.platform;
  const isInstagram = selectedPlatform === 'instagram';
  const videoPlatform = selectedPlatform === 'tiktok' || selectedPlatform === 'youtube' ? selectedPlatform : undefined;
  const showVideo = !!videoPlatform || (!accountId && !!post?.video_path);
  const date = post?.scheduled_at ? new Date(post.scheduled_at) : initialDate;
  const canSchedule = readiness?.worker_ready && !!accountId && (
    videoPlatform === 'tiktok' ? readiness.tiktok_ready && readiness.tiktok_media_ready :
      videoPlatform === 'youtube' ? readiness.youtube_ready : readiness.meta_ready
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);
    const schedule = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'schedule';
    try {
      let when: Date | null = null;
      if (schedule) {
        const raw = String(fields.get('when') ?? '');
        when = new Date(raw);
        if (!accountId || !Number.isFinite(when.getTime()) || when.getTime() <= Date.now() || raw !== localField(when)) {
          throw new Error('Choose a connected account and a valid future date and time.');
        }
      }
      const options = readVideoOptions(fields, duration);
      if (schedule && videoPlatform) {
        if (!videoFile && !post?.video_path) throw new Error('Attach one MP4 or MOV before scheduling.');
        if (!options.privacy) throw new Error('Choose the video visibility.');
        if (videoPlatform === 'tiktok') {
          if (!options.consent) throw new Error('Confirm your consent to publish this TikTok video.');
          if (!options.duration) throw new Error('Wait for the preview to load before scheduling.');
          if (fields.has('disclose_commercial') && !options.own_brand && !options.paid_partnership) {
            throw new Error('Choose which brand this TikTok video promotes.');
          }
        } else if (options.made_for_kids === undefined) throw new Error('Choose whether the YouTube video is made for kids.');
      }
      let videoPath = showVideo ? post?.video_path : null;
      if (showVideo && videoFile) {
        const ext = videoFile.name.split('.').at(-1)?.toLowerCase();
        if (!ext || !['mp4','mov'].includes(ext) || !videoFile.size || videoFile.size > 41_943_040) {
          throw new Error('Choose an MP4 or MOV up to 40 MB.');
        }
        if (videoUpload?.file === videoFile) videoPath = videoUpload.path;
        else {
          videoPath = workspace + '/' + actor + '/' + crypto.randomUUID() + '.' + ext;
          const { error } = await supabase!.storage.from('planner-videos').upload(videoPath, videoFile, {
            contentType: ext === 'mov' ? 'video/quicktime' : 'video/mp4', upsert: false,
          });
          if (error) throw error;
          setVideoUpload({ file: videoFile, path: videoPath });
        }
      }
      let path = showVideo ? '' : asset;
      const file = fields.get('image');
      if (file instanceof File && file.size) {
        if (file.type !== 'image/jpeg' || file.size > 5_242_880) throw new Error('Choose a JPEG up to 5 MB.');
        if (uploaded?.file.name === file.name && uploaded.file.size === file.size && uploaded.file.lastModified === file.lastModified) {
          path = uploaded.path;
        } else {
          path = workspace + '/' + actor + '/' + crypto.randomUUID() + '.jpg';
          const { error } = await supabase!.storage.from('hub-assets').upload(path, file, { contentType: file.type, upsert: false });
          if (error) throw error;
        }
        setUploaded({ file, path });
        await api('workspace', { op: 'asset', workspace, path, label: file.name.slice(0, 160) });
      }
      await request(workspace, 'save', { id, account: accountId || null, asset_path: path || null,
        title: fields.get('title'), caption: fields.get('caption'), scheduled_at: when?.toISOString() ?? null,
        updated_at: post?.updated_at, video_path: videoPath ?? null, options: showVideo ? options : undefined,
      });
      onSaved(schedule, when);
    } catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); }
  }

  return <section className={panel} id="planner-composer">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-bold">{post ? 'Edit post' : 'Create post'}</h2>
      <button type="button" onClick={close} className={secondary} disabled={busy}>Close composer</button>
    </div>
    <ErrorNotice message={error} />
    <form className="grid gap-4" onSubmit={save}>
      <Field label="Post title"><input className={input} name="title" maxLength={videoPlatform === 'youtube' ? 100 : 140} defaultValue={post?.title} required /></Field>
      <Field label={videoPlatform === 'youtube' ? 'Description' : 'Caption'}><textarea className={input} name="caption" rows={5} maxLength={2200} defaultValue={post?.caption ?? initialCaption} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Publish to"><select className={input} value={accountId} onChange={event => setAccountId(event.target.value)}>
          <option value="">Choose an account</option>{connected.map(account => <option value={account.id} key={account.id}>{accountLabel(accounts, account.id)}</option>)}
        </select></Field>
        <Field label={'Publish date and time (' + Intl.DateTimeFormat().resolvedOptions().timeZone + ')'}>
          <input className={input} type="datetime-local" name="when" defaultValue={date ? localField(date) : undefined} />
        </Field>
        {showVideo ? <Field label="Upload an MP4 or MOV (up to 40 MB)"><input className={input} type="file"
          accept=".mp4,.mov,video/mp4,video/quicktime" onChange={event => { setVideoFile(event.target.files?.[0]); setDuration(0); }} /></Field> : <>
        <Field label="Image from Asset Library"><select className={input} value={asset} onChange={event => setAsset(event.target.value)}>
          <option value="">No image selected</option>
          {asset && !assets.some(item => item.path === asset) && <option value={asset}>Current attachment</option>}
          {assets.filter(item => !isInstagram || /\.(jpe?g)$/i.test(item.path) || item.path === asset).map(item => <option key={item.path} value={item.path}>{item.label}</option>)}
        </select></Field>
        <Field label="Or upload a JPEG (up to 5 MB)"><input className={input} type="file" name="image" accept="image/jpeg" /></Field>
        </>}
      </div>
      {isInstagram && <p className="text-sm text-slate-400">Instagram feed posts require one JPEG image.</p>}
      {showVideo && <VideoPreview key={videoFile ? videoFile.name + videoFile.size + videoFile.lastModified : post?.video_path ?? 'empty'}
        file={videoFile} path={post?.video_path} onDuration={setDuration} />}
      {videoPlatform && <VideoPostFields key={accountId} platform={videoPlatform} workspace={workspace} account={accountId}
        options={post?.account_id === accountId ? post.platform_options : undefined} />}
      {!showVideo && asset && <WorkspaceImage path={asset} alt="Selected post image" className="max-h-48 rounded-lg object-contain" />}
      <div className="flex flex-wrap items-center gap-2">
        <button className={secondary} type="submit" value="draft" disabled={busy}>Save draft</button>
        <button className={primary} type="submit" value="schedule" disabled={busy || !canSchedule}>Schedule post</button>
        {!canSchedule && <span className="text-sm text-slate-400">{!accountId ? 'Choose a connected account to schedule.'
          : videoPlatform === 'tiktok' && !readiness?.tiktok_media_ready ? 'TikTok media verification is required to schedule.'
          : 'Publishing setup is pending for this account.'}</span>}
      </div>
    </form>
  </section>;
}

export function WeeklyPlanner({ data, actor, create, caption, notice, refreshWorkspace }: {
  data: Snapshot; actor: string; create: boolean; caption?: string; notice: string; refreshWorkspace: () => Promise<void>;
}) {
  const workspace = data.workspace.id;
  const [start, setStart] = useState(weekStart);
  const planner = usePlanner(workspace, start);
  const [composer, setComposer] = useState<{ post?: Post; date?: Date; caption?: string } | null>(create ? { caption } : null);
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [dismissNotice, setDismissNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const accounts = planner.data?.accounts ?? [];
  const posts = planner.data?.posts ?? [];
  const selectedPost = posts.find(post => post.id === selected);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const drafts = posts.filter(post => post.status === 'draft');

  async function action(op: string, args: Record<string, unknown> = {}) {
    setBusy(true);
    setError('');
    setMessage('');
    setDismissNotice(true);
    try {
      const result = await request<{ url?: string }>(workspace, op, args);
      if (result.url) {
        const url = new URL(result.url);
        sessionStorage.setItem('vowii-social-state', url.searchParams.get('state') ?? '');
        location.assign(url);
        return;
      }
      planner.reload();
    } catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); }
  }

  function editDay(day: Date) {
    const time = new Date(day);
    time.setHours(10);
    setComposer({ date: time });
  }

  function showWeek(offset: number) {
    setSelected(undefined);
    setStart(current => offset ? addDays(current, offset * 7) : weekStart());
  }

  return <div className="space-y-5">
    <ErrorNotice message={error || planner.error || ''} />
    {(message || (!dismissNotice && notice)) && <p role="status" className="rounded-xl bg-blue-400/10 p-3 text-sm text-blue-100">{message || notice}</p>}
    <section className={panel} aria-label="Connected social accounts">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Connected accounts</h2>
        {data.owner && <div className="flex flex-wrap gap-2">{connections.map(connection => <button key={connection.id}
          className={secondary} disabled={busy || !planner.data?.[connection.flag]}
          onClick={() => action('oauth_begin', { provider: connection.id })}><Link2 size={16} aria-hidden="true" /> Connect {connection.label}</button>)}</div>}
      </div>
      {planner.data && !planner.data.meta_ready && <p className="mt-2 text-sm text-slate-400">Meta publishing is awaiting server configuration. You can save drafts now.</p>}
      {planner.data?.tiktok_ready && !planner.data.tiktok_media_ready && <p className="mt-2 text-sm text-slate-400">TikTok accounts can connect. Scheduling opens after media URL verification.</p>}
      {planner.data && !planner.data.worker_ready && <p className="mt-2 text-sm text-slate-400">Automatic publishing is awaiting scheduler configuration.</p>}
      {accounts.some(account => account.connected) ? <ul className="mt-2 divide-y divide-[var(--hub-border)]">
        {accounts.filter(account => account.connected).map(account => <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={account.id}>
          <span>{accountLabel(accounts, account.id)}</span>
          {data.owner && <button className="min-h-10 text-sm text-blue-200 hover:text-white" disabled={busy}
            onClick={() => { if (window.confirm('Disconnect this account and stop its scheduled posts?')) void action('disconnect', { account: account.id }); }}>Disconnect</button>}
        </li>)}
      </ul> : <p className="mt-2 text-sm text-slate-400">{data.owner ? 'Connect the accounts where you want to publish.' : 'Your workspace owner can connect publishing accounts.'}</p>}
    </section>
    <section className={panel} aria-label="Weekly publishing calendar">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button className={secondary} onClick={() => showWeek(-1)} aria-label="Previous week"><ChevronLeft size={16} /></button>
          <button className={secondary} onClick={() => showWeek(0)}>Today</button>
          <button className={secondary} onClick={() => showWeek(1)} aria-label="Next week"><ChevronRight size={16} /></button>
          <h2 className="ml-1 text-base font-bold">{new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(start, days[6])}</h2>
        </div>
        <button className={primary} onClick={() => setComposer({})}><Plus size={16} /> Create post</button>
      </div>
      {!planner.data && !planner.error && <p role="status" className="pb-4 text-sm text-slate-400">Loading calendar…</p>}
      <div className="grid gap-px overflow-hidden rounded-lg border border-[var(--hub-border)] bg-[var(--hub-border)] xl:grid-cols-7">
        {days.map(day => {
          const daily = posts.filter(post => post.scheduled_at && new Date(post.scheduled_at) >= day && new Date(post.scheduled_at) < addDays(day, 1));
          return <div className="min-w-0 bg-[#0b1220] p-2.5 xl:min-h-32" key={day.toISOString()}>
            <button className="mb-2 flex w-full items-center justify-between rounded-md px-1 py-2 text-left text-sm font-semibold text-blue-100 hover:bg-white/10"
              aria-label={'Create post for ' + weekday.format(day)} onClick={() => editDay(day)}>{weekday.format(day)}<Plus size={14} /></button>
            <ul className="space-y-2">{daily.map(post => <li key={post.id}><button aria-pressed={selected === post.id}
              className="w-full break-words rounded-md border border-[var(--hub-border)] bg-[var(--hub-surface)] p-2 text-left hover:border-blue-300 aria-pressed:border-blue-300" onClick={() => setSelected(post.id)}>
              <span className="block text-sm font-semibold">{post.title}</span><span className="text-xs text-slate-400">{statusLabels[post.status]}</span>
            </button></li>)}</ul>
          </div>;
        })}
      </div>
      {drafts.length > 0 && <div className="mt-4">
        <h3 className="text-sm font-semibold">Unscheduled drafts</h3>
        <div className="mt-2 flex flex-wrap gap-2">{drafts.map(post => <button key={post.id} className={secondary} onClick={() => setSelected(post.id)}>{post.title}</button>)}</div>
      </div>}
    </section>
    {selectedPost && <section className={panel}>
      <p className="text-sm text-blue-200">{statusLabels[selectedPost.status]} · {accountLabel(accounts, selectedPost.account_id)}</p>
      <h2 className="mt-1 text-lg font-bold">{selectedPost.title}</h2>
      {selectedPost.scheduled_at && <p className="mt-1 text-xs text-slate-400"><CalendarDays size={14} className="mr-1 inline" />{dateAndTime.format(new Date(selectedPost.scheduled_at))}</p>}
      {selectedPost.video_path && <div className="mt-4"><VideoPreview path={selectedPost.video_path} /></div>}
      {selectedPost.remote_post_id && accounts.some(account => account.id === selectedPost.account_id && account.platform === 'youtube') &&
        <a className="mt-3 inline-block text-sm text-blue-200 underline" href={'https://studio.youtube.com/video/' + encodeURIComponent(selectedPost.remote_post_id) + '/edit'}
          target="_blank" rel="noreferrer">Open in YouTube Studio</a>}
      {selectedPost.asset_path && <WorkspaceImage path={selectedPost.asset_path} alt="Post attachment" className="mt-4 max-h-72 rounded-lg object-contain" />}
      <p className="my-3 whitespace-pre-wrap break-words text-sm text-slate-300">{selectedPost.caption}</p>
      {selectedPost.failure && <ErrorNotice message={selectedPost.failure} />}
      <div className="mt-3 flex flex-wrap gap-2">
        {['draft', 'scheduled', 'failed'].includes(selectedPost.status) && <button className={primary} onClick={() => setComposer({ post: selectedPost })}>Edit post</button>}
        {selectedPost.status === 'scheduled' && <button className={secondary} disabled={busy}
          onClick={() => action('unschedule', { id: selectedPost.id, updated_at: selectedPost.updated_at })}>Move to drafts</button>}
        {['draft', 'failed'].includes(selectedPost.status) && <button className={secondary} disabled={busy} onClick={() => {
          if (window.confirm('Delete this post?')) void action('delete', { id: selectedPost.id, updated_at: selectedPost.updated_at });
        }}>Delete post</button>}
      </div>
    </section>}
    {composer && <Composer key={composer.post?.id ?? String(composer.date?.getTime() ?? 'new')} workspace={workspace} actor={actor} data={data}
      accounts={accounts} readiness={planner.data} post={composer.post}
      initialDate={composer.date} initialCaption={composer.caption} close={() => setComposer(null)}
      onSaved={(scheduled, when) => {
        if (when) {
          when.setHours(0, 0, 0, 0);
          setStart(addDays(when, -((when.getDay() + 6) % 7)));
        }
        setComposer(null);
        setMessage(scheduled ? 'Post scheduled for automatic publishing.' : 'Draft saved.');
        planner.reload();
        void refreshWorkspace().catch(() => {});
      }} />}
  </div>;
}
