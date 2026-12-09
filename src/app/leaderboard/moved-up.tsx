// "yay, nice one! Fabrik Studio moved up!" Shown once when your company climbs the
// monthly leaderboard. Starts as a small trophy that grows into the big circle
// (the "rank up, start state" helper in the designs), then confetti.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { Burst, FadeIn, Pop, Twinkle } from '../../components/anim';
import { Icon } from '../../components/Icons';
import { Kicker, Label, TopLink } from '../../components/kit';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { useLeaderboard } from '../../lib/leaderboard';
import { colors, fonts, type } from '../../theme';

const native = Platform.OS !== 'web';

export default function MovedUp() {
  const p = useLocalSearchParams<{ from?: string; to?: string; score?: string; name?: string }>();
  const { mine } = useLeaderboard();
  const name = p.name ?? mine?.name ?? 'Your company';
  const to = Number(p.to ?? mine?.rank ?? 3);
  const from = Number(p.from ?? to + 1);
  const score = p.score ?? (mine ? mine.perPerson.toFixed(1) : '4.7');

  const grow = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    Animated.sequence([
      Animated.delay(350),
      Animated.timing(grow, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.6)), useNativeDriver: native }),
    ]).start(() => {
      setOpen(true);
      haptic.success();
    });
  }, [grow]);
  const scale = grow.interpolate({ inputRange: [0, 1], outputRange: [0.28, 1] });
  const back = () => router.replace('/leaderboard');

  return (
    <Screen style={{ gap: 14, alignItems: 'stretch' }} footer={open ? <Button label="Back to leaderboard" onPress={back} /> : undefined}>
      <TopLink onPress={back} />
      <View style={{ height: 36, justifyContent: 'center' }}>{open ? <Pop><Kicker center>yay, nice one!</Kicker></Pop> : null}</View>
      <View style={s.stage}>
        {open ? <Burst count={26} distance={170} /> : null}
        <Animated.View style={[s.circle, { transform: [{ scale }] }]}>
          <Icon name="trophy" size={110} stroke={1.4} />
        </Animated.View>
        {open ? (
          <>
            <Twinkle style={{ position: 'absolute', left: 30, top: 20 }}>
              <Icon name="sun" size={22} color={colors.marigold} />
            </Twinkle>
            <Twinkle delay={400} style={{ position: 'absolute', right: 30, bottom: 30 }}>
              <Icon name="sun" size={18} color={colors.plum} />
            </Twinkle>
          </>
        ) : null}
      </View>
      {open ? (
        <>
          <FadeIn>
            <Text style={s.title}>{`${name} moved up!`}</Text>
          </FadeIn>
          <FadeIn delay={150} style={s.card}>
            <Label>This month</Label>
            <View style={s.row}>
              <View style={s.oldWrap}>
                <Text style={s.old}>{from}</Text>
              </View>
              <Icon name="arrow" size={22} />
              <Pop delay={350}>
                <View style={s.rank}>
                  <Text style={s.rankText}>{to}</Text>
                </View>
              </Pop>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={s.score}>{score}</Text>
                <Text style={s.small}>per person</Text>
              </View>
            </View>
          </FadeIn>
          <FadeIn delay={300}>
            <Text style={[s.small, { textAlign: 'center' }]}>Your colleagues stamped outside more this month. Thanks for being part of it.</Text>
          </FadeIn>
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  stage: { height: 230, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 200, height: 200, borderRadius: 100, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.6, color: colors.plum, textAlign: 'center' },
  card: { backgroundColor: colors.white, borderRadius: 20, padding: 18, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  oldWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  old: { fontFamily: fonts.bold, fontSize: 16, color: colors.plum },
  rank: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: fonts.bold, fontSize: 20, color: colors.plum },
  score: { fontFamily: fonts.bold, fontSize: 26, color: colors.plum },
  small: { ...type.small, color: colors.plum },
});
