// What the sheet under a right-of-way situation says (S36): the question, why
// an order is wrong, and the right order with a reason for each one.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import type { Duty, RightOfWay } from '@teoriproffs/simulator';
import Scale from 'lucide-react-native/icons/scale';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, partSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { provisionOf } from '../practice/legalBasis';

import type { Answer } from './answer';
import { NumberMark, RoadUserList } from './RoadUserList';
import { sectionsText, sourcesOf, type SituationWords } from './situationWords';

/** What the sheet says in a phase: nothing new while everyone drives, when it is down. */
export type Said = Exclude<Answer['phase'], 'drive'>;

/** Everything that the sheet says, one text for each sentence, for the voice (SWR-APP-377) and a screen reader. */
export function textsOf(
  said: Said,
  answer: Answer,
  mistake: Duty | undefined,
  words: SituationWords,
  titles: { question: string; instruction: string; wrong: string; right: string; order: string },
): string[] {
  if (said === 'ask') return [titles.question, words.clue(), titles.instruction];
  if (said === 'mistake') {
    return [titles.wrong, ...(mistake === undefined ? [] : [words.mistake(mistake)])];
  }
  const both = words.atOnce();
  return [
    answer.right === true ? titles.right : titles.order,
    ...(both === undefined ? [] : [both]),
    ...answer.order.map((id) => words.reason(id, answer.order)),
  ];
}

interface SituationSheetProps {
  said: Said;
  answer: Answer;
  task: RightOfWay;
  words: SituationWords;
  /** The mistake in the learner's order, when it has one. */
  mistake: Duty | undefined;
  /** Whether the road users stand in a list and nothing moves, so there is nothing to see again (SWR-APP-370, SWR-APP-384). */
  list: boolean;
  /** Where the situation stands in its round, such as 1 av 5, or that it comes back. */
  place: string;
  /** Whether the end of the round comes after it. */
  last: boolean;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
  onPick: (id: string) => void;
  onDrive: () => void;
  /** Se rätt ordning, and Se igen. */
  onShow: () => void;
  onNext: () => void;
  onLaw: (sources: readonly SourceReference[]) => void;
}

export function SituationSheet({
  said,
  answer,
  task,
  words,
  mistake,
  list,
  place,
  last,
  provisions,
  onPick,
  onDrive,
  onShow,
  onNext,
  onLaw,
}: SituationSheetProps) {
  const { t } = useTranslation();
  const fit = useFit();
  if (said === 'ask') {
    return (
      <>
        <Head title={t('simulator.question')} place={place} />
        <View style={{ marginTop: 5 * fit }}>
          <AppText style={styles.text}>{words.clue()}</AppText>
          <AppText style={styles.text}>{t('simulator.instruction')}</AppText>
        </View>
        {list ? (
          <RoadUserList task={task} words={words} order={answer.order} onPick={onPick} />
        ) : null}
        <Buttons>
          <Button
            label={t('simulator.drive')}
            disabled={answer.order.length < task.waiting.length}
            onPress={onDrive}
            testID="drive"
          />
        </Buttons>
      </>
    );
  }
  if (said === 'mistake') {
    return (
      <>
        <Head mark="wrong" title={t('book.notQuite')} place={place} />
        {mistake === undefined ? null : (
          <>
            <AppText style={[styles.text, { marginTop: 5 * fit }]} testID="why">
              {words.mistake(mistake)}
            </AppText>
            <Law sources={sourcesOf([mistake.by])} provisions={provisions} onOpen={onLaw} />
          </>
        )}
        <Buttons>
          <Button label={t('simulator.seeRightOrder')} onPress={onShow} testID="right-order" />
        </Buttons>
      </>
    );
  }
  const right = answer.right === true;
  const both = words.atOnce();
  const onward = t(last ? 'book.seeResult' : 'simulator.next');
  return (
    <>
      <Head
        {...(right ? { mark: 'right' } : {})}
        title={right ? t('book.right') : t('simulator.rightOrder')}
        place={place}
      />
      {both === undefined ? null : (
        <AppText style={[styles.text, { marginTop: 5 * fit }]} testID="at-once">
          {both}
        </AppText>
      )}
      <View style={{ marginTop: 10 * fit }} testID="reasons">
        {answer.order.map((id, index) => (
          <View
            key={id}
            accessible
            accessibilityLabel={`${String(index + 1)}. ${words.reason(id, answer.order)}`}
            style={[styles.reason, { minHeight: 34 * fit, gap: 11 * fit }]}
          >
            <NumberMark number={index + 1} right />
            <AppText style={styles.reasonText}>{words.reason(id, answer.order)}</AppText>
          </View>
        ))}
      </View>
      <Law
        sources={sourcesOf(task.duties.map(({ by }) => by))}
        provisions={provisions}
        onOpen={onLaw}
      />
      {list ? (
        <Buttons>
          <Button label={onward} onPress={onNext} testID="next-situation" />
        </Buttons>
      ) : (
        <Buttons row>
          <Button
            label={t('simulator.again')}
            variant={right ? 'plain' : 'soft'}
            half
            onPress={onShow}
            testID="again"
          />
          <Button label={onward} half onPress={onNext} testID="next-situation" />
        </Buttons>
      )}
    </>
  );
}

/** The title, with the mark and the colour of an answer that was right or wrong, and the place in the round. */
function Head({ title, mark, place }: { title: string; mark?: 'right' | 'wrong'; place: string }) {
  const fit = useFit();
  return (
    <View style={[styles.head, { gap: 10 * fit }]}>
      {mark === 'right' ? <RightMark /> : null}
      {mark === 'wrong' ? <WrongMark /> : null}
      <AppText
        accessibilityRole="header"
        style={[
          styles.title,
          mark === 'right' && { color: colours.correct },
          mark === 'wrong' && { color: colours.incorrect },
        ]}
      >
        {title}
      </AppText>
      <AppText style={styles.place} testID="round-place">
        {place}
      </AppText>
    </View>
  );
}

/** What the answer rests on (SWR-APP-369): the statute and its sections, which open their wording. */
function Law({
  sources,
  provisions,
  onOpen,
}: {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  onOpen: (sources: readonly SourceReference[]) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [first] = sources;
  if (first === undefined) return null;
  const { ink } = partColours.sim;
  const sections = sectionsText(
    sources.map(({ section }) => section),
    t('simulator.and'),
  );
  const opens = sources.some((source) => provisionOf(provisions, source) !== undefined);
  const place = {
    minWidth: minTouchSize * fit,
    minHeight: minTouchSize * fit,
    marginTop: 10 * fit,
    gap: 10 * fit,
  };
  const content = (
    <>
      <Icon icon={Scale} colour={ink} size={18} />
      <View style={styles.lawTexts}>
        <AppText style={styles.statute}>{first.name}</AppText>
        <AppText style={[styles.sections, { color: ink }]}>{sections}</AppText>
      </View>
    </>
  );
  if (!opens) {
    return (
      <View accessible style={[styles.law, place]} testID="law">
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${first.name} ${sections}`}
      accessibilityHint={t('practice.openProvision')}
      onPress={() => {
        onOpen(sources);
      }}
      style={[styles.law, place]}
      testID="law"
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-10} end={-14} top={0} bottom={0} onTint />
          {content}
        </>
      )}
    </Pressable>
  );
}

/** The foot of the sheet: its button, or two beside each other. */
function Buttons({ children, row = false }: { children: ReactNode; row?: boolean }) {
  const fit = useFit();
  return (
    <View style={[row && styles.row, { marginTop: 14 * fit, gap: 10 * fit }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
  place: {
    marginStart: 'auto',
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  text: {
    color: colours.mutedText,
    lineHeight: 23,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reasonText: {
    flex: 1,
    lineHeight: 22,
  },
  law: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  lawTexts: {
    flexShrink: 1,
  },
  statute: {
    color: colours.mutedText,
    fontSize: partSizes.source,
    lineHeight: 18,
  },
  sections: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
  },
});
