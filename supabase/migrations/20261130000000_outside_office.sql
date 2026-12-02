-- Outside Office: database setup.
-- Paste this whole file into Supabase > SQL Editor > New query, and press Run. Run it once.
--
-- What is in here:
--   companies   the companies in Caballero Fabriek, with a join code (the "CabFab code")
--   profiles    one row per person: name, company, settings
--   sessions    every check in / check out, with the points it earned
--   vouchers    every coffee voucher that was used
--   statuses    "Open to join / Focusing / Away", where and until when
-- Points are scored here on the server (check_out), so nobody can fake points from a phone.
-- The rules match src/lib/rules.ts. If you change one, change the other.

-- ---------------------------------------------------------------- tables

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  join_code text not null unique, -- people type this once to join their company
  email_domain text unique,       -- optional: anyone signing in with this work email joins automatically
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  company_id uuid references public.companies on delete set null,
  onboarded boolean not null default false,
  haptics boolean not null default true,
  reminders boolean not null default true,
  show_on_map boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  activity text not null check (activity in ('deep_work', 'team_session', 'walk', 'break', 'meeting')),
  spot text not null,
  started_at timestamptz not null default now(),
  last_tap_at timestamptz not null default now(),
  ended_at timestamptz,             -- empty while the session is running
  auto boolean not null default false, -- ended by the app because nobody tapped out
  counted boolean not null default false,
  points int not null default 0,
  reason text,                      -- why it did not count: too_short or daily_limit
  meeting jsonb
);
-- One session at a time per person.
create unique index sessions_one_active on public.sessions (user_id) where ended_at is null;
create index sessions_user_ended on public.sessions (user_id, ended_at);

create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  used_at timestamptz not null default now()
);

create table public.statuses (
  user_id uuid primary key references public.profiles on delete cascade default auth.uid(),
  kind text not null default 'open' check (kind in ('open', 'focusing', 'away')),
  place text not null default 'Table 1',
  until text not null default '17:00',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- security
-- Row level security: everyone only sees their own rows. Colleagues and the
-- leaderboard come through the functions further down, which share only names.

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.vouchers enable row level security;
alter table public.statuses enable row level security;

revoke all on public.companies, public.profiles, public.sessions, public.vouchers, public.statuses from anon, authenticated;

-- Company names are visible to signed in people; join codes are not.
grant select (id, name) on public.companies to authenticated;
create policy "signed in people see company names" on public.companies for select to authenticated using (true);

-- Your own profile. The company can only change through join_company().
grant select on public.profiles to authenticated;
grant update (name, onboarded, haptics, reminders, show_on_map) on public.profiles to authenticated;
create policy "see own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Your own sessions and vouchers: read only. Changes go through the functions below.
grant select on public.sessions, public.vouchers to authenticated;
create policy "see own sessions" on public.sessions for select to authenticated using (user_id = auth.uid());
create policy "see own vouchers" on public.vouchers for select to authenticated using (user_id = auth.uid());

-- Your own status.
grant select, insert, update on public.statuses to authenticated;
create policy "see own status" on public.statuses for select to authenticated using (user_id = auth.uid());
create policy "add own status" on public.statuses for insert to authenticated with check (user_id = auth.uid());
create policy "edit own status" on public.statuses for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- new accounts

-- Every new sign in gets a profile. A matching work email joins the company right away.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, company_id)
  values (new.id, (select c.id from public.companies c where c.email_domain = lower(split_part(new.email, '@', 2))));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Join a company with its CabFab code. Returns the company name.
create function public.join_company(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_name text;
begin
  select c.id, c.name into v_id, v_name from public.companies c where upper(c.join_code) = upper(trim(p_code));
  if v_id is null then raise exception 'We do not know this code'; end if;
  update public.profiles set company_id = v_id where id = auth.uid();
  return v_name;
end $$;

-- ---------------------------------------------------------------- points

-- The game rules (same as src/lib/rules.ts):
-- deep work / team session: 10 points per full 30 minutes, max 40 a day together
-- walk 10 (15+ min, once a day), break 5 (10+ min, once a day), meeting 15 (20+ min, max 2 a day)
-- "A day" is a day in Amsterdam.
create function public.score_session(p_user uuid, p_activity text, p_started timestamptz, p_ended timestamptz, p_exclude uuid)
returns table (counted boolean, points int, reason text, minutes int)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_min int := floor(extract(epoch from (p_ended - p_started)) / 60);
  v_day date := (p_ended at time zone 'Europe/Amsterdam')::date;
  v_used int;
  v_times int;
  v_pts int;
  v_need int := case p_activity when 'walk' then 15 when 'break' then 10 else 20 end;
  v_limit int := case when p_activity = 'meeting' then 2 else 1 end;
begin
  if p_activity in ('deep_work', 'team_session') then
    if v_min < 30 then
      return query select false, 0, 'too_short'::text, v_min; return;
    end if;
    select coalesce(sum(s.points), 0) into v_used from public.sessions s
    where s.user_id = p_user and s.counted and s.activity in ('deep_work', 'team_session')
      and (s.ended_at at time zone 'Europe/Amsterdam')::date = v_day and s.id is distinct from p_exclude;
    v_pts := least((v_min / 30) * 10, 40 - v_used);
    if v_pts > 0 then
      return query select true, v_pts, null::text, v_min;
    else
      return query select false, 0, 'daily_limit'::text, v_min;
    end if;
    return;
  end if;

  if v_min < v_need then
    return query select false, 0, 'too_short'::text, v_min; return;
  end if;
  select count(*) into v_times from public.sessions s
  where s.user_id = p_user and s.counted and s.activity = p_activity
    and (s.ended_at at time zone 'Europe/Amsterdam')::date = v_day and s.id is distinct from p_exclude;
  if v_times >= v_limit then
    return query select false, 0, 'daily_limit'::text, v_min; return;
  end if;
  return query select true, case p_activity when 'meeting' then 15 when 'walk' then 10 else 5 end, null::text, v_min;
end $$;

-- Tap in.
create function public.check_in(p_activity text, p_spot text, p_meeting jsonb default null)
returns public.sessions
language plpgsql security definer set search_path = '' as $$
declare v public.sessions;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into public.sessions (user_id, activity, spot, meeting)
  values (auth.uid(), p_activity, p_spot, p_meeting) returning * into v;
  return v;
exception when unique_violation then
  raise exception 'You are already checked in';
end $$;

-- "Still outside?" tap again.
create function public.tap_again() returns void
language sql security definer set search_path = '' as $$
  update public.sessions set last_tap_at = now() where user_id = auth.uid() and ended_at is null;
$$;

-- Tap out. The end time can be earlier than now ("I left earlier"), never later.
-- p_auto: nobody tapped out, so the session counts as 30 minutes.
create function public.check_out(p_at timestamptz default null, p_auto boolean default false)
returns public.sessions
language plpgsql security definer set search_path = '' as $$
declare a public.sessions; v_end timestamptz; v_scored timestamptz; r record;
begin
  select * into a from public.sessions where user_id = auth.uid() and ended_at is null for update;
  if not found then raise exception 'You are not checked in'; end if;
  v_end := greatest(a.started_at, least(coalesce(p_at, now()), now()));
  v_scored := case when p_auto then least(v_end, a.started_at + interval '30 minutes') else v_end end;
  select * into r from public.score_session(a.user_id, a.activity, a.started_at, v_scored, a.id);
  update public.sessions s set ended_at = v_end, auto = p_auto, counted = r.counted, points = r.points, reason = r.reason
  where s.id = a.id returning * into a;
  return a;
end $$;

-- "I left earlier": move the end of a finished session earlier and score it again.
create function public.move_end_earlier(p_session uuid, p_at timestamptz)
returns public.sessions
language plpgsql security definer set search_path = '' as $$
declare a public.sessions; r record;
begin
  select * into a from public.sessions where id = p_session and user_id = auth.uid() and ended_at is not null for update;
  if not found then raise exception 'Session not found'; end if;
  if p_at >= a.ended_at or p_at < a.started_at then return a; end if;
  select * into r from public.score_session(a.user_id, a.activity, a.started_at, p_at, a.id);
  update public.sessions s set ended_at = p_at, auto = false, counted = r.counted, points = r.points, reason = r.reason
  where s.id = a.id returning * into a;
  return a;
end $$;

-- Use a coffee voucher (8 stamps = 1 coffee, 50 points = 1 stamp).
create function public.use_voucher() returns public.vouchers
language plpgsql security definer set search_path = '' as $$
declare v_pts int; v_used int; v public.vouchers;
begin
  select coalesce(sum(s.points), 0) into v_pts from public.sessions s where s.user_id = auth.uid() and s.counted;
  select count(*) into v_used from public.vouchers x where x.user_id = auth.uid();
  if (v_pts / 50) / 8 - v_used <= 0 then raise exception 'No coffee voucher ready yet'; end if;
  insert into public.vouchers (user_id) values (auth.uid()) returning * into v;
  return v;
end $$;

-- ---------------------------------------------------------------- social

-- Colleagues from your company who are outside now, or shared a status today.
-- Only first names and what they are doing; people who switched off "Show me" or are Away stay hidden.
create function public.who_is_out()
returns table (id uuid, name text, kind text, place text, until text, activity text, spot text, started_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, coalesce(st.kind, 'open'), st.place, st.until, s.activity, s.spot, s.started_at
  from public.profiles p
  left join public.sessions s on s.user_id = p.id and s.ended_at is null
  left join public.statuses st on st.user_id = p.id
  where p.company_id = (select me.company_id from public.profiles me where me.id = auth.uid())
    and p.id <> auth.uid() and p.show_on_map and p.name <> ''
    and coalesce(st.kind, 'open') <> 'away'
    and (s.id is not null or (st.updated_at at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date)
  order by s.started_at desc nulls last, p.name;
$$;

-- Weekly leaderboard: stamps per person this week (Monday to Sunday, Amsterdam time).
-- A company is listed once 3 colleagues use the app. Small companies' numbers stay hidden,
-- except your own.
create function public.weekly_leaderboard()
returns table (name text, colleagues int, per_person numeric, listed boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  with wk as (
    select date_trunc('week', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam' as start
  ),
  members as (
    select p.company_id, count(*)::int as n from public.profiles p
    where p.company_id is not null and p.name <> '' group by p.company_id
  ),
  pts as (
    select p.company_id, sum(s.points)::numeric as total
    from public.sessions s join public.profiles p on p.id = s.user_id, wk
    where s.counted and s.ended_at >= wk.start group by p.company_id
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

-- ---------------------------------------------------------------- who may call what

revoke execute on function public.handle_new_user(), public.score_session(uuid, text, timestamptz, timestamptz, uuid) from public, anon, authenticated;
revoke execute on function
  public.join_company(text), public.check_in(text, text, jsonb), public.tap_again(), public.check_out(timestamptz, boolean),
  public.move_end_earlier(uuid, timestamptz), public.use_voucher(), public.who_is_out(), public.weekly_leaderboard()
from public, anon;
grant execute on function
  public.join_company(text), public.check_in(text, text, jsonb), public.tap_again(), public.check_out(timestamptz, boolean),
  public.move_end_earlier(uuid, timestamptz), public.use_voucher(), public.who_is_out(), public.weekly_leaderboard()
to authenticated;
