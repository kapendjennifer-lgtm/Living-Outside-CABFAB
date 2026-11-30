// The little sun behind a cloud next to "Who's out in the sunshine?" (redrawn).
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme';
import { Twinkle } from './anim';

export function SunCloud() {
  return (
    <Twinkle>
      <Svg width={86} height={70} viewBox="0 0 86 70">
        <Circle cx={50} cy={26} r={16} fill={colors.yellow} />
        <Path d="M50 2v6 M50 44v6 M26 26h6 M68 26h6 M33 9l4 4 M63 39l4 4 M67 9l-4 4" stroke={colors.marigold} strokeWidth={3} strokeLinecap="round" />
        <Path d="M14 62h52a12 12 0 0 0 0-24 16 16 0 0 0-30-4 12 12 0 0 0-22 8 10 10 0 0 0 0 20z" fill={colors.sky} stroke={colors.white} strokeWidth={2} />
      </Svg>
    </Twinkle>
  );
}
