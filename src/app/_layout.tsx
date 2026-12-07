import { Caveat_700Bold } from '@expo-google-fonts/caveat';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import { router, Stack, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LiveSocial } from '../components/LiveSocial';
import { StoreProvider, useStore } from '../lib/store';

function Gate() {
  const { ready, online, signedIn, needsProfile } = useStore();
  const segments = useSegments();
  // With Supabase on, every screen needs an account: send people to sign in first.
  const mustSignIn = online && (!signedIn || needsProfile);
  useEffect(() => {
    if (ready && mustSignIn && segments[0] !== 'sign-in') router.replace('/sign-in');
  }, [ready, mustSignIn, segments]);
  if (!ready) return null;
  return (
    <>
      <Screens />
      {online && signedIn && !needsProfile ? <LiveSocial /> : null}
    </>
  );
}

function Screens() {
  // Pushed screens slide in; tab screens swap instantly so the tab bar bubble can flow; celebrations rise from the bottom.
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', gestureEnabled: true }}>
      {['home', 'calendar', 'social/index', 'account', 'leaderboard/index'].map((n) => (
        <Stack.Screen key={n} name={n} options={{ animation: 'none' }} />
      ))}
      {['started', 'stamp', 'meeting/started', 'reminder', 'voucher', 'leaderboard/moved-up'].map((n) => (
        <Stack.Screen key={n} name={n} options={{ animation: 'fade_from_bottom' }} />
      ))}
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold, Caveat_700Bold });
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <Gate />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
