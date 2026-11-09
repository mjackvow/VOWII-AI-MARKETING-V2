create function private.simulate_sandbox_topup(actor_id uuid, d jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  owner_org uuid;
  previous_org uuid;
  payment_id uuid;
  checkout_result jsonb;
  reference text := 'sandbox:simulated:' || ((d->>'request_id')::uuid)::text;
begin
  if d->>'mode' is distinct from 'sandbox' or d->>'kind' is distinct from 'topup' or reference is null then
    raise exception 'Invalid simulated checkout.';
  end if;
  select o.id into owner_org from private.workspaces w
    join private.organizations o on o.id = w.org_id
    where w.id = (d->>'workspace')::uuid and o.owner_id = actor_id;
  if not found then raise exception 'Only the account owner can make purchases.'; end if;

  perform pg_advisory_xact_lock(hashtextextended(reference,0));
  select p.id, p.org_id into payment_id, previous_org from private.payment_events e
    join private.payments p on p.id = e.payment_id where e.external_id = reference;
  if found then
    if previous_org <> owner_org then raise exception 'This checkout reference is already in use.'; end if;
    return jsonb_build_object('id',payment_id);
  end if;

  checkout_result := private.customer_action('checkout',actor_id,d);
  payment_id := (checkout_result->>'id')::uuid;
  update private.payments set payfast_mode = 'sandbox' where id = payment_id;
  perform private.confirm_payment(jsonb_build_object('id',payment_id,'cents',d->'cents','external_id',reference));
  return checkout_result;
end;
$$;

revoke execute on function private.simulate_sandbox_topup(uuid,jsonb) from public, anon, authenticated;

create or replace function private.hub(secret text, action text, actor_id uuid, d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  expected text;
  ticket_id uuid;
  checkout_result jsonb;
  checkout_mode text := coalesce(d->>'mode','live');
  active_checkout_mode text;
begin
  select value into expected from private.hub_config where key = 'server_key_hash';
  if expected is null or length(secret) <> 64 or encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from expected then
    raise insufficient_privilege using message = 'The request requires server authorization.';
  end if;
  if action in ('checkout','payment','sandbox_topup') and checkout_mode not in ('live','sandbox') then
    raise exception 'Invalid PayFast checkout mode.';
  end if;
  if action in ('checkout','sandbox_topup') or (action = 'payment' and checkout_mode = 'sandbox') then
    select coalesce((select value from private.hub_config where key = 'payfast_mode'),'live') into active_checkout_mode;
    if checkout_mode <> active_checkout_mode then raise exception 'This PayFast checkout mode is disabled.'; end if;
  end if;
  if action = 'sandbox_topup' then return private.simulate_sandbox_topup(actor_id,d); end if;
  if action = 'checkout' then
    checkout_result := private.customer_action(action,actor_id,d);
    if checkout_mode = 'sandbox' then
      update private.payments set payfast_mode = 'sandbox' where id = (checkout_result->>'id')::uuid;
    end if;
    return checkout_result;
  end if;
  if action = 'payment' then
    if not exists (select 1 from private.payments where id = (d->>'id')::uuid and payfast_mode = checkout_mode) then
      raise exception 'The PayFast notification does not match the checkout environment.';
    end if;
    if checkout_mode = 'sandbox' then
      d := jsonb_set(d, '{external_id}', to_jsonb('sandbox:' || (d->>'external_id')));
    end if;
    return private.confirm_payment(d);
  end if;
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
