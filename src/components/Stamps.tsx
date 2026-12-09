// Stamp card row: 8 circles, filled ones are earned.
import { StyleSheet, View } from 'react-native';
import { REWARDS, STAMPS_PER_VOUCHER } from '../lib/rules';
import { colors } from '../theme';
import type { ActivityId } from '../lib/rules';
import { Bubble } from './ActivityArt';
import { Pop } from './anim';
import { Icon } from './Icons';

export function StampRow({ count, onDark }: { count: number; onDark?: boolean }) {
  const filled = count % STAMPS_PER_VOUCHER || (count > 0 ? STAMPS_PER_VOUCHER : 0);
  const edge = onDark ? colors.cream : colors.plum;
  return (
    <View style={s.row} accessibilityLabel={`${filled} of ${STAMPS_PER_VOUCHER} stamps`}>
      {Array.from({ length: STAMPS_PER_VOUCHER }, (_, i) => (
        <View
          key={i}
          style={[s.dot, { borderColor: edge, backgroundColor: i < filled ? colors.plum : 'transparent' }, i === filled - 1 && s.latest]}
        />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5 },
  latest: { backgroundColor: colors.yellow, borderColor: colors.plum },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { width: '23%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { width: 66, height: 66, borderRadius: 33, borderWidth: 1.5, borderColor: colors.plum, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  reward: { borderStyle: 'solid', backgroundColor: 'rgba(252,234,16,0.35)' },
  mid: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.plum, borderStyle: 'dashed' },
});

// Home "YOUR STAMPS" card: 4 x 2 coloured bubbles, one per stamp, popping in one by one.
export function StampGrid({ count, kinds = [] }: { count: number; kinds?: ActivityId[] }) {
  const filled = count % STAMPS_PER_VOUCHER || (count > 0 ? STAMPS_PER_VOUCHER : 0);
  const onCard = kinds.slice(kinds.length - filled);
  return (
    <View style={s.grid}>
      {Array.from({ length: STAMPS_PER_VOUCHER }, (_, i) => (
        <View key={i} style={s.cell}>
          {i < filled ? (
            <Pop delay={150 + i * 90}>
              <Bubble kind={onCard[i] ?? 'deep_work'} size={66} />
            </Pop>
          ) : (
            <View style={[s.empty, isReward(i) && s.reward]}>
              {isReward(i) ? <Icon name="cup" size={28} color={colors.plum} stroke={1.6} /> : null}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

// The 4th and 8th circles carry a reward, so their empty slot shows a coffee cup.
const isReward = (i: number) => REWARDS.some((r) => r.at === i + 1);

// Summary card dots: plum filled, the newest one yellow, empty ones dashed.
export function StampDots({ count, fresh }: { count: number; fresh?: boolean }) {
  const filled = count % STAMPS_PER_VOUCHER || (count > 0 ? STAMPS_PER_VOUCHER : 0);
  return (
    <View style={s.row} accessibilityLabel={`${filled} of ${STAMPS_PER_VOUCHER} stamps`}>
      {Array.from({ length: STAMPS_PER_VOUCHER }, (_, i) =>
        i < filled ? (
          <Pop key={i} delay={700 + i * 80}>
            <View style={[s.mid, { backgroundColor: fresh && i === filled - 1 ? colors.yellow : colors.plum, borderStyle: 'solid' }]} />
          </Pop>
        ) : (
          <View key={i} style={s.mid} />
        ),
      )}
    </View>
  );
}
