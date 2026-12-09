-- v1.2: the leaderboard counts per month (resets on the 1st, Amsterdam time) instead of per week.
-- Same rules as weekly_leaderboard(): stamps per person (50 points = 1 stamp), a company is
-- listed once 3 colleagues use the app, and small companies' numbers stay hidden except your own.
-- Run this once in the Supabase SQL Editor. The app falls back to the weekly board until it exists.

create or replace function public.monthly_leaderboard()
returns table (name text, colleagues int, per_person numeric, listed boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  with mo as (
    select date_trunc('month', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam' as start
  ),
  members as (
    select p.company_id, count(*)::int as n from public.profiles p
    where p.company_id is not null and p.name <> '' group by p.company_id
  ),
  pts as (
    select p.company_id, sum(s.points)::numeric as total
    from public.sessions s join public.profiles p on p.id = s.user_id, mo
    where s.counted and s.ended_at >= mo.start group by p.company_id
  ),
  me as (select m.company_id from public.profiles m where m.id = auth.uid())
  select c.name, m.n,
    case when m.n >= 3 or c.id = (select company_id from me) then round(coalesce(pts.total, 0) / 50 / m.n, 1) end,
    m.n >= 3,
    coalesce(c.id = (select company_id from me), false)
  from public.companies c
  join members m on m.company_id = c.id
  left join pts on pts.company_id = c.id
  where m.n >= 3 or c.id = (select company_id from me)
  order by 3 desc nulls last, c.name;
$$;

revoke execute on function public.monthly_leaderboard() from public, anon;
grant execute on function public.monthly_leaderboard() to authenticated;
