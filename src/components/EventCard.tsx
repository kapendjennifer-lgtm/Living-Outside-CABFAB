// The card on "You're joining …", "… invited you" and "See you at 15:00".
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, type } from '../theme';
import { Avatar } from './kit';

export function EventCard({ letter, title, lines, color }: { letter: string; title: string; lines: string[]; color?: string }) {
  return (
    <View style={s.card}>
      <Avatar letter={letter} size={52} color={color} />
      <Text style={s.title}>{title}</Text>
      {lines.map((l) => (
        <Text key={l} style={s.line}>{l}</Text>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 24, padding: 20, gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.plum, marginTop: 8 },
  line: { ...type.body, color: colors.plum },
});
