// App state behind one hook, useStore().
// With Supabase set up (.env.local), you sign in and everything is saved in the database:
// the phone updates the screen right away, then the server scores the points and the
// app takes the server's numbers. Without Supabase ("sample mode") it all stays on this phone.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { setHaptics } from './feedback';
import { friendly, loadAll, sessionFromRow, type RemoteData } from './remote';
import { online, supabase, type SessionRow } from './supabase';
import { SPOTS } from './spots';
import { AUTO_END_CREDIT_MIN, rewardKind, rewardsEarned, scoreSession, stampsFromPoints, type ActivityId, type RewardKind, type Earned, type Outcome } from './rules';

export type Meeting = { host: boolean; people: string[]; endsAt: number };
export type ActiveSession = { id?: string; activity: ActivityId; spot: string; startedAt: number; lastTapAt: number; meeting?: Meeting };
export type Finished = Outcome & {
  id?: string; // the session in the database
  activity: ActivityId;
  spot: string;
  startedAt: number;
  endedAt: number;
  auto: boolean; // ended by the app because nobody tapped out
  newStamp: boolean;
};
// auto: the app ended it because nobody tapped out. id: the session in the database.
export type LogEntry = { id?: string; activity: ActivityId; startedAt: number; endedAt: number; points: number; auto?: boolean };
export type StatusKind = 'open' | 'focusing' | 'away';
export type Social = {
  status: { kind: StatusKind; where: string; until: string };
  joining: string | null; // colleague you're walking over to (invites live in people.ts)
};

type State = {
  onboarded: boolean;
  active: ActiveSession | null;
  earned: Earned[]; // every counted session
  log: LogEntry[]; // every finished session, counted or not (for "Today outside")
  lastOutcome: Finished | null;
  vouchersUsed: number[]; // when each voucher was used
  social: Social;
  settings: Settings;
  account: Account | null; // who is signed in (Supabase only)
  reviewed: number[]; // auto-ended sessions you said "Looks right" to (their startedAt)
};
export type Account = { email: string; name: string; company: string | null };
export type Settings = { haptics: boolean; reminders: boolean; showOnMap: boolean };

const initialSocial: Social = {
  status: { kind: 'open', where: 'Table 1', until: '17:00' },
  joining: null,
};
const initial: State = { onboarded: false, active: null, earned: [], log: [], lastOutcome: null, vouchersUsed: [], social: initialSocial, settings: { haptics: true, reminders: true, showOnMap: true }, account: null, reviewed: [] };
const KEY = 'outside-office/v3';

type Api = State & {
  name: string;
  online: boolean; // talking to Supabase (false = sample mode)
  signedIn: boolean;
  needsProfile: boolean; // signed in, but no name or company yet
  sendCode: (email: string) => Promise<string | null>; // returns an error sentence, or null when it worked
  verifyCode: (email: string, code: string) => Promise<string | null>;
  signInWithPassword: (email: string, password: string) => Promise<string | null>; // testing, no email needed
  saveProfile: (name: string, companyCode?: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  linkError: string | null; // the "Sign in" link from the email did not work
  refresh: () => Promise<void>;
  points: number; // all-time total
  stamps: number; // all-time stamps (50 points each)
  vouchersReady: number; // rewards earned (4th and 8th stamp of each card) not yet used
  nextVoucher: RewardKind; // what the next voucher to use is: a free coffee or an unlimited day
  lastVoucher: RewardKind | null; // what the most recently used voucher was
  stampKinds: ActivityId[]; // which activity filled each stamp, oldest first
  streak: number; // days in a row with time outside
  setSetting: (patch: Partial<Settings>) => void;
  ready: boolean;
  finishOnboarding: () => void;
  checkIn: (activity: ActivityId, spot: string, meeting?: Meeting) => void;
  tapAgain: () => void; // "Still outside?" tap keeps your table
  checkOut: (opts?: { at?: number; auto?: boolean }) => Finished | null;
  moveEndEarlier: (at: number) => void;
  editEnd: (startedAt: number, at: number) => void; // move any finished session's end earlier (Overview)
  markReviewed: (startedAt: number) => void; // "Looks right" on an auto-ended session
  useVoucher: () => void;
  setSocial: (patch: Partial<Social>) => void;
  devShiftStart: (minutes: number) => void; // testing aid: pretend the session started earlier
  loadDemo: (points?: number) => void;
  simulate: (activity: ActivityId, minutes: number, auto?: boolean) => void; // testing: a finished session
  startAgo: (activity: ActivityId, minutes: number) => void; // testing: a session that began earlier
  reset: () => void;
};

const Ctx = createContext<Api | null>(null);
const DAY = 24 * 60 * 60000;

// The activity whose points completed each 50-point stamp.
function stampKinds(earned: Earned[]): ActivityId[] {
  const out: ActivityId[] = [];
  let total = 0;
  for (const e of earned) {
    const before = Math.floor(total / 50);
    total += e.points;
    for (let i = before; i < Math.floor(total / 50); i++) out.push(e.activity);
  }
  return out;
}

function streak(log: LogEntry[]): number {
  const days = new Set(log.map((l) => new Date(l.endedAt).toDateString()));
  let d = Date.now();
  if (!days.has(new Date(d).toDateString())) d -= DAY; // today not done yet: count up to yesterday
  let n = 0;
  while (days.has(new Date(d).toDateString())) {
    n++;
    d -= DAY;
  }
  return n;
}

// Demo history matching the Figma home: cup, starburst-ish walk, laptop, cup, group, then 30 points.
const DEMO_KINDS: ActivityId[] = ['break', 'walk', 'deep_work', 'break', 'meeting', 'team_session', 'walk', 'deep_work'];
function demoEarned(pts: number): Earned[] {
  const out: Earned[] = [];
  const t = Date.now() - 14 * DAY;
  for (let i = 0; pts > 0; i++) {
    const p = Math.min(50, pts);
    out.push({ activity: DEMO_KINDS[i % DEMO_KINDS.length], at: t + i * DAY, points: p, minutes: 0 });
    pts -= p;
  }
  return out;
}
function demoLog(): LogEntry[] {
  return [1, 2].map((d) => ({ activity: 'deep_work' as ActivityId, startedAt: Date.now() - d * DAY - 60 * MIN, endedAt: Date.now() - d * DAY, points: 0 }));
}
const MIN = 60000;

function finish(state: State, a: ActiveSession, endedAt: number, auto: boolean, history: Earned[], basePoints: number): { outcome: Finished; earned: Earned[]; points: number } {
  // A session nobody tapped out of counts as 30 minutes.
  const scoredEnd = auto ? Math.min(endedAt, a.startedAt + AUTO_END_CREDIT_MIN * MIN) : endedAt;
  const o = scoreSession(a.activity, a.startedAt, scoredEnd, history);
  const gained = o.counted ? o.points : 0;
  const newStamp = stampsFromPoints(basePoints + gained) > stampsFromPoints(basePoints);
  const earned = o.counted ? [...history, { activity: a.activity, at: endedAt, points: gained, minutes: o.minutes }] : history;
  return { outcome: { ...o, activity: a.activity, spot: a.spot, startedAt: a.startedAt, endedAt, auto, newStamp }, earned, points: gained };
}

// Where the email's "Sign in" link should come back to. On the web that is this
// site (including /Living-Outside-CABFAB on GitHub Pages), in the app the app itself.
function signInReturnUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}${process.env.EXPO_PUBLIC_BASE_URL ?? ''}/sign-in`;
  return Linking.createURL('sign-in');
}

// The "Sign in" link in Supabase's email opens the app (or the web page) with the
// sign in inside the address: #access_token=…&refresh_token=… (or ?code=…).
// Returns true when it signed someone in, or an error sentence.
async function takeSignInLink(url: string | null): Promise<true | string | null> {
  if (!supabase || !url || !/access_token|[?&]code=|error_description/.test(url)) return null;
  const params = new URLSearchParams(url.split(/[#?]/).slice(1).join('&'));
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.history.replaceState(null, '', window.location.pathname);
  if (params.get('error_description')) return params.get('error_description')!.replace(/\+/g, ' ');
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  const code = params.get('code');
  const { error } = access_token && refresh_token
    ? await supabase.auth.setSession({ access_token, refresh_token })
    : code
      ? await supabase.auth.exchangeCodeForSession(code)
      : { error: null };
  return error ? friendly(error) : true;
}

// Puts the server's copy of your data into the app state.
function merge(s: State, d: RemoteData): State {
  return {
    ...s,
    account: d.account,
    onboarded: d.onboarded,
    settings: d.settings,
    active: d.active,
    earned: d.earned,
    log: d.log,
    vouchersUsed: d.vouchersUsed,
    social: d.status ? { ...s.social, status: d.status } : s.social,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const latest = useRef(state);
  latest.current = state;

  // Server calls run one after another, so a check out never overtakes its check in.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const send = (job: () => Promise<void>) => {
    if (!supabase || !signedIn) return; // sample mode: the phone is all there is
    queue.current = queue.current.then(job).catch((e) => {
      console.warn('Supabase:', friendly(e));
      return refresh(); // something went wrong: show what the server has
    });
  };

  const refresh = async () => {
    try {
      const d = await loadAll();
      if (d) setState((s) => merge(s, d));
    } catch (e) {
      console.warn('Supabase:', friendly(e)); // offline: keep what's on the phone
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          setState({ ...initial, ...saved, reviewed: saved.reviewed ?? [], settings: { ...initial.settings, ...(saved.settings ?? {}) } });
        }
        if (supabase) {
          // Opened from the email's "Sign in" link?
          const link = await takeSignInLink(await Linking.getInitialURL());
          if (typeof link === 'string') setLinkError(link);
          if (link === true) {
            await AsyncStorage.removeItem(KEY);
            setState(initial); // a fresh sign in: don't keep someone else's data
          }
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            setSignedIn(true);
            await refresh();
          } else {
            setState(initial); // nobody signed in: don't show someone else's data
          }
        }
      } finally {
        setReady(true);
      }
    })();
    // Signed out on the server (or the sign in expired): back to the sign in screen.
    const sub = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSignedIn(false);
        setState(initial);
      }
    });
    // The link can also arrive while the app is already open.
    const linkSub = Linking.addEventListener('url', async ({ url }) => {
      const link = await takeSignInLink(url);
      if (typeof link === 'string') setLinkError(link);
      if (link === true) {
        setLinkError(null);
        await AsyncStorage.removeItem(KEY);
        setState(initial);
        await refresh();
        setSignedIn(true);
      }
    });
    return () => {
      sub?.data.subscription.unsubscribe();
      linkSub.remove();
    };
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  useEffect(() => setHaptics(state.settings.haptics), [state.settings.haptics]);

  const points = state.earned.reduce((n, e) => n + e.points, 0);
  const stamps = stampsFromPoints(points);
  const acc = state.account;

  // The server's result for a finished session replaces the phone's guess.
  const takeServerOutcome = (row: SessionRow) =>
    setState((s) => {
      const o = s.lastOutcome;
      if (!o) return s;
      // s.earned already holds the server's list (refresh ran first), including this session.
      const base = s.earned.reduce((n, e) => n + e.points, 0) - (row.counted ? row.points : 0);
      const minutes = o.minutes;
      const outcome: Finished = row.counted
        ? { ...o, id: row.id, counted: true, points: row.points, minutes, newStamp: stampsFromPoints(base + row.points) > stampsFromPoints(base) }
        : { ...o, id: row.id, counted: false, reason: (row.reason ?? 'too_short') as 'too_short' | 'daily_limit', minutes, newStamp: false };
      return { ...s, lastOutcome: outcome };
    });

  const api: Api = {
    ...state,
    name: online ? acc?.name || 'there' : 'Alex',
    online,
    signedIn,
    needsProfile: online && signedIn && (!acc?.name || !acc.company),
    points,
    stamps,
    vouchersReady: Math.max(0, rewardsEarned(stamps) - state.vouchersUsed.length),
    nextVoucher: rewardKind(state.vouchersUsed.length),
    lastVoucher: state.vouchersUsed.length ? rewardKind(state.vouchersUsed.length - 1) : null,
    stampKinds: stampKinds(state.earned),
    streak: streak(state.log),
    ready,
    linkError,

    sendCode: async (email) => {
      if (!supabase) return 'Supabase is not set up yet';
      setLinkError(null);
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        // Where the email's "Sign in" link comes back to: this app's sign in screen.
        options: { shouldCreateUser: true, emailRedirectTo: signInReturnUrl() },
      });
      return error ? friendly(error) : null;
    },
    verifyCode: async (email, code) => {
      if (!supabase) return 'Supabase is not set up yet';
      const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
      if (error) return friendly(error);
      await AsyncStorage.removeItem(KEY);
      setState(initial);
      await refresh();
      setSignedIn(true);
      return null;
    },
    // For testing without email: the account is made in Supabase (Authentication > Users > Add user).
    signInWithPassword: async (email, password) => {
      if (!supabase) return 'Supabase is not set up yet';
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) return /invalid login/i.test(error.message) ? 'That email and password do not match.' : friendly(error);
      await AsyncStorage.removeItem(KEY);
      setState(initial);
      await refresh();
      setSignedIn(true);
      return null;
    },
    saveProfile: async (name, companyCode) => {
      if (!supabase) return 'Supabase is not set up yet';
      const uid = (await supabase.auth.getUser()).data.user?.id;
      if (!uid) return 'Please sign in again';
      if (companyCode?.trim()) {
        const { error } = await supabase.rpc('join_company', { p_code: companyCode });
        if (error) return friendly(error);
      }
      const { error } = await supabase.from('profiles').update({ name: name.trim() }).eq('id', uid);
      if (error) return friendly(error);
      await refresh();
      return null;
    },
    signOut: async () => {
      await supabase?.auth.signOut();
      await AsyncStorage.removeItem(KEY);
      setSignedIn(false);
      setState(initial);
    },
    refresh,

    setSetting: (patch) => {
      setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
      send(async () => {
        const uid = (await supabase!.auth.getUser()).data.user?.id;
        const cols = { haptics: patch.haptics, reminders: patch.reminders, show_on_map: patch.showOnMap };
        const { error } = await supabase!.from('profiles').update(JSON.parse(JSON.stringify(cols))).eq('id', uid!);
        if (error) throw error;
      });
    },
    finishOnboarding: () => {
      setState((s) => ({ ...s, onboarded: true }));
      send(async () => {
        const uid = (await supabase!.auth.getUser()).data.user?.id;
        const { error } = await supabase!.from('profiles').update({ onboarded: true }).eq('id', uid!);
        if (error) throw error;
      });
    },
    checkIn: (activity, spot, meeting) => {
      setState((s) => ({ ...s, active: { activity, spot, startedAt: Date.now(), lastTapAt: Date.now(), meeting }, lastOutcome: null }));
      send(async () => {
        const { data, error } = await supabase!.rpc('check_in', { p_activity: activity, p_spot: spot, p_meeting: meeting ?? null });
        if (error) throw error;
        const row = sessionFromRow(data as SessionRow);
        setState((s) => (s.active && !s.active.id ? { ...s, active: { ...s.active, id: row.id, startedAt: row.startedAt, lastTapAt: row.lastTapAt } } : s));
      });
    },
    tapAgain: () => {
      setState((s) => (s.active ? { ...s, active: { ...s.active, lastTapAt: Date.now() } } : s));
      send(async () => {
        const { error } = await supabase!.rpc('tap_again');
        if (error) throw error;
      });
    },
    checkOut: ({ at = Date.now(), auto = false } = {}) => {
      const a = state.active;
      if (!a) return null;
      const r = finish(state, a, at, auto, state.earned, points);
      setState((s) => ({
        ...s,
        active: null,
        lastOutcome: r.outcome,
        earned: r.earned,
        log: [...s.log, { id: a.id, activity: a.activity, startedAt: a.startedAt, endedAt: at, points: r.points, auto }],
      }));
      send(async () => {
        const { data, error } = await supabase!.rpc('check_out', { p_at: new Date(at).toISOString(), p_auto: auto });
        if (error) throw error;
        await refresh();
        takeServerOutcome(data as SessionRow);
      });
      return r.outcome;
    },
    moveEndEarlier: (at) => {
      setState((s) => {
        const last = s.lastOutcome;
        if (!last || at >= last.endedAt) return s;
        // Undo the old result, then score again with the earlier end time.
        const history = last.counted ? s.earned.filter((e) => !(e.at === last.endedAt && e.activity === last.activity)) : s.earned;
        const base = history.reduce((n, e) => n + e.points, 0);
        const fake: ActiveSession = { activity: last.activity, spot: last.spot, startedAt: last.startedAt, lastTapAt: last.startedAt };
        const r = finish(s, fake, at, false, history, base);
        const log = s.log.map((l) => (l.startedAt === last.startedAt ? { ...l, endedAt: at, points: r.points, auto: false } : l));
        return { ...s, earned: r.earned, lastOutcome: { ...r.outcome, id: last.id }, log };
      });
      send(async () => {
        const id = latest.current.lastOutcome?.id;
        if (!id) return;
        const { data, error } = await supabase!.rpc('move_end_earlier', { p_session: id, p_at: new Date(at).toISOString() });
        if (error) throw error;
        await refresh();
        takeServerOutcome(data as SessionRow);
      });
    },
    editEnd: (startedAt, at) => {
      const entry = state.log.find((l) => l.startedAt === startedAt);
      if (!entry || at >= entry.endedAt || at <= entry.startedAt) return;
      if (state.lastOutcome?.startedAt === startedAt) return api.moveEndEarlier(at);
      setState((s) => {
        const l = s.log.find((x) => x.startedAt === startedAt);
        if (!l) return s;
        // Take the old result out, then score again with the earlier end time.
        const history = s.earned.filter((e) => !(e.at === l.endedAt && e.activity === l.activity));
        const base = history.reduce((n, e) => n + e.points, 0);
        const fake: ActiveSession = { activity: l.activity, spot: '', startedAt: l.startedAt, lastTapAt: l.startedAt };
        const r = finish(s, fake, at, false, history, base);
        return {
          ...s,
          earned: r.earned.sort((a, b) => a.at - b.at),
          log: s.log.map((x) => (x.startedAt === startedAt ? { ...x, endedAt: at, points: r.points, auto: false } : x)),
        };
      });
      send(async () => {
        if (!entry.id) return;
        const { error } = await supabase!.rpc('move_end_earlier', { p_session: entry.id, p_at: new Date(at).toISOString() });
        if (error) throw error;
        await refresh();
      });
    },
    markReviewed: (startedAt) => setState((s) => (s.reviewed.includes(startedAt) ? s : { ...s, reviewed: [...s.reviewed, startedAt] })),
    useVoucher: () => {
      setState((s) => ({ ...s, vouchersUsed: [...s.vouchersUsed, Date.now()] }));
      send(async () => {
        const { error } = await supabase!.rpc('use_voucher');
        if (error) throw error;
        await refresh();
      });
    },
    setSocial: (patch) => {
      setState((s) => ({ ...s, social: { ...s.social, ...patch } }));
      const st = patch.status;
      if (st)
        send(async () => {
          const uid = (await supabase!.auth.getUser()).data.user?.id;
          const { error } = await supabase!
            .from('statuses')
            .upsert({ user_id: uid, kind: st.kind, place: st.where, until: st.until, updated_at: new Date().toISOString() });
          if (error) throw error;
        });
    },

    // Testing aids below change this phone only. With Supabase on, the server keeps
    // the real times, so these are for sample mode (the "All screens" page).
    devShiftStart: (minutes) =>
      setState((s) =>
        s.active
          ? {
              ...s,
              active: {
                ...s.active,
                startedAt: s.active.startedAt - minutes * MIN,
                lastTapAt: s.active.lastTapAt - minutes * MIN,
                meeting: s.active.meeting && { ...s.active.meeting, endsAt: s.active.meeting.endsAt - minutes * MIN },
              },
            }
          : s,
      ),
    // Matches the Figma home screen: 5 stamps and 30 points towards the next one.
    loadDemo: (pts = 280) =>
      setState((s) => ({
        ...s,
        onboarded: true,
        earned: demoEarned(pts),
        log: demoLog(),
        vouchersUsed: [],
      })),
    simulate: (activity, minutes, auto = false) =>
      setState((s) => {
        const end = Date.now();
        const fake: ActiveSession = { activity, spot: Object.values(SPOTS).find((x) => x.activity === activity)!.id, startedAt: end - minutes * MIN, lastTapAt: end - minutes * MIN };
        const base = s.earned.reduce((n, e) => n + e.points, 0);
        const r = finish(s, fake, end, auto, s.earned, base);
        return { ...s, active: null, earned: r.earned, lastOutcome: r.outcome, log: [...s.log, { activity, startedAt: fake.startedAt, endedAt: end, points: r.points, auto }] };
      }),
    startAgo: (activity, minutes) =>
      setState((s) => {
        const t = Date.now() - minutes * MIN;
        const spot = Object.values(SPOTS).find((x) => x.activity === activity)!.id;
        const meeting = activity === 'meeting' ? { host: true, people: ['You', 'Julie', 'Max'], endsAt: t + 60 * MIN } : undefined;
        return { ...s, active: { activity, spot, startedAt: t, lastTapAt: t, meeting }, lastOutcome: null };
      }),
    // Sample mode: wipe this phone. With Supabase: reload what the server has.
    reset: () => (online ? void refresh() : setState({ ...initial, onboarded: true })),
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be inside StoreProvider');
  return v;
}
