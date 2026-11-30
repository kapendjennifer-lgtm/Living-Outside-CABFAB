// White explainer card with a yellow icon disc on the right ("How it is counted", "Why am I not listed?").
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, type } from '../theme';
import { FadeIn } from './anim';
import type { IconName } from './Icons';
import { IconDisc } from './kit';

export function ExplainCard({ title, body, icon, delay = 0, children }: { title: string; body: string; icon: IconName; delay?: number; children?: ReactNode }) {
  return (
    <FadeIn delay={delay} style={s.card}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.body}>{body}</Text>
        {children}
      </View>
      <IconDisc name={icon} size={36} />
    </FadeIn>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: colors.white, borderRadius: 18, padding: 16 },
  title: { fontFamily: fonts.medium, fontSize: 16, color: colors.plum },
  body: { ...type.small, fontSize: 13, lineHeight: 19, color: colors.plum },
});
