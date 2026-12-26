import type { PrioritySign, RightOfWay } from '@teoriproffs/simulator';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

import { signPictures } from './signPictures';
import type { SituationWords } from './situationWords';

/**
 * The road users of a situation as a list (SWR-APP-370), for a learner who
 * uses a screen reader or has asked the phone for less motion, and where the
 * phone cannot draw the scene (SWR-APP-372): who it is, where it comes from
 * and goes, the sign of its road, and its number.
 */
export function RoadUserList({
  task,
  words,
  order,
  onPick,
}: {
  task: RightOfWay;
  words: SituationWords;
  order: readonly string[];
  onPick: (id: string) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ marginTop: 10 * fit, gap: 8 * fit }} testID="road-users">
      {task.waiting.map(({ id, user }) => {
        const place = order.indexOf(id) + 1;
        const chosen = place > 0;
        const sign = task.crossing.signs[user.from];
        const [name, way] = [words.name(id), words.way(user)];
        return (
          <Pressable
            key={id}
            feel="choice"
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            accessibilityLabel={[
              name,
              way,
              ...(sign === undefined ? [] : [t(`simulator.signs.${sign}`)]),
              ...(chosen ? [t('simulator.numbered', { number: place })] : []),
            ].join('. ')}
            onPress={() => {
              onPick(id);
            }}
            style={[
              styles.row,
              {
                minHeight: 60 * fit,
                gap: 13 * fit,
                borderRadius: 16 * fit,
                paddingVertical: 8 * fit,
                paddingHorizontal: 14 * fit,
                borderWidth: chosen ? 2 : 1.5,
              },
              chosen && styles.chosen,
            ]}
            testID={`road-user-${id}`}
          >
            <NumberMark number={chosen ? place : undefined} />
            <View style={styles.texts}>
              <AppText style={styles.name}>{name}</AppText>
              <AppText style={styles.way}>{way}</AppText>
            </View>
            {sign === undefined ? null : <SignPicture sign={sign} size={36} />}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The number that a road user has in the order, or the ring where it comes. */
export function NumberMark({
  number,
  right = false,
}: {
  number: number | undefined;
  /** Whether it stands in the right order, where it is green. */
  right?: boolean;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.mark,
        { width: 26 * fit, height: 26 * fit, borderRadius: 13 * fit },
        number === undefined ? styles.empty : right ? styles.right : styles.given,
      ]}
    >
      {number === undefined ? null : <AppText style={styles.number}>{number}</AppText>}
    </View>
  );
}

/** The official sign of a road, as it stands at the crossing. Its name comes from the text around it. */
function SignPicture({ sign, size }: { sign: PrioritySign; size: number }) {
  const fit = useFit();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      testID={`sign-${sign}`}
    >
      <SvgXml xml={signPictures[sign]} width={size * fit} height={size * fit} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#e3ddd3',
    backgroundColor: colours.surface,
  },
  chosen: {
    borderColor: partColours.sim.line,
    backgroundColor: '#fdeee8',
  },
  texts: {
    flex: 1,
  },
  name: {
    fontWeight: '600',
    lineHeight: 21,
  },
  way: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    borderWidth: 2,
    borderColor: '#b9b2a6',
  },
  given: {
    backgroundColor: colours.accent,
  },
  right: {
    backgroundColor: colours.correct,
  },
  number: {
    color: colours.surface,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
});
