create table private.social_settings (
  singleton boolean primary key default true check (singleton),
  worker_key text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  worker_url text
);
insert into private.social_settings default values;

create table private.social_oauth_states (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  actor_id uuid not null,
  expires_at timestamptz not null default now() + interval '10 minutes'
);

create table private.social_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  platform text not null check (platform in ('facebook', 'instagram')),
  remote_id text not null check (remote_id ~ '^[0-9]{1,32}$'),
  label text not null,
  encrypted_token text,
  unique (workspace_id, platform, remote_id),
  unique (workspace_id, id)
);

create table private.social_posts (
  id uuid primary key,
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  account_id uuid,
  title text not null,
  caption text not null,
  asset_path text,
  scheduled_at timestamptz,
  status text not null check (status in ('draft', 'scheduled', 'publishing', 'published', 'failed', 'unconfirmed')),
  remote_post_id text,
  failure text,
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, account_id) references private.social_accounts(workspace_id, id),
  check (status = 'draft' or (scheduled_at is not null and account_id is not null))
);
create index social_posts_workspace_time on private.social_posts(workspace_id, scheduled_at);
create index social_posts_workspace_account on private.social_posts(workspace_id, account_id);
create index social_posts_due on private.social_posts(scheduled_at) where status = 'scheduled';
create index social_posts_publishing on private.social_posts(updated_at) where status = 'publishing';

alter table private.social_settings enable row level security;
alter table private.social_oauth_states enable row level security;
alter table private.social_accounts enable row level security;
alter table private.social_posts enable row level security;
create index social_oauth_states_workspace on private.social_oauth_states(workspace_id);

create function public.vowii_social(p_action text, p_actor uuid, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  w uuid;
  owner_access boolean;
  account private.social_accounts;
  item jsonb;
  post_id uuid;
  publish_at timestamptz;
  post_asset text;
  result jsonb;
begin
  if p_action = 'worker_auth' then
    return to_jsonb(exists (select 1 from private.social_settings where worker_key = p_data->>'key'));
  elsif p_action = 'claim' then
    update private.social_posts set status = 'unconfirmed', updated_at = now(),
      failure = 'Publishing was interrupted. Check the destination account before scheduling another copy.'
      where status = 'publishing' and updated_at < now() - interval '5 minutes';
    with due as (
      select p.id from private.social_posts p join private.social_accounts a on a.id = p.account_id
      where p.status = 'scheduled' and p.scheduled_at <= now()
      order by p.scheduled_at limit 4 for update of p, a skip locked
    ), claimed as (
      update private.social_posts p set status = 'publishing', updated_at = now()
      from due where p.id = due.id returning p.*
    )
    select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object(
      'platform', a.platform, 'remote_id', a.remote_id, 'encrypted_token', a.encrypted_token
    )), '[]') into result
    from claimed c join private.social_accounts a on a.id = c.account_id;
    return result;
  elsif p_action = 'settle' then
    update private.social_posts set status = p_data->>'status', failure = p_data->>'failure',
      remote_post_id = p_data->>'remote_post_id', updated_at = now()
    where id = (p_data->>'id')::uuid and status = 'publishing'
      and p_data->>'status' in ('published','failed','unconfirmed');
    return '{"ok":true}';
  elsif p_action = 'oauth_consume' then
    delete from private.social_oauth_states where id = (p_data->>'state')::uuid
      and actor_id = p_actor and expires_at > now() returning workspace_id into w;
    if w is null then raise exception 'This connection request expired. Connect Meta again.'; end if;
  else
    w := (p_data->>'workspace')::uuid;
  end if;

  if p_actor is null or not private.has_workspace(w, p_actor) then
    raise exception 'You do not have access to this workspace.';
  end if;
  select o.owner_id = p_actor into owner_access
    from private.workspaces s join private.organizations o on o.id = s.org_id where s.id = w;

  if p_action = 'list' then
    return jsonb_build_object(
      'accounts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', a.id, 'platform', a.platform, 'label', a.label,
        'connected', a.encrypted_token is not null) order by a.platform, a.label)
        from private.social_accounts a where a.workspace_id = w), '[]'),
      'posts', coalesce((select jsonb_agg(to_jsonb(p) order by p.scheduled_at nulls last, p.updated_at desc)
        from (select * from private.social_posts
          where workspace_id = w and (scheduled_at between (p_data->>'from')::timestamptz and (p_data->>'until')::timestamptz
            or status = 'draft') order by scheduled_at nulls last, updated_at desc limit 250) p), '[]'),
      'upcoming', coalesce((select jsonb_agg(to_jsonb(p) order by p.scheduled_at)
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
    delete from private.social_oauth_states where expires_at <= now() or (actor_id = p_actor and workspace_id = w);
    insert into private.social_oauth_states(workspace_id, actor_id) values (w, p_actor) returning to_jsonb(id) into result;
    return result;
  elsif p_action = 'oauth_consume' then
    return to_jsonb(w);
  elsif p_action = 'accounts_save' then
    for item in select value from jsonb_array_elements(p_data->'accounts') loop
      insert into private.social_accounts(workspace_id, platform, remote_id, label, encrypted_token)
        values (w, item->>'platform', item->>'remote_id', item->>'label', item->>'encrypted_token')
        on conflict (workspace_id, platform, remote_id) do update
        set label = excluded.label, encrypted_token = excluded.encrypted_token;
    end loop;
  elsif p_action = 'disconnect' then
    update private.social_accounts set encrypted_token = null
      where workspace_id = w and id = (p_data->>'account')::uuid;
    if exists (select 1 from private.social_posts where workspace_id = w and account_id = (p_data->>'account')::uuid and status = 'publishing')
      then raise exception 'A post is publishing. Try disconnecting again when it finishes.'; end if;
    update private.social_posts set status = 'failed', failure = 'Account disconnected before publishing.', updated_at = now()
      where workspace_id = w and account_id = (p_data->>'account')::uuid and status = 'scheduled';
  elsif p_action = 'save' then
    post_id := (p_data->>'id')::uuid;
    publish_at := (p_data->>'scheduled_at')::timestamptz;
    post_asset := p_data->>'asset_path';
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
      if post_asset is null and length(p_data->>'caption') = 0 then raise exception 'Add a caption or an image.'; end if;
    end if;
    if p_data->>'updated_at' is not null then
      update private.social_posts set account_id = account.id, title = p_data->>'title', caption = p_data->>'caption',
        asset_path = post_asset, scheduled_at = publish_at, status = case when publish_at is null then 'draft' else 'scheduled' end,
        failure = null, remote_post_id = null, updated_at = clock_timestamp()
      where id = post_id and workspace_id = w and status in ('draft','scheduled','failed')
        and updated_at = (p_data->>'updated_at')::timestamptz;
      if not found then raise exception 'This post changed. Refresh the planner before editing.'; end if;
    else
      insert into private.social_posts(id, workspace_id, account_id, title, caption, asset_path, scheduled_at, status)
        values (post_id, w, account.id, p_data->>'title', p_data->>'caption', post_asset, publish_at,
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

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create function private.dispatch_social_posts() returns void language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from private.social_posts where
    (status = 'scheduled' and scheduled_at <= now()) or (status = 'publishing' and updated_at < now() - interval '5 minutes'))
  then return; end if;
  perform net.http_post(url := worker_url, headers := jsonb_build_object(
    'Content-Type', 'application/json', 'x-planner-worker', worker_key
  ), body := '{"op":"publish_due"}'::jsonb, timeout_milliseconds := 55000)
  from private.social_settings where worker_url is not null;
end;
$$;
revoke all on function private.dispatch_social_posts() from public, anon, authenticated;
select cron.schedule('vowii-social-publisher', '* * * * *', 'select private.dispatch_social_posts()');
