// The steps of today on the door of Din plan (S32, WP-258), in one long row.
// The step of now stands large in the ring of today's minutes, which stands
// still, and a finger draws the next step into it.
import Lock from 'lucide-react-native/icons/lock';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import book from '../../../assets/plan/book.webp';
import done from '../../../assets/plan/done.webp';
import exam from '../../../assets/plan/exam.webp';
import practice from '../../../assets/plan/practice.webp';
import { StateSymbol } from '../../book/StateSymbol';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours } from '../../design/tokens';
import { VerdictMark } from '../../exam/VerdictMark';
import { coloursOf, partColours, type PartColours } from '../../home/parts';
import { waysOf, type InFrontWays } from '../../part/inFrontWays';
import { PassRing } from '../../part/PassRing';
import { RowList } from '../../part/RowList';
import type { InFrontMoves, InFrontValues } from '../../part/useInFront';
import { areaThing } from '../../practice/things';

import { ringShares, type PlanLayout } from './planLayout';
import type { StepInRow } from './stepsInRow';

/** The thing of a step: the book of a moment, the deck of some questions, and the watch of an exam. */
const things: Readonly<Record<'book' | 'practice' | 'exam', ImageSourcePropType>> = {
  book,
  practice,
  exam,
};
/** How large the thing is on its disc, and the mark at the foot of the disc, against its width. */
const shares = { thing: 0.8, mark: 0.25 } as const;
/** The room round a disc for its shadow, in dp at a fit of 1. Android keeps a picture of both, which is all that moves. */
const shadow = 34;

interface StepStageProps {
  steps: readonly StepInRow[];
  moving: InFrontMoves;
  layout: PlanLayout;
  width: number;
  look: PartColours;
  /** The minutes of today against the goal, or nothing on the test day. */
  today: { share: number; words: string } | undefined;
  /** Opens the step in front, or nothing when there is nothing to open. */
  onFront: (() => void) | undefined;
}

export function StepStage({
  steps,
  moving,
  layout: { ring, disc, middle },
  width,
  look,
  today,
  onFront,
}: StepStageProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const { finger, values, front, there, rests, goTo } = moving;
  const [begins] = useState(front);
  const [ways] = useState(() => waysOf(width, disc));
  const side = (width - ring) / 2;
  return (
    <View style={StyleSheet.absoluteFill}>
      <View pointerEvents="none" style={[styles.at, { left: side, top: middle - ring / 2 }]}>
        <PassRing
          size={ring}
          thick={ringShares.thick * ring}
          share={today?.share ?? 0}
          look={look}
          colour={meaningColours.good.mark}
        />
      </View>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.at, { left: width / 2, top: middle, opacity: values.all }]}
      >
        {steps.slice(there.from, there.to + 1).map((step, place) => {
          const index = there.from + place;
          return (
            <DiscInRow
              key={step.key}
              step={step}
              index={index}
              inFront={index === front}
              values={values}
              ways={ways}
              disc={disc}
            />
          );
        })}
      </Animated.View>
      <RowList row={moving} front={begins} />
      <GestureDetector gesture={finger}>
        <View style={[StyleSheet.absoluteFill, styles.row]} testID="plan-steps">
          <Pressable
            accessibilityRole={onFront === undefined ? undefined : 'button'}
            accessible={onFront !== undefined}
            accessibilityLabel={steps[front]?.name}
            accessibilityHint={t(hintOf(steps[front]))}
            disabled={onFront === undefined}
            onPress={onFront}
            style={[styles.at, { left: side, right: side, top: 0, bottom: 0 }]}
            testID="plan-step-in-front"
          />
          {([-1, 1] as const).map((by) => {
            const beside = steps[front + by];
            return beside === undefined ? null : (
              <Pressable
                key={by}
                accessibilityRole="button"
                accessibilityLabel={`${t(by < 0 ? 'exam.previous' : 'exam.next')}, ${beside.name}`}
                onPress={() => {
                  if (rests) goTo(front + by);
                }}
                style={[
                  styles.at,
                  { [by < 0 ? 'left' : 'right']: 0, top: 0, bottom: 0, width: side },
                ]}
                testID={by < 0 ? 'plan-step-previous' : 'plan-step-next'}
              />
            );
          })}
        </View>
      </GestureDetector>
      {today === undefined ? null : (
        <View
          pointerEvents="none"
          style={[styles.at, styles.today, { top: middle + ring / 2 - 20 * fit }]}
        >
          <View
            style={[
              styles.pill,
              { minHeight: 30 * fit, borderRadius: 15 * fit, paddingHorizontal: 14 * fit },
            ]}
          >
            <AppText style={[styles.minutes, { color: look.ink }]} testID="plan-today">
              {today.words}
            </AppText>
          </View>
        </View>
      )}
    </View>
  );
}

/** What a screen reader says that a press on a step opens: why it is there, or how it went. */
function hintOf(step: StepInRow | undefined) {
  if (step?.kind !== 'done') return 'plan.sheet.hintStep';
  return step.done.kind === 'check' ? 'plan.sheet.hintCheck' : 'plan.sheet.hintExam';
}

interface DiscInRowProps {
  step: StepInRow;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  disc: number;
}

/** One step of the row, as large and as far away as the row says. */
const DiscInRow = memo(function DiscInRow({
  step,
  index,
  inFront,
  values: { at, others },
  ways,
  disc,
}: DiscInRowProps) {
  const fit = useFit();
  const far = Animated.subtract(index, at);
  const isFront = far.interpolate(ways.front);
  const edge = shadow * fit;
  const look = step.kind === 'end' ? end : coloursOf(step.part);
  const size = shares.thing * disc;
  return (
    <Animated.View
      style={[
        styles.at,
        {
          left: -disc / 2,
          top: -disc / 2,
          width: disc,
          height: disc,
          opacity: Animated.multiply(
            far.interpolate(ways.shown),
            Animated.add(others, Animated.multiply(isFront, Animated.subtract(1, others))),
          ),
          zIndex: inFront ? 1 : 0,
          transform: [
            {
              translateX: Animated.add(
                far.interpolate(ways.x),
                Animated.multiply(far.interpolate(ways.out), Animated.subtract(1, others)),
              ),
            },
            { translateY: far.interpolate(ways.y) },
            { scale: far.interpolate(ways.size) },
          ],
        },
      ]}
    >
      <View
        renderToHardwareTextureAndroid
        style={[styles.at, { left: -edge, top: -edge, padding: edge }]}
      >
        <View
          style={[
            styles.disc,
            {
              width: disc,
              height: disc,
              borderRadius: disc / 2,
              experimental_backgroundImage: `linear-gradient(160deg, #ffffff, ${look.tint} 70%, ${look.pill})`,
            },
          ]}
        >
          <Image
            source={step.kind === 'end' ? done : things[thingOf(step.part)]}
            fadeDuration={0}
            style={[
              { width: size, height: size },
              (step.kind === 'done' || (step.kind === 'step' && step.locked)) && styles.pale,
            ]}
          />
          <Mark step={step} size={shares.mark * disc} />
        </View>
      </View>
    </Animated.View>
  );
});

/** The look of the end of the day, in the green of what has gone well. */
const end = { tint: '#e3f4e9', pill: '#c8ead4' } as const;
const thingOf = (part: string) => (part === 'book' || part === 'exam' ? part : 'practice');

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
    <View style={[styles.at, styles.mark, { width: size, height: size, borderRadius: size / 2 }]}>
      {mark}
    </View>
  );
}

const styles = StyleSheet.create({
  // The next step lies to the right in every language, as the row goes.
  row: { direction: 'ltr' },
  at: { position: 'absolute' },
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 10px 22px rgba(30, 42, 59, 0.16)',
  },
  pale: { opacity: 0.5 },
  mark: {
    right: '7%',
    bottom: '12%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.16)',
  },
  today: { start: 0, end: 0, alignItems: 'center' },
  pill: {
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.14)',
  },
  minutes: { fontSize: 14.5, lineHeight: 19, fontWeight: '600' },
});
