// Small shared building blocks: screen, kicker + title, buttons, card.
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, space, type } from '../theme';
import { Pressy } from './anim';

type ScreenProps = { children: ReactNode; dark?: boolean; style?: ViewStyle; scroll?: boolean; footer?: ReactNode; bg?: string };

// A phone-width page. Every screen scrolls when its content is taller than the phone.
// The scroll area spans the full window (so a mouse wheel or swipe anywhere works),
// while the content stays in a centred phone-width column.
// `footer` (tab bar or main buttons) floats over the bottom; content scrolls underneath
// and fades out softly above it instead of being cut by a hard edge.
export function Screen({ children, dark, style, footer, bg }: ScreenProps) {
  const backgroundColor = bg ?? (dark ? colors.plum : colors.cream);
  const [footerH, setFooterH] = useState(0);
  return (
    <SafeAreaView style={[s.screen, { backgroundColor }]} edges={['top', 'left', 'right', ...(footer ? [] : (['bottom'] as const))]}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.inner, style, footer ? { paddingBottom: footerH + space(2) } : null]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={s.float} pointerEvents="box-none" onLayout={(e: LayoutChangeEvent) => setFooterH(e.nativeEvent.layout.height)}>
          <Svg width="100%" height={FADE} style={s.fade} pointerEvents="none">
            <Defs>
              <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={backgroundColor} stopOpacity={0} />
                <Stop offset="1" stopColor={backgroundColor} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height={FADE} fill="url(#fade)" />
          </Svg>
          <SafeAreaView edges={['bottom']} style={[s.footerWrap, { backgroundColor }]}>
            <View style={s.footer}>{footer}</View>
          </SafeAreaView>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const FADE = 28;

export function Heading({ kicker, title, dark }: { kicker?: string; title: string; dark?: boolean }) {
  const c = dark ? colors.cream : colors.plum;
  return (
    <View style={{ marginBottom: space(5) }}>
      {kicker ? <Text style={[s.kicker, { color: dark ? colors.yellow : c }]}>{kicker}</Text> : null}
      <Text style={[s.title, { color: c }]}>{title}</Text>
    </View>
  );
}

type Variant = 'solid' | 'outline' | 'yellow' | 'cream' | 'outlineCream' | 'sky';
type BtnProps = { label: string; onPress: () => void; variant?: Variant; small?: boolean; style?: ViewStyle };

const BG: Record<Variant, string> = {
  solid: colors.plum, outline: 'transparent', yellow: colors.yellow, cream: colors.cream, outlineCream: 'transparent', sky: colors.sky,
};

export function Button({ label, onPress, variant = 'solid', small, style }: BtnProps) {
  const bg = BG[variant];
  const fg = variant === 'solid' || variant === 'outlineCream' ? colors.cream : colors.plum;
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        s.btn,
        small && s.btnSmall,
        { backgroundColor: bg },
        variant === 'outline' && s.btnOutline,
        variant === 'outlineCream' && [s.btnOutline, { borderColor: colors.cream }],
        style,
      ]}
    >
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressy>
  );
}

export function Card({ children, color = colors.sky, style }: { children: ReactNode; color?: string; style?: ViewStyle }) {
  return <View style={[s.card, { backgroundColor: color }, style]}>{children}</View>;
}

export const text = StyleSheet.create({
  body: { ...type.body, color: colors.plum },
  label: { ...type.label, color: colors.plum },
  heading: { ...type.heading, color: colors.plum },
  big: { ...type.display, color: colors.plum },
});

const s = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1, width: '100%' },
  float: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fade: { position: 'absolute', top: -FADE, left: 0, right: 0 },
  footerWrap: { width: '100%', alignItems: 'center' },
  footer: { width: '100%', maxWidth: 440, paddingHorizontal: space(6), paddingBottom: space(4), paddingTop: space(2), gap: 10 },
  inner: { flexGrow: 1, width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: space(6), paddingTop: space(6), paddingBottom: space(4) },
  kicker: { fontFamily: fonts.hand, fontSize: 22, marginBottom: 2 },
  title: type.title,
  btn: { height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(6) },
  btnSmall: { height: 40 },
  btnOutline: { borderWidth: 1.5, borderColor: colors.plum },
  btnText: { fontFamily: fonts.medium, fontSize: 16 },
  card: { borderRadius: radius.card, padding: space(6) },
});
