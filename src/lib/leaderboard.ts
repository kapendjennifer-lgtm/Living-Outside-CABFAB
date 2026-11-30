// Weekly company leaderboard at Caballero Fabriek: stamps per person, so small and big
// companies compete fairly. A company shows once 3 colleagues use the app. Resets Monday.
// Demo numbers until the leaderboard comes from Supabase.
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
