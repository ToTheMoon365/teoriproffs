// What the sheet under a drive says (S36): the list in place of the pedal
// (SWR-APP-435), what the teacher saw (SWR-APP-428), and one of its remarks
// while the scene shows the moment again (SWR-APP-431).
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { HelpMark, RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

import { outcomeOf, remarksOf, type Outcome, type TeachersWords } from './driveWords';
import type { Decided, Ending, ListChoice, Seen } from './ride';
import { Buttons, Head, Law } from './sheetParts';

/** The ID of who comes where the drive has stopped. */
export const whoIn = (decision: Decided): string | undefined =>
  'who' in decision ? decision.who : undefined;

/** The three things to choose from where the drive has stopped, and who comes there. */
export function DriveList({
  decision,
  choices,
  words,
  place,
  onChoose,
}: {
  decision: Decided;
  choices: readonly ListChoice[];
  words: TeachersWords;
  place: string;
  onChoose: (choice: ListChoice) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <Head title={t('simulator.driving.question')} place={place} />
      <AppText style={[styles.text, { marginTop: 5 * fit }]} testID="who-comes">
        {words.decides(decision)}
      </AppText>
      <View style={{ marginTop: 10 * fit, gap: 8 * fit }} testID="drive-choices">
        {choices.map((choice) => (
          <Pressable
            key={choice}
            feel="choice"
            accessibilityRole="button"
            onPress={() => {
              onChoose(choice);
            }}
            style={({ pressed }) => [
              styles.choice,
              {
                minHeight: 60 * fit,
                borderRadius: 16 * fit,
                paddingVertical: 8 * fit,
                paddingHorizontal: 14 * fit,
              },
              pressed && styles.chosen,
            ]}
            testID={`choice-${choice}`}
          >
            <AppText style={styles.choiceText}>{words.choice(choice, whoIn(decision))}</AppText>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const markOf: Readonly<Record<Outcome, 'right' | 'help' | 'wrong'>> = {
  good: 'right',
  help: 'help',
  miss: 'wrong',
  braked: 'wrong',
};

/** The heading of a drive (SWR-APP-429). */
export function useOutcomeTitle(): (outcome: Outcome) => string {
  const { t } = useTranslation();
  return (outcome) =>
    outcome === 'miss' ? t('book.notQuite') : t(`simulator.driving.titles.${outcome}`);
}

/** What the teacher saw, one text for each sentence, for the voice and a screen reader. */
export function sentencesOf(ending: Ending, words: TeachersWords): string[] {
  const { rest, well } = remarksOf(ending);
  // Without a remark two sentences say what the learner did, of what mattered most there.
  const told = rest.length > 0 ? rest : well.slice(0, 2);
  return told.map((remark) => words.saw(remark, ending));
}

/** What the teacher saw: what was not so good as rows that show the moment again, and what went well in a line. */
export function DriveResult({
  ending,
  words,
  place,
  last,
  onSee,
  onAgain,
  onNext,
}: {
  ending: Ending;
  words: TeachersWords;
  place: string;
  /** Whether the end of the round comes after it. */
  last: boolean;
  onSee: (remark: Seen) => void;
  onAgain: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const titleOf = useOutcomeTitle();
  const outcome = outcomeOf(ending);
  const { rest, well } = remarksOf(ending);
  const right = outcome === 'good' || outcome === 'help';
  return (
    <>
      <Head mark={markOf[outcome]} title={titleOf(outcome)} place={place} />
      {rest.length === 0 ? (
        <View style={{ marginTop: 5 * fit }} testID="drive-summary">
          {sentencesOf(ending, words).map((sentence) => (
            <AppText key={sentence} style={styles.text}>
              {sentence}
            </AppText>
          ))}
        </View>
      ) : (
        <View style={{ marginTop: 10 * fit }} testID="remarks">
          {rest.map((remark, index) => (
            <Fragment key={remark.subject}>
              {index === 0 ? null : <Between />}
              <RemarkRow
                remark={remark}
                text={words.saw(remark, ending)}
                source={words.source(remark)}
                marked={rest.length > 1}
                onPress={() => {
                  onSee(remark);
                }}
              />
            </Fragment>
          ))}
        </View>
      )}
      {well.length === 0 ? null : (
        <>
          {rest.length === 0 ? null : <Between />}
          <Well names={well.map(({ subject }) => t(`simulator.driving.subjects.${subject}`))} />
        </>
      )}
      <Buttons row>
        <Button
          label={t(right ? 'simulator.driving.again' : 'simulator.driving.tryAgain')}
          variant="white"
          half
          onPress={onAgain}
          testID="drive-again"
        />
        <Button
          label={t(last ? 'book.seeResult' : 'simulator.next')}
          half
          onPress={onNext}
          testID="next-situation"
        />
      </Buttons>
    </>
  );
}

/** One thing that was not so good, with its provision. A tap shows the moment again. */
function RemarkRow({
  remark,
  text,
  source,
  marked,
  onPress,
}: {
  remark: Seen;
  text: string;
  source: SourceReference | undefined;
  /** Whether it has a mark of its own, because the one of the title stands for more than one. */
  marked: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const Mark = remark.grade === 'miss' ? WrongMark : HelpMark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        text,
        ...(source === undefined ? [] : [`${source.name} ${source.section}`]),
      ].join(' ')}
      accessibilityHint={t('simulator.driving.seeMoment')}
      onPress={onPress}
      style={[styles.remark, { minHeight: 64 * fit, paddingVertical: 8 * fit, gap: 12 * fit }]}
      testID={`remark-${remark.subject}`}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-10} end={-10} top={0} bottom={0} onTint />
          {marked ? <Mark size={24} /> : null}
          <View style={styles.remarkTexts}>
            <AppText style={styles.remarkText}>{text}</AppText>
            {source === undefined ? null : (
              <AppText style={styles.source}>
                {`${source.name} `}
                <AppText style={[styles.source, styles.section]}>{source.section}</AppText>
              </AppText>
            )}
          </View>
          <Play />
        </>
      )}
    </Pressable>
  );
}

function Play() {
  const fit = useFit();
  return (
    <Svg width={40 * fit} height={40 * fit} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={20} fill="#eef2f7" />
      <Path
        d="M16 13.4a1 1 0 0 1 1.5-.87l10 6.1a1.1 1.1 0 0 1 0 1.9l-10 6.1A1 1 0 0 1 16 25.8z"
        fill={colours.accent}
      />
    </Svg>
  );
}

/** What went well, by its names. */
function Well({ names }: { names: readonly string[] }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={t('simulator.driving.well', { subjects: names.join(', ') })}
      style={[styles.well, { rowGap: 8 * fit, columnGap: 16 * fit, marginTop: 12 * fit }]}
      testID="went-well"
    >
      {names.map((name) => (
        <View key={name} style={[styles.good, { gap: 7 * fit }]}>
          <RightMark size={18} />
          <AppText style={styles.goodName}>{name}</AppText>
        </View>
      ))}
    </View>
  );
}

const Between = (): ReactNode => <View style={styles.between} />;

/** One remark, while the scene shows its moment again. */
export function DriveMoment({
  remark,
  text,
  source,
  provisions,
  list,
  onLaw,
  onSeeAgain,
  onBack,
}: {
  remark: Seen;
  text: string;
  source: SourceReference | undefined;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
  /** Whether nothing moves, so there is nothing to see again. */
  list: boolean;
  onLaw: (sources: readonly SourceReference[]) => void;
  onSeeAgain: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const back = (
    <Button
      label={t('simulator.driving.back')}
      half={!list}
      onPress={onBack}
      testID="back-to-result"
    />
  );
  return (
    <>
      <Head title={t(`simulator.driving.subjects.${remark.subject}`)} />
      <AppText style={[styles.text, { marginTop: 5 * fit }]} testID="moment-text">
        {text}
      </AppText>
      {source === undefined ? null : (
        <Law sources={[source]} provisions={provisions} onOpen={onLaw} />
      )}
      {list ? (
        <Buttons>{back}</Buttons>
      ) : (
        <Buttons row>
          <Button
            label={t('simulator.again')}
            variant="soft"
            half
            onPress={onSeeAgain}
            testID="see-again"
          />
          {back}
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
  choice: {
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#e3ddd3',
    backgroundColor: colours.surface,
  },
  chosen: {
    borderColor: partColours.sim.line,
    backgroundColor: '#fdeee8',
  },
  choiceText: {
    fontWeight: '600',
    lineHeight: 21,
  },
  remark: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  remarkTexts: {
    flex: 1,
    minWidth: 0,
  },
  remarkText: {
    lineHeight: 22,
  },
  source: {
    color: '#6b7280',
    fontSize: 13.5,
    lineHeight: 19,
  },
  section: {
    color: partColours.sim.ink,
    fontWeight: '600',
  },
  between: {
    height: 1,
    backgroundColor: '#f0ebe3',
  },
  well: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  good: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  goodName: {
    color: '#3c4a5e',
    fontSize: 15,
    lineHeight: 20,
  },
});
