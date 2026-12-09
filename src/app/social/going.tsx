// "See you at 15:00": a plan you are in (one you sent, or one you said yes to).
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Burst, Pop } from '../../components/anim';
import { EventCard } from '../../components/EventCard';
import { Kicker, Title, TopLink } from '../../components/kit';
import { PersonAvatar } from '../../components/People';
import { Button, Screen } from '../../components/ui';
import { answerInvite, cancelPlan, planLine, useSocial, WHAT_LABEL } from '../../lib/people';
import { colors, fonts, type } from '../../theme';

export default function Going() {
  const { plan } = useLocalSearchParams<{ plan?: string }>();
  const { invites } = useSocial();
  const mine = invites.filter((i) => i.plan === plan && i.mine);
  const got = invites.find((i) => i.plan === plan && !i.mine);
  const first = mine[0] ?? got;

  if (!first) {
    return (
      <Screen style={{ gap: 14 }} footer={<Button label="Back" onPress={() => router.replace('/social')} />}>
        <TopLink onPress={() => router.replace('/social')} />
        <Title>This plan is gone</Title>
        <Text style={s.body}>It may have been called off, or it was from another day.</Text>
      </Screen>
    );
  }

  // Everyone in the plan, with how they answered.
  const people = mine.length
    ? mine.map((i) => ({ name: i.to.name, status: i.status }))
    : [{ name: first.from.name, status: 'accepted' as const }, ...first.going.filter((n) => n !== first.from.name).map((name) => ({ name, status: 'accepted' as const }))];
  const yes = people.filter((p) => p.status === 'accepted');
  const cancelled = first.status === 'cancelled';
  const when = first.at === 'Now' ? 'See you now' : first.at ? `See you at ${first.at}` : 'See you there';

  return (
    <Screen
      style={{ gap: 14 }}
      footer={
        <>
          <Button label="Done" onPress={() => router.replace('/social')} />
          {!cancelled ? (
            <Button
              variant="outline"
              label={mine.length ? 'Call it off' : "Can't make it"}
              onPress={() => {
                if (mine.length) {
                  cancelPlan(first.plan);
                  router.replace('/social');
                } else if (got) {
                  answerInvite(got.id, false);
                  router.replace(`/social/told?id=${got.from.id}&name=${encodeURIComponent(got.from.name)}&what=${encodeURIComponent(WHAT_LABEL[got.what])}`);
                }
              }}
            />
          ) : null}
        </>
      }
    >
      <TopLink onPress={() => router.replace('/social')} />
      {!mine.length && !cancelled ? (
        <View style={s.burst} pointerEvents="none">
          <Burst />
        </View>
      ) : null}
      <Kicker>{cancelled ? 'called off' : mine.length ? (yes.length ? 'they said yes!' : 'invite sent!') : "you're in!"}</Kicker>
      <Title>{cancelled ? 'Maybe another time' : when}</Title>
      <EventCard letter={(mine.length ? 'Y' : first.from.name[0]) ?? '?'} title={WHAT_LABEL[first.what]} lines={[planLine(first), mine.length ? 'Your plan' : `From ${first.from.name}`]} />
      <View style={{ gap: 8 }}>
        {people.map((p, n) => (
          <Pop key={p.name + n} delay={120 + n * 80} style={s.person}>
            <PersonAvatar name={p.name} size={36} />
            <Text style={s.name}>{p.name}</Text>
            <Text style={s.state}>{p.status === 'accepted' ? "I'm in" : p.status === 'declined' ? 'Not this time' : p.status === 'cancelled' ? 'Cancelled' : 'Thinking…'}</Text>
          </Pop>
        ))}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  body: { ...type.body, color: colors.plum },
  burst: { position: 'absolute', top: 120, left: 0, right: 0, alignItems: 'center' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 18, padding: 10 },
  name: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.plum },
  state: { fontFamily: fonts.hand, fontSize: 20, color: colors.plum },
});
