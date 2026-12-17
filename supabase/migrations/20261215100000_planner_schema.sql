-- The planner: life areas, day types, habits and their daily checks, tasks
-- and one row per day.
--
-- Every table:
--   * has user_id (defaults to the signed-in user) and RLS of user_id = auth.uid()
--   * revokes everything from anon and authenticated, then grants exactly what
--     the app needs, so it is safe whether or not the project auto-grants
--   * never grants delete, except habit_checks: removals are soft (deleted_at
--     or archived_at) so the trash bin can restore them
--
-- References between tables are composite (user_id, id) foreign keys. Foreign
-- key checks ignore RLS, so a plain area_id reference would let one user
-- attach a habit to another user's area. The composite key makes that
-- impossible.

-- areas -----------------------------------------------------------------------

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  position integer not null default 0,
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create trigger areas_set_updated_at before update on public.areas
  for each row execute function public.set_updated_at();

alter table public.areas enable row level security;

create policy "areas: read own" on public.areas
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "areas: add own" on public.areas
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "areas: update own" on public.areas
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.areas from anon, authenticated;
grant select, insert on public.areas to authenticated;
grant update (name, color, position, archived_at, deleted_at) on public.areas to authenticated;

-- day_types -------------------------------------------------------------------

create table public.day_types (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  position integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create trigger day_types_set_updated_at before update on public.day_types
  for each row execute function public.set_updated_at();

alter table public.day_types enable row level security;

create policy "day_types: read own" on public.day_types
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "day_types: add own" on public.day_types
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "day_types: update own" on public.day_types
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.day_types from anon, authenticated;
grant select, insert on public.day_types to authenticated;
grant update (name, color, position, deleted_at) on public.day_types to authenticated;

-- habits ----------------------------------------------------------------------

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  area_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  -- null: no set time
  time_of_day time,
  -- null: every day; otherwise only on these day types
  day_type_ids uuid[] check (day_type_ids is null or cardinality(day_type_ids) > 0),
  position integer not null default 0,
  -- for habits that tick themselves from health data
  auto_rule jsonb check (auto_rule is null or jsonb_typeof(auto_rule) = 'object'),
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, area_id) references public.areas (user_id, id)
);

create index habits_user_area on public.habits (user_id, area_id);

create trigger habits_set_updated_at before update on public.habits
  for each row execute function public.set_updated_at();

alter table public.habits enable row level security;

create policy "habits: read own" on public.habits
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "habits: add own" on public.habits
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "habits: update own" on public.habits
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.habits from anon, authenticated;
grant select, insert on public.habits to authenticated;
grant update (area_id, title, time_of_day, day_type_ids, position, auto_rule, archived_at, deleted_at)
  on public.habits to authenticated;

-- habit_checks ----------------------------------------------------------------
-- A row means the habit was done that day. Unticking deletes the row.

create table public.habit_checks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null,
  date date not null,
  done_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, habit_id, date),
  foreign key (user_id, habit_id) references public.habits (user_id, id) on delete cascade
);

create index habit_checks_user_date on public.habit_checks (user_id, date);

create trigger habit_checks_set_updated_at before update on public.habit_checks
  for each row execute function public.set_updated_at();

alter table public.habit_checks enable row level security;

create policy "habit_checks: read own" on public.habit_checks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "habit_checks: add own" on public.habit_checks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "habit_checks: remove own" on public.habit_checks
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.habit_checks from anon, authenticated;
grant select, insert, delete on public.habit_checks to authenticated;

-- tasks -----------------------------------------------------------------------

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  area_id uuid,
  title text not null check (char_length(title) between 1 and 500),
  -- null: in the inbox, not planned for a day yet
  date date,
  time time check (time is null or date is not null),
  -- a reminder that stays on every day until it is done
  carry_over boolean not null default false,
  done_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, area_id) references public.areas (user_id, id)
);

create index tasks_user_date on public.tasks (user_id, date);
create index tasks_user_area on public.tasks (user_id, area_id);

create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;

create policy "tasks: read own" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks: add own" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks: update own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.tasks from anon, authenticated;
grant select, insert on public.tasks to authenticated;
grant update (area_id, title, date, time, carry_over, done_at, deleted_at)
  on public.tasks to authenticated;

-- days ------------------------------------------------------------------------
-- One row per user per local date, created when something about the day is set.

create table public.days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  day_type_id uuid,
  win text check (char_length(win) <= 500),
  note text check (char_length(note) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, date),
  foreign key (user_id, day_type_id) references public.day_types (user_id, id)
);

create index days_user_day_type on public.days (user_id, day_type_id);

create trigger days_set_updated_at before update on public.days
  for each row execute function public.set_updated_at();

alter table public.days enable row level security;

create policy "days: read own" on public.days
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "days: add own" on public.days
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "days: update own" on public.days
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.days from anon, authenticated;
grant select, insert on public.days to authenticated;
grant update (day_type_id, win, note) on public.days to authenticated;
