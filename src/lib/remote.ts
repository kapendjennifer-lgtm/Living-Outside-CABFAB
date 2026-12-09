// Reading and writing the signed in person's data in Supabase.
// The store (store.tsx) calls these; screens never talk to Supabase directly,
// except the social and leaderboard hooks in people.ts and leaderboard.ts.
import type { ActivityId, Earned } from './rules';
import { supabase, type ProfileRow, type SessionRow } from './supabase';

// Postgres sends microseconds; keep milliseconds so every JS engine reads it.
const ms = (t: string) => new Date(t.replace(/(\.\d{3})\d+/, '$1')).getTime();

export type RemoteSession = { id: string; activity: ActivityId; spot: string; startedAt: number; lastTapAt: number; meeting?: any };
export type RemoteData = {
  account: { email: string; name: string; company: string | null };
  onboarded: boolean;
  settings: { haptics: boolean; reminders: boolean; showOnMap: boolean };
  active: RemoteSession | null;
  earned: Earned[];
  log: { id: string; activity: ActivityId; startedAt: number; endedAt: number; points: number; auto: boolean }[];
  vouchersUsed: number[];
  status: { kind: 'open' | 'focusing' | 'away'; where: string; until: string } | null;
};

export function sessionFromRow(r: SessionRow): RemoteSession {
  return {
    id: r.id,
    activity: r.activity as ActivityId,
    spot: r.spot,
    startedAt: ms(r.started_at),
    lastTapAt: ms(r.last_tap_at),
    meeting: r.meeting ?? undefined,
  };
}

// Everything the app shows about you, in one go.
export async function loadAll(): Promise<RemoteData | null> {
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  const [profile, sessions, vouchers, status] = await Promise.all([
    supabase.from('profiles').select('id, name, onboarded, haptics, reminders, show_on_map, company:companies(name)').eq('id', user.id).single(),
    supabase.from('sessions').select('*').order('started_at'),
    supabase.from('vouchers').select('used_at').order('used_at'),
    supabase.from('statuses').select('kind, place, until').maybeSingle(),
  ]);
  const err = profile.error ?? sessions.error ?? vouchers.error ?? status.error;
  if (err) throw err;

  const p = profile.data as unknown as ProfileRow;
  const rows = (sessions.data ?? []) as SessionRow[];
  const ended = rows.filter((r) => r.ended_at).sort((a, b) => ms(a.ended_at!) - ms(b.ended_at!));
  const open = rows.find((r) => !r.ended_at);

  return {
    account: { email: user.email ?? '', name: p.name, company: p.company?.name ?? null },
    onboarded: p.onboarded,
    settings: { haptics: p.haptics, reminders: p.reminders, showOnMap: p.show_on_map },
    active: open ? sessionFromRow(open) : null,
    earned: ended
      .filter((r) => r.counted)
      .map((r) => ({ activity: r.activity as ActivityId, at: ms(r.ended_at!), points: r.points, minutes: Math.floor((ms(r.ended_at!) - ms(r.started_at)) / 60000) })),
    log: ended.map((r) => ({ id: r.id, activity: r.activity as ActivityId, startedAt: ms(r.started_at), endedAt: ms(r.ended_at!), points: r.counted ? r.points : 0, auto: r.auto })),
    vouchersUsed: (vouchers.data ?? []).map((v: { used_at: string }) => ms(v.used_at)),
    status: status.data ? { kind: status.data.kind, where: status.data.place, until: status.data.until } : null,
  };
}

// Turns a Supabase error into a short sentence for the screen.
export function friendly(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/rate limit/i.test(m)) return 'Too many emails in a short time. Wait a few minutes and try again.';
  if (/expired|invalid/i.test(m) && /token|otp|code/i.test(m)) return 'That code did not work. Check it, or ask for a new one.';
  if (/network|fetch/i.test(m)) return 'No connection. Check your internet and try again.';
  return m;
}
