import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { HeldThings, HeldTitle } from '../access/HeldThings';
import type { Versions } from '../access/versions';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { settingsColours as look } from '../settings/settingsLook';

import { openingSteps, settle, stepOf, type Followed } from './wayMotion';

/** A thing in dp at a fit of 1, and its check. */
const sizes = { thing: 58, check: 22 } as const;

/**
 * What access opens (C62, SWR-APP-306): the thing of each sign on Home with how
 * much there is of it in the content release on the device. Where the learner
 * has access each has a green check, which comes one after the other as a
 * purchase opens the road (S49).
 */
export function Holds({
  title,
  versions,
  opening,
  checked,
}: {
  title: string;
  versions: Versions;
  /** How far the road has opened, while the checks follow it. */
  opening: Followed | undefined;
  /** Whether each part has its check, or gets it as the road opens. */
  checked: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ marginTop: 26 * fit, paddingHorizontal: pageMargin * fit }} testID="opens-card">
      <HeldTitle text={title} colour={look.ink} />
      <View style={{ marginTop: 14 * fit }}>
        <HeldThings
          versions={versions}
          version="whole"
          size={sizes.thing}
          says={(part) => `${t(`purchase.part.${part}`)}.`}
          mark={(part, place) =>
            checked ? <Check place={place} opening={opening} testID={`has-${part}`} /> : null
          }
          testID="opens"
        />
      </View>
    </View>
  );
}

/** The green check at the foot of a thing, which grows out of its own middle as the road opens. */
function Check({
  place,
  opening,
  testID,
}: {
  place: number;
  opening: Followed | undefined;
  testID: string;
}) {
  const fit = useFit();
  const size = (sizes.check + 4) * fit;
  const grows = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          opening === undefined
            ? 1
            : settle(stepOf(opening.get(), openingSteps.check, place * openingSteps.checkAfter)),
      },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.check,
        { end: -8 * fit, bottom: -2 * fit, width: size, height: size, borderRadius: size / 2 },
        grows,
      ]}
      testID={testID}
    >
      <VerdictMark passed size={sizes.check} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  check: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
});
