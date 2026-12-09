// Bottom pill tab bar (v1.2 designs): Home (sprout), My network + Leaderboard (people),
// Invites (chat bubble) and Overview (bar chart). Your profile is the round button at the
// top right of Home, not a tab.
//
// The yellow bubble is liquid: when you switch tabs its leading edge springs ahead and the
// trailing edge catches up a moment later, so the bubble stretches into a capsule, flows to
// the new tab and settles back into a circle with a little wobble. A small drop trails behind
// for a gooey feel. The bar remounts with each tab screen, so it remembers the last tab and
// flows from there.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../lib/feedback';
import { usePendingInvites } from '../lib/people';
import { colors, fonts } from '../theme';
import { Icon, type IconName } from './Icons';

export type Tab = 'home' | 'people' | 'messages' | 'overview';

const TABS: { id: Tab; icon: IconName; href: string; label: string }[] = [
  { id: 'home', icon: 'sprout', href: '/home', label: 'Home' },
  { id: 'people', icon: 'group', href: '/social', label: 'My network and leaderboard' },
  { id: 'messages', icon: 'chat', href: '/invites', label: 'Invites and plans' },
  { id: 'overview', icon: 'chart', href: '/overview', label: 'Overview, time outside' },
];

const BAR_H = 64;
const BUBBLE = 48;
const PAD = 8;
let lastIndex = 0; // survives the remount when the next tab screen opens

// Where the bar sits. The screen footer already adds the phone's safe area (the home
// indicator strip, 34 pt on Face ID iPhones) plus 16 pt, which put the bar about 50 pt
// up. iOS's own floating tab bars sit about 20 pt from the bottom edge, so the bar
// pulls itself down to that, and keeps 12 pt on phones with a home button.
const FOOTER_PAD = 16; // Screen's footer paddingBottom, space(4)
const gapBelow = (inset: number) => (inset > 0 ? Math.max(inset - 14, 12) : 12);

export function TabBar({ active }: { active: Tab }) {
  const index = TABS.findIndex((t) => t.id === active);
  const insets = useSafeAreaInsets();
  const pull = FOOTER_PAD + insets.bottom - gapBelow(insets.bottom);
  const waiting = usePendingInvites().length;
  const [w, setW] = useState(0);
  const slot = w ? (w - PAD * 2) / TABS.length : 0;
  const center = (i: number) => PAD + slot * i + slot / 2;

  // Left and right edges of the bubble, animated separately for the stretch.
  const left = useRef(new Animated.Value(0)).current;
  const right = useRef(new Animated.Value(0)).current;
  const drop = useRef(new Animated.Value(0)).current; // trailing droplet centre
  const dropSize = useRef(new Animated.Value(0)).current;
  const iconPop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!w) return;
    const from = center(lastIndex);
    const to = center(index);
    left.setValue(from - BUBBLE / 2);
    right.setValue(from + BUBBLE / 2);
    drop.setValue(from);
    if (from === to) return;
    const forward = to > from;
    const lead = { tension: 170, friction: 14, useNativeDriver: false };
    const lag = { tension: 90, friction: 10, useNativeDriver: false };
    Animated.parallel([
      Animated.spring(forward ? right : left, { toValue: forward ? to + BUBBLE / 2 : to - BUBBLE / 2, ...lead }),
      Animated.sequence([
        Animated.delay(70),
        Animated.spring(forward ? left : right, { toValue: forward ? to - BUBBLE / 2 : to + BUBBLE / 2, ...lag }),
      ]),
      Animated.sequence([Animated.delay(40), Animated.spring(drop, { toValue: to, tension: 60, friction: 9, useNativeDriver: false })]),
      Animated.sequence([
        Animated.timing(dropSize, { toValue: 1, duration: 120, useNativeDriver: false }),
        Animated.timing(dropSize, { toValue: 0, duration: 420, delay: 140, easing: Easing.in(Easing.quad), useNativeDriver: false }),
      ]),
      Animated.sequence([
        Animated.timing(iconPop, { toValue: 0.6, duration: 90, useNativeDriver: Platform.OS !== 'web' }),
        Animated.spring(iconPop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    ]).start();
    lastIndex = index;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, index]);

  const width = Animated.subtract(right, left);
  // Squash a little in height while stretched, like a drop of liquid.
  const height = width.interpolate({ inputRange: [BUBBLE, BUBBLE * 3], outputRange: [BUBBLE, BUBBLE - 10], extrapolate: 'clamp' });
  const top = height.interpolate({ inputRange: [BUBBLE - 10, BUBBLE], outputRange: [(BAR_H - BUBBLE + 10) / 2, (BAR_H - BUBBLE) / 2] });
  const dropD = dropSize.interpolate({ inputRange: [0, 1], outputRange: [0, 22] });

  const go = (i: number) => {
    if (i === index) return;
    haptic.select();
    lastIndex = index;
    router.replace(TABS[i].href as never);
  };

  return (
    <View style={[s.bar, { marginBottom: -pull }]} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[s.drop, { width: dropD, height: dropD, borderRadius: 11, left: Animated.subtract(drop, Animated.divide(dropD, 2)), top: Animated.subtract(BAR_H / 2, Animated.divide(dropD, 2)) }]}
          />
          <Animated.View pointerEvents="none" style={[s.bubble, { left, width, height, top }]} />
        </>
      ) : null}
      {TABS.map((t, i) => {
        const on = i === index;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="tab"
            accessibilityLabel={t.id === 'messages' && waiting ? `${t.label}, ${waiting} new invite${waiting > 1 ? 's' : ''}` : t.label}
            accessibilityState={{ selected: on }}
            onPress={() => go(i)}
            style={s.item}
          >
            <Animated.View style={on ? { transform: [{ scale: iconPop }] } : null}>
              <Icon name={t.icon} size={24} color={on ? colors.plum : colors.cream} />
            </Animated.View>
            {t.id === 'messages' && waiting > 0 ? (
              <View style={s.badge} pointerEvents="none">
                <Text style={s.badgeText}>{waiting > 9 ? '9+' : waiting}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.plum, borderRadius: 999, height: BAR_H, paddingHorizontal: PAD, overflow: 'hidden' },
  item: { flex: 1, height: BAR_H, alignItems: 'center', justifyContent: 'center' },
  bubble: { position: 'absolute', backgroundColor: colors.yellow, borderRadius: BUBBLE / 2 },
  drop: { position: 'absolute', backgroundColor: colors.yellow },
  badge: { position: 'absolute', top: 10, left: '50%', marginLeft: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.orange, borderWidth: 2, borderColor: colors.plum, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: colors.white, lineHeight: 12 },
});
