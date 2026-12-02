// Leaderboard (company level, stamps per person, weekly). Your company is highlighted.
// If fewer than 3 colleagues use the app, an "Almost there" card shows instead of your row.
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop, Twinkle } from '../../components/anim';
import { CompanyRow, Dots, LinkRow } from '../../components/CompanyRow';
import { Icon } from '../../components/Icons';
import { Kicker, Label, Title } from '../../components/kit';
import { NetworkSwitch } from '../../components/Segmented';
import { TabBar } from '../../components/TabBar';
import { Screen } from '../../components/ui';
import { BUILDING, MIN_COLLEAGUES, useLeaderboard } from '../../lib/leaderboard';
import { colors, fonts, type } from '../../theme';

export default function Leaderboard() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const { companies, mine, total } = useLeaderboard();
  // "Almost there" when your company has fewer than 3 colleagues in the app (or the demo asks for it).
  const almost = state === 'almost' || (!!mine && !mine.listed);
  const have = state === 'almost' ? 1 : Math.min(mine?.colleagues ?? 1, MIN_COLLEAGUES);
  const toGo = MIN_COLLEAGUES - have;

  return (
    <Screen footer={<TabBar active="trophy" />} style={{ gap: 12 }}>
      <Kicker>who is out this week</Kicker>
      <Title>Leaderboard</Title>
      <NetworkSwitch active="leaderboard" />

      {almost ? (
        <FadeIn style={[s.hero, { backgroundColor: colors.pink }]}>
          <Label>Almost there</Label>
          <Text style={s.heroTitle}>{`${toGo} more colleague${toGo === 1 ? '' : 's'} to go`}</Text>
          <Text style={s.small}>{`${mine?.name ?? 'Your company'} shows up here once ${MIN_COLLEAGUES} colleagues have used the app. ${have} of ${MIN_COLLEAGUES} so far.`}</Text>
          <Dots filled={have} of={MIN_COLLEAGUES} />
        </FadeIn>
      ) : (
        <FadeIn style={s.hero}>
          <View style={{ flex: 1 }}>
            <Label>Outside together this week</Label>
            <Text style={s.heroTitle}>{total} stamps</Text>
            <Text style={s.small}>{`from ${companies.length} ${companies.length === 1 ? 'company' : 'companies'} at ${BUILDING}`}</Text>
          </View>
          <Pop delay={250}>
            <View style={s.trophy}>
              <Icon name="trophy" size={44} stroke={1.8} />
            </View>
          </Pop>
          <Twinkle style={s.spark}>
            <Icon name="sun" size={18} color={colors.marigold} />
          </Twinkle>
        </FadeIn>
      )}

      {companies.slice(0, 3).map((c, i) => (
        <CompanyRow key={c.name} c={c} rank={i + 1} delay={120 + i * 70} />
      ))}
      {!almost && mine && mine.rank > 3 ? <CompanyRow c={mine} rank={mine.rank} delay={360} /> : null}

      <View style={{ alignItems: 'center', gap: 4, marginTop: 4 }}>
        {almost ? <LinkRow label="Why isn't my company listed?" href="/leaderboard/why" /> : <LinkRow label="See all companies" href="/leaderboard/all" />}
        <LinkRow label="How points are counted" href="/leaderboard/how" />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.sky, borderRadius: 20, padding: 18, gap: 8, flexWrap: 'wrap' },
  heroTitle: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.6, color: colors.plum, width: '100%' },
  small: { ...type.small, color: colors.plum },
  trophy: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute', right: 12, top: 10 },
});
