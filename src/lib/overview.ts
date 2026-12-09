// Numbers for the Overview tab ("your week outside"): time outside per day, week and
// month, split by activity, from the sessions in the store's log.
import type { LogEntry } from './store';
import type { ActivityId } from './rules';
import { colors } from '../theme';

export const DAY = 24 * 60 * 60000;
export const WEEKLY_GOAL_MIN = 5 * 60; // "4h 45m of 5h"

// Colours from the Overview designs: deep work orange, meeting plum, walk blue, break yellow.
export const ACT_COLOR: Record<ActivityId, string> = {
  deep_work: colors.orange,
  team_session: colors.marigold,
  meeting: colors.plum,
  walk: '#1E9BD7',
  break: colors.yellow,
};
export const ACT_ORDER: ActivityId[] = ['deep_work', 'team_session', 'meeting', 'walk', 'break'];

const pad = (n: number) => String(n).padStart(2, '0');
/** "4h 45m", "0h 00m" */
export const hm = (minutes: number) => `${Math.floor(minutes / 60)}h ${pad(Math.round(minutes % 60))}m`;
export const mins = (l: Pick<LogEntry, 'startedAt' | 'endedAt'>) => Math.max(0, (l.endedAt - l.startedAt) / 60000);

export const startOfDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
export const startOfWeek = (t: number) => {
  const d = new Date(startOfDay(t));
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
};
export const addDays = (t: number, n: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};

/** Sessions that started in [from, to). */
export const between = (log: LogEntry[], from: number, to: number) => log.filter((l) => l.startedAt >= from && l.startedAt < to);
export const total = (log: LogEntry[]) => log.reduce((n, l) => n + mins(l), 0);

/** Minutes per activity, biggest first, only activities you did. */
export function byActivity(log: LogEntry[]) {
  const m = new Map<ActivityId, number>();
  log.forEach((l) => m.set(l.activity, (m.get(l.activity) ?? 0) + mins(l)));
  return ACT_ORDER.filter((a) => m.has(a)).map((a) => ({ activity: a, minutes: m.get(a)! }));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const monthName = (t: number) => MONTHS[new Date(t).getMonth()];
/** "Wed 25 Nov" */
export const dayLabel = (t: number) => {
  const d = new Date(t);
  return `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
};
/** "23 to 29 Nov" */
export const weekLabel = (monday: number) => {
  const a = new Date(monday);
  const b = new Date(addDays(monday, 6));
  return a.getMonth() === b.getMonth() ? `${a.getDate()} to ${b.getDate()} ${MON[b.getMonth()]}` : `${a.getDate()} ${MON[a.getMonth()]} to ${b.getDate()} ${MON[b.getMonth()]}`;
};

/** "1h 15m more than last week" */
export function compare(now: number, before: number) {
  const d = Math.round(now - before);
  if (!now && !before) return 'Nothing outside yet this week';
  if (d === 0) return 'Same as last week';
  return d > 0 ? `${hm(d)} more than last week` : `${hm(-d)} less than last week`;
}
