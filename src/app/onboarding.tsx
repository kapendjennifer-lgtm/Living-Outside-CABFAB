// First launch: the 12 onboarding screens from "01 · Onboarding" on plum,
// with a yellow round "next" button and a Skip link.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { RuleList, StampsCard } from '../components/Cards';
import { ArtIcon } from '../components/ActivityArt';
import { FadeIn } from '../components/anim';
import { PointsCarousel } from '../components/PointsCarousel';
import { Icon } from '../components/Icons';
import { Pressy } from '../components/anim';
import { Chip, IconDisc, Label } from '../components/kit';
import { TapTarget } from '../components/TapTarget';
import { Button, Screen } from '../components/ui';
import { ONBOARDING_RULES } from '../lib/rulesCopy';
import { useStore } from '../lib/store';
import { colors, fonts, type } from '../theme';

type Step = { n?: string; title: ReactNode; body?: string; visual?: ReactNode; chip?: boolean };

function MiniSession({ time, extra }: { time: string; extra?: string }) {
  return (
    <View style={s.mini}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconDisc name="laptop" size={52} />
        <View>
          <Text style={s.miniTitle}>Work session</Text>
          <Text style={s.miniSub}>Binckhaven Park · Table 4</Text>
        </View>
      </View>
      <Label style={{ marginTop: 16 }}>Session time</Label>
      <Text style={s.miniTime}>{time}</Text>
      {extra ? <Chip label={extra} color={colors.yellow} /> : null}
    </View>
  );
}

// The touchpoint on the table: a post with an NFC face and a light on top.
function Touchpoint() {
  return (
    <Svg width={220} height={230} viewBox="0 0 220 230">
      <Rect x={30} y={190} width={160} height={14} rx={7} fill={colors.cream} opacity={0.3} />
      <Rect x={70} y={40} width={80} height={152} rx={22} fill={colors.cream} />
      <Circle cx={110} cy={62} r={10} fill={colors.yellow} />
      <Circle cx={110} cy={62} r={18} fill={colors.yellow} opacity={0.35} />
      <Circle cx={110} cy={120} r={28} fill={colors.yellow} />
      <Path d="M102 108 q7 12 0 24 M110 103 q12 17 0 34 M118 98 q17 22 0 44" stroke={colors.plum} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Rect x={88} y={160} width={44} height={8} rx={4} fill={colors.plum} opacity={0.3} />
    </Svg>
  );
}

// Words in a title that should stand out in yellow.
const Hi = ({ children }: { children: ReactNode }) => <Text style={{ color: colors.yellow }}>{children}</Text>;

// 08: the reward, a big yellow coffee cup.
function RewardCup() {
  return (
    <View style={s.cupWrap}>
      <View style={s.cup}>
        <ArtIcon art="cup" size={120} color={colors.orange} />
      </View>
    </View>
  );
}

// 09: Day / Week / Month switch with a bar chart of time outside (example data).
type Range = 'day' | 'week' | 'month';
const OVERVIEW: Record<Range, { label: string; total: string; delta: string; bars: { k: string; v: number; c: string }[] }> = {
  day: {
    label: 'Today · Thu 27 Nov', total: '2h 00m', delta: '30m more than yesterday',
    bars: [['9', 0], ['10', 0.5], ['11', 1], ['12', 0.35], ['13', 0], ['14', 0.6], ['15', 0.2]].map(([k, v], i) => ({ k: k as string, v: v as number, c: [colors.marigold, colors.plum, colors.cobalt][i % 3] })),
  },
  week: {
    label: 'This week · 23 to 29 Nov', total: '4h 45m', delta: '1h 15m more than last week',
    bars: [
      { k: 'M', v: 0.5, c: colors.marigold }, { k: 'T', v: 0, c: colors.marigold }, { k: 'W', v: 1, c: colors.marigold },
      { k: 'T', v: 0.62, c: colors.plum }, { k: 'F', v: 0.25, c: colors.cobalt }, { k: 'S', v: 0, c: colors.plum }, { k: 'S', v: 0, c: colors.plum },
    ],
  },
  month: {
    label: 'November', total: '16h 30m', delta: '3h more than October',
    bars: [{ k: 'W1', v: 0.55, c: colors.marigold }, { k: 'W2', v: 0.8, c: colors.plum }, { k: 'W3', v: 0.4, c: colors.cobalt }, { k: 'W4', v: 1, c: colors.marigold }],
  },
};

function Overview() {
  const [range, setRange] = useState<Range>('week');
  const d = OVERVIEW[range];
  return (
    <View style={{ gap: 12 }}>
      <View style={s.toggle}>
        {(['day', 'week', 'month'] as Range[]).map((r) => {
          const on = r === range;
          return (
            <Pressy key={r} feel="select" accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setRange(r)} style={[s.toggleItem, on && s.toggleOn]}>
              <Text style={[s.toggleText, on && { color: colors.cream }]}>{r[0].toUpperCase() + r.slice(1)}</Text>
            </Pressy>
          );
        })}
      </View>
      <View style={s.chart}>
        <Label>{d.label}</Label>
        <Text style={s.chartTotal}>{d.total}</Text>
        <Text style={s.miniSub}>{d.delta}</Text>
        <View style={s.bars}>
          {d.bars.map((b, i) => (
            <View key={i} style={s.barCol}>
              <View style={s.barTrack}>
                <View style={[s.barFill, { height: `${b.v * 100}%`, backgroundColor: b.c }]} />
              </View>
              <Text style={s.barLabel}>{b.k}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const STEPS: Step[] = [
  { title: 'Make the most of the Outside Office with STAMPS!' },
  { n: '01', title: 'Collect points for different activities', body: 'Work, meet, walk or take a break outside. It all counts!', chip: true },
  {
    title: 'Every activity earns points',
    body: '50 points fills one stamp on your card.',
    visual: <RuleList rows={ONBOARDING_RULES} />,
  },
  { n: '02', title: 'Tap your phone on the check-in point outside', body: "You'll find the check-in points on the tables outside.", visual: <TapTarget scale={0.8} />, chip: true },
  { n: 'P.S.', title: "Here's what the check-in points look like", visual: <Touchpoint />, chip: true },
  { n: '03', title: 'Your session starts right away!', visual: <MiniSession time="00:01" />, chip: true },
  { n: '04', title: 'Each activity earns its own points', visual: <MiniSession time="00:42:18" extra="Deep work · +10 pts / 30 min" />, chip: true },
  { n: '05', title: 'Done? Check out the same way', body: 'Tap your phone at the check-in point again. Your points go straight to your card.', visual: <TapTarget mode="out" scale={0.8} /> },
  { n: '06', title: 'Get closer to a new stamp every time you go outside!', visual: <PointsCarousel points={30} /> },
  { n: '07', title: 'Fill all 8 stamps to claim your reward!', visual: <StampsCard stamps={5} /> },
  {
    n: '08',
    title: (
      <>
        Get a free coffee at 4 stamps and <Hi>one day</Hi> of <Hi>unlimited coffee</Hi> for 8 stamps
      </>
    ),
    visual: <RewardCup />,
  },
  {
    n: '09',
    title: (
      <>
        See your <Hi>day, week</Hi> and <Hi>month</Hi> overview
      </>
    ),
    body: 'At the end of each workday, see how much time you spent outside.',
    visual: <Overview />,
  },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const { finishOnboarding, name } = useStore();
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const done = () => {
    finishOnboarding();
    router.replace('/home');
  };

  if (i === 0) {
    return (
      <Screen dark style={{ justifyContent: 'center' }} footer={<Button variant="yellow" label="Here is how it works →" onPress={() => setI(1)} />}>
        <Text style={s.hello}>Hello {name}!</Text>
        <Text style={s.helloTitle}>{step.title}</Text>
        <View style={s.sun}>
          <Icon name="sun" size={120} color={colors.yellow} stroke={1.2} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      dark
      scroll
      footer={
        <View style={s.footer}>
          <Pressable onPress={done} accessibilityRole="button">
            <Text style={s.skip}>{last ? '' : 'Skip'}</Text>
          </Pressable>
          <Pressy accessibilityRole="button" accessibilityLabel={last ? 'Get started' : 'Next'} onPress={() => (last ? done() : setI(i + 1))} style={[s.next, last && s.start]} scaleTo={0.9}>
            {last ? <Text style={s.startText}>Get started</Text> : null}
            <Icon name="arrow" size={last ? 20 : 26} stroke={2} />
          </Pressy>
        </View>
      }
    >
      <View style={s.dots}>
        {STEPS.slice(1).map((_, k) => (
          <View key={k} style={[s.dot, k + 1 <= i && s.dotOn]} />
        ))}
      </View>
      <FadeIn key={i} style={s.step}>
        {step.visual ? <View style={s.visualTop}>{step.visual}</View> : <View />}
        <View>
          {step.n ? <Text style={s.n}>{step.n}</Text> : null}
          <Text style={s.title}>{step.title}</Text>
          {step.body ? <Text style={s.body}>{step.body}</Text> : null}
        </View>
      </FadeIn>
    </Screen>
  );
}

const s = StyleSheet.create({
  hello: { fontFamily: fonts.hand, fontSize: 44, color: colors.yellow },
  helloTitle: { fontFamily: fonts.bold, fontSize: 44, lineHeight: 46, letterSpacing: -1.3, color: colors.cream },
  sun: { alignItems: 'flex-end', marginTop: 32 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  dot: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(247,240,227,0.25)' },
  dotOn: { backgroundColor: colors.yellow },
  n: { ...type.display, color: colors.yellow, marginTop: 12 },
  title: { ...type.title, color: colors.cream, marginTop: 8 },
  body: { ...type.body, color: colors.cream, opacity: 0.85, marginTop: 12 },
  step: { flexGrow: 1, justifyContent: 'space-between' },
  visualTop: { marginBottom: 24, alignItems: 'stretch' },
  start: { width: 'auto', paddingHorizontal: 18, flexDirection: 'row', gap: 6 },
  startText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skip: { ...type.body, color: colors.cream, opacity: 0.7 },
  next: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  mini: { backgroundColor: colors.cream, borderRadius: 24, padding: 20, gap: 6 },
  miniTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.plum },
  miniSub: { ...type.small, color: colors.plum },
  cupWrap: { alignItems: 'center', paddingVertical: 24 },
  cup: { width: 200, height: 200, borderRadius: 100, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', backgroundColor: colors.cream, borderRadius: 999, padding: 4 },
  toggleItem: { flex: 1, borderRadius: 999, paddingVertical: 8, alignItems: 'center' },
  toggleOn: { backgroundColor: colors.plum },
  toggleText: { fontFamily: fonts.medium, fontSize: 14, color: colors.plum },
  chart: { backgroundColor: colors.sky, borderRadius: 24, padding: 20, gap: 4 },
  chartTotal: { fontFamily: fonts.bold, fontSize: 44, letterSpacing: -1.3, color: colors.plum },
  bars: { flexDirection: 'row', gap: 8, marginTop: 12, height: 120 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { flex: 1, width: '100%', backgroundColor: colors.cream, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill: { width: '100%' },
  barLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.plum },
  miniTime: { fontFamily: fonts.bold, fontSize: 48, letterSpacing: -1.4, color: colors.plum },
});
