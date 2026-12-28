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
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours, minTouchSize } from '../../design/tokens';
import { cardGap, Hairline, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';
import { heroShape, HeroGround } from '../../practice/HeroCard';

import { useMomentWords } from './evaluationWords';
import { Mark, MomentRow, rowMark } from './MomentRow';
import { pictureOfMoment, pictureOfNotice, type DriveMoment } from './lessons';
import { noticeWords } from './noticeWords';
import type { Round } from './round';
import { metPictures, pictureOf } from './signs';

const look = partColours.drive;
const { good, gap } = meaningColours;
/** How large a sign is on a tile, in dp, and how many tiles stand beside each other. */
const sizes = { tile: 44, across: 3, between: 10 };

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
      <Tiles moments={moments} onMoment={onMoment} />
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

/** Every moment with its sign, and how it went or how often they met it. */
function Tiles({
  moments,
  onMoment,
}: {
  moments: readonly DriveMoment[];
  onMoment: (moment: DriveMoment) => void;
}) {
  const fit = useFit();
  const { across, between } = sizes;
  const rows = Array.from({ length: Math.ceil(moments.length / across) }, (_, row) =>
    moments.slice(row * across, (row + 1) * across),
  );
  return (
    <View style={{ gap: between * fit }} testID="moments">
      {rows.map((row) => (
        <View key={row[0]?.kind} style={[styles.tiles, { gap: between * fit }]}>
          {row.map((moment) => (
            <Tile
              key={moment.kind}
              moment={moment}
              onPress={() => {
                onMoment(moment);
              }}
            />
          ))}
          {Array.from({ length: across - row.length }, (_, place) => (
            <View key={place} style={styles.place} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Tile({ moment, onPress }: { moment: DriveMoment; onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  const { figureOf, spokenOf } = useMomentWords();
  const { kind, judged } = moment;
  const asks = (judged?.notices.length ?? 0) > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenOf(moment)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.place,
        styles.tile,
        {
          minHeight: minTouchSize * fit,
          borderRadius: 20 * fit,
          paddingTop: 14 * fit,
          paddingBottom: 11 * fit,
          paddingHorizontal: 5 * fit,
        },
        asks && styles.gap,
        pressed && styles.pressed,
      ]}
      testID={`moment-${kind}`}
    >
      <SvgXml
        xml={pictureOf(pictureOfMoment(moment))}
        width={sizes.tile * fit}
        height={sizes.tile * fit}
      />
      <AppText style={[styles.tileName, { marginTop: 8 * fit }]}>
        {t(`driving.met.${kind}`)}
      </AppText>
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
    </Pressable>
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
  tiles: {
    flexDirection: 'row',
  },
  place: {
    flex: 1,
    minWidth: 0,
  },
  tile: {
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.07)',
  },
  gap: {
    borderColor: gap.mark,
    backgroundColor: gap.head,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  tileName: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    textAlign: 'center',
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
