// One row of the company leaderboard: rank bubble (crown on #1), name, stamps per person.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import type { Company } from '../lib/leaderboard';
import { colors, fonts } from '../theme';
import { FadeIn, Pressy } from './anim';
import { Icon } from './Icons';

export function CompanyRow({ c, rank, delay = 0, showCount }: { c: Company; rank: number; delay?: number; showCount?: boolean }) {
  return (
    <FadeIn delay={delay} style={[s.row, c.mine && s.mine]}>
      <View>
        {rank === 1 ? (
          <View style={s.crown}>
            <Icon name="crown" size={14} color={colors.marigold} stroke={2} />
          </View>
        ) : null}
        <View style={s.rank}>
          <Text style={s.rankText}>{rank}</Text>
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.name}>{c.name}</Text>
        {c.mine ? <Text style={s.sub}>{showCount ? `Your company · ${c.colleagues} colleagues` : 'Your company'}</Text> : showCount ? <Text style={s.sub}>{c.colleagues} colleagues</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={s.score}>{c.perPerson.toFixed(1)}</Text>
        <Text style={s.sub}>per person</Text>
      </View>
    </FadeIn>
  );
}

export function LinkRow({ label, href }: { label: string; href: string }) {
  return (
    <Pressy accessibilityRole="link" onPress={() => router.push(href as never)} style={s.link}>
      <Text style={s.linkText}>{label}</Text>
      <Icon name="chevron" size={14} stroke={2} />
    </Pressy>
  );
}

export function Dots({ filled, of }: { filled: number; of: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={[s.dot, i < filled && { backgroundColor: colors.plum }]} />
      ))}
    </View>
  );
}


const s = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 12 },
  linkText: { fontFamily: fonts.medium, fontSize: 14, color: colors.plum },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: colors.plum },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.sky, borderWidth: 1.5, borderColor: colors.plum },
  rank: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: fonts.bold, fontSize: 14, color: colors.plum },
  crown: { position: 'absolute', top: -12, left: 8 },
  name: { fontFamily: fonts.medium, fontSize: 16, color: colors.plum },
  sub: { fontFamily: fonts.regular, fontSize: 11, color: colors.plum, opacity: 0.8 },
  score: { fontFamily: fonts.bold, fontSize: 22, color: colors.plum },
});
