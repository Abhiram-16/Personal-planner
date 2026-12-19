-- Day progress -----------------------------------------------------------------
-- Each day keeps how many of its habits and tasks were done, saved whenever
-- something on that day changes. The week strip and the summit-day streak
-- read these counts instead of recomputing old days, whose habits may since
-- have changed.

alter table public.days
  add column done_count smallint not null default 0,
  add column total_count smallint not null default 0,
  add constraint days_progress_counts check (done_count >= 0 and done_count <= total_count);

-- Insert is already granted on every column; updates are column by column.
grant update (done_count, total_count) on public.days to authenticated;
