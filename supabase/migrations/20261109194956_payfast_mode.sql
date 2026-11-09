alter table private.payments
  add column payfast_mode text not null default 'live' check (payfast_mode in ('live','sandbox'));

create or replace function private.hub(secret text, action text, actor_id uuid, d jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  expected text;
  ticket_id uuid;
  checkout_result jsonb;
  checkout_mode text := coalesce(d->>'mode','live');
begin
  select value into expected from private.hub_config where key = 'server_key_hash';
  if expected is null or length(secret) <> 64 or encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from expected then
    raise insufficient_privilege using message = 'The request requires server authorization.';
  end if;
  if action in ('checkout','payment') and checkout_mode not in ('live','sandbox') then
    raise exception 'Invalid PayFast checkout mode.';
  end if;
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
