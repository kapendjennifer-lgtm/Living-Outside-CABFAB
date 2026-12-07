// Pieces for the social screens: colourful avatars, the live "outside now" dot,
// an incoming invite card and a row for a plan.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { haptic } from '../lib/feedback';
import { answerInvite, planLine, WHAT_LABEL, type Invite, type Kind } from '../lib/people';
import { colors, fonts, type } from '../theme';
import { Bubble, type StampKind } from './ActivityArt';
import { Pop, Pressy, Pulse } from './anim';
import { Avatar, Chip } from './kit';
import { Button } from './ui';

const AVATAR = [colors.yellow, colors.sky, colors.pink, colors.straw, colors.marigold];
// Everyone keeps the same colour, picked from their name.
export const avatarColor = (name: string) => AVATAR[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR.length];

export const KIND_CHIP: Record<Kind, string> = { open: colors.sky, focusing: colors.pink, away: colors.cream };

export function PersonAvatar({ name, size = 44, live }: { name: string; size?: number; live?: boolean }) {
  return (
    <View>
      <Avatar letter={(name[0] ?? '?').toUpperCase()} size={size} color={avatarColor(name)} />
      {live ? (
        <Pulse style={s.dotWrap} from={0.8} to={1.15} duration={900}>
          <View style={s.dot} />
        </Pulse>
      ) : null}
    </View>
  );
}

export const whatArt = (what: Invite['what']): StampKind => (what === 'coffee' ? 'break' : what === 'walk' ? 'walk' : what === 'join' ? 'team_session' : 'deep_work');

// "Mara invited you · Coffee at 16:00" with I'm in / Not now.
export function InviteCard({ invite, delay = 0 }: { invite: Invite; delay?: number }) {
  const join = invite.what === 'join';
  const others = invite.going.filter((n) => n !== invite.from.name);
  return (
    <Pop delay={delay} rotate={-1} style={s.invite}>
      <View style={s.row}>
        <PersonAvatar name={invite.from.name} size={48} />
        <View style={{ flex: 1 }}>
          <Text style={s.kicker}>{join ? 'on the way!' : 'psst, an invite!'}</Text>
          <Text style={s.name}>{join ? `${invite.from.name} is coming to join you` : `${invite.from.name} invited you`}</Text>
          <Text style={s.line}>{planLine(invite)}</Text>
          {others.length ? <Text style={s.line}>{`Going: ${others.join(', ')}`}</Text> : null}
        </View>
        <Bubble kind={whatArt(invite.what)} size={40} ring={false} />
      </View>
      {join ? (
        <Button small label="Nice, see you!" onPress={() => { haptic.success(); answerInvite(invite.id, true); }} />
      ) : (
        <View style={s.buttons}>
          <Button
            small
            style={{ flex: 1 }}
            label="I'm in"
            onPress={() => {
              haptic.success();
              answerInvite(invite.id, true);
              router.push(`/social/going?plan=${invite.plan}`);
            }}
          />
          <Button small style={{ flex: 1 }} variant="outline" label="Not now" onPress={() => answerInvite(invite.id, false)} />
        </View>
      )}
    </Pop>
  );
}

// One plan you are part of: sent by you (grouped per plan) or accepted by you.
export type Plan = { plan: string; mine: boolean; what: Invite['what']; at: string | null; place: string | null; title: string; chip: string; chipColor: string; inviteId?: string };

export function plansFrom(invites: Invite[]): Plan[] {
  const out: Plan[] = [];
  const seen = new Set<string>();
  for (const i of invites) {
    if (seen.has(i.plan) || i.status === 'cancelled' || i.what === 'join') continue;
    if (i.mine) {
      seen.add(i.plan);
      const all = invites.filter((j) => j.plan === i.plan && j.mine);
      const names = all.map((j) => j.to.name);
      const yes = all.filter((j) => j.status === 'accepted').length;
      const no = all.filter((j) => j.status === 'declined').length;
      out.push({
        plan: i.plan, mine: true, what: i.what, at: i.at, place: i.place,
        title: `${WHAT_LABEL[i.what]} with ${names.join(', ')}`,
        chip: yes ? `${yes} in` : no === all.length ? 'Not this time' : 'Waiting',
        chipColor: yes ? colors.sky : no === all.length ? colors.cream : colors.straw,
      });
    } else if (i.status === 'accepted') {
      seen.add(i.plan);
      out.push({ plan: i.plan, mine: false, what: i.what, at: i.at, place: i.place, title: `${WHAT_LABEL[i.what]} with ${i.from.name}`, chip: 'Going', chipColor: colors.sky, inviteId: i.id });
    } else if (i.status === 'declined') {
      seen.add(i.plan);
      out.push({ plan: i.plan, mine: false, what: i.what, at: i.at, place: i.place, title: `${WHAT_LABEL[i.what]} with ${i.from.name}`, chip: 'Not going', chipColor: colors.cream, inviteId: i.id });
    }
  }
  return out;
}

export function PlanRow({ p }: { p: Plan }) {
  return (
    <Pressy
      style={s.plan}
      accessibilityRole="button"
      onPress={() => router.push(p.mine || p.chip === 'Going' ? `/social/going?plan=${p.plan}` : `/social/invite?id=${p.inviteId}`)}
    >
      <Bubble kind={whatArt(p.what)} size={44} ring={false} />
      <View style={{ flex: 1 }}>
        <Text style={s.planTitle} numberOfLines={1}>{p.title}</Text>
        <Text style={s.small}>{[p.at === 'Now' ? 'Now' : p.at ? `Today · ${p.at}` : 'Today', p.place].filter(Boolean).join(' · ')}</Text>
      </View>
      <Chip label={p.chip} color={p.chipColor} />
    </Pressy>
  );
}

const s = StyleSheet.create({
  dotWrap: { position: 'absolute', right: -1, bottom: -1 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#3DBE6B', borderWidth: 2.5, borderColor: colors.white },
  invite: { backgroundColor: colors.yellow, borderRadius: 24, padding: 16, gap: 12, borderWidth: 2, borderColor: colors.plum },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kicker: { fontFamily: fonts.hand, fontSize: 20, color: colors.plum, marginBottom: -2 },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.plum },
  line: { ...type.small, color: colors.plum },
  buttons: { flexDirection: 'row', gap: 10 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 18, padding: 12 },
  planTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.plum },
  small: { ...type.small, fontSize: 13, color: colors.plum },
});
