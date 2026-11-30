// "good question · Why am I not listed?" for companies with fewer than 3 colleagues.
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { FadeIn } from '../../components/anim';
import { Dots } from '../../components/CompanyRow';
import { ExplainCard } from '../../components/ExplainCard';
import { Kicker, Label, Title, TopLink } from '../../components/kit';
import { Button, Screen } from '../../components/ui';
import { MIN_COLLEAGUES, useLeaderboard } from '../../lib/leaderboard';
import { colors, fonts } from '../../theme';

export default function WhyNotListed() {
  const { mine } = useLeaderboard();
  const have = Math.min(mine?.colleagues ?? 1, MIN_COLLEAGUES);
  const company = mine?.name ?? 'your company';
  const back = () => (router.canGoBack() ? router.back() : router.replace('/leaderboard?state=almost'));
  return (
    <Screen style={{ gap: 12 }} footer={<Button label="Got it" onPress={back} />}>
      <TopLink onPress={back} />
      <Kicker>good question</Kicker>
      <Title>Why am I not listed?</Title>
      <ExplainCard icon="shield" delay={60} title={`Needs ${MIN_COLLEAGUES} colleagues`} body={`We show a company once ${MIN_COLLEAGUES} colleagues have used the app, so nobody can guess who scored what.`} />
      <FadeIn delay={120} style={s.where}>
        <Label>Where you stand</Label>
        <Text style={s.whereText}>{`${have} of ${MIN_COLLEAGUES} colleagues so far`}</Text>
        <Dots filled={have} of={MIN_COLLEAGUES} />
      </FadeIn>
      <ExplainCard icon="check" delay={180} title="Your stamps still count" body="Everything you collect is saved. It joins the leaderboard once your company qualifies." />
      <ExplainCard icon="group" delay={240} title="What you can do" body={`Ask ${MIN_COLLEAGUES - have || 1} colleague${MIN_COLLEAGUES - have === 1 ? '' : 's'} to check in at a table. Then ${company} shows up.`} />
    </Screen>
  );
}

const s = StyleSheet.create({
  where: { backgroundColor: colors.pink, borderRadius: 18, padding: 16, gap: 6 },
  whereText: { fontFamily: fonts.bold, fontSize: 20, color: colors.plum },
});
