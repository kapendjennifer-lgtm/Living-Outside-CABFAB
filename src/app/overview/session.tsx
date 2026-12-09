// Session detail from the Overview: how long, when it started and ended. For a session
// the app ended (nobody tapped out) you can move the end time earlier, or say it looks right.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop } from '../../components/anim';
import { Kicker, Label, Sheet, Title, TopLink } from '../../components/kit';
import { TabBar } from '../../components/TabBar';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { hm, mins } from '../../lib/overview';
import { ACTIVITIES } from '../../lib/rules';
import { useStore } from '../../lib/store';
import { hhmm } from '../../lib/time';
import { colors, fonts, type } from '../../theme';

const STEP = 15 * 60000;
const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export default function SessionDetail() {
  const { at } = useLocalSearchParams<{ at?: string }>();
  const { log, reviewed, editEnd, markReviewed } = useStore();
  const [picker, setPicker] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/overview?view=day'));
  const l = log.find((x) => String(x.startedAt) === at);

  if (!l) {
    return (
      <Screen style={{ gap: 14 }} footer={<TabBar active="overview" />}>
        <TopLink label="Overview" onPress={back} />
        <Title>Session not found</Title>
      </Screen>
    );
  }

  const d = new Date(l.startedAt);
  const open = l.auto && !reviewed.includes(l.startedAt);
  // Earlier end times only, in 15 minute steps, never before the start.
  const times = Array.from({ length: 8 }, (_, i) => l.endedAt - (i + 1) * STEP).filter((t) => t > l.startedAt + 60000).reverse();

  return (
    <Screen
      style={{ gap: 14 }}
      footer={
        l.auto ? (
          <>
            <Button variant="yellow" label="Edit end time" onPress={() => setPicker(true)} />
            <Button
              variant="outline"
              label="Looks right"
              onPress={() => {
                haptic.success();
                markReviewed(l.startedAt);
                back();
              }}
            />
          </>
        ) : (
          <TabBar active="overview" />
        )
      }
    >
      <TopLink label="Overview" onPress={back} />
      <FadeIn>
        <Kicker>{`${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`}</Kicker>
        <Title>{ACTIVITIES[l.activity].label}</Title>
      </FadeIn>

      <FadeIn delay={80} style={s.hero}>
        <Label>Duration</Label>
        <Text style={s.big}>{hm(mins(l))}</Text>
        {l.auto ? (
          <Pop delay={300}>
            <View style={s.chip}>
              <Text style={s.chipText}>{open ? 'Auto-ended' : 'Auto-ended · checked'}</Text>
            </View>
          </Pop>
        ) : null}
      </FadeIn>

      <FadeIn delay={160} style={s.card}>
        <View style={s.row}>
          <Label>Started</Label>
          <Text style={s.time}>{hhmm(l.startedAt)}</Text>
        </View>
        <View style={s.row}>
          <Label>Ended</Label>
          <Text style={s.time}>{hhmm(l.endedAt)}</Text>
        </View>
        <Text style={s.small}>
          {l.auto
            ? 'We ended this session for you after 2 hours without a check-out. If you left earlier, update the end time.'
            : l.points
              ? `This session earned ${l.points} points.`
              : 'This session did not earn points (too short, or the daily limit was reached).'}
        </Text>
      </FadeIn>

      <Sheet open={picker} onClose={() => setPicker(false)}>
        <Title>When did you leave?</Title>
        <Text style={s.body}>You can only move the end time earlier, never later.</Text>
        <View style={s.picker}>
          {times.length === 0 ? <Text style={s.small}>This session is too short to move.</Text> : null}
          {times.map((t) => {
            const on = pick === t;
            return (
              <Pressable key={t} onPress={() => setPick(t)} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[s.pickTime, on && s.pickOn]}>{hhmm(t)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Button
          label="Save end time"
          variant={pick ? 'solid' : 'outline'}
          onPress={() => {
            if (pick) {
              haptic.success();
              editEnd(l.startedAt, pick);
              markReviewed(l.startedAt);
            }
            setPick(null);
            setPicker(false);
          }}
        />
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.sky, borderRadius: 24, padding: 18, gap: 6 },
  big: { fontFamily: fonts.bold, fontSize: 48, letterSpacing: -1.4, color: colors.plum },
  chip: { alignSelf: 'flex-start', backgroundColor: colors.yellow, borderWidth: 1, borderColor: colors.plum, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  chipText: { fontFamily: fonts.medium, fontSize: 12, color: colors.plum },
  card: { backgroundColor: colors.white, borderRadius: 24, borderWidth: 1.5, borderColor: colors.plum, padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { fontFamily: fonts.bold, fontSize: 18, color: colors.plum },
  small: { ...type.small, color: colors.plum },
  body: { ...type.body, color: colors.plum },
  picker: { backgroundColor: colors.sky, borderRadius: 24, paddingVertical: 12, alignItems: 'center', gap: 4 },
  pickTime: { fontFamily: fonts.medium, fontSize: 20, color: colors.plum, opacity: 0.6, paddingVertical: 4 },
  pickOn: { fontFamily: fonts.bold, fontSize: 30, opacity: 1, backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 24 },
});
