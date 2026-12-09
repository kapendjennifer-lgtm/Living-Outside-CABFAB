// Overview tab: "your week outside". Day, Week and Month views of your time outside,
// with your weekly goal, a timeline for the day and a heat calendar for the month.
// Tapping a session opens its detail, where an auto-ended session can be fixed.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop, Pressy, useGrow } from '../../components/anim';
import { Icon } from '../../components/Icons';
import { Kicker, Label, Title } from '../../components/kit';
import { TabBar } from '../../components/TabBar';
import { Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import {
  ACT_COLOR, addDays, between, byActivity, compare, DAY, dayLabel, hm, mins, monthName,
  startOfDay, startOfWeek, total, weekLabel, WEEKLY_GOAL_MIN,
} from '../../lib/overview';
import { ACTIVITIES } from '../../lib/rules';
import { useStore, type LogEntry } from '../../lib/store';
import { hhmm } from '../../lib/time';
import { colors, fonts, type } from '../../theme';

type View3 = 'day' | 'week' | 'month';
const LABEL: Record<View3, string> = { day: 'Day', week: 'Week', month: 'Month' };

export default function Overview() {
  const { view: start } = useLocalSearchParams<{ view?: View3 }>();
  const [view, setView] = useState<View3>(start === 'day' || start === 'month' ? start : 'week');
  const [dayAt, setDayAt] = useState(Date.now());
  const pickDay = (t: number) => {
    setDayAt(t);
    setView('day');
  };
  const { log } = useStore();
  const kicker = view === 'day' ? 'your day outside' : view === 'week' ? 'your week outside' : 'your month outside';

  return (
    <Screen footer={<TabBar active="overview" />} style={{ gap: 14 }}>
      <FadeIn>
        <Kicker>{kicker}</Kicker>
        <Title>Overview</Title>
      </FadeIn>
      <Segments value={view} onChange={setView} />
      {view === 'day' ? <DayView key={dayAt} log={log} at={dayAt} /> : view === 'week' ? <WeekView log={log} onPick={pickDay} /> : <MonthView log={log} onPick={pickDay} />}
    </Screen>
  );
}

// ---------------------------------------------------------------- Day | Week | Month

function Segments({ value, onChange }: { value: View3; onChange: (v: View3) => void }) {
  const opts: View3[] = ['day', 'week', 'month'];
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(opts.indexOf(value))).current;
  useEffect(() => {
    Animated.spring(x, { toValue: opts.indexOf(value), tension: 170, friction: 16, useNativeDriver: false }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const slot = (w - 8) / 3;
  return (
    <View style={s.seg} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? <Animated.View style={[s.segPill, { width: slot, left: Animated.add(4, Animated.multiply(x, slot)) }]} /> : null}
      {opts.map((o) => (
        <Pressy key={o} feel="select" style={s.segItem} accessibilityRole="tab" accessibilityState={{ selected: o === value }} onPress={() => onChange(o)}>
          <Text style={[s.segText, o === value && { color: colors.cream }]}>{LABEL[o]}</Text>
        </Pressy>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- week

const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const BAR_H = 120;

function WeekView({ log, onPick }: { log: LogEntry[]; onPick: (t: number) => void }) {
  const monday = startOfWeek(Date.now());
  const week = between(log, monday, addDays(monday, 7));
  const last = between(log, addDays(monday, -7), monday);
  const sum = total(week);
  const days = WD.map((_, i) => between(week, addDays(monday, i), addDays(monday, i + 1)));
  // Bars fill against the busiest day, at least 2 hours.
  const top = Math.max(120, ...days.map(total));
  const parts = byActivity(week);
  const goal = useGrow(Math.min(1, sum / WEEKLY_GOAL_MIN), 300);
  const today = (new Date().getDay() + 6) % 7;

  return (
    <>
      <FadeIn delay={60} style={s.hero}>
        <Label>{`This week · ${weekLabel(monday)}`}</Label>
        <Text style={s.big}>{hm(sum)}</Text>
        <Text style={s.small}>{compare(sum, total(last))}</Text>
        <View style={s.bars}>
          {days.map((d, i) => (
            <Pressy key={i} feel="select" scaleTo={0.92} style={{ flex: 1, alignItems: 'center', gap: 6 }} onPress={() => onPick(addDays(monday, i))} accessibilityLabel={`${dayLabel(addDays(monday, i))}, ${hm(total(d))}`}>
              <DayBar entries={d} top={top} delay={120 + i * 60} />
              <Text style={[s.wd, i === today && { fontFamily: fonts.bold }]}>{WD[i]}</Text>
            </Pressy>
          ))}
        </View>
      </FadeIn>

      {sum === 0 ? (
        <Empty />
      ) : (
        <FadeIn delay={180} style={s.card}>
          <View style={s.rowBetween}>
            <Label>Weekly goal</Label>
            <Text style={s.goalText}>{`${hm(sum)} of ${Math.round(WEEKLY_GOAL_MIN / 60)}h`}</Text>
          </View>
          <View style={s.track}>
            <Animated.View style={[s.fill, { width: goal }]} />
          </View>
          {sum >= WEEKLY_GOAL_MIN ? <Text style={s.hand}>goal reached, lovely!</Text> : null}
          <View style={{ gap: 6, marginTop: 4 }}>
            {parts.map((p) => (
              <View key={p.activity} style={s.rowBetween}>
                <View style={s.legend}>
                  <View style={[s.dot, { backgroundColor: ACT_COLOR[p.activity] }]} />
                  <Text style={s.legendText}>{ACTIVITIES[p.activity].label}</Text>
                </View>
                <Text style={s.legendTime}>{hm(p.minutes)}</Text>
              </View>
            ))}
          </View>
        </FadeIn>
      )}
    </>
  );
}

// One stacked bar: a coloured block per activity, growing up from the bottom.
function DayBar({ entries, top, delay }: { entries: LogEntry[]; top: number; delay: number }) {
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(grow, { toValue: 1, duration: 650, delay, easing: Easing.out(Easing.back(1.4)), useNativeDriver: false }).start();
  }, [grow, delay]);
  const parts = byActivity(entries);
  return (
    <View style={s.barTrack}>
      {parts.map((p) => (
        <Animated.View
          key={p.activity}
          style={{ height: grow.interpolate({ inputRange: [0, 1], outputRange: [0, (Math.min(p.minutes, top) / top) * BAR_H] }), backgroundColor: ACT_COLOR[p.activity] }}
        />
      ))}
    </View>
  );
}

function Empty() {
  return (
    <FadeIn delay={180} style={[s.card, { alignItems: 'center', gap: 8, paddingVertical: 22 }]}>
      <Text style={s.hand}>little by little</Text>
      <Text style={[s.small, { textAlign: 'center' }]}>Your first outdoor session will show up here. Check in at the lamp to start.</Text>
      <Pop delay={400}>
        <Pressy style={s.yellowBtn} onPress={() => router.push('/checkin')} accessibilityRole="button">
          <Text style={s.yellowText}>Check in</Text>
        </Pressy>
      </Pop>
    </FadeIn>
  );
}

// ---------------------------------------------------------------- day

const DAY_FROM = 8;
const DAY_TO = 18;

function DayView({ log, at: initial }: { log: LogEntry[]; at?: number }) {
  const { reviewed } = useStore();
  const [at, setAt] = useState(startOfDay(initial ?? Date.now()));
  const day = between(log, at, at + DAY).sort((a, b) => a.startedAt - b.startedAt);
  const sum = total(day);
  const isToday = at === startOfDay(Date.now());
  const toCheck = day.filter((l) => l.auto && !reviewed.includes(l.startedAt));
  // Timeline from 08:00 to 18:00, stretched when a session falls outside it.
  const from = Math.min(DAY_FROM, ...day.map((l) => new Date(l.startedAt).getHours()));
  const to = Math.max(DAY_TO, ...day.map((l) => new Date(l.endedAt).getHours() + 1));
  const span = (to - from) * 60;
  const pos = (t: number) => ((t - at) / 60000 - from * 60) / span;
  const step = (n: number) => {
    haptic.select();
    setAt(addDays(at, n));
  };

  return (
    <>
      <FadeIn delay={60} style={s.hero}>
        <View style={s.rowBetween}>
          <Pressy onPress={() => step(-1)} style={s.arrow} accessibilityLabel="Day before" scaleTo={0.8}>
            <Icon name="back" size={18} stroke={2} />
          </Pressy>
          <Label>{isToday ? `Today · ${dayLabel(at)}` : dayLabel(at)}</Label>
          <Pressy onPress={() => !isToday && step(1)} style={[s.arrow, isToday && { opacity: 0.3 }]} accessibilityLabel="Next day" scaleTo={0.8}>
            <Icon name="chevron" size={18} stroke={2} />
          </Pressy>
        </View>
        <Text style={s.big}>{hm(sum)}</Text>
        <Text style={s.small}>{day.length ? `${day.length} session${day.length === 1 ? '' : 's'} outside` : 'No time outside on this day'}</Text>
        <View style={s.timeline}>
          {day.map((l) => (
            <View
              key={l.startedAt}
              style={[s.block, { left: `${Math.max(0, pos(l.startedAt)) * 100}%`, width: `${Math.max(1.2, (pos(l.endedAt) - pos(l.startedAt)) * 100)}%`, backgroundColor: ACT_COLOR[l.activity] }]}
            />
          ))}
        </View>
        <View style={s.rowBetween}>
          <Text style={s.tick}>{`${String(from).padStart(2, '0')}:00`}</Text>
          <Text style={s.tick}>{`${String(Math.round((from + to) / 2)).padStart(2, '0')}:00`}</Text>
          <Text style={s.tick}>{`${String(to).padStart(2, '0')}:00`}</Text>
        </View>
      </FadeIn>

      {toCheck.length ? (
        <Pop delay={160}>
          <View style={s.review}>
            <Text style={[s.small, { flex: 1 }]}>{toCheck.length === 1 ? '1 session ended automatically. Check the time?' : `${toCheck.length} sessions ended automatically. Check the times?`}</Text>
            <Pressy style={s.reviewBtn} onPress={() => router.push(`/overview/session?at=${toCheck[0].startedAt}`)} accessibilityRole="button">
              <Text style={s.reviewText}>Review</Text>
            </Pressy>
          </View>
        </Pop>
      ) : null}

      {day.length ? (
        <FadeIn delay={220} style={[s.card, { gap: 4 }]}>
          {day.map((l, i) => (
            <Pressy key={l.startedAt} scaleTo={0.98} onPress={() => router.push(`/overview/session?at=${l.startedAt}`)} style={[s.session, i > 0 && s.sessionLine]} accessibilityRole="button">
              <View style={[s.stripe, { backgroundColor: ACT_COLOR[l.activity] }]} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.sessionTitle}>{ACTIVITIES[l.activity].label}</Text>
                <Text style={s.small}>{`${hhmm(l.startedAt)} to ${hhmm(l.endedAt)}`}</Text>
                {l.auto ? <AutoChip /> : null}
              </View>
              <Text style={s.sessionTime}>{hm(mins(l))}</Text>
            </Pressy>
          ))}
        </FadeIn>
      ) : isToday ? (
        <Empty />
      ) : null}
    </>
  );
}

function AutoChip() {
  return (
    <View style={s.autoChip}>
      <Text style={s.autoText}>Auto-ended</Text>
    </View>
  );
}

// ---------------------------------------------------------------- month

function MonthView({ log, onPick }: { log: LogEntry[]; onPick: (t: number) => void }) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const month = between(log, first, next);
  const daysIn = Math.round((next - first) / DAY);
  const perDay = Array.from({ length: daysIn }, (_, i) => total(between(month, addDays(first, i), addDays(first, i + 1))));
  const outsideDays = perDay.filter((m) => m > 0).length;
  const lead = (new Date(first).getDay() + 6) % 7; // empty cells before the 1st
  const cells: (number | null)[] = [...Array(lead).fill(null), ...perDay.map((_, i) => i)];
  while (cells.length % 7) cells.push(null);
  const todayIdx = now.getDate() - 1;

  return (
    <FadeIn delay={60} style={s.hero}>
      <Label>{monthName(first)}</Label>
      <Text style={s.big}>{hm(total(month))}</Text>
      <Text style={s.small}>{outsideDays === 1 ? '1 day outside' : `${outsideDays} days outside`}</Text>
      <View style={s.calRow}>
        {WD.map((d, i) => (
          <Text key={i} style={s.calHead}>{d}</Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={s.calRow}>
          {cells.slice(r * 7, r * 7 + 7).map((c, i) =>
            c === null ? (
              <View key={i} style={s.cellEmpty} />
            ) : (
              <Pop key={i} delay={80 + c * 18} style={{ flex: 1 }}>
                <Pressy
                  feel="select"
                  scaleTo={0.85}
                  onPress={() => onPick(addDays(first, c))}
                  style={[s.cell, { backgroundColor: heat(perDay[c]) }, c === todayIdx && s.today]}
                  accessibilityLabel={`${dayLabel(addDays(first, c))}, ${hm(perDay[c])}`}
                >
                  <Text style={[s.cellText, perDay[c] >= 90 && { color: colors.white }]}>{c + 1}</Text>
                </Pressy>
              </Pop>
            ),
          )}
        </View>
      ))}
      <View style={[s.legend, { alignSelf: 'flex-end', gap: 4 }]}>
        <Text style={s.tick}>less</Text>
        {[0, 20, 60, 120].map((m) => (
          <View key={m} style={[s.swatch, { backgroundColor: heat(m) }]} />
        ))}
        <Text style={s.tick}>more</Text>
      </View>
    </FadeIn>
  );
}

const heat = (m: number) => (m <= 0 ? colors.cream : m < 45 ? '#8FC7EA' : m < 90 ? '#4FA9DD' : '#1E8BCB');

// ---------------------------------------------------------------- styles

const s = StyleSheet.create({
  seg: { flexDirection: 'row', borderWidth: 1.5, borderColor: colors.plum, borderRadius: 999, padding: 4, backgroundColor: colors.white },
  segPill: { position: 'absolute', top: 4, bottom: 4, borderRadius: 999, backgroundColor: colors.plum },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  segText: { fontFamily: fonts.medium, fontSize: 14, color: colors.plum },
  hero: { backgroundColor: colors.sky, borderRadius: 24, padding: 18, gap: 6 },
  big: { fontFamily: fonts.bold, fontSize: 44, letterSpacing: -1.3, color: colors.plum },
  small: { ...type.small, color: colors.plum },
  bars: { flexDirection: 'row', gap: 8, marginTop: 10 },
  barTrack: { width: '100%', height: BAR_H, borderRadius: 8, backgroundColor: colors.cream, overflow: 'hidden', justifyContent: 'flex-end' },
  wd: { fontFamily: fonts.medium, fontSize: 11, color: colors.plum },
  card: { backgroundColor: colors.white, borderRadius: 24, borderWidth: 1.5, borderColor: colors.plum, padding: 16, gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goalText: { fontFamily: fonts.medium, fontSize: 14, color: colors.plum },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.cream, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.plum },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontFamily: fonts.regular, fontSize: 14, color: colors.plum },
  legendTime: { fontFamily: fonts.medium, fontSize: 14, color: colors.plum },
  hand: { fontFamily: fonts.hand, fontSize: 24, color: colors.plum },
  yellowBtn: { backgroundColor: colors.yellow, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 10, marginTop: 4 },
  yellowText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  arrow: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  timeline: { height: 26, borderRadius: 8, backgroundColor: colors.cream, marginTop: 10, overflow: 'hidden' },
  block: { position: 'absolute', top: 0, bottom: 0, borderRadius: 3 },
  tick: { fontFamily: fonts.regular, fontSize: 11, color: colors.plum },
  review: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.straw, borderRadius: 20, padding: 14 },
  reviewBtn: { backgroundColor: colors.plum, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  reviewText: { fontFamily: fonts.medium, fontSize: 14, color: colors.cream },
  session: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10 },
  sessionLine: { borderTopWidth: 1, borderTopColor: 'rgba(105,22,65,0.12)' },
  stripe: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  sessionTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.plum },
  sessionTime: { fontFamily: fonts.bold, fontSize: 15, color: colors.plum },
  autoChip: { alignSelf: 'flex-start', backgroundColor: colors.yellow, borderWidth: 1, borderColor: colors.plum, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1, marginTop: 4 },
  autoText: { fontFamily: fonts.medium, fontSize: 11, color: colors.plum },
  calRow: { flexDirection: 'row', gap: 5 },
  calHead: { flex: 1, textAlign: 'center', fontFamily: fonts.medium, fontSize: 11, color: colors.plum, marginTop: 8 },
  cellEmpty: { flex: 1, aspectRatio: 1 },
  cell: { aspectRatio: 1, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 2, borderColor: colors.orange },
  cellText: { fontFamily: fonts.medium, fontSize: 12, color: colors.plum },
  swatch: { width: 12, height: 12, borderRadius: 3 },
});
