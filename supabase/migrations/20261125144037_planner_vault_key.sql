create extension if not exists supabase_vault with schema vault;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'vowii_social_token_encryption_v1') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'vowii_social_token_encryption_v1',
      'Stable encryption key for Growth Hub social account credentials and short-lived media URLs'
    );
  end if;
end;
$$;

create function public.vowii_social_encryption_key()
returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'vowii_social_token_encryption_v1';
$$;
revoke all on function public.vowii_social_encryption_key() from public, anon, authenticated;
grant execute on function public.vowii_social_encryption_key() to service_role;
