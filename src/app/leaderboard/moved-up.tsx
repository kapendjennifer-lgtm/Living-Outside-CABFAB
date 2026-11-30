// "yay, nice one! Fabrik Studio moved up!" celebration, shown once after the weekly update.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Burst, FadeIn, Pop, Twinkle } from '../../components/anim';
import { Icon } from '../../components/Icons';
import { Kicker, Label, TopLink } from '../../components/kit';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { colors, fonts, type } from '../../theme';

export default function MovedUp() {
  useEffect(() => {
    const id = setTimeout(() => haptic.success(), 450);
    return () => clearTimeout(id);
  }, []);
  return (
    <Screen style={{ gap: 14, alignItems: 'stretch' }} footer={<Button label="Back to leaderboard" onPress={() => router.replace('/leaderboard')} />}>
      <TopLink onPress={() => router.replace('/leaderboard')} />
      <Pop delay={100}>
        <Kicker center>yay, nice one!</Kicker>
      </Pop>
      <View style={s.stage}>
        <Burst count={24} distance={170} />
        <Pop delay={300}>
          <View style={s.circle}>
            <Icon name="trophy" size={110} stroke={1.4} />
          </View>
        </Pop>
        <Twinkle style={{ position: 'absolute', left: 30, top: 20 }}>
          <Icon name="sun" size={22} color={colors.marigold} />
        </Twinkle>
        <Twinkle delay={400} style={{ position: 'absolute', right: 30, bottom: 30 }}>
          <Icon name="sun" size={18} color={colors.plum} />
        </Twinkle>
      </View>
      <FadeIn delay={500}>
        <Text style={s.title}>Fabrik Studio moved up!</Text>
      </FadeIn>
      <FadeIn delay={650} style={s.card}>
        <Label>This week</Label>
        <View style={s.row}>
          <Text style={s.old}>4</Text>
          <Icon name="arrow" size={22} />
          <Pop delay={900}>
            <View style={s.rank}>
              <Text style={s.rankText}>3</Text>
            </View>
          </Pop>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={s.score}>4.7</Text>
            <Text style={s.small}>per person</Text>
          </View>
        </View>
      </FadeIn>
      <Text style={[s.small, { textAlign: 'center' }]}>Your colleagues stamped outside more this week. Thanks for being part of it.</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  stage: { height: 230, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 200, height: 200, borderRadius: 100, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.6, color: colors.plum, textAlign: 'center' },
  card: { backgroundColor: colors.white, borderRadius: 20, padding: 18, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  old: { fontFamily: fonts.bold, fontSize: 18, color: colors.plum, opacity: 0.5 },
  rank: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: fonts.bold, fontSize: 20, color: colors.plum },
  score: { fontFamily: fonts.bold, fontSize: 26, color: colors.plum },
  small: { ...type.small, color: colors.plum },
});
