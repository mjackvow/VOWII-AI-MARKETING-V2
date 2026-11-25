import { useEffect, useState } from 'react';
import { api, supabase } from '@/lib/supabase';
import { ErrorNotice, Field, input, messageOf } from './ui';

export type VideoPlatform = 'tiktok' | 'youtube';
export type VideoOptions = {
  privacy: string; duration: number; comments: boolean; duet: boolean; stitch: boolean;
  own_brand: boolean; paid_partnership: boolean; synthetic: boolean; consent: boolean; made_for_kids?: boolean;
};
type Creator = {
  creator_nickname: string; creator_username: string; privacy_level_options: string[]; max_video_post_duration_sec: number;
  comment_disabled: boolean; duet_disabled: boolean; stitch_disabled: boolean;
};
const tiktokAudience: Record<string, string> = {
  PUBLIC_TO_EVERYONE: 'Everyone', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', SELF_ONLY: 'Only me',
};
const partnershipAudience = ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS'];

export function readVideoOptions(fields: FormData, duration: number): VideoOptions {
  const kids = fields.get('made_for_kids');
  return {
    privacy: String(fields.get('privacy') ?? ''), duration, comments: fields.has('comments'),
    duet: fields.has('duet'), stitch: fields.has('stitch'), own_brand: fields.has('own_brand'),
    paid_partnership: fields.has('paid_partnership'), synthetic: fields.has('synthetic'),
    consent: fields.has('consent'), made_for_kids: kids === 'yes' ? true : kids === 'no' ? false : undefined,
  };
}

export function VideoPreview({ file, path, onDuration }: { file?: File; path?: string | null; onDuration?: (number: number) => void }) {
  const [preview, setPreview] = useState<{ source: File | string; url: string }>();
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    setProblem(false);
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview({ source: file, url });
      return () => URL.revokeObjectURL(url);
    }
    if (!path) return;
    let current = true;
    supabase?.storage.from('planner-videos').createSignedUrl(path, 300).then(({ data }) => {
      if (current && data?.signedUrl) setPreview({ source: path, url: data.signedUrl });
      else if (current) setProblem(true);
    }).catch(() => { if (current) setProblem(true); });
    return () => { current = false; };
  }, [file, path]);
  if (problem) return <p role="status" className="text-sm text-slate-400">This video could not be previewed. Try an H.264 MP4.</p>;
  if (!preview || preview.source !== (file ?? path)) return null;
  return <video controls preload="metadata" playsInline aria-label="Post video preview"
    className="max-h-72 max-w-full rounded-lg bg-black" src={preview.url}
    onLoadedMetadata={event => onDuration?.(event.currentTarget.duration)}
    onError={() => { setProblem(true); onDuration?.(0); }} />;
}

function TikTokFields({ workspace, account, options }: { workspace: string; account: string; options?: VideoOptions }) {
  const [creator, setCreator] = useState<Creator>();
  const [error, setError] = useState('');
  const [privacy, setPrivacy] = useState(options?.privacy ?? '');
  const [disclose, setDisclose] = useState(!!(options?.own_brand || options?.paid_partnership));
  const [paid, setPaid] = useState(!!options?.paid_partnership);
  const [own, setOwn] = useState(!!options?.own_brand);

  useEffect(() => {
    let current = true;
    api<Creator>('social-planner', { workspace, account, op: 'creator_info' }).then(value => {
      if (current) setCreator(value);
    }).catch(error => { if (current) setError(messageOf(error)); });
    return () => { current = false; };
  }, [workspace, account]);

  if (!creator) return error ? <ErrorNotice message={error} /> : <p role="status" className="text-sm text-slate-400">Loading TikTok account settings…</p>;
  const paidAllowed = !privacy || partnershipAudience.includes(privacy);
  return <fieldset className="grid gap-3 rounded-xl border border-[var(--hub-border)] p-4 text-sm text-slate-200">
    <legend className="px-1 font-semibold">TikTok · {creator.creator_nickname || '@' + creator.creator_username}</legend>
    <Field label="Visibility"><select name="privacy" className={input} value={privacy} onChange={event => setPrivacy(event.target.value)}>
      <option value="">Choose visibility</option>
      {creator.privacy_level_options.map(option => <option key={option} value={option}
        disabled={disclose && paid && !partnershipAudience.includes(option)}>{tiktokAudience[option]}</option>)}
    </select></Field>
    <div className="flex flex-wrap gap-x-4 gap-y-2">{([
      ['comments', 'Allow comments', creator.comment_disabled],
      ['duet', 'Allow Duet', creator.duet_disabled],
      ['stitch', 'Allow Stitch', creator.stitch_disabled],
    ] as const).map(([name, label, disabled]) => <label className={disabled ? 'opacity-50' : ''} key={name}>
      <input type="checkbox" name={name} defaultChecked={!disabled && options?.[name]} disabled={disabled} /> {label}
    </label>)}</div>
    <label><input type="checkbox" checked={disclose} onChange={event => setDisclose(event.target.checked)} /> Disclose commercial content</label>
    {disclose && <div className="grid gap-2 pl-4">
      <label><input type="checkbox" name="own_brand" checked={own} onChange={event => setOwn(event.target.checked)} /> Your brand</label>
      <label className={paidAllowed ? '' : 'opacity-50'}><input type="checkbox" name="paid_partnership" checked={paid && paidAllowed}
        disabled={!paidAllowed} onChange={event => setPaid(event.target.checked)} /> Branded content (paid partnership)</label>
      <p className="text-xs text-slate-400">{!paidAllowed ? 'Paid partnerships require public or friends visibility.'
        : paid ? 'TikTok labels this video “Paid partnership”.' : own ? 'TikTok labels this video “Promotional content”.' : 'Choose which brand this video promotes.'}</p>
      <input type="hidden" name="disclose_commercial" value="yes" />
    </div>}
    <label><input type="checkbox" name="synthetic" defaultChecked={options?.synthetic} /> Label as AI-generated content</label>
    <p className="text-xs text-slate-400">This account accepts videos up to {creator.max_video_post_duration_sec} seconds. TikTok may take a few minutes to process the scheduled video.</p>
    <label className="leading-relaxed"><input type="checkbox" name="consent" /> I agree to TikTok’s <a className="text-blue-200 underline" target="_blank" rel="noreferrer" href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en">Music Usage Confirmation</a>
      {disclose && paid && paidAllowed && <> and <a className="text-blue-200 underline" target="_blank" rel="noreferrer" href="https://www.tiktok.com/legal/page/global/bc-policy/en">Branded Content Policy</a></>} and authorize VOWII to submit this video at the scheduled time.
    </label>
  </fieldset>;
}

export function VideoPostFields({ platform, workspace, account, options }: {
  platform: VideoPlatform; workspace: string; account: string; options?: VideoOptions;
}) {
  if (platform === 'tiktok') return <TikTokFields workspace={workspace} account={account} options={options} />;
  return <fieldset className="grid gap-3 rounded-xl border border-[var(--hub-border)] p-4 text-sm text-slate-200">
    <legend className="px-1 font-semibold">YouTube settings</legend>
    <Field label="Visibility"><select className={input} name="privacy" defaultValue={options?.privacy ?? ''}>
      <option value="">Choose visibility</option><option value="private">Private</option>
      <option value="unlisted">Unlisted</option><option value="public">Public</option>
    </select></Field>
    <Field label="Made for kids?"><select className={input} name="made_for_kids" defaultValue={options?.made_for_kids === undefined ? '' : options.made_for_kids ? 'yes' : 'no'}>
      <option value="">Choose an audience</option><option value="yes">Yes, made for kids</option><option value="no">No, not made for kids</option>
    </select></Field>
    <label><input type="checkbox" name="synthetic" defaultChecked={options?.synthetic} /> Contains realistic altered or synthetic content</label>
    <p className="text-xs text-slate-400">VOWII starts the upload at the scheduled time. YouTube’s processing can delay when it appears on the channel.</p>
  </fieldset>;
}
