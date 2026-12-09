// My network, "Who's out in the sunshine?": who is outside right now (join them, plan a
// walk after their focus time, or say "I'm in" to their plan), everyone else in the
// building, and your own status. Invites and plans have their own tab. All live.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop, Pressy } from '../../components/anim';
import { NetworkSwitch } from '../../components/Segmented';
import { SunCloud } from '../../components/SunCloud';
import { Icon } from '../../components/Icons';
import { Avatar, Chip, Label, Title } from '../../components/kit';
import { KIND_CHIP, PersonAvatar } from '../../components/People';
import { TabBar } from '../../components/TabBar';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { answerInvite, planLine, STATUS_LABEL, useSocial, type Invite, type Person } from '../../lib/people';
import { useStore } from '../../lib/store';
import { colors, fonts, type } from '../../theme';

export default function WhosOut() {
  const { name, social, streak } = useStore();
  const { people, invites, loading } = useSocial();
  const st = social.status;

  const waiting = invites.filter((i) => !i.mine && i.status === 'pending');
  // A colleague who invited you to something: their card shows the plan and "I'm in".
  const planned = new Map<string, Invite>();
  waiting.filter((i) => i.what !== 'join').forEach((i) => planned.has(i.from.id) || planned.set(i.from.id, i));
  const invitedToday = new Set(invites.filter((i) => i.mine && i.status === 'pending').map((i) => i.to.id));
  const isOut = (p: Person) => p.outside || p.kind !== 'away' || planned.has(p.id);
  const out = people.filter(isOut);
  const rest = people.filter((p) => !isOut(p));
  const joins = waiting.filter((i) => i.what === 'join');

  const act = (p: Person) => {
    if (p.kind === 'open' && p.outside) router.push(`/social/join?id=${p.id}`);
    else router.push(`/social/plan?who=${p.id}`);
  };
  const actLabel = (p: Person) => (p.kind === 'open' && p.outside ? `Join ${p.name}` : p.kind === 'focusing' ? 'Plan a walk after' : `Invite ${p.name}`);

  return (
    <Screen scroll footer={<TabBar active="people" />} style={{ gap: 14 }}>
      <FadeIn style={s.head}>
        <View style={{ flex: 1 }}>
          <Title>Who's out in the sunshine?</Title>
        </View>
        <SunCloud />
      </FadeIn>
      <View style={s.switchRow}>
        <NetworkSwitch active="network" />
        <Pop delay={200} rotate={4}>
          <Chip label={streak ? `${streak} day streak` : 'Start a streak'} color={colors.yellow} />
        </Pop>
      </View>

      {joins.map((i) => (
        <Pop key={i.id} delay={80} style={s.joinNote}>
          <PersonAvatar name={i.from.name} size={36} live />
          <Text style={[s.statusText, { flex: 1 }]}>{`${i.from.name} is on the way to join you`}</Text>
          <Pressy style={s.invite} onPress={() => { haptic.success(); answerInvite(i.id, true); }} accessibilityRole="button">
            <Text style={s.inviteText}>Nice!</Text>
          </Pressy>
        </Pop>
      ))}

      <Label>{loading ? 'Outside now' : `Outside now · ${out.length}`}</Label>
      {!loading && out.length === 0 ? (
        <FadeIn delay={80} style={s.card}>
          <Text style={s.name}>Nobody's out yet</Text>
          <Text style={s.line}>Be the first today. Tap in at a table or share your status, and colleagues see you here.</Text>
        </FadeIn>
      ) : null}
      {out.map((c, idx) => {
        const plan = planned.get(c.id);
        return (
          <FadeIn key={c.id} delay={80 + idx * 70} style={s.card}>
            <View style={s.row}>
              <PersonAvatar name={c.name} live={c.outside} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{c.name}</Text>
                <Text style={s.line}>{plan ? planLine(plan) + (plan.going.length ? ` · ${plan.going.length} going` : '') : c.line}</Text>
                {!c.sameCompany && c.company ? <Text style={s.company}>{c.company}</Text> : null}
              </View>
              <Chip label={plan ? 'Planned' : STATUS_LABEL[c.kind]} color={plan ? colors.pink : KIND_CHIP[c.kind]} />
            </View>
            {plan ? (
              <Button
                small
                label="I'm in"
                onPress={() => {
                  haptic.success();
                  answerInvite(plan.id, true);
                  router.push(`/social/going?plan=${plan.plan}`);
                }}
              />
            ) : invitedToday.has(c.id) ? (
              <Sent />
            ) : (
              <Button small variant={c.kind === 'focusing' ? 'outline' : 'solid'} label={actLabel(c)} onPress={() => act(c)} />
            )}
          </FadeIn>
        );
      })}

      {rest.length ? <Label>{`In the building · ${rest.length}`}</Label> : null}
      {rest.map((c, idx) => (
        <FadeIn key={c.id} delay={120 + idx * 50} style={s.slim}>
          <PersonAvatar name={c.name} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={s.slimName}>{c.name}</Text>
            <Text style={s.company}>{c.sameCompany ? 'Your team' : c.company ?? 'CabFab'}</Text>
          </View>
          {invitedToday.has(c.id) ? (
            <Chip label="Invite sent" color={colors.pink} />
          ) : (
            <Pressy style={s.invite} onPress={() => act(c)} accessibilityRole="button" accessibilityLabel={`Invite ${c.name}`}>
              <Text style={s.inviteText}>Invite</Text>
            </Pressy>
          )}
        </FadeIn>
      ))}
      {!loading && people.length === 0 ? (
        <Text style={s.line}>Only you so far. When colleagues sign up, they show up here right away.</Text>
      ) : null}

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

function Sent() {
  return (
    <Pop>
      <View style={s.sent}>
        <Icon name="check" size={16} stroke={2.2} />
        <Text style={s.sentText}>Invite sent</Text>
      </View>
    </Pop>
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
  company: { ...type.small, fontSize: 12, color: colors.plumSoft },
  slim: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12 },
  slimName: { fontFamily: fonts.medium, fontSize: 16, color: colors.plum },
  invite: { borderWidth: 1.5, borderColor: colors.plum, borderRadius: 999, paddingHorizontal: 14, height: 34, justifyContent: 'center' },
  inviteText: { fontFamily: fonts.medium, fontSize: 14, color: colors.plum },
  joinNote: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.yellow, borderRadius: 20, padding: 12, borderWidth: 2, borderColor: colors.plum },
  status: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sky, borderRadius: 20, padding: 14 },
  statusText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
});
