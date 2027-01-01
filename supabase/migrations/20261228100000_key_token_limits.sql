-- What a personal access key may not do ---------------------------------------
-- Requests made with a personal access key (the Claude connector) reach the
-- database with a short-lived token the server signs for the key's owner.
-- Those tokens carry the claim "via": "api_key". They act as the user
-- everywhere else, but they may never see or change the user's keys: a
-- connected app can't list keys, make itself a new one, or revoke the user's.
--
-- Restrictive policies are ANDed with the existing ones, so a normal
-- signed-in session keeps exactly the access it had.

create policy "api_keys: not by key (read)" on public.api_keys
  as restrictive for select to authenticated
  using (coalesce(auth.jwt() ->> 'via', '') <> 'api_key');
create policy "api_keys: not by key (add)" on public.api_keys
  as restrictive for insert to authenticated
  with check (coalesce(auth.jwt() ->> 'via', '') <> 'api_key');
create policy "api_keys: not by key (revoke)" on public.api_keys
  as restrictive for update to authenticated
  using (coalesce(auth.jwt() ->> 'via', '') <> 'api_key')
  with check (coalesce(auth.jwt() ->> 'via', '') <> 'api_key');
