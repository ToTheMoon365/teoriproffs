// The marks of a right and a wrong answer (C09), and of one that needed some
// help, with a symbol as well as a colour, so that the colour is never the only
// sign.
import Svg, { Circle, Path } from 'react-native-svg';

import { stateLooks } from '../book/bookColours';

import { useFit } from './fit';
import { colours } from './tokens';

/** How large a mark is beside a title, in dp at a fit of 1. */
const markSize = 22;

interface MarkProps {
  size?: number;
  testID?: string;
}

/** The green round with a white check of a right answer. */
export function RightMark({ size = markSize, testID }: MarkProps) {
  const fit = useFit();
  return (
    <Svg width={size * fit} height={size * fit} viewBox="0 0 24 24" testID={testID}>
      <Circle cx={12} cy={12} r={12} fill={stateLooks.understood.mark} />
      <Path
        d="M7.2 12.4l3.2 3.2 6.4-6.6"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** The amber round with a white exclamation mark of what went well with some help. */
export function HelpMark({ size = markSize, testID }: MarkProps) {
  const fit = useFit();
  return (
    <Svg width={size * fit} height={size * fit} viewBox="0 0 24 24" testID={testID}>
      <Circle cx={12} cy={12} r={12} fill="#b45309" />
      <Path
        d="M12 6.4v6.8"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={17.3} r={1.6} fill={colours.surface} />
    </Svg>
  );
}

/** The red round with a white cross of a wrong answer. */
export function WrongMark({ size = markSize, testID }: MarkProps) {
  const fit = useFit();
  return (
    <Svg width={size * fit} height={size * fit} viewBox="0 0 24 24" testID={testID}>
      <Circle cx={12} cy={12} r={12} fill={colours.incorrect} />
      <Path
        d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}
