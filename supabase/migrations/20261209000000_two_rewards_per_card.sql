-- v1.1: two rewards per stamp card (from the usability test).
--   4th stamp  -> a free coffee
--   8th stamp  -> a day of unlimited coffee
-- Rewards are used in that order, so the kind follows from how many were used before.
-- Run this once in the Supabase SQL Editor.

alter table public.vouchers
  add column if not exists kind text not null default 'coffee'
  check (kind in ('coffee', 'unlimited_day'));

create or replace function public.use_voucher() returns public.vouchers
language plpgsql security definer set search_path = '' as $$
declare v_pts int; v_stamps int; v_earned int; v_used int; v public.vouchers;
begin
  select coalesce(sum(s.points), 0) into v_pts from public.sessions s where s.user_id = auth.uid() and s.counted;
  v_stamps := v_pts / 50;
  v_earned := (v_stamps / 8) * 2 + case when v_stamps % 8 >= 4 then 1 else 0 end;
  select count(*) into v_used from public.vouchers x where x.user_id = auth.uid();
  if v_earned - v_used <= 0 then raise exception 'No reward ready yet'; end if;
  insert into public.vouchers (user_id, kind)
    values (auth.uid(), case when v_used % 2 = 0 then 'coffee' else 'unlimited_day' end)
    returning * into v;
  return v;
end $$;
