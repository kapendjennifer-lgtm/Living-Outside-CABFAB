// "You're joining Lena": they get a heads-up on their phone that you're on your way,
// then "On my way" (I've arrived / Can't make it).
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { EventCard } from '../../components/EventCard';
import { avatarColor } from '../../components/People';
import { Title, TopLink } from '../../components/kit';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { sendInvite, useSocial } from '../../lib/people';
import { useStore } from '../../lib/store';
import { colors, type } from '../../theme';

export default function Join() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { people } = useSocial();
  const { setSocial } = useStore();
  const [busy, setBusy] = useState(false);
  const person = people.find((p) => p.id === id) ?? people.find((p) => p.outside && p.kind === 'open');

  if (!person) {
    return (
      <Screen style={{ gap: 14 }} footer={<Button label="Back" onPress={() => router.replace('/social')} />}>
        <TopLink onPress={() => router.replace('/social')} />
        <Title>Nobody to join right now</Title>
        <Text style={s.body}>They may have gone back inside. Check Who's out for who is open to join.</Text>
      </Screen>
    );
  }

  return (
    <Screen
      style={{ gap: 14 }}
      footer={
        <>
          <Button
            label={busy ? 'Sending…' : "I'm on my way"}
            onPress={async () => {
              if (busy) return;
              setBusy(true);
              await sendInvite([person], 'join', null, null);
              haptic.success();
              setSocial({ joining: person.name });
              router.replace(`/social/on-my-way?id=${person.id}`);
            }}
          />
          <Button variant="outline" label="Cancel" onPress={() => router.replace('/social')} />
        </>
      }
    >
      <TopLink onPress={() => router.replace('/social')} />
      <Title>{`You're joining ${person.name}`}</Title>
      <EventCard color={avatarColor(person.name)} letter={person.name[0] ?? '?'} title={person.name} lines={[person.line, person.company ?? 'Outside now']} />
      <Text style={s.body}>{`${person.name} gets a heads-up that you are on your way.`}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({ body: { ...type.body, color: colors.plum } });
