import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { GoButton } from '../../design/GoButton';
import { Pressable, type Feel } from '../../design/Pressable';
import { minTouchSize, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { rooms } from './layout';

const look = partColours.signs;

interface Way {
  label: string;
  onPress: () => void;
  testID: string;
}

interface FootProps extends Way {
  on?: boolean;
  disabled?: boolean;
  feel?: Feel;
  /** A quiet way more under the button, such as another round. */
  quiet?: Way;
  /** Whether it lies over the foot of the page. Otherwise it stands under what the page holds. */
  over?: boolean;
}

/** The foot of a page of the road signs (S18, WP-258): the one way on, as on Home, and at most one quiet way more. */
export function Foot({ quiet, over = false, ...button }: FootProps) {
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
          paddingBottom: bottom + (quiet === undefined ? rooms.under : 2) * fit,
        },
      ]}
      testID="action-bar"
    >
      <GoButton {...button} />
      {quiet === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={quiet.onPress}
          style={({ pressed }) => [
            styles.quiet,
            { minHeight: minTouchSize * fit, paddingHorizontal: 24 * fit },
            pressed && styles.pressed,
          ]}
          testID={quiet.testID}
        >
          <AppText style={styles.label}>{quiet.label}</AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: 'absolute', start: 0, end: 0, bottom: 0 },
  quiet: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
  label: { color: look.ink, fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
