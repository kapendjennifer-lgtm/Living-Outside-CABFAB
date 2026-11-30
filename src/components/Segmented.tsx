// "My network | Leaderboard" switch at the top of the people screens.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { Pressy } from './anim';

export function NetworkSwitch({ active }: { active: 'network' | 'leaderboard' }) {
  const item = (id: 'network' | 'leaderboard', label: string, href: string) => {
    const on = id === active;
    return (
      <Pressy feel="select" accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => !on && router.replace(href as never)} style={[s.item, on && s.on]}>
        <Text style={[s.text, on && { color: colors.cream }]}>{label}</Text>
      </Pressy>
    );
  };
  return (
    <View style={s.wrap}>
      {item('network', 'My network', '/social')}
      {item('leaderboard', 'Leaderboard', '/leaderboard')}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignSelf: 'flex-start', borderWidth: 1.5, borderColor: colors.plum, borderRadius: 12, padding: 3, gap: 2 },
  item: { borderRadius: 9, paddingHorizontal: 12, paddingVertical: 6 },
  on: { backgroundColor: colors.plum },
  text: { fontFamily: fonts.medium, fontSize: 13, color: colors.plum },
});
