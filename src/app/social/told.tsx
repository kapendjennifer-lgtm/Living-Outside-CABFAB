// "Lena's been told": you can't make it this time. They see it in their invites.
// Back to my network, or plan a walk with them instead.
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { FadeIn, Pop } from '../../components/anim';
import { EventCard } from '../../components/EventCard';
import { Kicker, Title } from '../../components/kit';
import { avatarColor } from '../../components/People';
import { Button, Screen } from '../../components/ui';
import { useSocial } from '../../lib/people';
import { colors, type } from '../../theme';

export default function Told() {
  const { id, name: given, what } = useLocalSearchParams<{ id?: string; name?: string; what?: string }>();
  const { people } = useSocial();
  const person = people.find((p) => p.id === id);
  const name = person?.name ?? given ?? 'They';

  return (
    <Screen
      style={{ gap: 14 }}
      footer={
        <>
          <Button label="Back to my network" onPress={() => router.replace('/social')} />
          <Button variant="outline" label="Plan a walk instead" onPress={() => router.replace(`/social/plan${id ? `?who=${id}` : ''}`)} />
        </>
      }
    >
      <Pop delay={60}>
        <Kicker>no worries</Kicker>
      </Pop>
      <Title>{`${name}'s been told`}</Title>
      <FadeIn delay={120}>
        <EventCard
          color={avatarColor(name)}
          letter={name[0]?.toUpperCase() ?? '?'}
          title={name}
          lines={[what ? `${what}: you can't make it this time` : "You can't make it this time", person?.line ?? ''].filter(Boolean)}
        />
      </FadeIn>
      <Text style={s.body}>{`${name} gets a note in their invites.`}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({ body: { ...type.small, color: colors.plum } });
