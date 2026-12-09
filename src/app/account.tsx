// Account: who you are, your totals, and settings (haptics, reminders, visibility).
// Opens from the round profile button at the top right of Home (it is not a tab).
// With Supabase on: your email, company and a sign out button.
import { router } from 'expo-router';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { FadeIn, Pop } from '../components/anim';
import { Icon, type IconName } from '../components/Icons';
import { Avatar, InfoRow, Kicker, Label, Title, TopLink } from '../components/kit';
import { Button, Screen } from '../components/ui';
import { haptic } from '../lib/feedback';
import { rewardsEarned } from '../lib/rules';
import { useStore, type Settings } from '../lib/store';
import { short } from '../lib/time';
import { colors, fonts, type } from '../theme';

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={[s.stat, { backgroundColor: color }]}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function Toggle({ icon, title, sub, value, onChange }: { icon: IconName; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.toggle}>
      <Icon name={icon} size={22} />
      <View style={{ flex: 1 }}>
        <Text style={s.toggleTitle}>{title}</Text>
        <Text style={s.toggleSub}>{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          haptic.select();
          onChange(v);
        }}
        trackColor={{ false: 'rgba(105,22,65,0.2)', true: colors.plum }}
        thumbColor={v(value)}
        accessibilityLabel={title}
      />
    </View>
  );
}
const v = (on: boolean) => (on ? colors.yellow : colors.white);

export default function Account() {
  const { name, stamps, log, streak, vouchersUsed, settings, setSetting, reset, loadDemo, online, account, signOut } = useStore();
  const minutes = log.reduce((n, l) => n + (l.endedAt - l.startedAt) / 60000, 0);
  const coffees = rewardsEarned(stamps);
  const set = (k: keyof Settings) => (on: boolean) => setSetting({ [k]: on });

  return (
    <Screen style={{ gap: 14 }}>
      <TopLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
      <Kicker>that's you!</Kicker>
      <Title>Account</Title>

      <FadeIn style={s.profile}>
        <Pop delay={120}>
          <Avatar letter={name[0]} size={64} />
        </Pop>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{name}</Text>
          <Text style={s.small}>{`${online ? account?.company ?? 'No company yet' : 'Fabrik Studio'} · Caballero Fabriek`}</Text>
          <Text style={s.small}>{online ? account?.email ?? '' : 'Sample mode, saved on this phone'}</Text>
        </View>
      </FadeIn>

      <FadeIn delay={100} style={s.stats}>
        <Stat value={String(stamps)} label="stamps all time" color={colors.sky} />
        <Stat value={`${coffees}`} label={`rewards earned${vouchersUsed.length ? `, ${vouchersUsed.length} used` : ''}`} color={colors.yellow} />
        <Stat value={short(minutes)} label="time outside" color={colors.pink} />
        <Stat value={`${streak}`} label="day streak" color={colors.straw} />
      </FadeIn>

      <Label>Settings</Label>
      <FadeIn delay={180} style={s.group}>
        <Toggle icon="vibrate" title="Haptic feedback" sub="Little buzzes when you tap, check in and earn a stamp" value={settings.haptics} onChange={set('haptics')} />
        <View style={s.line} />
        <Toggle icon="bell" title="2 hour reminder" sub="Ask if I'm still outside" value={settings.reminders} onChange={set('reminders')} />
        <View style={s.line} />
        <Toggle icon="group" title="Show me in Who's out" sub="Colleagues see when you're outside" value={settings.showOnMap} onChange={set('showOnMap')} />
      </FadeIn>

      <Label>More</Label>
      <InfoRow icon="trophy" title="Leaderboard" sub="Your company this month" onPress={() => router.push('/leaderboard')} right={<Icon name="chevron" size={18} />} />
      <InfoRow icon="chart" disc={colors.pink} title="Overview" sub="Your time outside by day, week and month" onPress={() => router.push('/overview')} right={<Icon name="chevron" size={18} />} />
      <InfoRow icon="cup" disc={colors.sky} title="How points work" sub="Points, stamps and fair play" onPress={() => router.push('/points')} right={<Icon name="chevron" size={18} />} />
      <InfoRow icon="sun" disc={colors.straw} title="See the intro again" sub="The 11 onboarding screens" onPress={() => router.push('/onboarding')} right={<Icon name="chevron" size={18} />} />

      {online ? (
        <>
          <Text style={s.note}>Your stamps are saved to your account, so they follow you to a new phone.</Text>
          <Button variant="outline" label="Sign out" onPress={() => { haptic.warning(); signOut(); }} />
        </>
      ) : (
        <>
          <Text style={s.note}>Sample mode: no account yet, so your stamps are saved on this phone only.</Text>
          <Button variant="outline" label="Load demo data" onPress={() => loadDemo()} />
          <Button variant="outline" label="Reset everything" onPress={() => { haptic.warning(); reset(); }} />
        </>
      )}
      <Text style={s.dev} onPress={() => router.push('/demo')}>All screens</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.white, borderRadius: 24, padding: 18 },
  name: { fontFamily: fonts.bold, fontSize: 24, color: colors.plum },
  small: { ...type.small, color: colors.plum },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48%', flexGrow: 1, borderRadius: 20, padding: 16 },
  statValue: { fontFamily: fonts.bold, fontSize: 32, letterSpacing: -0.8, color: colors.plum },
  statLabel: { ...type.small, color: colors.plum },
  group: { backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 14 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  toggleTitle: { fontFamily: fonts.medium, fontSize: 16, color: colors.plum },
  toggleSub: { ...type.small, fontSize: 13, color: colors.plum, opacity: 0.8 },
  line: { height: 1, backgroundColor: 'rgba(105,22,65,0.12)' },
  note: { ...type.small, color: colors.plum, opacity: 0.8 },
  dev: { ...type.label, color: colors.plumSoft, textAlign: 'center', marginTop: 4 },
});
