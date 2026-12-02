// Colleagues for the social screens: demo people in sample mode, real ones with Supabase.
import { useEffect, useState } from 'react';
import { ACTIVITIES, type ActivityId } from './rules';
import { SPOTS } from './spots';
import { online, supabase } from './supabase';

export type Colleague = { name: string; state: 'Open to join' | 'Focusing' | 'Planned'; line: string; action: string };

export const COLLEAGUES: Colleague[] = [
  { name: 'Lena', state: 'Open to join', line: 'Deep work · Table 1 · until 17:00', action: 'Join Lena' },
  { name: 'Mara', state: 'Focusing', line: 'Deep work · Table 4 · until 16:00', action: 'Plan a walk after' },
  { name: 'Justin', state: 'Planned', line: 'Coffee walk · 15:00 · 2 spots left', action: "I'm in" },
];

export const STATUS_LABEL = { open: 'Open to join', focusing: 'Focusing', away: 'Away' } as const;

export const WALK_LINES = ['Today · 15:00 · 20 min', 'Meeting point: Binckhaven park entrance'];

// Colleagues outside right now. With Supabase: real people from your company,
// refreshed every 30 seconds. In sample mode: the demo colleagues above.

export type OutNow = Colleague & { id: string; kind: 'open' | 'focusing' };

type Row = { id: string; name: string; kind: string; place: string | null; until: string | null; activity: string | null; spot: string | null };

function toColleague(r: Row): OutNow {
  const kind = r.kind === 'focusing' ? 'focusing' : 'open';
  const what = r.activity ? ACTIVITIES[r.activity as ActivityId]?.label ?? 'Outside' : 'Outside';
  const where = (r.spot && SPOTS[r.spot]?.name) || r.place || 'outside';
  const line = [what, where, r.until ? `until ${r.until}` : null].filter(Boolean).join(' · ');
  return {
    id: r.id,
    name: r.name,
    kind,
    state: kind === 'focusing' ? 'Focusing' : 'Open to join',
    line,
    action: kind === 'focusing' ? 'Plan a walk after' : `Join ${r.name}`,
  };
}

export function useColleagues(): { list: (Colleague & { id?: string })[]; loading: boolean } {
  const [list, setList] = useState<OutNow[] | null>(null);
  useEffect(() => {
    if (!online) return;
    let alive = true;
    const load = async () => {
      const { data, error } = await supabase!.rpc('who_is_out');
      if (!alive) return;
      if (error) console.warn('Supabase:', error.message);
      else setList((data as Row[]).map(toColleague));
    };
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  if (!online) return { list: COLLEAGUES, loading: false };
  return { list: list ?? [], loading: list === null };
}
