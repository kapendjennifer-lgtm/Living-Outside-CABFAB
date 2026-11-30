// Small motion helpers built on React Native's Animated (works on phone and web).
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { haptic } from '../lib/feedback';

const native = Platform.OS !== 'web';

/** Fades and slides its children up when the screen opens. Stagger with `delay`. */
export function FadeIn({ children, delay = 0, y = 14, style }: { children: ReactNode; delay?: number; y?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, delay]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** Springs in from small to full size, with a little overshoot. */
export function Pop({ children, delay = 0, rotate = 0, style, onDone }: { children: ReactNode; delay?: number; rotate?: number; style?: StyleProp<ViewStyle>; onDone?: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, friction: 4, tension: 90, useNativeDriver: native }),
    ]).start(() => onDone?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, delay]);
  const spin = v.interpolate({ inputRange: [0, 1], outputRange: [`${rotate - 25}deg`, `${rotate}deg`] });
  return <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v }, { rotate: spin }] }]}>{children}</Animated.View>;
}

/** Gently breathes forever (tap rings, live dots). */
export function Pulse({ children, from = 0.94, to = 1.04, duration = 1100, style }: { children: ReactNode; from?: number; to?: number; duration?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** Twinkling sparkle: fades and rotates a little, forever. */
export function Twinkle({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: native }),
        Animated.timing(v, { toValue: 0, duration: 900, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  return (
    <Animated.View
      style={[style, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.15] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '20deg'] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

/** Animated width for progress bars (0..1). */
export function useGrow(value: number, delay = 200) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 700, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [v, value, delay]);
  return v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
}

const OUTER = new Set(['flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'minWidth', 'maxWidth', 'position', 'top', 'left', 'right', 'bottom', 'zIndex']);

type PressyProps = PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; feel?: 'tap' | 'select' | 'none'; children: ReactNode };

/** Pressable that squishes when pressed and gives a light haptic tick. */
export function Pressy({ style, scaleTo = 0.96, feel = 'tap', onPressIn, onPressOut, onPress, children, ...rest }: PressyProps) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) => Animated.spring(v, { toValue: x, friction: 5, tension: 300, useNativeDriver: native }).start();
  // Layout keys (flex, width, position…) belong on the outer pressable so it sizes and sits
  // where the caller expects; looks (colours, padding, radius) stay on the scaling inner view.
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(flat)) (OUTER.has(k) || k.startsWith('margin') ? outer : inner)[k] = val;
  if ('flex' in outer || 'flexGrow' in outer || 'width' in outer) inner.flexGrow = 1;
  return (
    <Pressable
      {...rest}
      style={outer as ViewStyle}
      onPressIn={(e) => {
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feel !== 'none') haptic[feel]();
        onPress?.(e);
      }}
    >
      <Animated.View style={[inner as ViewStyle, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

const BURST_COLORS = ['#FCEA10', '#B9DCF4', '#EB5C2C', '#E1A2A3', '#F7F0E3'];

/** One-off confetti burst from the centre of its box (stamp added, moved up). */
export function Burst({ count = 18, distance = 140, size = 10 }: { count?: number; distance?: number; size?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
  }, [v]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 3) * 0.2;
        const d = distance * (0.7 + ((i * 37) % 30) / 100);
        const tx = v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * d] });
        const ty = v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * d + 30] });
        const op = v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
        const rot = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * 220}deg`] });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', width: i % 3 ? size : size * 0.6, height: i % 3 ? size * 0.45 : size * 0.6, borderRadius: i % 3 ? 2 : size,
              backgroundColor: BURST_COLORS[i % BURST_COLORS.length], opacity: op, transform: [{ translateX: tx }, { translateY: ty }, { rotate: rot }],
            }}
          />
        );
      })}
    </Animated.View>
  );
}
