// "All companies": the full weekly ranking.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { CompanyRow, LinkRow } from '../../components/CompanyRow';
import { Kicker, Title, TopLink } from '../../components/kit';
import { TabBar } from '../../components/TabBar';
import { Screen } from '../../components/ui';
import { useLeaderboard } from '../../lib/leaderboard';
import { colors, type } from '../../theme';

export default function AllCompanies() {
  const { companies } = useLeaderboard();
  return (
    <Screen style={{ gap: 10 }} footer={<TabBar active="trophy" />}>
      <TopLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/leaderboard'))} />
      <Kicker>who is out this week</Kicker>
      <Title>All companies</Title>
      <Text style={s.small}>Ranked by stamps per person. Updated today. Resets on Monday.</Text>
      {companies.map((c, i) => (
        <CompanyRow key={c.name} c={c} rank={i + 1} delay={60 + i * 60} showCount />
      ))}
      <View style={{ alignItems: 'center' }}>
        <LinkRow label="How points are counted" href="/leaderboard/how" />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({ small: { ...type.small, color: colors.plum } });
