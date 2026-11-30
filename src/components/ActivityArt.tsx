// Filled activity pictures from the Figma stamp set (redrawn): laptop, two walkers,
// group, coffee cup and the invite starburst, each on its own coloured bubble.
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { ActivityId } from '../lib/rules';
import { colors } from '../theme';

export type Art = 'laptop' | 'walk' | 'group' | 'cup' | 'star';
export type StampKind = ActivityId | 'invite';

export const ART: Record<StampKind, { art: Art; bg: string; fg: string }> = {
  deep_work: { art: 'laptop', bg: colors.yellow, fg: colors.orange },
  team_session: { art: 'group', bg: colors.plum, fg: colors.orange },
  walk: { art: 'walk', bg: colors.orange, fg: colors.sky },
  break: { art: 'cup', bg: colors.cobalt, fg: colors.orange },
  meeting: { art: 'group', bg: colors.yellow, fg: colors.plum },
  invite: { art: 'star', bg: colors.orange, fg: colors.sky },
};

export function ArtIcon({ art, size = 32, color }: { art: Art; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      {art === 'laptop' ? (
        <>
          <Rect x={6} y={7} width={20} height={14} rx={2} fill={color} />
          <Rect x={8.5} y={9.5} width={15} height={9} rx={1} fill={colors.white} opacity={0.35} />
          <Path d="M3 23h26l-2 3H5z" fill={color} />
        </>
      ) : art === 'walk' ? (
        <>
          <Circle cx={11} cy={6} r={2.6} fill={color} />
          <Circle cx={21} cy={6} r={2.6} fill={color} />
          <Path d="M9 10h4l2 7-2 1-1-3-2 4 2 6h-2.6l-2-5 1.5-5-2 2-2-1z" fill={color} />
          <Path d="M19 10h4l2 7-2 1-1-3-2 4 2 6h-2.6l-2-5 1.5-5-2 2-2-1z" fill={color} />
        </>
      ) : art === 'group' ? (
        <>
          <Circle cx={8} cy={11} r={3} fill={color} />
          <Circle cx={24} cy={11} r={3} fill={color} />
          <Circle cx={16} cy={9} r={3.6} fill={color} />
          <Path d="M2 25c0-5 2.6-8 6-8s6 3 6 8z M18 25c0-5 2.6-8 6-8s6 3 6 8z" fill={color} />
          <Path d="M9 26c0-6 3-10 7-10s7 4 7 10z" fill={color} />
        </>
      ) : art === 'cup' ? (
        <>
          <Path d="M5 11h18v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8z" fill={color} />
          <Path d="M23 13h2.5a3.5 3.5 0 0 1 0 7H22" stroke={color} strokeWidth={2.6} fill="none" />
        </>
      ) : (
        <Path d="M16 3l2.4 7.6L26 7l-3.6 7.2L30 16l-7.6 2.4L26 25l-7.6-3.6L16 29l-2.4-7.6L6 25l3.6-6.6L2 16l7.6-1.8L6 7l7.6 3.6z" fill={color} />
      )}
    </Svg>
  );
}

/** A coloured stamp bubble with a dotted ring, as on the stamp card. */
export function Bubble({ kind, size = 64, ring = true }: { kind: StampKind; size?: number; ring?: boolean }) {
  const a = ART[kind];
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        borderWidth: ring ? 1.5 : 0, borderStyle: 'dashed', borderColor: a.bg === colors.plum ? colors.plum : a.bg,
      }}
    >
      <View style={{ width: size - 8, height: size - 8, borderRadius: size, backgroundColor: a.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ArtIcon art={a.art} size={size * 0.52} color={a.fg} />
      </View>
    </View>
  );
}
