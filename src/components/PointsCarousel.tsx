// Home "Your Points" card plus the swipeable cards that explain how stamps work,
// with the yellow arrow buttons from the Figma home carousel.
import { useRef, useState, type ComponentRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { haptic } from '../lib/feedback';
import { colors, fonts, type } from '../theme';
import { ArtIcon, type Art } from './ActivityArt';
import { Pressy, useGrow } from './anim';
import { Icon } from './Icons';

type Info = { title: string; big: string; art: Art; bg: string; fg: string; body: string; equals?: boolean };

const INFO: Info[] = [
  { title: 'How To Collect Stamps?', big: '50', art: 'cup', bg: colors.plum, fg: colors.white, body: 'A free coffee at 4 stamps, a day of unlimited coffee at 8!', equals: true },
  { title: 'Deep Work Outside', big: '10', art: 'laptop', bg: colors.marigold, fg: colors.yellow, body: 'Get 10 pts per 30 mins working outside. Cap 4 a day for this activity.' },
  { title: 'Mental Walk Outside', big: '10', art: 'walk', bg: colors.yellow, fg: colors.sky, body: 'Get 10 pts for a 15 min walk outside. Cap 1 a day for this activity.' },
  { title: 'Outdoor Meeting', big: '15', art: 'group', bg: colors.plum, fg: colors.orange, body: 'Get 15 pts when meeting outside (20 mins min).' },
  { title: 'Invite a Colleague', big: '10', art: 'star', bg: colors.orange, fg: colors.sky, body: '10 pts for the inviter, 5 pts for the joiner.' },
  { title: 'Rest Break', big: '5', art: 'cup', bg: colors.cobalt, fg: colors.orange, body: 'Get 5 pts when taking a break. Cap 1 a day (10 mins min).' },
];

function Disc({ art, bg, fg }: { art: Art; bg: string; fg: string }) {
  return (
    <View style={s.ring}>
      <View style={[s.disc, { backgroundColor: bg }]}>
        <ArtIcon art={art} size={58} color={fg} />
      </View>
    </View>
  );
}

function PointsPage({ points }: { points: number }) {
  const width = useGrow(points / 50);
  return (
    <View style={s.page}>
      <Text style={s.label}>Your Points</Text>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <View style={s.bigRow}>
            <Text style={s.big}>{points}</Text>
            <Text style={s.unit}>pts</Text>
          </View>
          <Text style={s.small}>out of 50 points</Text>
        </View>
        <Disc art="cup" bg={colors.plum} fg={colors.orange} />
      </View>
      <View style={s.track}>
        <Animated.View style={[s.fill, { width }]} />
      </View>
      <View style={s.ends}>
        <Text style={s.tiny}>0 pts</Text>
        <Text style={s.tiny}>50 pts</Text>
      </View>
      <Text style={s.foot}>{50 - points} more points to your next stamp</Text>
    </View>
  );
}

function InfoPage({ i }: { i: Info }) {
  return (
    <View style={s.page}>
      <Text style={s.label}>{i.title}</Text>
      <View style={s.row}>
        <View style={[s.bigRow, { flex: 1 }]}>
          <Text style={s.big}>{i.big}</Text>
          <Text style={s.unit}>pts</Text>
          {i.equals ? <Text style={[s.unit, { fontSize: 28, marginLeft: 10 }]}>=</Text> : null}
        </View>
        <Disc art={i.art} bg={i.bg} fg={i.fg} />
      </View>
      <Text style={[s.foot, { marginTop: 18 }]}>{i.body}</Text>
    </View>
  );
}

export function PointsCarousel({ points }: { points: number }) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [w, setW] = useState(0);
  const [page, setPage] = useState(0);
  const count = INFO.length + 1;
  const go = (p: number) => {
    const n = Math.max(0, Math.min(count - 1, p));
    haptic.select();
    ref.current?.scrollTo({ x: n * w, animated: true });
    setPage(n);
  };

  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => w && setPage(Math.round(e.nativeEvent.contentOffset.x / w))}
        scrollEventThrottle={16}
        style={s.scroller}
      >
        {[<PointsPage key="p" points={points} />, ...INFO.map((i) => <InfoPage key={i.title} i={i} />)].map((c, k) => (
          <View key={k} style={{ width: w || 1 }}>
            {c}
          </View>
        ))}
      </ScrollView>
      {page > 0 ? (
        <Pressy accessibilityRole="button" accessibilityLabel="Previous card" onPress={() => go(page - 1)} style={[s.arrow, { left: -14 }]} scaleTo={0.85}>
          <Icon name="back" size={20} stroke={2.4} />
        </Pressy>
      ) : null}
      {page < count - 1 ? (
        <Pressy accessibilityRole="button" accessibilityLabel="Next card" onPress={() => go(page + 1)} style={[s.arrow, { right: -14 }]} scaleTo={0.85}>
          <Icon name="chevron" size={20} stroke={2.4} />
        </Pressy>
      ) : null}
      <View style={s.dots}>
        {Array.from({ length: count }, (_, k) => (
          <View key={k} style={[s.dot, k === page && s.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  scroller: { borderRadius: 24 },
  page: { backgroundColor: colors.sky, borderRadius: 24, padding: 22, minHeight: 236, marginHorizontal: 0 },
  label: { fontFamily: fonts.medium, fontSize: 14, letterSpacing: 0.5, color: colors.plum },
  row: { flexDirection: 'row', alignItems: 'center' },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  big: { fontFamily: fonts.bold, fontSize: 64, letterSpacing: -2, color: colors.plum },
  unit: { fontFamily: fonts.medium, fontSize: 20, color: colors.plum },
  small: { ...type.small, color: colors.plum },
  ring: { width: 120, height: 120, borderRadius: 60, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.plum, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 108, height: 108, borderRadius: 54, alignItems: 'center', justifyContent: 'center' },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.cream, overflow: 'hidden', marginTop: 16 },
  fill: { height: 10, backgroundColor: colors.plum, borderRadius: 5 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  tiny: { fontFamily: fonts.regular, fontSize: 12, color: colors.plum },
  foot: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum, textAlign: 'center', marginTop: 8 },
  arrow: { position: 'absolute', top: 100, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(105,22,65,0.25)' },
  dotOn: { width: 18, backgroundColor: colors.plum },
});
