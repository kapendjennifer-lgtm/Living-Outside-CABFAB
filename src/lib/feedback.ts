// Haptic feedback in one place, so every screen feels the same.
// Light tick on taps, a firmer bump on check-in/out, and a success buzz for stamps.
// Can be switched off in Account. On web these are silent no-ops.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let enabled = true;
export const setHaptics = (on: boolean) => {
  enabled = on;
};

const run = (fn: () => Promise<void>) => {
  if (!enabled || Platform.OS === 'web') return;
  fn().catch(() => {});
};

export const haptic = {
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => run(() => Haptics.selectionAsync()),
  bump: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)), // NFC tap landed
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
