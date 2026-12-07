// Colleagues and invitations, live.
//
// With Supabase: everyone in the building who signed up (people()), and today's
// invites (my_invites()). Invites arrive live through Supabase Realtime; status
// changes and check ins reach other phones through a small "people changed" ping
// on a broadcast channel, with a refresh every 30 seconds as a safety net.
// In sample mode: demo colleagues and a demo invite, kept in memory on this phone.
//
// One shared copy lives in this module, so every screen (and the tab bar badge)
// reads the same list without opening its own connection.
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { ACTIVITIES, type ActivityId } from './rules';
import { SPOTS } from './spots';
import { online, supabase } from './supabase';

export type Kind = 'open' | 'focusing' | 'away';
export type What = 'walk' | 'coffee' | 'work_outside' | 'join';
export type Person = {
  id: string;
  name: string;
  company: string | null;
  sameCompany: boolean;
  kind: Kind;
  outside: boolean; // checked in right now
  until: string | null;
  line: string; // "Deep work · Table 1 · until 17:00"
};
export type Invite = {
  id: string;
  plan: string;
  mine: boolean; // you sent it
  from: { id: string; name: string };
  to: { id: string; name: string };
  what: What;
  at: string | null;
  place: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: number;
  going: string[]; // said "I'm in" to the same plan
};

export const STATUS_LABEL = { open: 'Open to join', focusing: 'Focusing', away: 'Away' } as const;
export const WHAT_LABEL: Record<What, string> = { walk: 'Walk', coffee: 'Coffee', work_outside: 'Work outside', join: 'Joining you' };
export const WHAT_FROM_LABEL: Record<string, What> = { Walk: 'walk', Coffee: 'coffee', 'Work outside': 'work_outside' };

// "Coffee at 16:00", "Walk at 15:00 · Park"
export const planLine = (i: Pick<Invite, 'what' | 'at' | 'place'>) =>
  [i.what === 'join' ? 'On the way to join you' : `${WHAT_LABEL[i.what]}${i.at === 'Now' ? ' now' : i.at ? ` at ${i.at}` : ''}`, i.place].filter(Boolean).join(' · ');

// ---------------------------------------------------------------- sample mode

const DEMO_PEOPLE: Person[] = [
  { id: 'demo-lena', name: 'Lena', company: 'Fabrik Studio', sameCompany: true, kind: 'open', outside: true, until: '17:00', line: 'Deep work · Table 1 · until 17:00' },
  { id: 'demo-mara', name: 'Mara', company: 'Fabrik Studio', sameCompany: true, kind: 'focusing', outside: true, until: '16:00', line: 'Deep work · Table 4 · until 16:00' },
  { id: 'demo-justin', name: 'Justin', company: 'Studio Noord', sameCompany: false, kind: 'away', outside: false, until: null, line: 'Inside today' },
];
const demoInvite = (): Invite => ({
  id: 'demo-invite',
  plan: 'demo-plan',
  mine: false,
  from: { id: 'demo-justin', name: 'Justin' },
  to: { id: 'me', name: 'You' },
  what: 'coffee',
  at: '15:00',
  place: 'Park',
  status: 'pending',
  createdAt: Date.now(),
  going: ['Lena'],
});

// ---------------------------------------------------------------- shared state

type Snapshot = { people: Person[] | null; invites: Invite[] | null; me: string | null };
let snap: Snapshot = online ? { people: null, invites: null, me: null } : { people: DEMO_PEOPLE, invites: [demoInvite()], me: 'me' };
const listeners = new Set<() => void>();
const set = (patch: Partial<Snapshot>) => {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

// Someone invited you: the toast in the layout shows it.
const arrivals = new Set<(i: Invite) => void>();
export const onInviteArrived = (f: (i: Invite) => void) => {
  arrivals.add(f);
  return () => {
    arrivals.delete(f);
  };
};

// ---------------------------------------------------------------- loading

type PersonRow = { id: string; name: string; company: string | null; same_company: boolean; kind: string; place: string | null; until: string | null; activity: string | null; spot: string | null; outside: boolean };
type InviteRow = { id: string; plan_id: string; mine: boolean; from_id: string; from_name: string; to_id: string; to_name: string; what: What; at_time: string | null; place: string | null; status: Invite['status']; created_at: string; going: string[] };

function toPerson(r: PersonRow): Person {
  const kind = (['open', 'focusing', 'away'].includes(r.kind) ? r.kind : 'away') as Kind;
  const what = r.activity ? ACTIVITIES[r.activity as ActivityId]?.label ?? 'Outside' : null;
  const where = (r.spot && SPOTS[r.spot]?.name) || r.place;
  const line =
    kind === 'away' && !r.outside
      ? r.company ?? 'Inside today'
      : [what ?? (kind === 'focusing' ? 'Focusing' : 'Open to join'), where, r.until ? `until ${r.until}` : null].filter(Boolean).join(' · ');
  return { id: r.id, name: r.name, company: r.company, sameCompany: r.same_company, kind, outside: r.outside, until: r.until, line };
}

const ms = (t: string) => new Date(t.replace(/(\.\d{3})\d+/, '$1')).getTime();
function toInvite(r: InviteRow): Invite {
  return {
    id: r.id,
    plan: r.plan_id,
    mine: r.mine,
    from: { id: r.from_id, name: r.from_name },
    to: { id: r.to_id, name: r.to_name },
    what: r.what,
    at: r.at_time,
    place: r.place,
    status: r.status,
    createdAt: ms(r.created_at),
    going: r.going ?? [],
  };
}

async function loadPeople() {
  if (!supabase) return;
  const { data, error } = await supabase.rpc('people');
  if (error) console.warn('Supabase people:', error.message);
  else set({ people: (data as PersonRow[]).map(toPerson) });
}

async function loadInvites() {
  if (!supabase) return;
  const before = new Set((snap.invites ?? []).map((i) => i.id));
  const first = snap.invites === null;
  const { data, error } = await supabase.rpc('my_invites');
  if (error) {
    console.warn('Supabase invites:', error.message);
    return;
  }
  const list = (data as InviteRow[]).map(toInvite);
  set({ invites: list });
  if (!first) list.filter((i) => !i.mine && i.status === 'pending' && !before.has(i.id)).forEach((i) => arrivals.forEach((f) => f(i)));
}

export const refreshSocial = () => Promise.all([loadPeople(), loadInvites()]);

// ---------------------------------------------------------------- live connection

let started = false;
let channels: RealtimeChannel[] = [];
let timer: ReturnType<typeof setInterval> | null = null;
let peopleChannel: RealtimeChannel | null = null;

function stop() {
  channels.forEach((c) => supabase?.removeChannel(c));
  channels = [];
  peopleChannel = null;
  if (timer) clearInterval(timer);
  timer = null;
  if (!online) return;
  set({ people: null, invites: null, me: null });
}

async function start() {
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  const me = data.user?.id ?? null;
  if (!me || me === snap.me) return;
  stop();
  set({ me });
  await refreshSocial();

  // Invites you send or get. Row level security makes sure you only hear about your own.
  const inv = supabase
    .channel(`invites-${me}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'invitations' }, () => loadInvites())
    .subscribe();
  // "Somebody changed their status or checked in": refresh the people list.
  peopleChannel = supabase
    .channel('people')
    .on('broadcast', { event: 'changed' }, () => loadPeople())
    .subscribe();
  channels = [inv, peopleChannel];
  timer = setInterval(refreshSocial, 30000);
}

// Calls to start() run one after another, so two never open the same channels.
let queue: Promise<void> = Promise.resolve();
const startSoon = () => {
  queue = queue.then(start).catch((e) => console.warn('Supabase live:', e));
};

function ensureStarted() {
  if (started || !supabase) return;
  started = true;
  startSoon();
  supabase.auth.onAuthStateChange((event) => {
    // Supabase advises not to await other calls inside this callback.
    if (event === 'SIGNED_OUT') setTimeout(stop, 0);
    else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(startSoon, 0);
  });
  AppState.addEventListener('change', (s) => {
    if (s === 'active' && snap.me) refreshSocial();
  });
}

// Tell everyone's app that your status or check in changed.
export function pingPeople() {
  peopleChannel?.send({ type: 'broadcast', event: 'changed', payload: {} });
}

// ---------------------------------------------------------------- hooks

export function useSocial() {
  useEffect(ensureStarted, []);
  const s = useSyncExternalStore(subscribe, () => snap, () => snap);
  return { people: s.people ?? [], invites: s.invites ?? [], loading: s.people === null, me: s.me };
}

// Invites waiting for your answer.
export function usePendingInvites() {
  const { invites } = useSocial();
  return invites.filter((i) => !i.mine && i.status === 'pending');
}

// ---------------------------------------------------------------- actions

export async function sendInvite(to: Person[], what: What, at: string | null, place: string | null): Promise<string | null> {
  if (!supabase) {
    const plan = `demo-${Date.now()}`;
    const made: Invite[] = to.map((p, n) => ({
      id: `${plan}-${n}`, plan, mine: true, from: { id: 'me', name: 'You' }, to: { id: p.id, name: p.name }, what, at, place, status: 'pending', createdAt: Date.now(), going: [],
    }));
    set({ invites: [...made, ...(snap.invites ?? [])] });
    return null;
  }
  const { error } = await supabase.rpc('send_invite', { p_to: to.map((p) => p.id), p_what: what, p_at: at, p_place: place });
  if (error) return error.message;
  await loadInvites();
  return null;
}

export async function answerInvite(id: string, yes: boolean): Promise<string | null> {
  // Show the answer straight away; the server confirms a moment later.
  set({ invites: (snap.invites ?? []).map((i) => (i.id === id ? { ...i, status: yes ? 'accepted' : 'declined' } : i)) });
  if (!supabase) return null;
  const { error } = await supabase.rpc('answer_invite', { p_id: id, p_yes: yes });
  await loadInvites();
  return error ? error.message : null;
}

export async function cancelPlan(plan: string): Promise<string | null> {
  set({ invites: (snap.invites ?? []).map((i) => (i.plan === plan && i.mine ? { ...i, status: 'cancelled' } : i)) });
  if (!supabase) return null;
  const { error } = await supabase.rpc('cancel_plan', { p_plan: plan });
  await loadInvites();
  return error ? error.message : null;
}

// Sample mode only: put the demo invite back (the "All screens" page uses it).
export function resetDemoInvite() {
  if (online) return;
  set({ invites: [demoInvite(), ...(snap.invites ?? []).filter((i) => i.id !== 'demo-invite')] });
}
