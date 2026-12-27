-- Personal access keys ------------------------------------------------------------
-- A key lets another app act for the user, first of all the Claude connector at
-- /api/mcp. The full key is shown once when it is made and never stored: only
-- its SHA-256 hash is kept, plus its first characters so the user can tell keys
-- apart. A key can be revoked, which is final; it then stops working at once.
--
-- The hash can't be read back through the API, even by its owner. Looking a key
-- up happens in resolve_api_key(), which takes a hash and returns only the
-- owner's id, so the request path never needs the service role key.

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- "smt_" and the next four characters of the key, shown as "smt_k3Fq…"
  prefix text not null check (prefix ~ '^smt_[A-Za-z0-9_-]{4}$'),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index api_keys_user on public.api_keys (user_id) where revoked_at is null;

create trigger api_keys_set_updated_at before update on public.api_keys
  for each row execute function public.set_updated_at();

alter table public.api_keys enable row level security;

create policy "api_keys: read own" on public.api_keys
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "api_keys: add own" on public.api_keys
  for insert to authenticated
  with check ((select auth.uid()) = user_id and revoked_at is null and last_used_at is null);
-- The only change allowed is revoking a live key, so a revoked key stays revoked.
create policy "api_keys: revoke own" on public.api_keys
  for update to authenticated
  using ((select auth.uid()) = user_id and revoked_at is null)
  with check ((select auth.uid()) = user_id and revoked_at is not null);

revoke all on public.api_keys from anon, authenticated;
grant select (id, user_id, name, prefix, last_used_at, revoked_at, created_at, updated_at)
  on public.api_keys to authenticated;
grant insert (user_id, name, prefix, key_hash) on public.api_keys to authenticated;
grant update (revoked_at) on public.api_keys to authenticated;

-- resolve_api_key ----------------------------------------------------------------
-- Returns the owner of a live key from its hash, or null. Notes the time it was
-- used, at most once a minute so busy clients don't write on every call.

create function public.resolve_api_key(p_key_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_id uuid;
  found_user uuid;
  used_at timestamptz;
begin
  select k.id, k.user_id, k.last_used_at into found_id, found_user, used_at
  from public.api_keys k
  where k.key_hash = p_key_hash and k.revoked_at is null;

  if found_id is null then
    return null;
  end if;

  if used_at is null or used_at < now() - interval '1 minute' then
    update public.api_keys set last_used_at = now() where id = found_id;
  end if;

  return found_user;
end;
$$;

revoke execute on function public.resolve_api_key(text) from public, anon, authenticated;
-- Apps calling with a key have no session, so they reach Supabase as anon.
grant execute on function public.resolve_api_key(text) to anon;
