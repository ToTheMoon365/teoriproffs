// An exercise on the road of S34 (C83, SWR-APP-474): the small world of one of
// its situations, to the left or to the right over the road, and beside it the
// name, a dot for each situation, and how many the learner has solved. The
// symbol of its state stands at the world, or a lock when it comes with Hela
// vägen. A press starts a round of the exercise, and the round button on the
// world shows how one does it (SWR-APP-476).
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { LockCorner } from '../access/LockCorner';
import { StateCorner } from '../book/StateMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, pageMargin, partSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import { FilmTool } from './FilmTool';
import { SituationDots } from './SituationDots';
import type { ExerciseGroup } from './situationFacts';
import { pictureShape, SituationPicture, worldIn } from './SituationPicture';
import { stateSymbols } from './situationTally';

/** Which side of the road a world stands on, as one reads. */
export type Side = 'start' | 'end';

/** How wide a world is, how far from the side of the page, and the room over and under it, in dp. */
export const worldSizes = { wide: 184, side: 4, room: 14 } as const;

interface WorldStopProps {
  group: ExerciseGroup;
  side: Side;
  /** How far from the middle of the screen the world is, in screens, so that it floats a little over the page as it scrolls by. */
  off: SharedValue<number>;
  onPress: () => void;
  onFilm: () => void;
}

export function WorldStop({ group, side, off, onPress, onFilm }: WorldStopProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { exercise, situations, face, open, film, counts, state } = group;
  const name = textIn(exercise.name, language);
  const total = situations.length;
  const count = t('simulator.count', { count: total });
  const wide = worldSizes.wide * fit;
  const floats = useAnimatedStyle(() => ({ transform: [{ translateY: off.get() * -22 }] }));
  const first = side === 'start';
  const high = wide / pictureShape;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          open
            ? t('simulator.place.exerciseSpoken', {
                exercise: name.text,
                state: t(`simulator.states.${state}`),
                solved: counts.solved,
                total,
              })
            : t('access.lockedWholeWay', { name: `${name.text}, ${count}` })
        }
        onPress={onPress}
        style={[
          styles.stop,
          first ? null : styles.turned,
          {
            minHeight: high + 2 * worldSizes.room * fit,
            paddingStart: (first ? worldSizes.side : pageMargin) * fit,
            paddingEnd: (first ? pageMargin : worldSizes.side) * fit,
            gap: 10 * fit,
          },
        ]}
        testID={`exercise-${exercise.id}`}
      >
        {({ pressed }) => (
          <>
            <Animated.View style={floats}>
              <SituationPicture
                situation={face}
                locked={!open}
                style={[{ width: wide }, pressed && styles.pressed]}
              />
              <View
                style={[
                  styles.corner,
                  { top: worldIn.top * high + 4 * fit },
                  first ? { start: 22 * fit } : { end: 48 * fit },
                ]}
              >
                {open ? (
                  <StateCorner symbol={stateSymbols[state]} size={26} out={0} />
                ) : (
                  <LockCorner size={56 * fit} look={partColours.sim} round={0.5} />
                )}
              </View>
            </Animated.View>
            <View style={[styles.words, !first && styles.wordsBefore]}>
              <ContentText language={name.language} style={[styles.name, !open && styles.muted]}>
                {name.text}
              </ContentText>
              <View style={{ marginTop: 7 * fit }}>
                <SituationDots counts={counts} testID={`exercise-${exercise.id}-dots`} />
              </View>
              <AppText
                style={[styles.line, { marginTop: 5 * fit }]}
                testID={`exercise-${exercise.id}-line`}
              >
                {open ? t('practice.page.ofCount', { done: counts.solved, total }) : count}
              </AppText>
            </View>
          </>
        )}
      </Pressable>
      {film ? (
        <Animated.View
          style={[
            styles.film,
            { bottom: (worldSizes.room + 14) * fit },
            first
              ? { start: (worldSizes.side + worldSizes.wide - 46) * fit }
              : { end: (worldSizes.side + worldSizes.wide - 46) * fit },
            floats,
          ]}
        >
          <FilmTool name={name.text} onPress={onFilm} testID={`film-${exercise.id}`} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  turned: {
    flexDirection: 'row-reverse',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  corner: {
    position: 'absolute',
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  wordsBefore: {
    paddingStart: 4,
  },
  name: {
    fontSize: partSizes.lesson,
    lineHeight: 24,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  film: {
    position: 'absolute',
  },
});
