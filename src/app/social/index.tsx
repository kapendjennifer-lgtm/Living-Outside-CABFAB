// Who's out in the sunshine: colleagues outside right now, and your own status.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop, Pressy } from '../../components/anim';
import { NetworkSwitch } from '../../components/Segmented';
import { SunCloud } from '../../components/SunCloud';
import { Icon } from '../../components/Icons';
import { Avatar, Chip, Label, Title } from '../../components/kit';
import { TabBar } from '../../components/TabBar';
import { Button, Screen } from '../../components/ui';
import { STATUS_LABEL, useColleagues } from '../../lib/people';
import { useStore } from '../../lib/store';
import { colors, fonts, type } from '../../theme';

const CHIP = { 'Open to join': colors.sky, Focusing: colors.pink, Planned: colors.yellow };

export default function WhosOut() {
  const { name, social, streak, online } = useStore();
  const { list, loading } = useColleagues();
  const st = social.status;

  const act = (who: string, state: string) => {
    if (online) router.push(state === 'Focusing' ? `/social/plan?who=${encodeURIComponent(who)}` : `/social/join?who=${encodeURIComponent(who)}`);
    else if (who === 'Lena') router.push('/social/join');
    else if (who === 'Mara') router.push('/social/plan?who=Mara');
    else router.push(social.coffeeWalk === 'going' ? '/social/going' : '/social/invite');
  };

  return (
    <Screen scroll footer={<TabBar active="trophy" />} style={{ gap: 14 }}>
      <FadeIn style={s.head}>
        <View style={{ flex: 1 }}>
          <Title>Who's out in the sunshine?</Title>
        </View>
        <SunCloud />
      </FadeIn>
      <View style={s.switchRow}>
        <NetworkSwitch active="network" />
        <Chip label={`${Math.max(streak, 3)} day streak`} color={colors.yellow} />
      </View>
      <Label>{`Outside now · ${list.length}`}</Label>

      {!loading && list.length === 0 ? (
        <FadeIn delay={80} style={s.card}>
          <Text style={s.name}>Nobody's out yet</Text>
          <Text style={s.line}>Be the first today. Tap in at a table and colleagues see you here.</Text>
        </FadeIn>
      ) : null}

      {list.map((c, idx) => {
        const invited = social.invited.includes(c.name);
        const going = !online && c.name === 'Justin' && social.coffeeWalk === 'going';
        return (
          <FadeIn key={c.id ?? c.name} delay={80 + idx * 70} style={s.card}>
            <View style={s.row}>
              <Avatar letter={c.name[0]} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{c.name}</Text>
                <Text style={s.line}>{c.line}</Text>
              </View>
              <Chip label={c.state} color={CHIP[c.state]} />
            </View>
            {invited ? (
              <Pop>
                <View style={s.sent}>
                  <Icon name="check" size={16} stroke={2.2} />
                  <Text style={s.sentText}>Invite sent</Text>
                </View>
              </Pop>
            ) : (
              <Button small variant={going ? 'sky' : c.state === 'Focusing' ? 'outline' : 'solid'} label={going ? 'Going' : c.action} onPress={() => act(c.name, c.state)} />
            )}
          </FadeIn>
        );
      })}

      <Pressy style={s.status} onPress={() => router.push('/social/status')} accessibilityRole="button">
        <Avatar letter={name[0]} size={36} />
        <View style={{ flex: 1 }}>
          <Label>Your status</Label>
          <Text style={s.statusText}>
            {st.kind === 'away' ? 'Away' : `${STATUS_LABEL[st.kind]} · ${st.where} · until ${st.until}`}
          </Text>
        </View>
        <Icon name="chevron" size={18} stroke={2} color={colors.plum} />
      </Pressy>
      <Button variant="outline" label="Plan something together" onPress={() => router.push('/social/plan')} />
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: { backgroundColor: colors.white, borderRadius: 20, padding: 14, gap: 12 },
  sent: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.pink, borderRadius: 999, height: 40 },
  sentText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.plum },
  line: { ...type.small, color: colors.plum },
  status: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sky, borderRadius: 20, padding: 14 },
  statusText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
});
