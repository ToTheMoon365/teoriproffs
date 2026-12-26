// What one practises at a place (S53, SWR-APP-391): each exercise as a picture
// of its first situation, with its name, how many of its situations the learner
// has solved, and the symbol of its state on the corner, as the signs of a
// group stand on S46. One that comes with Hela vägen has a lock there instead
// (SWR-APP-401).
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { LockCorner } from '../access/LockCorner';
import { StateCorner } from '../book/StateMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { ExerciseGroup } from './situationFacts';
import { pictureShape, SituationPicture } from './SituationPicture';
import { stateSymbols } from './situationTally';

/** How many exercises stand beside each other. */
const columns = 2;

interface ExerciseTilesProps {
  exercises: readonly ExerciseGroup[];
  onOpen: (exercise: ExerciseGroup) => void;
  /** Says why an exercise is locked. */
  onLocked: (exercise: ExerciseGroup) => void;
}

export function ExerciseTiles({ exercises, onOpen, onLocked }: ExerciseTilesProps) {
  const fit = useFit();
  const rows = Array.from({ length: Math.ceil(exercises.length / columns) }, (_, row) =>
    exercises.slice(row * columns, (row + 1) * columns),
  );
  return (
    <View style={{ gap: 14 * fit, marginTop: 16 * fit }} testID="exercises">
      {rows.map((row) => (
        <View key={row[0]?.exercise.id} style={[styles.row, { gap: 12 * fit }]}>
          {row.map((group) => (
            <ExerciseTile
              key={group.exercise.id}
              group={group}
              onPress={() => {
                if (group.open) onOpen(group);
                else onLocked(group);
              }}
            />
          ))}
          {Array.from({ length: columns - row.length }, (_, place) => (
            <View key={place} style={styles.place} />
          ))}
        </View>
      ))}
    </View>
  );
}

function ExerciseTile({ group, onPress }: { group: ExerciseGroup; onPress: () => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { exercise, situations, open, counts, state } = group;
  const name = textIn(exercise.name, language);
  const total = situations.length;
  const count = t('simulator.count', { count: total });
  const [face] = situations;
  const round = 20 * fit;
  return (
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
      style={({ pressed }) => [
        styles.place,
        styles.tile,
        { borderRadius: round },
        pressed && styles.pressed,
      ]}
      testID={`exercise-${exercise.id}`}
    >
      {face === undefined ? null : (
        <SituationPicture
          situation={face}
          style={{
            aspectRatio: pictureShape,
            borderTopStartRadius: round,
            borderTopEndRadius: round,
          }}
        />
      )}
      <View style={{ paddingHorizontal: 14 * fit, paddingTop: 9 * fit, paddingBottom: 11 * fit }}>
        <ContentText language={name.language} style={[styles.name, !open && styles.muted]}>
          {name.text}
        </ContentText>
        <AppText style={styles.line} testID={`exercise-${exercise.id}-line`}>
          {open ? t('practice.page.ofCount', { done: counts.solved, total }) : count}
        </AppText>
      </View>
      {open ? (
        <StateCorner symbol={stateSymbols[state]} size={26} out={5} />
      ) : (
        <LockCorner size={56 * fit} look={partColours.sim} round={20 / 56} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  place: {
    flex: 1,
    minWidth: 0,
  },
  tile: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.07)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  name: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  line: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
});
