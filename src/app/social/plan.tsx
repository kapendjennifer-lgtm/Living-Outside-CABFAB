// "Plan something together": what, when, where, who. Sends a real invite to each
// person you pick; it pops up on their phone and they answer "I'm in" or "Not now".
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check, ChipGroup } from '../../components/Choice';
import { Label, Title, TopLink } from '../../components/kit';
import { avatarColor } from '../../components/People';
import { Button, Screen } from '../../components/ui';
import { haptic } from '../../lib/feedback';
import { sendInvite, STATUS_LABEL, useSocial, WHAT_FROM_LABEL } from '../../lib/people';
import { colors, type } from '../../theme';

// "Now" and the next three half hours, e.g. Now, 14:30, 15:00, 15:30.
function slots(after?: string | null) {
  const d = new Date();
  let m = Math.ceil((d.getHours() * 60 + d.getMinutes() + 5) / 30) * 30;
  if (after && /^\d{1,2}:\d{2}$/.test(after)) {
    const [h, mm] = after.split(':').map(Number);
    m = Math.max(m, h * 60 + mm);
  }
  const fmt = (x: number) => `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  const list = [0, 30, 60].map((k) => fmt(m + k));
  return after ? list : ['Now', ...list];
}

export default function Plan() {
  const { who: preset } = useLocalSearchParams<{ who?: string }>();
  const { people } = useSocial();
  const first = people.find((p) => p.id === preset);
  const busyUntil = first?.kind === 'focusing' ? first.until : null;
  const times = useMemo(() => slots(busyUntil), [busyUntil]);

  const [what, setWhat] = useState('Walk');
  const [when, setWhen] = useState(times[0]);
  const [where, setWhere] = useState('Park');
  const [who, setWho] = useState<string[]>(preset ? [preset] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = (id: string) => setWho((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));

  // People you picked first, then who is out, then everyone else.
  const list = [...people].sort((a, b) => Number(b.id === preset) - Number(a.id === preset) || Number(b.outside) - Number(a.outside));

  const send = async () => {
    if (!who.length || busy) return;
    setBusy(true);
    setError(null);
    const err = await sendInvite(
      people.filter((p) => who.includes(p.id)),
      WHAT_FROM_LABEL[what] ?? 'walk',
      when,
      where,
    );
    setBusy(false);
    if (err) {
      haptic.warning();
      setError(err);
      return;
    }
    haptic.success();
    router.replace('/social');
  };

  return (
    <Screen
      scroll
      style={{ gap: 16 }}
      footer={
        <>
          {error ? <Text style={[s.small, s.error]}>{error}</Text> : null}
          <Button label={busy ? 'Sending…' : who.length > 1 ? `Send ${who.length} invites` : 'Send invite'} variant={who.length ? 'solid' : 'outline'} onPress={send} />
          <Text style={s.small}>{who.length ? 'It pops up on their phone right away.' : 'Pick at least one colleague.'}</Text>
        </>
      }
    >
      <TopLink onPress={() => router.replace('/social')} />
      <Title>Plan something together</Title>
      {first && busyUntil ? <Text style={s.small}>{`${first.name} is focusing until ${busyUntil}, so we start after that.`}</Text> : null}
      <ChipGroup label="What" options={['Walk', 'Coffee', 'Work outside']} value={what} onChange={setWhat} />
      <ChipGroup label="When" options={times} value={when} onChange={setWhen} />
      <ChipGroup label="Where" options={['Park', 'Terrace', 'Table 1']} value={where} onChange={setWhere} />
      <View style={{ gap: 8 }}>
        <Label>{`Who · ${people.length}`}</Label>
        {list.length === 0 ? <Text style={s.small}>Nobody else has signed up yet. Ask a colleague to install the app and sign in.</Text> : null}
        {list.map((p) => (
          <Check
            key={p.id}
            name={p.name}
            sub={[p.outside ? 'Outside now' : STATUS_LABEL[p.kind], p.sameCompany ? null : p.company].filter(Boolean).join(' · ')}
            color={avatarColor(p.name)}
            on={who.includes(p.id)}
            onPress={() => toggle(p.id)}
          />
        ))}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  small: { ...type.small, color: colors.plum, textAlign: 'center' },
  error: { color: colors.clay },
});
