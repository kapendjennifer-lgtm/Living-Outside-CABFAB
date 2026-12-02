// The connection to Supabase (accounts and the database).
// The URL and key come from .env.local (see .env.example). Without them the app
// runs in "sample mode": no sign in, everything saved on this phone only.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const supabase =
  url && key
    ? createClient(url, key, {
        auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      })
    : null;

// true when the app talks to Supabase, false in sample mode.
export const online = supabase !== null;

// Keep the sign in fresh only while the app is open (recommended by Supabase for mobile).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

// Database rows, as the app reads them.
export type SessionRow = {
  id: string;
  activity: string;
  spot: string;
  started_at: string;
  last_tap_at: string;
  ended_at: string | null;
  auto: boolean;
  counted: boolean;
  points: number;
  reason: string | null;
  meeting: unknown;
};
export type ProfileRow = {
  id: string;
  name: string;
  onboarded: boolean;
  haptics: boolean;
  reminders: boolean;
  show_on_map: boolean;
  company: { name: string } | null;
};
