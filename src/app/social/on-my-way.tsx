// "On your way to Lena": they know you're coming. When you get there, "I've arrived"
// checks you in for a team session; "Can't make it" calls it off and tells them.
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pulse } from '../../components/anim';
import { EventCard } from '../../components/EventCard';
import { Icon } from '../../components/Icons';
import { Kicker, Title, TopLink } from '../../components/kit';
import { avatarColor } from '../../components/People';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { cancelPlan, useSocial } from '../../lib/people';
import { useStore } from '../../lib/store';
import { colors, fonts, type } from '../../theme';

export default function OnMyWay() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { people, invites } = useSocial();
  const { social, setSocial } = useStore();
  const person = people.find((p) => p.id === id);
  const name = person?.name ?? social.joining ?? 'your colleague';
  const invite = invites.find((i) => i.mine && i.what === 'join' && i.to.id === id && i.status !== 'cancelled');

  return (
    <Screen
      style={{ gap: 14 }}
      footer={
        <>
          <Button
            label="I've arrived"
            onPress={() => {
              haptic.success();
              router.replace('/checkin?activity=team_session');
            }}
          />
          <Button
            variant="outline"
            label="Can't make it"
            onPress={() => {
              haptic.warning();
              if (invite) cancelPlan(invite.plan);
              setSocial({ joining: null });
              router.replace(`/social/told?id=${id ?? ''}&name=${encodeURIComponent(name)}`);
            }}
          />
        </>
      }
    >
      <TopLink onPress={() => router.replace('/social')} />
      <Kicker>off you go!</Kicker>
      <Title>{`On your way to ${name}`}</Title>
      <EventCard
        color={avatarColor(name)}
        letter={name[0]?.toUpperCase() ?? '?'}
        title={name}
        lines={[person?.line ?? 'Outside now', person?.company ?? 'Caballero Fabriek'].filter(Boolean)}
      />
      <FadeIn delay={200} style={s.note}>
        <Pulse from={0.9} to={1.1} duration={900}>
          <Icon name="walk" size={28} />
        </Pulse>
        <Text style={s.noteText}>{`${name} knows you're coming. Tap in at the table when you get there.`}</Text>
      </FadeIn>
      {invite?.status === 'accepted' ? (
        <FadeIn delay={100}>
          <Text style={s.hand}>{`${name} says: nice, see you!`}</Text>
        </FadeIn>
      ) : null}
      <View />
    </Screen>
  );
}

const s = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sky, borderRadius: 20, padding: 16 },
  noteText: { flex: 1, ...type.small, color: colors.plum },
  hand: { fontFamily: fonts.hand, fontSize: 24, color: colors.plum, textAlign: 'center' },
});
