// "You're joining Lena": she gets a heads-up that you're on your way.
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { EventCard } from '../../components/EventCard';
import { Title, TopLink } from '../../components/kit';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { useStore } from '../../lib/store';
import { colors, type } from '../../theme';

export default function Join() {
  const { who = 'Lena' } = useLocalSearchParams<{ who?: string }>();
  const { setSocial } = useStore();
  return (
    <Screen
      style={{ gap: 14 }}
      footer={
        <>
          <Button
            label="I'm on my way"
            onPress={() => {
              haptic.success();
              setSocial({ joining: who });
              router.replace('/checkin?activity=team_session');
            }}
          />
          <Button variant="outline" label="Cancel" onPress={() => router.replace('/social')} />
        </>
      }
    >
      <TopLink onPress={() => router.replace('/social')} />
      <Title>{`You're joining ${who}`}</Title>
      <EventCard letter={who[0]} title={who} lines={who === 'Lena' ? ['Deep work · until 17:00', 'Table 1 · 5 min walk from the entrance'] : ['Outside now']} />
      <Text style={s.body}>{`${who} gets a heads-up that you are on your way.`}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({ body: { ...type.body, color: colors.plum } });
