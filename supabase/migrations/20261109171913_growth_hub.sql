begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.hub_config (
  key text primary key,
  value text not null
);
create table private.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  monthly_left integer not null default 12 check (monthly_left >= 0),
  monthly_ends timestamptz not null default (now() + interval '1 month'),
  purchased_left integer not null default 0 check (purchased_left >= 0),
  premium_until timestamptz
);
create table private.workspaces (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references private.organizations(id) on delete cascade,
  name text not null,
  brand jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on private.workspaces(org_id);
create table private.workspace_members (
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  monthly_cap integer check (monthly_cap >= 0),
  primary key (workspace_id, user_id)
);
create index on private.workspace_members(user_id);
create table private.invites (
  hash text primary key,
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  email text not null,
  monthly_cap integer check (monthly_cap >= 0),
  expires_at timestamptz not null default (now() + interval '7 days')
);
create index on private.invites(workspace_id);
create table private.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  title text not null,
  brief text not null,
  due_date date,
  created_at timestamptz not null default now()
);
create index on private.campaigns(workspace_id, created_at desc);
create table private.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  name text not null,
  email text not null,
  enquiry text not null,
  stage text not null default 'New' check (stage in ('New','Contacted','Won','Closed')),
  created_at timestamptz not null default now()
);
create index on private.leads(workspace_id, created_at desc);
create table private.jobs (
  id uuid primary key,
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  org_id uuid not null references private.organizations(id) on delete cascade,
  actor uuid references auth.users(id) on delete set null,
  campaign_id uuid references private.campaigns(id) on delete set null,
  tool text not null,
  cost integer not null check (cost > 0),
  monthly_reserved integer not null,
  purchased_reserved integer not null,
  allowance_ends timestamptz not null,
  status text not null default 'reserved' check (status in ('reserved','completed','failed')),
  result jsonb,
  created_at timestamptz not null default now()
);
create index on private.jobs(workspace_id, created_at desc);
create index on private.jobs(org_id, created_at) where status = 'reserved';
create index on private.jobs(org_id, actor, workspace_id, created_at);
create table private.payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references private.organizations(id) on delete cascade,
  kind text not null check (kind in ('topup','premium','service')),
  label text not null,
  cents integer not null check (cents > 0),
  credits integer not null default 0,
  paid_at timestamptz,
  recurring_token text,
  created_at timestamptz not null default now()
);
create index on private.payments(org_id, created_at desc);
create table private.payment_events (
  external_id text primary key,
  payment_id uuid not null references private.payments(id) on delete cascade,
  cents integer not null,
  created_at timestamptz not null default now()
);
create index on private.payment_events(payment_id);
create table private.orders (
  id uuid primary key references private.payments(id) on delete cascade,
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  service_id text not null,
  data jsonb not null,
  status text not null default 'Pending PayFast' check (status in ('Pending PayFast','Payment Confirmed','In Discovery','In AI Production','Client Review','Revision Requested','Completed','Cancelled')),
  stage_step integer not null default 1 check (stage_step between 1 and 5),
  public_update text not null default '',
  notes jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index on private.orders(workspace_id, created_at desc);
create table private.tickets (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null,
  status text not null default 'New' check (status in ('New','In Review','Contacted','Resolved')),
  notes jsonb not null default '[]',
  fingerprint text not null,
  created_at timestamptz not null default now()
);
create index on private.tickets(fingerprint, created_at desc);
create table private.audit (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  resource uuid,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create function private.has_workspace(w uuid, actor uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from private.workspaces s join private.organizations o on o.id = s.org_id
    where s.id = w and (o.owner_id = actor or exists (
      select 1 from private.workspace_members m where m.workspace_id = s.id and m.user_id = actor
    ))
  );
$$;

create function private.storage_access(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when split_part(object_name, '/', 1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then private.has_workspace(split_part(object_name, '/', 1)::uuid, auth.uid())
    else false end;
$$;
grant usage on schema private to authenticated, anon;
revoke execute on function private.storage_access(text) from public, anon;
grant execute on function private.storage_access(text) to authenticated;
revoke execute on function private.has_workspace(uuid, uuid) from public;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('hub-assets','hub-assets',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf','text/plain']);

create policy hub_asset_read on storage.objects for select to authenticated
using (bucket_id = 'hub-assets' and private.storage_access(name));
create policy hub_asset_insert on storage.objects for insert to authenticated
with check (bucket_id = 'hub-assets' and private.storage_access(name)
  and split_part(name, '/', 2) = (select auth.uid())::text);
create policy hub_asset_delete on storage.objects for delete to authenticated
using (bucket_id = 'hub-assets' and private.storage_access(name)
  and split_part(name, '/', 2) = (select auth.uid())::text);

create function private.refresh_wallet(org uuid) returns private.organizations
language plpgsql set search_path = '' as $$
declare
  wallet private.organizations;
  monthly_refund integer;
  purchased_refund integer;
begin
  select * into strict wallet from private.organizations where id = org for update;
  if wallet.monthly_ends <= now() then
    update private.organizations set monthly_left = 12, monthly_ends = now() + interval '1 month'
      where id = org returning * into wallet;
  end if;
  with expired as (
    update private.jobs set status = 'failed'
      where org_id = org and status = 'reserved' and created_at < now() - interval '5 minutes'
      returning monthly_reserved, purchased_reserved, allowance_ends
  )
  select coalesce(sum(monthly_reserved) filter (where allowance_ends = wallet.monthly_ends),0),
    coalesce(sum(purchased_reserved),0) into monthly_refund, purchased_refund from expired;
  if monthly_refund + purchased_refund > 0 then
    update private.organizations set monthly_left = monthly_left + monthly_refund,
      purchased_left = purchased_left + purchased_refund where id = org returning * into wallet;
  end if;
  return wallet;
end;
$$;

create function private.reserve_job(w private.workspaces, actor_id uuid, d jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  wallet private.organizations;
  used integer;
  cap integer;
  charge integer := (d->>'cost')::int;
  from_month integer;
  request_id uuid := (d->>'id')::uuid;
  campaign uuid := (d->>'campaign_id')::uuid;
  existing private.jobs;
begin
  wallet := private.refresh_wallet(w.org_id);
  select * into existing from private.jobs where id = request_id;
  if found then
    if existing.actor is distinct from actor_id or existing.workspace_id <> w.id or existing.tool <> d->>'tool' then
      raise exception 'This request ID is already in use.';
    end if;
    return jsonb_build_object('start',false,'status',existing.status,'result',existing.result);
  end if;
  if campaign is not null and not exists (select 1 from private.campaigns where id = campaign and workspace_id = w.id) then
    raise exception 'Select a campaign from this workspace.';
  end if;
  if charge > wallet.monthly_left + wallet.purchased_left then raise exception 'This wallet has insufficient credits.'; end if;
  select monthly_cap into cap from private.workspace_members where workspace_id = w.id and user_id = actor_id;
  if cap is not null then
    select coalesce(sum(cost),0) into used from private.jobs where workspace_id = w.id and actor = actor_id
      and created_at >= date_trunc('month',now()) and status in ('reserved','completed');
    if used + charge > cap then raise exception 'Your workspace spending limit has been reached.'; end if;
  end if;
  from_month := least(charge,wallet.monthly_left);
  insert into private.jobs (id,workspace_id,org_id,actor,campaign_id,tool,cost,monthly_reserved,purchased_reserved,allowance_ends)
    values (request_id,w.id,w.org_id,actor_id,campaign,d->>'tool',charge,from_month,charge-from_month,wallet.monthly_ends);
  update private.organizations set monthly_left = monthly_left-from_month,
    purchased_left = purchased_left-(charge-from_month) where id = w.org_id;
  return jsonb_build_object('start',true,'name',w.name,'brand',w.brand);
end;
$$;

create function private.finish_job(w private.workspaces, actor_id uuid, d jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  wallet private.organizations;
  job private.jobs;
begin
  wallet := private.refresh_wallet(w.org_id);
  select * into job from private.jobs where id = (d->>'id')::uuid and actor = actor_id and workspace_id = w.id for update;
  if not found or job.status <> 'reserved' then raise exception 'This generation has already settled.'; end if;
  if d->'result' is null or d->'result' = 'null'::jsonb then
    update private.jobs set status = 'failed' where id = job.id;
    update private.organizations set purchased_left = purchased_left + job.purchased_reserved,
      monthly_left = monthly_left + case when job.allowance_ends = wallet.monthly_ends then job.monthly_reserved else 0 end
      where id = w.org_id;
  else
    update private.jobs set status = 'completed', result = d->'result' where id = job.id;
  end if;
  return jsonb_build_object('ok',true);
end;
$$;

create function private.confirm_payment(d jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  payment private.payments;
  period_end timestamptz;
  event_count integer;
begin
  select * into payment from private.payments where id = (d->>'id')::uuid for update;
  if not found or payment.cents <> (d->>'cents')::integer then raise exception 'PayFast amount or reference does not match.'; end if;
  if payment.kind = 'premium' and (
    nullif(d->>'token','') is null or (payment.recurring_token is not null and payment.recurring_token <> d->>'token')
  ) then raise exception 'PayFast subscription token does not match.'; end if;
  insert into private.payment_events (external_id,payment_id,cents) values (d->>'external_id',payment.id,payment.cents)
    on conflict do nothing;
  get diagnostics event_count = row_count;
  if event_count = 0 then return jsonb_build_object('duplicate',true); end if;
  if payment.kind <> 'premium' and payment.paid_at is not null then return jsonb_build_object('duplicate',true); end if;
  update private.payments set paid_at = coalesce(paid_at,now()),
    recurring_token = case when kind = 'premium' then d->>'token' end where id = payment.id;
  if payment.kind = 'topup' then
    update private.organizations set purchased_left = purchased_left + payment.credits where id = payment.org_id;
  elsif payment.kind = 'premium' then
    select greatest(premium_until,now()) + interval '1 month' into period_end
      from private.organizations where id = payment.org_id for update;
    update private.organizations set monthly_left = payment.credits, monthly_ends = period_end, premium_until = period_end
      where id = payment.org_id;
  else
    update private.orders set status = 'Payment Confirmed', stage_step = 2 where id = payment.id and status = 'Pending PayFast';
  end if;
  return jsonb_build_object('ok',true);
end;
$$;

create table private.assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  path text not null unique,
  label text not null,
  created_at timestamptz not null default now()
);
create index on private.assets(workspace_id, created_at desc);

create function private.workspace_snapshot(w private.workspaces, actor_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  wallet private.organizations := private.refresh_wallet(w.org_id);
  owner boolean := wallet.owner_id = actor_id;
begin
  return jsonb_build_object(
    'workspace',to_jsonb(w),
    'owner',owner,
    'wallet',jsonb_build_object('monthly',wallet.monthly_left,'purchased',wallet.purchased_left,
      'ends',wallet.monthly_ends,'premium',coalesce(wallet.premium_until > now(),false)),
    'campaigns',coalesce((select jsonb_agg(to_jsonb(c)) from
      (select * from private.campaigns where workspace_id = w.id order by created_at desc limit 100) c),'[]'),
    'leads',coalesce((select jsonb_agg(to_jsonb(l)) from
      (select * from private.leads where workspace_id = w.id order by created_at desc limit 100) l),'[]'),
    'jobs',coalesce((select jsonb_agg(to_jsonb(j)) from
      (select j.id,j.tool,j.cost,j.status,j.campaign_id,j.created_at,j.result,u.email as actor
        from private.jobs j left join auth.users u on u.id = j.actor
        where workspace_id = w.id order by created_at desc limit 30) j),'[]'),
    'assets',coalesce((select jsonb_agg(to_jsonb(a)) from
      (select id,path,label,created_at from private.assets where workspace_id = w.id order by created_at desc limit 100) a),'[]'),
    'orders',coalesce((select jsonb_agg(to_jsonb(o)) from
      (select id,service_id,status,stage_step,public_update,created_at
        from private.orders where workspace_id = w.id order by created_at desc limit 100) o),'[]'),
    'payments',case when owner then coalesce((select jsonb_agg(to_jsonb(p)) from
      (select e.external_id,p.id,p.label,e.cents,e.created_at from private.payment_events e
        join private.payments p on p.id = e.payment_id where p.org_id = w.org_id
        order by e.created_at desc limit 100) p),'[]') else '[]' end,
    'members',case when owner then coalesce((select jsonb_agg(to_jsonb(m)) from
      (select m.user_id,m.monthly_cap,u.email from private.workspace_members m
        join auth.users u on u.id = m.user_id where m.workspace_id = w.id) m),'[]') else '[]' end
  );
end;
$$;

create function private.admin_action(action text, actor_id uuid, d jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  resource uuid := (d->>'id')::uuid;
  new_status text := d->>'status';
  note jsonb := jsonb_build_object('text',d->>'note','date',now(),'author',d->>'author');
  changed integer;
begin
  if actor_id is null then raise exception 'Admin identity is required.'; end if;
  if action = 'admin_list' then
    return jsonb_build_object(
      'orders',coalesce((select jsonb_agg(to_jsonb(x)) from (
        select o.id,o.service_id,o.data,o.status,o.stage_step,o.public_update,o.notes,o.created_at,p.cents,p.paid_at
        from private.orders o join private.payments p on p.id = o.id order by o.created_at desc limit 100) x),'[]'),
      'tickets',coalesce((select jsonb_agg(to_jsonb(x) - 'fingerprint') from (
        select * from private.tickets order by created_at desc limit 100) x),'[]'),
      'accounts',coalesce((select jsonb_agg(to_jsonb(x)) from (
        select u.id,u.email,u.created_at,o.name,o.monthly_left,o.purchased_left,o.premium_until
        from auth.users u left join private.organizations o on o.owner_id = u.id
        order by u.created_at desc limit 100) x),'[]'),
      'metrics',(select jsonb_build_object('organizations',count(*),
        'premium',count(*) filter (where premium_until > now())) from private.organizations)
    );
  elsif action = 'admin_order' then
    update private.orders o set status = new_status,
      stage_step = case new_status when 'In Discovery' then 2 when 'In AI Production' then 3
        when 'Client Review' then 4 when 'Revision Requested' then 4 when 'Completed' then 5 else o.stage_step end,
      public_update = d->>'update',
      notes = case when d->>'note' <> '' then o.notes || jsonb_build_array(note) else o.notes end
    from private.payments p where o.id = resource and p.id = o.id
      and ((p.paid_at is null and o.status = 'Pending PayFast' and new_status in ('Pending PayFast','Cancelled'))
        or (p.paid_at is not null and o.status not in ('Completed','Cancelled')
          and new_status in ('Payment Confirmed','In Discovery','In AI Production','Client Review','Revision Requested')));
  elsif action = 'admin_ticket' then
    update private.tickets set status = new_status,
      notes = case when d->>'note' <> '' then notes || jsonb_build_array(note) else notes end where id = resource;
  elsif action = 'admin_credit' then
    update private.organizations set purchased_left = purchased_left + (d->>'delta')::integer
      where owner_id = resource and purchased_left + (d->>'delta')::integer >= 0;
  else
    raise exception 'Unknown admin operation.';
  end if;
  get diagnostics changed = row_count;
  if changed = 0 then raise exception 'This record is unavailable or the update is invalid.'; end if;
  insert into private.audit(actor,action,resource,detail) values (actor_id,action,resource,d - 'author');
  return jsonb_build_object('ok',true);
end;
$$;

create function private.customer_action(action text, actor_id uuid, d jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  w private.workspaces;
  org private.organizations;
  record_id uuid;
  selected_invite private.invites;
  owner boolean;
begin
  if actor_id is null then raise exception 'Sign in to continue.'; end if;
  if action = 'list' then
    return jsonb_build_object('workspaces',coalesce((select jsonb_agg(to_jsonb(x)) from (
      select s.id,s.name,s.org_id,(o.owner_id = actor_id) as owner
      from private.workspaces s join private.organizations o on o.id = s.org_id
      where o.owner_id = actor_id or exists (select 1 from private.workspace_members m where m.workspace_id = s.id and m.user_id = actor_id)
      order by s.created_at) x),'[]'));
  elsif action = 'workspace_create' then
    insert into private.organizations(owner_id,name) values (actor_id,d->>'name') on conflict (owner_id) do nothing;
    select * into strict org from private.organizations where owner_id = actor_id for update;
    if (select count(*) from private.workspaces where org_id = org.id) >= 25 then
      raise exception 'This account has reached its workspace limit.';
    end if;
    insert into private.workspaces(org_id,name) values(org.id,d->>'name') returning id into record_id;
    return jsonb_build_object('id',record_id);
  elsif action = 'invite_accept' then
    delete from private.invites where hash = d->>'hash' and expires_at > now()
      and email = (select lower(email) from auth.users where id = actor_id) returning * into selected_invite;
    if not found then raise exception 'This invitation is invalid, expired, or assigned to a different email.'; end if;
    insert into private.workspace_members(workspace_id,user_id,monthly_cap)
      values (selected_invite.workspace_id,actor_id,selected_invite.monthly_cap)
      on conflict (workspace_id,user_id) do update set monthly_cap = excluded.monthly_cap;
    return jsonb_build_object('id',selected_invite.workspace_id);
  end if;

  select * into w from private.workspaces where id = (d->>'workspace')::uuid;
  if not found or not private.has_workspace(w.id,actor_id) then raise exception 'This workspace is unavailable.'; end if;
  select * into strict org from private.organizations where id = w.org_id;
  owner := org.owner_id = actor_id;
  case action
    when 'snapshot' then return private.workspace_snapshot(w,actor_id);
    when 'reserve' then return private.reserve_job(w,actor_id,d);
    when 'finish' then return private.finish_job(w,actor_id,d);
    when 'brand' then
      update private.workspaces set name = d->>'name',brand = d->'brand' where id = w.id;
    when 'campaign' then
      insert into private.campaigns(workspace_id,title,brief,due_date)
        values (w.id,d->>'title',d->>'brief',nullif(d->>'due_date','')::date);
    when 'lead' then
      insert into private.leads(workspace_id,name,email,enquiry) values(w.id,d->>'name',d->>'email',d->>'enquiry');
    when 'lead_stage' then
      update private.leads set stage = d->>'stage' where id = (d->>'id')::uuid and workspace_id = w.id;
    when 'asset' then
      insert into private.assets(workspace_id,path,label) values(w.id,d->>'path',d->>'label') on conflict (path) do nothing;
    when 'checkout' then
      if not owner then raise exception 'Only the account owner can make purchases.'; end if;
      perform 1 from private.organizations where id = org.id for update;
      if d->>'kind' = 'premium' and (
        org.premium_until > now() or exists (select 1 from private.payments where org_id = org.id
          and kind = 'premium' and paid_at is null and created_at > now() - interval '2 hours')
      ) then raise exception 'A Premium subscription or checkout is already active.'; end if;
      insert into private.payments(org_id,kind,label,cents,credits)
        values (w.org_id,d->>'kind',d->>'label',(d->>'cents')::integer,(d->>'credits')::integer)
        returning id into record_id;
      if d->>'kind' = 'service' then
        if nullif(d->>'job','') is not null and not exists (select 1 from private.jobs where id = (d->>'job')::uuid
          and workspace_id = w.id and status = 'completed') then raise exception 'Select a completed result from this workspace.'; end if;
        if exists (select 1 from jsonb_array_elements_text(d->'assets') as a(path)
          where not exists (select 1 from private.assets where path = a.path and workspace_id = w.id)) then
          raise exception 'Select files from this workspace.';
        end if;
        insert into private.orders(id,workspace_id,service_id,data)
          values (record_id,w.id,d->>'service_id',(d->'brief') || jsonb_build_object('brand',w.brand,'workspace_name',w.name,
            'job',d->>'job','assets',d->'assets'));
      end if;
      return jsonb_build_object('id',record_id);
    when 'order_review' then
      update private.orders set status = case when (d->>'approve')::boolean then 'Completed' else 'Revision Requested' end,
        stage_step = case when (d->>'approve')::boolean then 5 else 4 end,
        data = data || jsonb_build_object('customer_review',d->>'feedback')
        where id = (d->>'id')::uuid and workspace_id = w.id and status = 'Client Review';
      if not found then raise exception 'This order is unavailable for approval.'; end if;
    when 'invite' then
      if not owner then raise exception 'Only the account owner can invite teammates.'; end if;
      if (select count(*) from private.invites where workspace_id = w.id and expires_at > now()) >= 30 then
        raise exception 'This workspace has reached its pending invitation limit.';
      end if;
      insert into private.invites(hash,workspace_id,email,monthly_cap)
        values(d->>'hash',w.id,d->>'email',(d->>'cap')::integer);
    when 'member_remove' then
      if not owner then raise exception 'Only the account owner can remove teammates.'; end if;
      delete from private.workspace_members where workspace_id = w.id and user_id = (d->>'id')::uuid;
    else raise exception 'Unknown workspace operation.';
  end case;
  return jsonb_build_object('ok',true);
end;
$$;

create function private.hub(secret text, action text, actor_id uuid, d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  expected text;
  ticket_id uuid;
begin
  select value into expected from private.hub_config where key = 'server_key_hash';
  if expected is null or length(secret) <> 64 or encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from expected then
    raise insufficient_privilege using message = 'The request requires server authorization.';
  end if;
  if action = 'payment' then return private.confirm_payment(d); end if;
  if action like 'admin\_%' then return private.admin_action(action,actor_id,d); end if;
  if action = 'contact' then
    perform pg_advisory_xact_lock(hashtext(d->>'fingerprint'));
    if (select count(*) from private.tickets where fingerprint = d->>'fingerprint' and created_at > now() - interval '1 hour') >= 8 then
      raise exception 'Too many requests. Please try again in an hour.';
    end if;
    insert into private.tickets(data,fingerprint) values(d - 'fingerprint',d->>'fingerprint') returning id into ticket_id;
    return jsonb_build_object('id',ticket_id);
  end if;
  return private.customer_action(action,actor_id,d);
end;
$$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.storage_access(text) to authenticated;
grant execute on function private.hub(text,text,uuid,jsonb) to anon;

create function public.vowii_hub(p_secret text,p_action text,p_actor uuid,p_data jsonb)
returns jsonb language sql set search_path = '' as $$
  select private.hub(p_secret,p_action,p_actor,p_data);
$$;
revoke execute on function public.vowii_hub(text,text,uuid,jsonb) from public, authenticated;
grant execute on function public.vowii_hub(text,text,uuid,jsonb) to anon;
commit;
