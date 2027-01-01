import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { GoButton } from '../design/GoButton';
import type { Feel } from '../design/Pressable';
import { pageMargin } from '../design/tokens';
import type { PartColours } from '../home/parts';

import { QuietWay, type Quiet } from './QuietWay';
import { rooms } from './rooms';

interface FootProps {
  look: PartColours;
  label: string;
  onPress: () => void;
  on?: boolean;
  disabled?: boolean;
  white?: boolean;
  feel?: Feel;
  thing?: ReactNode;
  onHold?: (held: boolean) => void;
  /** A quiet way more under the button, such as another round. One that waits only keeps its room. */
  quiet?: Quiet;
  /** Whether it lies over the foot of the page. Otherwise it stands under what the page holds. */
  over?: boolean;
  testID: string;
}

/** The foot of a page behind a sign on Home (WP-258): the one way on, as on Home, and at most one quiet way more. */
export function Foot({ look, quiet, over = false, ...button }: FootProps) {
  const fit = useFit();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[
        over && styles.over,
        {
          paddingHorizontal: pageMargin * fit,
          paddingTop: rooms.over * fit,
          paddingBottom: bottom + (quiet === undefined ? rooms.under : rooms.quiet) * fit,
        },
      ]}
      testID="action-bar"
    >
      <GoButton {...button} />
      {quiet === undefined ? null : <QuietWay look={look} {...quiet} />}
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: 'absolute', start: 0, end: 0, bottom: 0 },
});
