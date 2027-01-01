import Lock from 'lucide-react-native/icons/lock';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import book from '../../../assets/plan/book.webp';
import done from '../../../assets/plan/done.webp';
import exam from '../../../assets/plan/exam.webp';
import practice from '../../../assets/plan/practice.webp';
import { StateSymbol } from '../../book/StateSymbol';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { colours } from '../../design/tokens';
import { VerdictMark } from '../../exam/VerdictMark';
import { coloursOf, partColours } from '../../home/parts';
import { RoundDisc } from '../../part/RoundDisc';
import { areaThing } from '../../practice/things';

import type { StepInRow } from './stepsInRow';

/** The thing of a step: the book of a moment, the deck of some questions, and the watch of an exam. */
const things: Readonly<Record<'book' | 'practice' | 'exam', ImageSourcePropType>> = {
  book,
  practice,
  exam,
};
const thingOf = (part: string) => (part === 'book' || part === 'exam' ? part : 'practice');
/** How large the thing is on its disc, and the mark at the foot of the disc, against its width. */
const shares = { thing: 0.8, mark: 0.25 } as const;
/** The look of the end of the day, in the green of what has gone well. */
const end = { tint: '#e3f4e9', pill: '#c8ead4' } as const;

/** A step of today on Din plan (S32, WP-258): the thing of its part on a round disc in the colours of that part. */
export function StepDisc({ step, size }: { step: StepInRow; size: number }) {
  const look = step.kind === 'end' ? end : coloursOf(step.part);
  const thing = shares.thing * size;
  return (
    <RoundDisc size={size} look={look}>
      <Image
        source={step.kind === 'end' ? done : things[thingOf(step.part)]}
        fadeDuration={0}
        style={[
          { width: thing, height: thing },
          (step.kind === 'done' || (step.kind === 'step' && step.locked)) && styles.pale,
        ]}
      />
      <Mark step={step} size={shares.mark * size} />
    </RoundDisc>
  );
}

/** What stands at the foot of a disc: that a step is done or locked, and otherwise the thing of its test area. */
function Mark({ step, size }: { step: StepInRow; size: number }) {
  const fit = useFit();
  if (step.kind === 'end') return null;
  const mark =
    step.kind === 'done' ? (
      step.state === undefined || step.state === 'understood' ? (
        <VerdictMark passed size={(0.62 * size) / fit} />
      ) : (
        <StateSymbol state={step.state} size={(0.62 * size) / fit} />
      )
    ) : step.locked ? (
      <Icon
        icon={Lock}
        colour={partColours.exam.ink}
        size={(0.46 * size) / fit}
        strokeWidth={2.4}
      />
    ) : step.area === undefined ? null : (
      <Image
        source={areaThing(step.area).small}
        fadeDuration={0}
        style={{ width: 0.74 * size, height: 0.74 * size }}
      />
    );
  return mark === null ? null : (
    <View style={[styles.mark, { width: size, height: size, borderRadius: size / 2 }]}>{mark}</View>
  );
}

const styles = StyleSheet.create({
  pale: { opacity: 0.5 },
  mark: {
    position: 'absolute',
    right: '7%',
    bottom: '12%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.16)',
  },
});
