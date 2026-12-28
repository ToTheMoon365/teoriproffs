// The evaluation of a drive (EP-024), as the driving test looks at one: in words
// how it went, then what there is to practise, the most dangerous first, and
// then every moment that the drive had, each with its sign. A press on one opens
// its rule, its theory, its film and its exercise. It is no game: it says only
// what the phone can know, and what it cannot see is for the two in the car.
import { type Notice } from '@teoriproffs/simulator/route';
import Check from 'lucide-react-native/icons/check';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { colours, meaningColours } from '../../design/tokens';
import { cardGap, Hairline, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { heroShape, HeroGround } from '../../practice/HeroCard';

import { useMomentWords } from './evaluationWords';
import { Mark, MomentRow, rowMark } from './MomentRow';
import { grouped, type GroupId } from './groups';
import { pictureOfMoment, pictureOfNotice, type DriveMoment, type Tally } from './lessons';
import { GroupCard, pictureOfGroup, TypeCell, useGroupName } from './MomentGroups';
import { noticeWords } from './noticeWords';
import type { Round } from './round';
import { metPictures, pictureOf } from './signs';

const look = partColours.drive;
const { good, gap } = meaningColours;

export function Evaluation({
  round,
  practise,
  moments,
  onNotice,
  onAsk,
  onMoment,
}: {
  round: Pick<Round, 'held' | 'asks'>;
  /** What there is to practise, as toPractise has it. */
  practise: readonly { readonly notice: Notice; readonly others: number }[];
  moments: readonly DriveMoment[];
  onNotice: (notice: Notice) => void;
  onAsk: () => void;
  onMoment: (moment: DriveMoment) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View testID="evaluation">
      <Verdict round={round} count={practise.length} />
      {practise.length === 0 ? null : (
        <WhiteCard title={t('driving.toPractise')} testID="to-practise">
          {practise.slice(0, mostToPractise).map(({ notice, others }, i) => {
            const { title, line } = noticeWords(notice, t);
            const more = others === 0 ? [] : [t('driving.look.more', { count: others })];
            return (
              <Fragment key={`${notice.kind}-${String(notice.at)}`}>
                {i === 0 ? null : <Hairline start={rowMark.text} />}
                <MomentRow
                  mark={
                    <SvgXml
                      xml={pictureOf(pictureOfNotice(notice))}
                      width={rowMark.size * fit}
                      height={rowMark.size * fit}
                    />
                  }
                  name={title}
                  line={[line, ...more].join(' ')}
                  onPress={() => {
                    onNotice(notice);
                  }}
                  testID={`practise-${String(i + 1)}`}
                />
              </Fragment>
            );
          })}
        </WhiteCard>
      )}
      {round.asks.length === 0 ? null : (
        <WhiteCard>
          <MomentRow
            mark={<Mark of="asks" />}
            name={t('driving.sign.asks')}
            line={t('driving.sign.where', { count: round.asks.length })}
            onPress={onAsk}
            testID="ask-signs"
          />
        </WhiteCard>
      )}
      <AppText
        accessibilityRole="header"
        style={[styles.head, { marginTop: 22 * fit, marginBottom: 10 * fit }]}
      >
        {t('driving.moments')}
      </AppText>
      <View testID="moments">
        <Moments moments={moments} onMoment={onMoment} />
      </View>
      <AppText style={[styles.unseen, { marginTop: 16 * fit }]}>{t('driving.unseen')}</AppText>
    </View>
  );
}

/** How many things to practise the page and its map show at most. The others stand with their moments. */
export const mostToPractise = 3;

/** How it went in one sentence, and what does not count: whoever waits at a red light or in a queue drives right. */
function Verdict({ round: { held }, count }: { round: Pick<Round, 'held'>; count: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const lights = held.filter(({ by }) => by === 'lights').length;
  const queue = Math.round(
    held.reduce((sum, { by, lasted }) => sum + (by === 'traffic' ? lasted : 0), 0) / 60,
  );
  const waited = [
    ...(lights === 0 ? [] : [t('driving.verdict.lights', { count: lights })]),
    ...(queue === 0 ? [] : [t('driving.verdict.queue', { count: queue })]),
  ].join(` ${t('simulator.and')} `);
  return (
    <View
      style={[
        styles.verdict,
        heroShape(look, fit),
        { marginTop: cardGap * fit, padding: 16 * fit, gap: 4 * fit },
      ]}
      accessible
      testID="verdict"
    >
      <HeroGround look={look} />
      <AppText style={styles.title}>
        {count === 0 ? t('driving.verdict.good') : t('driving.verdict.practise', { count })}
      </AppText>
      <AppText>{t(count === 0 ? 'driving.verdict.goodLine' : 'driving.verdict.line')}</AppText>
      {waited === '' ? null : (
        <View style={[styles.waited, { gap: 9 * fit, marginTop: 8 * fit }]}>
          <SvgXml xml={metPictures.signals} width={13 * fit} height={22 * fit} />
          <AppText style={styles.waitedText}>{t('driving.verdict.held', { waited })}</AppText>
        </View>
      )}
    </View>
  );
}

/** What went on all along stands in rows, and the places under their main kinds. */
function Moments({
  moments,
  onMoment,
}: {
  moments: readonly DriveMoment[];
  onMoment: (moment: DriveMoment) => void;
}) {
  const nameOf = useGroupName();
  const { lineOf, sumOf } = useMomentWords();
  const all = grouped(moments);
  const isAlone = (id: GroupId) => id === 'speed' || id === 'braking';
  const alone = all.filter(({ id }) => isAlone(id)).flatMap(({ moments: [one] }) => one);
  return (
    <>
      {alone.length === 0 ? null : (
        <WhiteCard>
          {alone.map((moment, i) => (
            <Fragment key={moment.kind}>
              {i === 0 ? null : <Hairline start={rowMark.text} />}
              <Along
                moment={moment}
                line={lineOf(moment)}
                onPress={() => {
                  onMoment(moment);
                }}
              />
            </Fragment>
          ))}
        </WhiteCard>
      )}
      {all
        .filter(({ id }) => !isAlone(id))
        .map(({ id, moments: here }) => {
          const kinds = here.map(({ kind }) => kind);
          return (
            <GroupCard
              key={id}
              id={id}
              name={nameOf(id, kinds)}
              picture={pictureOfGroup(id, [here[0].kind, ...kinds])}
              line={sumOf(here)}
              went={wentIn(here)}
            >
              {here.map((moment) => (
                <Type
                  key={moment.kind}
                  moment={moment}
                  onPress={() => {
                    onMoment(moment);
                  }}
                />
              ))}
            </GroupCard>
          );
        })}
    </>
  );
}

/** How the types of a main kind went together, where the app can say it. */
function wentIn(moments: readonly Tally[]): 'well' | 'practise' | undefined {
  const judged = moments.flatMap((moment) => moment.judged ?? []).filter(({ all }) => all > 0);
  if (judged.some(({ practise }) => practise > 0)) return 'practise';
  // One of many that it could judge says nothing of the others.
  const known = judged.reduce((sum, { all }) => sum + all, 0);
  const met = moments.reduce((sum, { times }) => sum + times, 0);
  return known > 0 && 2 * known >= met ? 'well' : undefined;
}

/** The speed or the brakes, which are no place but go on all along. */
function Along({
  moment,
  line,
  onPress,
}: {
  moment: DriveMoment;
  line: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <MomentRow
      mark={
        <SvgXml
          xml={pictureOf(pictureOfMoment(moment))}
          width={rowMark.size * fit}
          height={rowMark.size * fit}
        />
      }
      name={t(`driving.met.${moment.kind}`)}
      line={line}
      onPress={onPress}
      testID={`moment-${moment.kind}`}
    />
  );
}

/** A type with how it went, or how often they met it. */
function Type({ moment, onPress }: { moment: DriveMoment; onPress: () => void }) {
  const fit = useFit();
  const { figureOf, spokenOf } = useMomentWords();
  const { kind, judged } = moment;
  const asks = (judged?.practise ?? 0) > 0;
  return (
    <TypeCell
      kind={kind}
      spoken={spokenOf(moment)}
      tone={asks ? 'practise' : 'plain'}
      onPress={onPress}
    >
      <View style={[styles.figure, { gap: 4 * fit }]}>
        {judged === undefined || asks ? null : (
          <Icon icon={Check} colour={good.ink} size={14} strokeWidth={3} />
        )}
        <AppText
          style={[
            styles.figureText,
            judged !== undefined && { color: asks ? gap.ink : good.ink },
            judged !== undefined && styles.name,
          ]}
        >
          {figureOf(moment)}
        </AppText>
      </View>
    </TypeCell>
  );
}

const styles = StyleSheet.create({
  verdict: {
    overflow: 'hidden',
  },
  title: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '600',
  },
  waited: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waitedText: {
    flex: 1,
    color: look.ink,
    fontSize: 14,
    lineHeight: 20,
  },
  name: {
    fontWeight: '600',
  },
  head: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '600',
  },
  figure: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  figureText: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 19,
  },
  unseen: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
