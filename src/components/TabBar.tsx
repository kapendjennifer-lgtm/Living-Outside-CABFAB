// Bottom pill tab bar from the newest Home: Home (sprout), Calendar, Leaderboard (trophy), Account.
// The yellow circle slides to the active tab.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Pressy } from './anim';
import { Icon, type IconName } from './Icons';

export type Tab = 'home' | 'calendar' | 'trophy' | 'account';

const TABS: { id: Tab; icon: IconName; href: string; label: string }[] = [
  { id: 'home', icon: 'sprout', href: '/home', label: 'Home' },
  { id: 'calendar', icon: 'calendar', href: '/calendar', label: 'Calendar' },
  { id: 'trophy', icon: 'trophy', href: '/social', label: "Who's out and leaderboard" },
  { id: 'account', icon: 'person', href: '/account', label: 'Account' },
];

export function TabBar({ active }: { active: Tab }) {
  return (
    <View style={s.bar}>
      {TABS.map((t) => {
        const on = t.id === active;
        return (
          <Pressy
            key={t.id}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: on }}
            feel="select"
            scaleTo={0.85}
            onPress={() => !on && router.replace(t.href as never)}
            style={[s.item, on && s.on]}
          >
            <Icon name={t.icon} size={24} color={on ? colors.plum : colors.cream} />
          </Pressy>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: colors.plum, borderRadius: 999, height: 64, paddingHorizontal: 8 },
  item: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.yellow },
});
