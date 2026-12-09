// Monthly company leaderboard at Caballero Fabriek: stamps per person, so small and big
// companies compete fairly. A company shows once 3 colleagues use the app. Resets on the 1st.
// Demo numbers in sample mode; real numbers from Supabase otherwise (useLeaderboard).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { online, supabase } from './supabase';

export type Company = { name: string; colleagues: number; perPerson: number; mine?: boolean };

export const COMPANIES: Company[] = [
  { name: 'Studio Noord', colleagues: 10, perPerson: 5.8 },
  { name: 'Maker Lab', colleagues: 8, perPerson: 5.1 },
  { name: 'Verve Design', colleagues: 12, perPerson: 4.6 },
  { name: 'Fabrik Studio', colleagues: 7, perPerson: 4.2, mine: true },
  { name: 'Bakkerij Co', colleagues: 5, perPerson: 3.7 },
  { name: 'Atelier Zuid', colleagues: 4, perPerson: 3.1 },
];

export const MIN_COLLEAGUES = 3;
export const BUILDING = 'Caballero Fabriek';
export const totalStamps = () => COMPANIES.reduce((n, c) => n + Math.round(c.perPerson * c.colleagues), 0);

// The real monthly leaderboard from Supabase; the demo list above in sample mode.

export type Board = {
  companies: Company[]; // listed companies, best first
  mine: (Company & { listed: boolean; rank: number }) | null;
  total: number; // stamps this month across the building
  loading: boolean;
};

type Row = { name: string; colleagues: number; per_person: number | null; listed: boolean; mine: boolean };

export function useLeaderboard(): Board {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    if (!online) return;
    (async () => {
      let { data, error } = await supabase!.rpc('monthly_leaderboard');
      // Until the v1.2 SQL has run, the monthly board does not exist yet: show the weekly one.
      if (error && /monthly_leaderboard|schema cache|does not exist/i.test(error.message)) ({ data, error } = await supabase!.rpc('weekly_leaderboard'));
      if (error) console.warn('Supabase:', error.message);
      setRows((data as Row[]) ?? []);
    })();
  }, []);

  if (!online) {
    const mine = COMPANIES.find((c) => c.mine)!;
    return { companies: COMPANIES, mine: { ...mine, listed: true, rank: COMPANIES.indexOf(mine) + 1 }, total: totalStamps(), loading: false };
  }
  const all = (rows ?? []).map((r) => ({ name: r.name, colleagues: r.colleagues, perPerson: Number(r.per_person ?? 0), mine: r.mine, listed: r.listed }));
  const companies = all.filter((c) => c.listed);
  const m = all.find((c) => c.mine);
  return {
    companies,
    mine: m ? { ...m, rank: companies.indexOf(m) + 1 } : null,
    total: Math.round(companies.reduce((n, c) => n + c.perPerson * c.colleagues, 0)),
    loading: rows === null,
  };
}

// Rank up: remember where your company stood this month. When it climbs, the leaderboard
// shows the "moved up!" celebration once.
const RANK_KEY = 'outside-office/rank';
const monthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}`;
};

/** Returns the earlier rank when your company moved up since you last looked, and remembers the new one. */
export async function checkRankUp(rank: number): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(RANK_KEY);
    const saved = raw ? (JSON.parse(raw) as { month: string; rank: number }) : null;
    await AsyncStorage.setItem(RANK_KEY, JSON.stringify({ month: monthKey(), rank }));
    return saved && saved.month === monthKey() && rank < saved.rank ? saved.rank : null;
  } catch {
    return null;
  }
}
