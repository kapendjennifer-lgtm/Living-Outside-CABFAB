-- Outside Office: real colleagues, live status and invitations.
-- Run this once, after 20261130000000_outside_office.sql:
-- Supabase > SQL Editor > New query, paste this whole file, press Run.
--
-- What is in here:
--   people()        everyone in the building who signed up, with their live status
--   invitations     "Walk at 16:00?" from one person to another, with an answer
--   send_invite()   send a plan to one or more people
--   answer_invite() "I'm in" or "Not now"
--   cancel_plan()   take back a plan you sent
--   my_invites()    today's invites you sent or got, with names
-- The app listens to invitations live (Supabase Realtime), so an invite pops up
-- on the other phone within a second.

-- ---------------------------------------------------------------- people

-- Everyone in Caballero Fabriek who has a name, except you and people who
-- switched off "Show me" in Account. Your own company comes first.
-- kind: the status they shared today. Without one: checked in for deep work
-- means focusing, any other check in means open to join, otherwise away.
create function public.people()
returns table (
  id uuid, name text, company text, same_company boolean,
  kind text, place text, until text,
  activity text, spot text, outside boolean
)
language sql stable security definer set search_path = '' as $$
  with me as (select m.company_id from public.profiles m where m.id = auth.uid()),
  today as (select (now() at time zone 'Europe/Amsterdam')::date as d)
  select p.id, p.name, c.name,
    coalesce(p.company_id = (select company_id from me), false),
    case
      when st.user_id is not null and (st.updated_at at time zone 'Europe/Amsterdam')::date = (select d from today) then st.kind
      when s.id is not null and s.activity = 'deep_work' then 'focusing'
      when s.id is not null then 'open'
      else 'away'
    end,
    st.place, st.until, s.activity, s.spot, s.id is not null
  from public.profiles p
  left join public.companies c on c.id = p.company_id
  left join public.sessions s on s.user_id = p.id and s.ended_at is null
  left join public.statuses st on st.user_id = p.id
  where auth.uid() is not null
    and p.id <> auth.uid() and p.show_on_map and p.name <> ''
  order by 4 desc, (s.id is not null) desc, p.name;
$$;

-- ---------------------------------------------------------------- invitations

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,           -- one plan sent to several people shares this
  from_id uuid not null references public.profiles on delete cascade,
  to_id uuid not null references public.profiles on delete cascade,
  what text not null check (what in ('walk', 'coffee', 'work_outside', 'join')),
  at_time text check (char_length(at_time) <= 10),   -- e.g. 16:00
  place text check (char_length(place) <= 40),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  check (from_id <> to_id)
);
create index invitations_to on public.invitations (to_id, created_at desc);
create index invitations_from on public.invitations (from_id, created_at desc);
create index invitations_plan on public.invitations (plan_id);

-- You see the invites you sent and the ones you got. Changes go through the functions below.
alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select on public.invitations to authenticated;
create policy "see own invites" on public.invitations for select to authenticated
  using (from_id = auth.uid() or to_id = auth.uid());

-- Live updates: new invites and answers reach the other phone right away.
alter publication supabase_realtime add table public.invitations;

-- Send a plan. Returns the plan id. At most 10 people at once and 40 invites a day.
create function public.send_invite(p_to uuid[], p_what text, p_at text default null, p_place text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_plan uuid := gen_random_uuid(); v_today int; v_n int;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_to is null or cardinality(p_to) = 0 then raise exception 'Pick someone to invite'; end if;
  if cardinality(p_to) > 10 then raise exception 'Invite at most 10 people at once'; end if;
  select count(*) into v_today from public.invitations i
  where i.from_id = auth.uid() and i.created_at > now() - interval '1 day';
  if v_today + cardinality(p_to) > 40 then raise exception 'That is a lot of invites today. Try again tomorrow'; end if;

  insert into public.invitations (plan_id, from_id, to_id, what, at_time, place)
  select v_plan, auth.uid(), p.id, p_what, p_at, p_place
  from public.profiles p
  where p.id = any (p_to) and p.id <> auth.uid() and p.name <> '';
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'We could not find those colleagues'; end if;
  return v_plan;
end $$;

-- "I'm in" (true) or "Not now" (false). You can change your mind until it is cancelled.
create function public.answer_invite(p_id uuid, p_yes boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.invitations
  set status = case when p_yes then 'accepted' else 'declined' end, answered_at = now()
  where id = p_id and to_id = auth.uid() and status <> 'cancelled';
  if not found then raise exception 'This invite is not open any more'; end if;
end $$;

-- Take back a plan you sent.
create function public.cancel_plan(p_plan uuid)
returns void
language sql security definer set search_path = '' as $$
  update public.invitations set status = 'cancelled', answered_at = now()
  where plan_id = p_plan and from_id = auth.uid() and status in ('pending', 'accepted');
$$;

-- Today's invites (Amsterdam day) you sent or got, newest first, with names.
-- going: who said "I'm in" to the same plan.
create function public.my_invites()
returns table (
  id uuid, plan_id uuid, mine boolean,
  from_id uuid, from_name text, to_id uuid, to_name text,
  what text, at_time text, place text, status text, created_at timestamptz, going text[]
)
language sql stable security definer set search_path = '' as $$
  select i.id, i.plan_id, i.from_id = auth.uid(),
    i.from_id, f.name, i.to_id, t.name,
    i.what, i.at_time, i.place, i.status, i.created_at,
    array(
      select p.name from public.invitations j join public.profiles p on p.id = j.to_id
      where j.plan_id = i.plan_id and j.status = 'accepted' order by j.answered_at
    )
  from public.invitations i
  join public.profiles f on f.id = i.from_id
  join public.profiles t on t.id = i.to_id
  where (i.from_id = auth.uid() or i.to_id = auth.uid())
    and (i.created_at at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date
  order by i.created_at desc;
$$;

-- ---------------------------------------------------------------- who may call what

revoke execute on function
  public.people(), public.send_invite(uuid[], text, text, text), public.answer_invite(uuid, boolean),
  public.cancel_plan(uuid), public.my_invites()
from public, anon;
grant execute on function
  public.people(), public.send_invite(uuid[], text, text, text), public.answer_invite(uuid, boolean),
  public.cancel_plan(uuid), public.my_invites()
to authenticated;
