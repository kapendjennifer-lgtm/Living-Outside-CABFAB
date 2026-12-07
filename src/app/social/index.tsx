// Who's out in the sunshine: invites waiting for you, your plans, who is outside
// right now, everyone else in the building, and your own status. All live.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FadeIn, Pop, Pressy } from '../../components/anim';
import { NetworkSwitch } from '../../components/Segmented';
import { SunCloud } from '../../components/SunCloud';
import { Icon } from '../../components/Icons';
import { Avatar, Chip, Label, Title } from '../../components/kit';
import { InviteCard, KIND_CHIP, PersonAvatar, PlanRow, plansFrom } from '../../components/People';
import { TabBar } from '../../components/TabBar';
import { Button, Screen } from '../../components/ui';
import { STATUS_LABEL, useSocial, type Person } from '../../lib/people';
import { useStore } from '../../lib/store';
import { colors, fonts, type } from '../../theme';

export default function WhosOut() {
  const { name, social, streak } = useStore();
  const { people, invites, loading } = useSocial();
  const st = social.status;

  const waiting = invites.filter((i) => !i.mine && i.status === 'pending');
  const plans = plansFrom(invites);
  const invitedToday = new Set(invites.filter((i) => i.mine && i.status === 'pending').map((i) => i.to.id));
  const out = people.filter((p) => p.outside || p.kind !== 'away');
  const rest = people.filter((p) => !(p.outside || p.kind !== 'away'));

  const act = (p: Person) => {
    if (p.kind === 'open' && p.outside) router.push(`/social/join?id=${p.id}`);
    else router.push(`/social/plan?who=${p.id}`);
  };
  const actLabel = (p: Person) => (p.kind === 'open' && p.outside ? `Join ${p.name}` : p.kind === 'focusing' ? 'Plan a walk after' : `Invite ${p.name}`);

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

      {waiting.length ? <Label>{waiting.length === 1 ? 'For you' : `For you · ${waiting.length}`}</Label> : null}
      {waiting.map((i, n) => (
        <InviteCard key={i.id} invite={i} delay={60 + n * 90} />
      ))}

      {plans.length ? <Label>Your plans today</Label> : null}
      {plans.map((p, n) => (
        <FadeIn key={p.plan} delay={80 + n * 60}>
          <PlanRow p={p} />
        </FadeIn>
      ))}

      <Label>{loading ? 'Outside now' : `Outside now · ${out.length}`}</Label>
      {!loading && out.length === 0 ? (
        <FadeIn delay={80} style={s.card}>
          <Text style={s.name}>Nobody's out yet</Text>
          <Text style={s.line}>Be the first today. Tap in at a table or share your status, and colleagues see you here.</Text>
        </FadeIn>
      ) : null}
      {out.map((c, idx) => (
        <FadeIn key={c.id} delay={80 + idx * 70} style={s.card}>
          <View style={s.row}>
            <PersonAvatar name={c.name} live={c.outside} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{c.name}</Text>
              <Text style={s.line}>{c.line}</Text>
              {!c.sameCompany && c.company ? <Text style={s.company}>{c.company}</Text> : null}
            </View>
            <Chip label={STATUS_LABEL[c.kind]} color={KIND_CHIP[c.kind]} />
          </View>
          {invitedToday.has(c.id) ? <Sent /> : <Button small variant={c.kind === 'focusing' ? 'outline' : 'solid'} label={actLabel(c)} onPress={() => act(c)} />}
        </FadeIn>
      ))}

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
  status: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sky, borderRadius: 20, padding: 14 },
  statusText: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
});
