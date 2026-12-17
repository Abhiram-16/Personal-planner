-- Gives a new user their starter areas, habits and day types. The app calls
-- it after every sign-in; it only acts the first time.
--
-- security invoker: it runs as the signed-in user, so RLS and the table
-- grants apply exactly as they do for the app, and it can only ever write
-- that user's rows.
--
-- Returns true when it seeded, false when the user already had a planner
-- (any area, even an archived or deleted one, counts).

create function public.seed_starter_planner() returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'seed_starter_planner needs a signed-in user';
  end if;

  -- Two sign-ins at once must not seed twice.
  perform pg_advisory_xact_lock(hashtextextended('seed_starter_planner:' || uid::text, 0));

  if exists (select 1 from public.areas where user_id = uid) then
    return false;
  end if;

  insert into public.day_types (user_id, name, color, position)
  values
    (uid, 'Gym day', '#ff6a3d', 0),
    (uid, 'Work day', '#2f7fd8', 1),
    (uid, 'Rest day', '#1f9e8f', 2);

  with starter_areas (name, color, position) as (
    values
      ('Body', '#ff6a3d', 0),
      ('Mind', '#7a5af5', 1),
      ('Work and study', '#2f7fd8', 2),
      ('Skin and hair', '#e0457b', 3),
      ('Money', '#e0a100', 4),
      ('Home', '#1f9e8f', 5),
      ('People', '#4c9a2a', 6)
  ),
  new_areas as (
    insert into public.areas (user_id, name, color, position)
    select uid, name, color, position from starter_areas
    returning id, name
  ),
  starter_habits (area, title, position) as (
    values
      ('Body', 'Move for 30 minutes', 0),
      ('Body', 'Drink 2 litres of water', 1),
      ('Body', 'In bed by 11', 2),
      ('Mind', 'Read 20 pages', 0),
      ('Mind', '10 minutes of quiet, no phone', 1),
      ('Work and study', 'One 90 minute focus block', 0),
      ('Work and study', 'Plan tomorrow tonight', 1),
      ('Skin and hair', 'Morning skincare', 0),
      ('Skin and hair', 'Night skincare', 1),
      ('Money', 'Log every spend', 0),
      ('Money', 'No impulse buys', 1),
      ('Home', 'Tidy for 10 minutes', 0),
      ('People', 'Reach out to someone you care about', 0)
  )
  insert into public.habits (user_id, area_id, title, position)
  select uid, a.id, h.title, h.position
  from starter_habits h
  join new_areas a on a.name = h.area;

  return true;
end;
$$;

revoke execute on function public.seed_starter_planner() from public, anon;
grant execute on function public.seed_starter_planner() to authenticated;
