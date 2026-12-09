// Keeps colleagues and invites live while the app is open, and drops a toast
// from the top when someone invites you ("Mara invited you · Walk at 16:00").
// Lives once in the root layout.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../lib/feedback';
import { onInviteArrived, pingPeople, planLine, useSocial, type Invite } from '../lib/people';
import { useStore } from '../lib/store';
import { colors, fonts, type } from '../theme';
import { Pressy } from './anim';
import { Avatar } from './kit';

export function LiveSocial() {
  const { signedIn, active, social, account } = useStore();
  useSocial(); // opens the live connection
  const insets = useSafeAreaInsets();

  // Your check in, check out, status or name changed: tell the other phones,
  // after a moment so the server has saved it first.
  const key = `${signedIn}|${active?.activity ?? ''}|${active?.startedAt ?? ''}|${social.status.kind}|${social.status.where}|${social.status.until}|${account?.name ?? ''}`;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(pingPeople, 1500);
    return () => clearTimeout(t);
  }, [key]);

  // The toast.
  const [toast, setToast] = useState<Invite | null>(null);
  const y = useRef(new Animated.Value(-160)).current;
  useEffect(
    () =>
      onInviteArrived((i) => {
        haptic.success();
        setToast(i);
      }),
    [],
  );
  useEffect(() => {
    if (!toast) return;
    y.setValue(-160);
    Animated.spring(y, { toValue: 0, tension: 120, friction: 9, useNativeDriver: true }).start();
    const t = setTimeout(hide, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);
  const hide = () => Animated.timing(y, { toValue: -160, duration: 220, useNativeDriver: true }).start(() => setToast(null));

  if (!toast) return null;
  return (
    <Animated.View style={[s.wrap, { top: insets.top + 8, transform: [{ translateY: y }] }]} pointerEvents="box-none">
      <Pressy
        style={s.toast}
        accessibilityRole="button"
        accessibilityLabel={`${toast.from.name} invited you. Open the invite.`}
        onPress={() => {
          hide();
          router.push(`/social/invite?id=${toast.id}`);
        }}
      >
        <Avatar letter={toast.from.name[0] ?? '?'} size={42} color={colors.sky} />
        <View style={{ flex: 1 }}>
          <Text style={s.kicker}>{toast.what === 'join' ? 'on the way!' : 'psst, an invite!'}</Text>
          <Text style={s.title} numberOfLines={1}>
            {toast.what === 'join' ? `${toast.from.name} is coming to join you` : `${toast.from.name} invited you`}
          </Text>
          <Text style={s.line} numberOfLines={1}>{planLine(toast)}</Text>
        </View>
      </Pressy>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16, zIndex: 50 },
  toast: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.yellow,
    borderRadius: 24,
    padding: 14,
    borderWidth: 2,
    borderColor: colors.plum,
    shadowColor: colors.plum,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  kicker: { fontFamily: fonts.hand, fontSize: 20, color: colors.plum, marginBottom: -2 },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.plum },
  line: { ...type.small, color: colors.plum },
});
