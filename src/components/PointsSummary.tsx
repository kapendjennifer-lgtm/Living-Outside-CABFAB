// Check-out summary on plum: "nice work!" / "fresh mind!" / "recharged!",
// the points earned, and the card with duration and stamps so far.
// With `fixed` it is the "all fixed!" confirmation after an auto-ended session.
import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ART, ArtIcon } from './ActivityArt';
import { Burst, FadeIn, Pop, Twinkle } from './anim';
import { Icon } from './Icons';
import { haptic } from '../lib/feedback';
import { Chip, CloseButton, Kicker, Label } from './kit';
import { StampDots } from './Stamps';
import { Button, Screen } from './ui';
import { COPY } from '../lib/copy';
import { nextReward, POINTS_PER_STAMP, REWARDS, STAMPS_PER_VOUCHER } from '../lib/rules';
import { useStore } from '../lib/store';
import { duration } from '../lib/time';
import { colors, fonts, type } from '../theme';

export function PointsSummary({ fixed }: { fixed?: boolean }) {
  const { lastOutcome: o, stamps, points } = useStore();
  if (!o || !o.counted) return <Redirect href="/home" />;
  const c = COPY[o.activity];
  const art = ART[o.activity];
  const onCard = stamps % STAMPS_PER_VOUCHER || (stamps > 0 ? STAMPS_PER_VOUCHER : 0);
  const next = nextReward(onCard);
  const full = onCard === STAMPS_PER_VOUCHER;
  const chips = o.activity === 'walk' || o.activity === 'break' ? [c.doneChip] : [c.spotTitle, c.doneChip];
  // A new stamp that lands on the 4th or 8th circle unlocks a reward.
  const reward = o.newStamp ? REWARDS.find((r) => r.at === onCard) : undefined;
  const go = () => router.replace(reward ? '/voucher' : '/home');

  return (
    <Screen dark scroll style={{ justifyContent: 'space-between', gap: 16 }}>
      <View style={{ alignItems: 'center' }}>
        <CloseButton dark onPress={() => router.replace('/home')} />
        <Kicker dark center>{fixed ? 'all fixed!' : c.doneKicker}</Kicker>
        <FadeIn delay={100}>
          <Text style={s.title}>{`+${o.points} points ${fixed ? 'added' : 'earned'}`}</Text>
        </FadeIn>
        <View style={s.stage}>
          <Twinkle style={s.sparkL}><Icon name="sun" size={30} color={colors.yellow} /></Twinkle>
          <View style={s.slot}>
            <Burst />
            <Pop delay={350} rotate={-8} onDone={() => haptic.success()}>
              <View style={[s.stamp, { backgroundColor: art.bg }]}>
                <ArtIcon art={art.art} size={72} color={art.fg} />
                <Text style={[s.stampPts, { color: art.bg === colors.plum || art.bg === colors.cobalt || art.bg === colors.orange ? colors.cream : colors.plum }]}>+{o.points} pts</Text>
              </View>
            </Pop>
          </View>
          <Twinkle delay={500} style={s.sparkR}><Icon name="sun" size={22} color={colors.cream} /></Twinkle>
        </View>
        {!fixed ? (
          <View style={s.chips}>
            {chips.map((t) => (
              <Chip key={t} label={t} />
            ))}
          </View>
        ) : null}
      </View>

      <FadeIn delay={500} y={40} style={s.card}>
        {!fixed ? (
        <View style={s.stats}>
          <View>
            <Label>Duration</Label>
            <Text style={s.value}>{duration(o.minutes)}</Text>
          </View>
          <View>
            <Label>Stamps</Label>
            <Text style={s.value}>{onCard} of {STAMPS_PER_VOUCHER}</Text>
          </View>
        </View>
        ) : null}
        <StampDots count={stamps} fresh={o.newStamp} />
        <Text style={s.body}>
          {fixed
            ? 'Good job fixing your session time.'
            : full
              ? 'Your card is full. Enjoy your day of unlimited coffee!'
              : reward
                ? 'Halfway there! Your free coffee is ready.'
                : o.newStamp
                ? `1 new stamp, ${next.left} more for a ${next.name}.`
                : `${POINTS_PER_STAMP - (points % POINTS_PER_STAMP)} more points to your next stamp.`}
        </Text>
        <Button label={reward ? (full ? 'Claim my unlimited day' : 'Claim my coffee') : 'Done'} onPress={go} />
      </FadeIn>
    </Screen>
  );
}

const s = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 48, lineHeight: 50, letterSpacing: -1.4, color: colors.cream, textAlign: 'center' },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 20 },
  sparkL: { marginTop: -60 },
  sparkR: { marginTop: 60 },
  slot: { width: 184, height: 184, borderRadius: 92, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.cream,
    alignItems: 'center', justifyContent: 'center',
  },
  stamp: { width: 136, height: 136, borderRadius: 68, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  stampPts: { fontFamily: fonts.bold, fontSize: 14, color: colors.plum },
  chips: { flexDirection: 'row', gap: 8, marginTop: 16 },
  card: { backgroundColor: colors.cream, borderRadius: 24, padding: 24, gap: 14 },
  stats: { flexDirection: 'row', gap: 40 },
  value: { fontFamily: fonts.bold, fontSize: 24, color: colors.plum },
  body: { ...type.small, color: colors.plum },
});
