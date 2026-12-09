// "Mara invited you": one invite, with I'm in / Not now. Opens from the toast,
// the calendar or the Who's out list. Without an id it shows the newest open invite.
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Pop } from '../../components/anim';
import { EventCard } from '../../components/EventCard';
import { avatarColor } from '../../components/People';
import { Chip, Kicker, Title, TopLink } from '../../components/kit';
import { TabBar } from '../../components/TabBar';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { answerInvite, planLine, useSocial, WHAT_LABEL } from '../../lib/people';
import { colors, type } from '../../theme';

export default function InviteScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { invites, loading } = useSocial();
  const invite = id ? invites.find((i) => i.id === id) : invites.find((i) => !i.mine && i.status === 'pending');

  if (!invite) {
    return (
      <Screen style={{ gap: 14 }} footer={<TabBar active="messages" />}>
        <TopLink onPress={() => router.replace('/social')} />
        <Title>{loading ? 'One moment…' : 'No open invites'}</Title>
        {!loading ? <Text style={s.body}>When a colleague invites you, it pops up here. Or start something yourself.</Text> : null}
        {!loading ? <Button label="Plan something together" onPress={() => router.replace('/social/plan')} /> : null}
      </Screen>
    );
  }

  const others = invite.going.filter((n) => n !== invite.from.name);
  const answered = invite.status === 'accepted' ? "You're in" : invite.status === 'declined' ? 'Not going' : invite.status === 'cancelled' ? 'Cancelled' : null;
  return (
    <Screen scroll style={{ gap: 14 }} footer={<TabBar active="messages" />}>
      <TopLink onPress={() => router.replace('/social')} />
      <Kicker>{invite.what === 'join' ? 'on the way!' : 'psst, an invite!'}</Kicker>
      <Title>{invite.what === 'join' ? `${invite.from.name} is coming to join you` : `${invite.from.name} invited you`}</Title>
      <EventCard color={avatarColor(invite.from.name)} letter={invite.from.name[0] ?? '?'} title={WHAT_LABEL[invite.what]} lines={[planLine(invite), `From ${invite.from.name}`]} />
      <View style={s.chips}>
        <Chip label={others.length ? `Going: ${others.join(', ')}` : 'Be the first to say yes'} color={colors.straw} />
        {answered ? (
          <Pop>
            <Chip label={answered} color={invite.status === 'accepted' ? colors.sky : colors.white} />
          </Pop>
        ) : null}
      </View>
      {invite.status === 'cancelled' ? (
        <Text style={s.body}>{`${invite.from.name} called this one off.`}</Text>
      ) : invite.what === 'join' ? (
        <Button label="Nice, see you!" onPress={() => { haptic.success(); answerInvite(invite.id, true); router.replace('/social'); }} />
      ) : (
        <View style={{ gap: 10, marginTop: 12 }}>
          <Button
            label={invite.status === 'accepted' ? "I'm in ✓" : "I'm in"}
            onPress={() => {
              haptic.success();
              answerInvite(invite.id, true);
              router.replace(`/social/going?plan=${invite.plan}`);
            }}
          />
          <Button
            variant="outline"
            label="Not now"
            onPress={() => {
              answerInvite(invite.id, false);
              router.replace('/social');
            }}
          />
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  body: { ...type.body, color: colors.plum },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
