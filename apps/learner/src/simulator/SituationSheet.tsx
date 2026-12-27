// What the sheet under a right-of-way situation says (S36): the question, why
// an order is wrong, and the right order with a reason for each one.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import type { Duty, RightOfWay } from '@teoriproffs/simulator';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';

import type { Answer } from './answer';
import { NumberMark, RoadUserList } from './RoadUserList';
import { Buttons, Head, Law } from './sheetParts';
import { sourcesOf, type SituationWords } from './situationWords';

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
        mark={right ? 'right' : undefined}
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

const styles = StyleSheet.create({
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
});
