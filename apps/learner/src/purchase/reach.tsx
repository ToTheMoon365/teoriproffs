// How far an access lasts against the learner's test day (SWR-APP-304), in a few
// words with their mark, and as the ring round the way (S28, WP-258).
import type { TFunction } from 'i18next';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import type { PillWords } from '../part/RingPage';
import { settingsColours as look } from '../settings/settingsLook';

import { wayShare, type Reach } from './accessPeriods';

const mark = 16;

/** How far an access lasts, or that the test is today, when nothing has to last until it any more. */
export type ShownReach = Reach | { kind: 'today' };

/** What the pill at the foot of the ring says: that it lasts until the test, how many days are missing, that the test is today, or the question of the test day. */
export function reachPill(t: TFunction, reach: ShownReach): PillWords {
  switch (reach.kind) {
    case 'noTest':
      return { says: t('purchase.askTest'), ink: look.ink };
    case 'today':
      return { says: t('purchase.testToday'), ink: look.ink };
    case 'lasts':
      return {
        says: t('purchase.reaches'),
        ink: meaningColours.good.ink,
        mark: <VerdictMark passed size={mark} />,
      };
    case 'ends':
      return {
        says: t('purchase.ends', { count: reach.days }),
        ink: meaningColours.gap.ink,
        mark: <TooShortMark />,
      };
  }
}

/** How full the ring is, and its colour. */
export function reachRing(
  reach: ShownReach,
  today: string,
  lastDay: string,
  testDay: string | undefined,
): { share: number; colour: string } {
  switch (reach.kind) {
    case 'noTest':
    case 'today':
      return { share: 1, colour: look.line };
    case 'lasts':
      return { share: 1, colour: meaningColours.good.mark };
    case 'ends':
      return { share: wayShare(today, lastDay, testDay), colour: meaningColours.gap.mark };
  }
}

/** An exclamation mark in the orange of a gap, for an access that ends before the test. */
function TooShortMark() {
  const size = mark * useFit();
  return (
    <View testID="period-too-short">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={12} fill={meaningColours.gap.mark} />
        <Path
          d="M12 6.4v7"
          stroke={colours.surface}
          strokeWidth={2.8}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={12} cy={17.4} r={1.7} fill={colours.surface} />
      </Svg>
    </View>
  );
}
