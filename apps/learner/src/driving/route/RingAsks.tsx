// What the app asks about a roundabout (EP-024): how many lanes it has where the
// map does not know it, and which of two they took. The phone often sees the lane,
// and else the app guesses what most people do and says that it does. The two in
// the car were there, so one press puts it right.
import type { Ring, Took } from '@teoriproffs/simulator/route';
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

/** One question at a time: first how many lanes there are, and then which one they took. */
export function RingAsk({
  ring,
  onCount,
  onLane,
}: {
  ring: Ring;
  onCount: (ring: Ring, lanes: 1 | 2) => void;
  onLane: (ring: Ring, lane: Took['lane']) => void;
}) {
  if (ring.knownBy === undefined) {
    return (
      <RingCount
        size={ring.size}
        onSay={(lanes) => {
          onCount(ring, lanes);
        }}
      />
    );
  }
  return ring.took === undefined ? null : (
    <RingLane
      took={ring.took}
      onSay={(lane) => {
        onLane(ring, lane);
      }}
    />
  );
}

/** Which lane they took. The inner lane is the left one, as one sees it from the car. */
function RingLane({
  took: { lane, by },
  onSay,
}: {
  took: Took;
  onSay: (lane: Took['lane']) => void;
}) {
  const { t } = useTranslation();
  return (
    <Halves
      asks={t('driving.place.ringLane.asks')}
      answers={(['inner', 'outer'] as const).map((id) => ({
        id,
        text: t(`driving.place.ringLane.${id}`),
      }))}
      chosen={lane}
      guessed={by === 'habit'}
      line={t(`driving.place.ringLane.by.${by}`)}
      onSay={onSay}
      testID="ring-lane"
    />
  );
}

/** How many lanes there are around a roundabout that the map does not know, with the guess of the app. */
function RingCount({ size, onSay }: { size: Ring['size']; onSay: (lanes: 1 | 2) => void }) {
  const { t } = useTranslation();
  return (
    <Halves
      asks={t('driving.place.ringCount.asks')}
      answers={(['one', 'two'] as const).map((id) => ({
        id,
        text: t(`driving.place.ringCount.${id}`),
      }))}
      chosen={size === 'twoLanes' ? 'two' : 'one'}
      guessed
      line={t('driving.place.ringCount.line')}
      onSay={(id) => {
        onSay(id === 'two' ? 2 : 1);
      }}
      testID="ring-count"
    />
  );
}

/** A question with two answers beside each other, and a line about them. */
function Halves<Id extends string>({
  asks,
  answers,
  chosen,
  guessed,
  line,
  onSay,
  testID,
}: {
  asks: string;
  answers: readonly { readonly id: Id; readonly text: string }[];
  chosen: Id;
  /** The app only guesses the chosen one. Then it is broken, as the way in the picture is. */
  guessed: boolean;
  line: string;
  onSay: (id: Id) => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View style={{ gap: 8 * fit }}>
      <AppText style={styles.asks}>{asks}</AppText>
      <View style={[styles.both, { gap: 8 * fit }]} accessibilityRole="radiogroup">
        {answers.map(({ id, text }) => {
          const isChosen = id === chosen;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: isChosen }}
              onPress={() => {
                onSay(id);
              }}
              style={({ pressed }) => [
                styles.answer,
                {
                  minHeight: (minTouchSize + 4) * fit,
                  borderRadius: 16 * fit,
                  paddingHorizontal: 16 * fit,
                },
                isChosen && styles.chosen,
                isChosen && guessed && styles.guessed,
                pressed && styles.pressed,
              ]}
              testID={`${testID}-${id}`}
            >
              <AppText style={styles.grows}>{text}</AppText>
              {isChosen && !guessed ? (
                <Icon icon={Check} colour={look.ink} size={20} strokeWidth={2.6} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <AppText style={styles.line}>{line}</AppText>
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
  answer: {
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
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
