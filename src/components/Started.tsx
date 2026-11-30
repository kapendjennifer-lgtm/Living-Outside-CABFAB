// Plum "you're in!" screen shown right after a check-in (and when a meeting starts).

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../theme';
import { useEffect } from 'react';
import { haptic } from '../lib/feedback';
import { Bubble, type StampKind } from './ActivityArt';
import { FadeIn, Pop, Twinkle } from './anim';
import { Chip, CloseButton, Kicker, Label } from './kit';
import { Button, Screen } from './ui';

type Stat = { label: string; value: string };
type Props = {
  title: string;
  kind: StampKind;
  cardTitle: string;
  cardSub: string;
  stats: Stat[];
  chips: string[];
  button: string;
  onButton: () => void;
  onClose: () => void;
};

// Hand-drawn sparkles and squiggles from the Figma doodle set (redrawn), twinkling.
function Sparkle({ color, size = 34 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M20 2 l5 13 l13 5 l-13 5 l-5 13 l-5 -13 l-13 -5 l13 -5z" fill={color} />
    </Svg>
  );
}
function Burstline({ color }: { color: string }) {
  return (
    <Svg width={34} height={34} viewBox="0 0 40 40">
      <Path d="M20 4v8 M20 28v8 M4 20h8 M28 20h8 M9 9l5 5 M26 26l5 5 M9 31l5-5 M26 14l5-5" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}
export function Doodles({ color = colors.yellow }: { color?: string }) {
  return (
    <View style={{ height: 120, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10 }}>
      <Twinkle><Sparkle color={color} size={40} /></Twinkle>
      <Twinkle delay={300} style={{ marginTop: 50 }}>
        <Svg width={90} height={30} viewBox="0 0 90 30">
          <Path d="M4 20 q10 -18 20 0 t20 0 t20 0 t20 0" stroke={color} strokeWidth={3.5} fill="none" strokeLinecap="round" />
        </Svg>
      </Twinkle>
      <Twinkle delay={600}><Burstline color={colors.cream} /></Twinkle>
      <Twinkle delay={900} style={{ marginTop: -40 }}><Sparkle color={colors.marigold} size={26} /></Twinkle>
    </View>
  );
}

export function Started({ title, kind, cardTitle, cardSub, stats, chips, button, onButton, onClose }: Props) {
  useEffect(() => haptic.success(), []);
  return (
    <Screen dark scroll style={{ justifyContent: 'space-between' }}>
      <View>
        <CloseButton dark onPress={onClose} />
        <Pop delay={80}>
          <Kicker dark center>you're in!</Kicker>
        </Pop>
        <FadeIn delay={200} y={24}>
          <Text style={s.title}>{title}</Text>
        </FadeIn>
        <Doodles />
      </View>
      <FadeIn delay={420} y={40} style={s.card}>
        <View style={s.head}>
          <Bubble kind={kind} size={52} ring={false} />
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>{cardTitle}</Text>
            <Text style={s.cardSub}>{cardSub}</Text>
          </View>
        </View>
        <View style={s.stats}>
          {stats.map((st) => (
            <View key={st.label}>
              <Label>{st.label}</Label>
              <Text style={s.value}>{st.value}</Text>
            </View>
          ))}
        </View>
        <View style={s.chips}>
          {chips.map((c) => (
            <Chip key={c} label={c} />
          ))}
        </View>
        <Button label={button} onPress={onButton} />
      </FadeIn>
    </Screen>
  );
}


const s = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 56, lineHeight: 58, letterSpacing: -1.7, color: colors.cream, textAlign: 'center', marginTop: 6 },
  card: { backgroundColor: colors.cream, borderRadius: 24, padding: 24, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.plum },
  cardSub: { fontFamily: fonts.regular, fontSize: 14, color: colors.plum },
  stats: { flexDirection: 'row', gap: 32 },
  value: { fontFamily: fonts.bold, fontSize: 32, letterSpacing: -0.6, color: colors.plum },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
