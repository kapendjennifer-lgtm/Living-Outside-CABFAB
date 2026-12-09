// Game rules, from "How points work" and the 20 Nov anti-cheat deck.
// Later these move to the server so points cannot be faked from a phone.

export type ActivityId = 'deep_work' | 'team_session' | 'walk' | 'break' | 'meeting';

export type Activity = {
  id: ActivityId;
  label: string;
  started: string; // "Deep work started"
  points: number;
  hint: string; // shown on the "you're in" card
};

export const ACTIVITIES: Record<ActivityId, Activity> = {
  deep_work: { id: 'deep_work', label: 'Deep work', started: 'Deep work started', points: 10, hint: '10 points per 30 minutes, max 40 a day' },
  // Assumption: a team session follows the deep work rules and shares its daily cap.
  team_session: { id: 'team_session', label: 'Team session', started: 'Team session started', points: 10, hint: '10 points per 30 minutes, max 40 a day' },
  walk: { id: 'walk', label: 'Mental walk', started: 'Walk started', points: 10, hint: '10 points, once a day' },
  break: { id: 'break', label: 'Rest break', started: 'Break started', points: 5, hint: '5 points, once a day' },
  meeting: { id: 'meeting', label: 'Outdoor meeting', started: 'Meeting started', points: 15, hint: '15 points, max 2 a day' },
};

export const POINTS_PER_STAMP = 50;
export const STAMPS_PER_VOUCHER = 8;
// Rewards on one stamp card (v1.1, from the usability test): a free coffee halfway,
// a day of unlimited coffee when the card is full.
export const REWARDS = [
  { at: 4, name: 'free coffee' },
  { at: 8, name: 'day of unlimited coffee' },
] as const;

// The next reward on the card and how many stamps are still missing for it.
export function nextReward(onCard: number) {
  const r = REWARDS.find((x) => x.at > onCard) ?? REWARDS[REWARDS.length - 1];
  return { name: r.name, left: Math.max(0, r.at - onCard) };
}

// Every card gives two rewards, in this order: a free coffee (4th stamp), then an
// unlimited coffee day (8th stamp). Mirrors use_voucher() in Supabase.
export type RewardKind = 'coffee' | 'unlimited_day';
export const rewardsEarned = (stamps: number) =>
  Math.floor(stamps / STAMPS_PER_VOUCHER) * 2 + (stamps % STAMPS_PER_VOUCHER >= REWARDS[0].at ? 1 : 0);
export const rewardKind = (index: number): RewardKind => (index % 2 === 0 ? 'coffee' : 'unlimited_day');
export const BLOCK_MIN = 30; // deep work earns per full 30 minutes
export const WORK_DAILY_CAP = 40;
export const MEETINGS_PER_DAY = 2;
export const REMINDER_AFTER_MIN = 120; // "Still outside?" tap again at 2 hours
export const AUTO_END_CREDIT_MIN = 30; // a session with no tap out counts as 30 min

// Shortest session that counts (onboarding "Points per activity": walk 15+ min,
// break 10+ min, meeting 20+ min; work needs one full 30 minute block).
export const MIN_MINUTES: Record<ActivityId, number> = { deep_work: 30, team_session: 30, walk: 15, break: 10, meeting: 20 };

export type Earned = { activity: ActivityId; at: number; points: number; minutes: number };

export type Outcome =
  | { counted: true; points: number; minutes: number }
  | { counted: false; reason: 'too_short' | 'daily_limit'; minutes: number };

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
const isWork = (id: ActivityId) => id === 'deep_work' || id === 'team_session';

export function scoreSession(activity: ActivityId, startedAt: number, endedAt: number, history: Earned[]): Outcome {
  const minutes = Math.floor((endedAt - startedAt) / 60000);
  const today = history.filter((e) => sameDay(e.at, endedAt));

  if (isWork(activity)) {
    const blocks = Math.floor(minutes / BLOCK_MIN);
    if (blocks === 0) return { counted: false, reason: 'too_short', minutes };
    const used = today.filter((e) => isWork(e.activity)).reduce((n, e) => n + e.points, 0);
    const points = Math.min(blocks * ACTIVITIES[activity].points, WORK_DAILY_CAP - used);
    return points > 0 ? { counted: true, points, minutes } : { counted: false, reason: 'daily_limit', minutes };
  }

  if (minutes < MIN_MINUTES[activity]) return { counted: false, reason: 'too_short', minutes };
  const timesToday = today.filter((e) => e.activity === activity).length;
  const limit = activity === 'meeting' ? MEETINGS_PER_DAY : 1;
  if (timesToday >= limit) return { counted: false, reason: 'daily_limit', minutes };
  return { counted: true, points: ACTIVITIES[activity].points, minutes };
}

export const stampsFromPoints = (total: number) => Math.floor(total / POINTS_PER_STAMP);
