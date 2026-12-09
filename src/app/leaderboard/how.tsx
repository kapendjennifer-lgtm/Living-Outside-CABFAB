// "fair for everyone · How it is counted".
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn } from '../../components/anim';
import { ExplainCard } from '../../components/ExplainCard';
import { Kicker, Label, Title, TopLink } from '../../components/kit';
import { Button, Screen } from '../../components/ui';
import { colors, fonts } from '../../theme';

export default function HowCounted() {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/leaderboard'));
  return (
    <Screen style={{ gap: 12 }} footer={<Button label="Got it" onPress={back} />}>
      <TopLink onPress={back} />
      <Kicker>fair for everyone</Kicker>
      <Title>How it is counted</Title>
      <ExplainCard icon="chart" delay={60} title="Stamps per person" body="We add up all stamps and divide by the colleagues who used the app. Small and big companies compete fairly." />
      <ExplainCard icon="calendar" delay={120} title="A fresh start every month" body="The ranking resets on the 1st of every month, so everyone can climb again." />
      <ExplainCard icon="shield" delay={180} title="Only shown from 3 colleagues" body="A company appears once 3 of its colleagues have joined, so no single person can be recognised." />
      <FadeIn delay={240} style={s.example}>
        <Label>Example</Label>
        <Text style={s.ex}>Company A:</Text>
        <Text style={s.ex}>58 stamps ÷ 10 colleagues = 5.8 per person</Text>
      </FadeIn>
      <View style={{ height: 8 }} />
    </Screen>
  );
}

const s = StyleSheet.create({
  example: { backgroundColor: colors.sky, borderRadius: 18, padding: 16, gap: 2 },
  ex: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
});
