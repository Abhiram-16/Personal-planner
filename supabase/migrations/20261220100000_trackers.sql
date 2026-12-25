-- Trackers ---------------------------------------------------------------------
-- Things to keep track of outside the day's habits: a check ("Magnesium") or a
-- counter ("Water, litres"). A tracker counts the days since it started, so it
-- can say "Day 50". Trackers don't move the climber; they have their own card.
--
-- Same rules as the planner schema: user_id defaults to the signed-in user,
-- RLS of user_id = auth.uid(), explicit grants, soft delete for trackers, and
-- a composite (user_id, tracker_id) foreign key so a log can never point at
-- someone else's tracker.

create table public.trackers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('check', 'counter')),
  -- shown after a counter's value, such as "litres"
  unit text check (char_length(unit) between 1 and 20),
  -- day 1; the day number counts up from here
  start_date date not null,
  position integer not null default 0,
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create trigger trackers_set_updated_at before update on public.trackers
  for each row execute function public.set_updated_at();

alter table public.trackers enable row level security;

create policy "trackers: read own" on public.trackers
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "trackers: add own" on public.trackers
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "trackers: update own" on public.trackers
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.trackers from anon, authenticated;
grant select, insert on public.trackers to authenticated;
grant update (name, unit, position, archived_at, deleted_at) on public.trackers to authenticated;

-- tracker_logs -----------------------------------------------------------------
-- One row per tracker per day it has a value: 1 for a ticked check, the count
-- for a counter. No row means not done (or zero); clearing deletes the row.

create table public.tracker_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tracker_id uuid not null,
  date date not null,
  value numeric(8, 2) not null check (value > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, tracker_id, date),
  foreign key (user_id, tracker_id) references public.trackers (user_id, id) on delete cascade
);

create index tracker_logs_user_date on public.tracker_logs (user_id, date);

create trigger tracker_logs_set_updated_at before update on public.tracker_logs
  for each row execute function public.set_updated_at();

alter table public.tracker_logs enable row level security;

create policy "tracker_logs: read own" on public.tracker_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tracker_logs: add own" on public.tracker_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tracker_logs: update own" on public.tracker_logs
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tracker_logs: remove own" on public.tracker_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.tracker_logs from anon, authenticated;
grant select, insert, delete on public.tracker_logs to authenticated;
grant update (value) on public.tracker_logs to authenticated;
