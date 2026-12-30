// Which lane they took in a roundabout with two lanes (EP-024). The phone often
// sees it, and else the app guesses what most people do and says that it does. The
// two in the car were there, so one press puts it right.
import type { Took } from '@teoriproffs/simulator/route';
import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';

const look = partColours.drive;
/** The inner lane is the left one, as one sees it from the car. */
const lanes = ['inner', 'outer'] as const satisfies readonly Took['lane'][];

export function RingLane({
  took: { lane: took, by },
  onSay,
}: {
  took: Took;
  onSay: (lane: Took['lane']) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ gap: 8 * fit }}>
      <AppText style={styles.asks}>{t('driving.place.ringLane.asks')}</AppText>
      <View style={[styles.both, { gap: 8 * fit }]} accessibilityRole="radiogroup">
        {lanes.map((lane) => {
          const isChosen = lane === took;
          return (
            <Pressable
              key={lane}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen }}
              onPress={() => {
                onSay(lane);
              }}
              style={({ pressed }) => [
                styles.lane,
                {
                  minHeight: (minTouchSize + 4) * fit,
                  borderRadius: 16 * fit,
                  paddingHorizontal: 16 * fit,
                },
                isChosen && styles.chosen,
                // What the app only guesses is broken, as the way in the picture is.
                isChosen && by === 'habit' && styles.guessed,
                pressed && styles.pressed,
              ]}
              testID={`ring-lane-${lane}`}
            >
              <AppText style={styles.grows}>{t(`driving.place.ringLane.${lane}`)}</AppText>
              {isChosen && by !== 'habit' ? (
                <Icon icon={Check} colour={look.ink} size={20} strokeWidth={2.6} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <AppText style={styles.by}>{t(`driving.place.ringLane.by.${by}`)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  asks: {
    fontWeight: '600',
  },
  both: {
    flexDirection: 'row',
  },
  lane: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
  },
  chosen: {
    borderColor: look.line,
    backgroundColor: look.tint,
  },
  guessed: {
    borderStyle: 'dashed',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  grows: {
    flex: 1,
  },
  by: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
