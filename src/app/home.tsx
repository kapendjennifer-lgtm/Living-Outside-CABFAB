// Home: points carousel (your points + how stamps work), the stamp card, and today outside.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Bubble } from '../components/ActivityArt';
import { FadeIn, Pressy } from '../components/anim';
import { DayOverview, StampsCard } from '../components/Cards';
import { Icon } from '../components/Icons';
import { IconDisc, Kicker, Title } from '../components/kit';
import { PointsCarousel } from '../components/PointsCarousel';
import { TabBar } from '../components/TabBar';
import { Screen } from '../components/ui';
import { COPY } from '../lib/copy';
import { POINTS_PER_STAMP } from '../lib/rules';
import { useStore } from '../lib/store';
import { today } from '../lib/today';
import { colors, fonts, type } from '../theme';

export default function Home() {
  const { name, points, stamps, stampKinds, active, log, vouchersReady, nextVoucher, loadDemo, reset, online } = useStore();
  const day = today(log, points);

  return (
    <Screen footer={<TabBar active="home" />} style={{ gap: 16 }}>
      <FadeIn style={s.head}>
        <View style={{ flex: 1 }}>
          <Kicker>{`hello ${name}!`}</Kicker>
          <Title>{vouchersReady > 0 ? 'Your coffee is ready!' : 'Your next stamp is getting closer!'}</Title>
        </View>
        <Pressy accessibilityRole="button" accessibilityLabel="Account" onPress={() => router.push('/account')} scaleTo={0.88}>
          <IconDisc name="person" color={colors.sky} />
        </Pressy>
      </FadeIn>

      {active ? (
        <FadeIn delay={60}>
          <Pressy style={s.live} onPress={() => router.push('/session')} accessibilityRole="button">
            <Bubble kind={active.activity} size={44} ring={false} />
            <Text style={s.liveText}>{COPY[active.activity].activeTitle}: you're checked in</Text>
            <Icon name="arrow" color={colors.cream} />
          </Pressy>
        </FadeIn>
      ) : null}

      {vouchersReady > 0 ? (
        <FadeIn delay={60}>
          <Pressy style={s.voucher} onPress={() => router.push('/voucher')} accessibilityRole="button">
            <Bubble kind="break" size={44} ring={false} />
            <Text style={s.voucherText}>{nextVoucher === 'unlimited_day' ? 'Your unlimited coffee day is ready' : 'Your free coffee is ready'}</Text>
            <Icon name="arrow" />
          </Pressy>
        </FadeIn>
      ) : null}

      <FadeIn delay={100}>
        <PointsCarousel points={points % POINTS_PER_STAMP} />
      </FadeIn>
      <FadeIn delay={180}>
        <StampsCard stamps={stamps} kinds={stampKinds} />
      </FadeIn>
      {!active ? (
        <FadeIn delay={240}>
          <Pressy style={s.checkin} onPress={() => router.push('/checkin')} accessibilityRole="button" accessibilityLabel="Check in outside">
            <Text style={s.checkinText}>Check in outside</Text>
            <Icon name="arrow" size={18} color={colors.plum} stroke={2} />
          </Pressy>
        </FadeIn>
      ) : null}
      <FadeIn delay={300}>
        <DayOverview {...day} />
      </FadeIn>

      <View style={s.devRow}>
        <Text style={s.dev} onPress={() => router.push('/demo')}>All screens</Text>
        {!online ? <Text style={s.dev} onPress={() => loadDemo()}>Load demo data</Text> : null}
        {!online ? <Text style={s.dev} onPress={reset}>Reset</Text> : null}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.plum, borderRadius: 20, padding: 12 },
  liveText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.cream },
  voucher: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.yellow, borderRadius: 20, padding: 12 },
  voucherText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.plum },
  checkin: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, borderWidth: 1.5, borderColor: colors.plum, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 12 },
  checkinText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  devRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 4 },
  dev: { ...type.label, color: colors.plumSoft },
});
