// Invites tab (chat bubble): invites waiting for your answer, your plans today and
// how they answered, and a quick way to plan something together. All live.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop, Pressy } from '../components/anim';
import { Icon } from '../components/Icons';
import { Kicker, Label, Title } from '../components/kit';
import { InviteCard, PersonAvatar, PlanRow, plansFrom } from '../components/People';
import { TabBar } from '../components/TabBar';
import { Screen } from '../components/ui';
import { planLine, useSocial, WHAT_LABEL } from '../lib/people';
import { colors, fonts, type } from '../theme';

export default function Invites() {
  const { invites, loading } = useSocial();
  const waiting = invites.filter((i) => !i.mine && i.status === 'pending');
  const plans = plansFrom(invites);
  // Colleagues on their way to join you, and answers you already gave.
  const joining = invites.filter((i) => !i.mine && i.what === 'join' && i.status === 'accepted');
  const said = invites.filter((i) => !i.mine && i.status === 'cancelled');
  const nothing = !loading && !waiting.length && !plans.length && !joining.length;

  return (
    <Screen footer={<TabBar active="messages" />} style={{ gap: 14 }}>
      <FadeIn>
        <Kicker>{waiting.length ? 'someone wants you outside!' : 'your plans'}</Kicker>
        <Title>Invites</Title>
      </FadeIn>

      {waiting.length ? <Label>{waiting.length === 1 ? 'For you' : `For you · ${waiting.length}`}</Label> : null}
      {waiting.map((i, n) => (
        <InviteCard key={i.id} invite={i} delay={60 + n * 90} />
      ))}

      {plans.length ? <Label>Your plans today</Label> : null}
      {plans.map((p, n) => (
        <FadeIn key={p.plan} delay={120 + n * 60}>
          <PlanRow p={p} />
        </FadeIn>
      ))}

      {joining.length ? <Label>Coming to join you</Label> : null}
      {joining.map((i, n) => (
        <FadeIn key={i.id} delay={160 + n * 60} style={s.row}>
          <PersonAvatar name={i.from.name} size={40} />
          <Text style={[s.title, { flex: 1 }]}>{`${i.from.name} is on the way`}</Text>
        </FadeIn>
      ))}

      {said.length ? <Label>Called off</Label> : null}
      {said.map((i, n) => (
        <FadeIn key={i.id} delay={180 + n * 60} style={[s.row, { opacity: 0.7 }]}>
          <PersonAvatar name={i.from.name} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{i.what === 'join' ? `${i.from.name} can't make it` : `${WHAT_LABEL[i.what]} with ${i.from.name}`}</Text>
            <Text style={s.small}>{i.what === 'join' ? 'Maybe another time' : `${planLine(i)} · called off`}</Text>
          </View>
        </FadeIn>
      ))}

      {nothing ? (
        <Pop delay={120} style={s.empty}>
          <Text style={s.hand}>quiet for now</Text>
          <Text style={[s.small, { textAlign: 'center' }]}>When a colleague invites you for a walk or a coffee, it shows up here. Or start something yourself.</Text>
        </Pop>
      ) : null}

      <Pressy style={s.add} onPress={() => router.push('/social/plan')} accessibilityRole="button">
        <Icon name="calendar" size={20} />
        <Text style={s.title}>Plan something together</Text>
      </Pressy>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 18, padding: 12 },
  title: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  small: { ...type.small, fontSize: 13, color: colors.plum },
  hand: { fontFamily: fonts.hand, fontSize: 26, color: colors.plum },
  empty: { backgroundColor: colors.white, borderRadius: 24, padding: 22, alignItems: 'center', gap: 6 },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.plum, borderRadius: 18, padding: 14 },
});
