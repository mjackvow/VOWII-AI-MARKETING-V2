alter table private.social_oauth_states
  add column provider text not null default 'meta' check (provider in ('meta','tiktok','youtube'));

alter table private.social_accounts
  drop constraint social_accounts_platform_check,
  drop constraint social_accounts_remote_id_check,
  add constraint social_accounts_platform_check check (platform in ('facebook','instagram','tiktok','youtube')),
  add constraint social_accounts_remote_id_check check (
    (platform in ('facebook','instagram') and remote_id ~ '^[0-9]{1,32}$')
    or (platform in ('tiktok','youtube') and remote_id ~ '^[A-Za-z0-9_-]{1,160}$')
  ),
  add column refresh_lease uuid,
  add column refresh_started_at timestamptz;

alter table private.social_posts
  drop constraint social_posts_status_check,
  add constraint social_posts_status_check check (status in ('draft','scheduled','publishing','processing','published','failed','unconfirmed')),
  add column video_path text,
  add column platform_options jsonb not null default '{}',
  add column provider_job_id text,
  add column next_check_at timestamptz,
  add column provider_started_at timestamptz,
  add column claim_token uuid;

create index social_posts_processing_time on private.social_posts(next_check_at) where status = 'processing';
create index social_posts_inflight_account on private.social_posts(account_id) where status = 'publishing';

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('planner-videos','planner-videos',false,41943040,array['video/mp4','video/quicktime']);

create policy planner_video_read on storage.objects for select to authenticated
using (bucket_id = 'planner-videos' and private.storage_access(name));

create policy planner_video_upload on storage.objects for insert to authenticated
with check (bucket_id = 'planner-videos' and private.storage_access(name)
  and split_part(name,'/',2) = (select auth.uid())::text);

create or replace function public.vowii_social(p_action text, p_actor uuid, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  w uuid;
  owner_access boolean;
  account private.social_accounts;
  item jsonb;
  post_id uuid;
  publish_at timestamptz;
  post_asset text;
  video text;
  options jsonb;
  connection_provider text := coalesce(p_data->>'provider', 'meta');
  result jsonb;
begin
  if p_action = 'worker_auth' then
    return to_jsonb(exists (select 1 from private.social_settings where worker_key = p_data->>'key'));
  elsif p_action = 'refresh_take' then
    update private.social_accounts set refresh_lease = (p_data->>'lease')::uuid, refresh_started_at = now()
    where id = (p_data->>'account')::uuid and platform in ('tiktok','youtube')
      and encrypted_token = p_data->>'current'
      and (refresh_lease is null or refresh_started_at < now() - interval '90 seconds');
    return to_jsonb(found);
  elsif p_action = 'refresh_finish' then
    update private.social_accounts
    set encrypted_token = coalesce(p_data->>'replacement', encrypted_token), refresh_lease = null, refresh_started_at = null
    where id = (p_data->>'account')::uuid and refresh_lease = (p_data->>'lease')::uuid;
    return to_jsonb(found);
  elsif p_action = 'claim' then
    update private.social_posts set status = case when provider_job_id is null then 'unconfirmed' else 'processing' end,
      updated_at = now(), claim_token = null, next_check_at = now(),
      failure = case when provider_job_id is null then 'Publishing was interrupted. Check the destination account before scheduling another copy.' end
      where status = 'publishing' and updated_at < now() - interval '5 minutes';
    with eligible as (
      select distinct on (p.account_id) p.id, p.account_id, coalesce(p.next_check_at,p.scheduled_at) as due_at
      from private.social_posts p join private.social_accounts a on a.id = p.account_id
      where ((p.status = 'scheduled' and p.scheduled_at <= now()) or (p.status = 'processing' and p.next_check_at <= now()))
        and a.platform in (select jsonb_array_elements_text(coalesce(p_data->'platforms','["facebook","instagram"]'::jsonb)))
        and not exists (select 1 from private.social_posts active where active.account_id = p.account_id and active.status = 'publishing')
      order by p.account_id, coalesce(p.next_check_at,p.scheduled_at), p.id
    ), due as (
      select p.id from eligible e join private.social_posts p on p.id = e.id join private.social_accounts a on a.id = e.account_id
      where p.status in ('scheduled','processing')
      order by e.due_at limit 4 for update of p, a skip locked
    ), claimed as (
      update private.social_posts p set status = 'publishing', updated_at = now(),
        claim_token = case when p_data ? 'platforms' then gen_random_uuid() end
      from due where p.id = due.id returning p.*
    )
    select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object(
      'platform', a.platform, 'remote_id', a.remote_id, 'encrypted_token', a.encrypted_token
    )), '[]') into result
    from claimed c join private.social_accounts a on a.id = c.account_id;
    return result;
  elsif p_action = 'settle' then
    update private.social_posts set status = p_data->>'status', failure = p_data->>'failure',
      remote_post_id = coalesce(p_data->>'remote_post_id',remote_post_id),
      provider_job_id = coalesce(p_data->>'provider_job_id',provider_job_id),
      provider_started_at = case when p_data ? 'provider_job_id' then coalesce(provider_started_at,now()) else provider_started_at end,
      next_check_at = case when p_data->>'status' = 'processing' then now() + interval '1 minute' end,
      claim_token = null, updated_at = now()
    where id = (p_data->>'id')::uuid and status = 'publishing'
      and claim_token is not distinct from (p_data->>'claim_token')::uuid
      and p_data->>'status' in ('processing','published','failed','unconfirmed')
      and (p_data->>'status' <> 'processing' or coalesce(p_data->>'provider_job_id',provider_job_id) is not null);
    return to_jsonb(found);
  elsif p_action = 'oauth_consume' then
    delete from private.social_oauth_states where id = (p_data->>'state')::uuid and provider = connection_provider
      and actor_id = p_actor and expires_at > now() returning workspace_id into w;
    if w is null then raise exception 'This connection request expired. Start the connection again.'; end if;
  else
    w := (p_data->>'workspace')::uuid;
  end if;

  if p_actor is null or not private.has_workspace(w, p_actor) then
    raise exception 'You do not have access to this workspace.';
  end if;
  select o.owner_id = p_actor into owner_access
    from private.workspaces s join private.organizations o on o.id = s.org_id where s.id = w;

  if p_action = 'credentials' then
    select * into account from private.social_accounts
    where workspace_id = w and id = (p_data->>'account')::uuid and encrypted_token is not null;
    if not found then raise exception 'Choose a connected account.'; end if;
    return jsonb_build_object('id',account.id,'platform',account.platform,'remote_id',account.remote_id,'encrypted_token',account.encrypted_token);
  end if;

  if p_action = 'list' then
    return jsonb_build_object(
      'accounts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', a.id, 'platform', a.platform, 'label', a.label,
        'connected', a.encrypted_token is not null) order by a.platform, a.label)
        from private.social_accounts a where a.workspace_id = w), '[]'),
      'posts', coalesce((select jsonb_agg((to_jsonb(p) - array['claim_token','provider_job_id','provider_started_at','next_check_at']) order by p.scheduled_at nulls last, p.updated_at desc)
        from (select * from private.social_posts
          where workspace_id = w and (scheduled_at between (p_data->>'from')::timestamptz and (p_data->>'until')::timestamptz
            or status = 'draft') order by scheduled_at nulls last, updated_at desc limit 250) p), '[]'),
      'upcoming', coalesce((select jsonb_agg((to_jsonb(p) - array['claim_token','provider_job_id','provider_started_at','next_check_at']) order by p.scheduled_at)
        from (select * from private.social_posts where workspace_id = w and status = 'scheduled'
          order by scheduled_at limit 3) p), '[]'),
      'scheduled_count', (select count(*) from private.social_posts where workspace_id = w and status = 'scheduled'),
      'worker_ready', exists (select 1 from private.social_settings where worker_url is not null)
    );
  end if;

  if p_action in ('oauth_begin','oauth_consume','accounts_save','disconnect') and not owner_access then
    raise exception 'Only a workspace owner can manage social connections.';
  end if;
  if p_action = 'oauth_begin' then
    delete from private.social_oauth_states where expires_at <= now() or (actor_id = p_actor and workspace_id = w and provider = connection_provider);
    insert into private.social_oauth_states(workspace_id, actor_id, provider) values (w, p_actor, connection_provider) returning to_jsonb(id) into result;
    return result;
  elsif p_action = 'oauth_consume' then
    return to_jsonb(w);
  elsif p_action = 'accounts_save' then
    for item in select value from jsonb_array_elements(p_data->'accounts') loop
      insert into private.social_accounts(workspace_id, platform, remote_id, label, encrypted_token)
        values (w, item->>'platform', item->>'remote_id', item->>'label', item->>'encrypted_token')
        on conflict (workspace_id, platform, remote_id) do update
        set label = excluded.label, encrypted_token = excluded.encrypted_token, refresh_lease = null, refresh_started_at = null;
    end loop;
  elsif p_action = 'disconnect' then
    select * into account from private.social_accounts
    where workspace_id = w and id = (p_data->>'account')::uuid for update;
    if not found then raise exception 'Choose a workspace account.'; end if;
    if exists (select 1 from private.social_posts where workspace_id = w and account_id = account.id and status = 'publishing')
      then raise exception 'A post is publishing. Try disconnecting again when it finishes.'; end if;
    update private.social_accounts set encrypted_token = null, refresh_lease = null, refresh_started_at = null where id = account.id;
    update private.social_posts set status = 'failed', failure = 'Account disconnected before publishing.', updated_at = now()
      where workspace_id = w and account_id = account.id and status = 'scheduled';
    update private.social_posts set status = 'unconfirmed', failure = 'The account was disconnected after submission. Check the destination for the final status.',
      updated_at = now(), next_check_at = null,
      remote_post_id = case when account.platform = 'youtube' then coalesce(remote_post_id,provider_job_id) else remote_post_id end
      where workspace_id = w and account_id = account.id and status = 'processing';
    if p_data->>'revoke' = 'true' and account.platform in ('tiktok','youtube') and not exists (
      select 1 from private.social_accounts other where other.platform = account.platform and other.remote_id = account.remote_id
        and other.encrypted_token is not null
    ) then return jsonb_build_object('platform',account.platform,'encrypted_token',account.encrypted_token); end if;
  elsif p_action = 'save' then
    post_id := (p_data->>'id')::uuid;
    publish_at := (p_data->>'scheduled_at')::timestamptz;
    post_asset := p_data->>'asset_path';
    video := p_data->>'video_path';
    options := coalesce(p_data->'options','{}');
    if video is not null and (
      split_part(video,'/',1) <> w::text or not exists (
        select 1 from storage.objects where bucket_id = 'planner-videos' and name = video
        and lower(metadata->>'mimetype') in ('video/mp4','video/quicktime') and (metadata->>'size')::bigint between 1 and 41943040
      )
    ) then raise exception 'Choose a workspace MP4 or MOV up to 40 MB.'; end if;
    if post_asset is not null and (
      split_part(post_asset, '/', 1) <> w::text or not exists (
        select 1 from storage.objects where bucket_id = 'hub-assets' and name = post_asset
          and lower(metadata->>'mimetype') in ('image/jpeg','image/png','image/webp')
      )
    ) then raise exception 'Choose an image from this workspace.'; end if;
    if p_data->>'account' is not null then
      select * into account from private.social_accounts
        where workspace_id = w and id = (p_data->>'account')::uuid and encrypted_token is not null for update;
      if not found then raise exception 'Choose a connected account.'; end if;
    end if;
    if publish_at is not null then
      if not exists (select 1 from private.social_settings where worker_url is not null) then
        raise exception 'Automatic publishing is awaiting scheduler configuration.';
      end if;
      if account.id is null or publish_at <= now() or publish_at > now() + interval '1 year' then
        raise exception 'Choose a connected account and a future time within one year.';
      end if;
      if account.platform = 'instagram' and (post_asset is null or not exists (
        select 1 from storage.objects where bucket_id = 'hub-assets' and name = post_asset and lower(metadata->>'mimetype') = 'image/jpeg'
      )) then raise exception 'Instagram requires a JPEG image.'; end if;
      if account.platform in ('tiktok','youtube') then
        if video is null or post_asset is not null then raise exception 'Attach one MP4 or MOV to schedule this video.'; end if;
        if jsonb_typeof(options) <> 'object' or not (options ? 'privacy') then raise exception 'Choose the video audience.'; end if;
      elsif video is not null then
        raise exception 'Choose a TikTok or YouTube account for this video.';
      elsif post_asset is null and length(p_data->>'caption') = 0 then raise exception 'Add a caption or an image.'; end if;
    end if;
    if p_data->>'updated_at' is not null then
      update private.social_posts set account_id = account.id, title = p_data->>'title', caption = p_data->>'caption',
        asset_path = post_asset, video_path = video, platform_options = options, scheduled_at = publish_at, status = case when publish_at is null then 'draft' else 'scheduled' end,
        failure = null, remote_post_id = null, provider_job_id = null, provider_started_at = null, next_check_at = null, updated_at = clock_timestamp()
      where id = post_id and workspace_id = w and status in ('draft','scheduled','failed')
        and updated_at = (p_data->>'updated_at')::timestamptz;
      if not found then raise exception 'This post changed. Refresh the planner before editing.'; end if;
    else
      insert into private.social_posts(id, workspace_id, account_id, title, caption, asset_path, video_path, platform_options, scheduled_at, status)
        values (post_id, w, account.id, p_data->>'title', p_data->>'caption', post_asset, video, options, publish_at,
          case when publish_at is null then 'draft' else 'scheduled' end)
        on conflict (id) do nothing;
    end if;
  elsif p_action = 'delete' then
    delete from private.social_posts where workspace_id = w and id = (p_data->>'id')::uuid
      and status in ('draft','failed') and updated_at = (p_data->>'updated_at')::timestamptz;
    if not found then raise exception 'This post changed. Refresh the planner before deleting.'; end if;
  elsif p_action = 'unschedule' then
    update private.social_posts set status = 'draft', scheduled_at = null, updated_at = clock_timestamp()
      where workspace_id = w and id = (p_data->>'id')::uuid and status = 'scheduled'
        and updated_at = (p_data->>'updated_at')::timestamptz;
    if not found then raise exception 'This post is no longer scheduled. Refresh the planner.'; end if;
  else
    raise exception 'Unknown planner operation.';
  end if;
  return '{"ok":true}';
end;
$$;
revoke all on function public.vowii_social(text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.vowii_social(text,uuid,jsonb) to service_role;


create or replace function private.dispatch_social_posts() returns void language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from private.social_posts where
    (status = 'scheduled' and scheduled_at <= now()) or (status = 'processing' and next_check_at <= now()) or (status = 'publishing' and updated_at < now() - interval '5 minutes'))
  then return; end if;
  perform net.http_post(url := worker_url, headers := jsonb_build_object(
    'Content-Type', 'application/json', 'x-planner-worker', worker_key
  ), body := '{"op":"publish_due"}'::jsonb, timeout_milliseconds := 55000)
  from private.social_settings where worker_url is not null;
end;
$$;
revoke all on function private.dispatch_social_posts() from public, anon, authenticated;
