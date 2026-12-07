// Calendar tab: this week at a glance, today's time outside, plans and past sessions.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Bubble } from '../components/ActivityArt';
import { FadeIn, Pressy } from '../components/anim';
import { DayOverview } from '../components/Cards';
import { Icon } from '../components/Icons';
import { Chip, Kicker, Label, Title } from '../components/kit';
import { TabBar } from '../components/TabBar';
import { Screen } from '../components/ui';
import { PlanRow, plansFrom, whatArt } from '../components/People';
import { planLine, useSocial, WHAT_LABEL } from '../lib/people';
import { ACTIVITIES } from '../lib/rules';
import { useStore } from '../lib/store';
import { hhmm, short } from '../lib/time';
import { today } from '../lib/today';
import { colors, fonts, type } from '../theme';

const DAY = 24 * 60 * 60000;
const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Calendar() {
  const { log, points } = useStore();
  const { invites } = useSocial();
  const waiting = invites.filter((i) => !i.mine && i.status === 'pending');
  const plans = plansFrom(invites);
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime();
  const [picked, setPicked] = useState((now.getDay() + 6) % 7);
  const dayOf = (i: number) => new Date(monday + i * DAY).toDateString();
  const outside = (i: number) => log.filter((l) => new Date(l.endedAt).toDateString() === dayOf(i));
  const sessions = outside(picked).slice().reverse();
  const day = today(log, points);

  return (
    <Screen footer={<TabBar active="calendar" />} style={{ gap: 14 }}>
      <Kicker>your week</Kicker>
      <Title>Calendar</Title>

      <FadeIn style={s.week}>
        {NAMES.map((n, i) => {
          const on = i === picked;
          const has = outside(i).length > 0;
          return (
            <Pressy key={n} feel="select" onPress={() => setPicked(i)} style={[s.day, on && s.dayOn]} accessibilityRole="button" accessibilityLabel={n}>
              <Text style={[s.dayName, on && { color: colors.cream }]}>{n}</Text>
              <Text style={[s.dayNum, on && { color: colors.cream }]}>{new Date(monday + i * DAY).getDate()}</Text>
              <View style={[s.mark, has && { backgroundColor: on ? colors.yellow : colors.orange }]} />
            </Pressy>
          );
        })}
      </FadeIn>

      {picked === (now.getDay() + 6) % 7 ? (
        <FadeIn delay={80}>
          <DayOverview {...day} />
        </FadeIn>
      ) : null}

      <Label>Plans</Label>
      {waiting.map((i, n) => (
        <FadeIn key={i.id} delay={120 + n * 60}>
          <Pressy style={[s.plan, s.planNew]} onPress={() => router.push(`/social/invite?id=${i.id}`)} accessibilityRole="button">
            <Bubble kind={whatArt(i.what)} size={44} ring={false} />
            <View style={{ flex: 1 }}>
              <Text style={s.planTitle}>{i.what === 'join' ? `${i.from.name} is coming over` : `${WHAT_LABEL[i.what]} with ${i.from.name}`}</Text>
              <Text style={s.small}>{planLine(i)}</Text>
            </View>
            <Chip label="Invited" color={colors.straw} />
          </Pressy>
        </FadeIn>
      ))}
      {plans.map((p, n) => (
        <FadeIn key={p.plan} delay={160 + n * 60}>
          <PlanRow p={p} />
        </FadeIn>
      ))}
      <Pressy style={s.add} onPress={() => router.push('/social/plan')} accessibilityRole="button">
        <Icon name="calendar" size={20} />
        <Text style={s.planTitle}>Plan something together</Text>
      </Pressy>

      <Label>{`Sessions · ${NAMES[picked]}`}</Label>
      {sessions.length === 0 ? <Text style={s.small}>No time outside logged on this day.</Text> : null}
      {sessions.map((l) => (
        <View key={l.startedAt} style={s.plan}>
          <Bubble kind={l.activity} size={40} ring={false} />
          <View style={{ flex: 1 }}>
            <Text style={s.planTitle}>{ACTIVITIES[l.activity].label}</Text>
            <Text style={s.small}>{`${hhmm(l.startedAt)} – ${hhmm(l.endedAt)} · ${short((l.endedAt - l.startedAt) / 60000)}`}</Text>
          </View>
          <Text style={s.pts}>+{l.points}</Text>
        </View>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 16, backgroundColor: colors.white, gap: 2 },
  dayOn: { backgroundColor: colors.plum },
  dayName: { fontFamily: fonts.medium, fontSize: 11, color: colors.plum },
  dayNum: { fontFamily: fonts.bold, fontSize: 18, color: colors.plum },
  mark: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },
  planNew: { borderWidth: 2, borderColor: colors.plum, backgroundColor: colors.yellow },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 18, padding: 12 },
  planTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  small: { ...type.small, fontSize: 13, color: colors.plum },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.plum, borderRadius: 18, padding: 14 },
  pts: { fontFamily: fonts.bold, fontSize: 16, color: colors.plum },
});
