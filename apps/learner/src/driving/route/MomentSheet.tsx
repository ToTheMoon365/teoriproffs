// One moment of a drive in its sheet (EP-024), such as its roundabouts: where on
// the round they were, how it went, the rule with its provision, the theory, the
// film and the exercise about it, and each of its places. So what happened on the
// road leads to what one learns from it.
import type { Notice, Place } from '@teoriproffs/simulator/route';
import { wasJudged } from '@teoriproffs/simulator/route';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { Sheet } from '../../design/Sheet';
import { colours, minTouchSize, pageMargin } from '../../design/tokens';
import { Hairline, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';

import { Doors } from './Doors';
import { factOf, isAbout, useMomentWords } from './evaluationWords';
import { pictureOfMoment, rulesOf, type DriveMoment } from './lessons';
import { Mark, MomentRow, rowMark } from './MomentRow';
import { noticeWords } from './noticeWords';
import { widest } from './pageWidth';
import { RuleLine } from './PlaceSheet';
import type { Round } from './round';
import { RouteMap } from './RouteMap';
import { pictureOf, type Met } from './signs';

/** How high the round is in the sheet, in dp. */
const high = 176;
/** So many of its places stand there at first. */
const few = 4;

export function MomentSheet({
  round,
  moment,
  onClose,
  onPlace,
  onNotice,
}: {
  round: Round;
  /** What the sheet is about, or nothing while it is closed. */
  moment: DriveMoment | undefined;
  onClose: () => void;
  onPlace: (met: Met, place: Place) => void;
  onNotice: (notice: Notice) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { lineOf } = useMomentWords();
  // The sheet keeps what it is about while it goes out.
  const [kept, setKept] = useState(moment);
  const [all, setAll] = useState(false);
  if (moment !== undefined && moment !== kept) {
    setKept(moment);
    setAll(false);
  }
  if (kept === undefined) return null;
  const { kind, places, judged } = kept;
  const notices = judged?.notices ?? [];
  const others = places.filter((place) => !notices.some((notice) => isAbout(notice, place)));
  const shown = all ? others : others.slice(0, Math.max(few - notices.length, 1));
  const isPlace = kind !== 'speed' && kind !== 'braking';
  const room = [Math.min(width / fit, widest) - 2 * pageMargin, high] as const;
  const rows = [
    ...notices.map((notice, i) => {
      const { title, line } = noticeWords(notice, t);
      return (
        <MomentRow
          key={`notice-${String(notice.at)}`}
          mark={<Mark of="practise" />}
          name={title}
          line={line}
          onPress={() => {
            onNotice(notice);
          }}
          testID={`notice-${String(i + 1)}`}
        />
      );
    }),
    ...(isPlace
      ? shown.map((place, i) => (
          <MomentRow
            key={`place-${String(place.at)}`}
            mark={<Mark of={wasJudged(round, place) ? 'well' : 'place'} />}
            name={place.name === '' ? t('driving.place.unnamed') : place.name}
            line={factOf(round, place, t)}
            onPress={() => {
              onPlace(kind, place);
            }}
            testID={`place-${String(i + 1)}`}
          />
        ))
      : []),
  ];
  return (
    <Sheet
      open={moment !== undefined}
      onClose={onClose}
      title={t(`driving.met.${kind}`)}
      line={lineOf(kept)}
      art={
        <View style={[styles.map, { borderRadius: 20 * fit }]}>
          <RouteMap
            round={round}
            room={room}
            signs={isPlace ? others.map((place) => ({ met: kind, place })) : []}
            pinned={notices}
            bare
            onPlace={(place) => {
              if (isPlace) onPlace(kind, place);
            }}
            onNotice={onNotice}
          />
          <View style={[styles.sign, { top: 12 * fit, start: 12 * fit }]} pointerEvents="none">
            <SvgXml xml={pictureOf(pictureOfMoment(kept))} width={46 * fit} height={46 * fit} />
          </View>
        </View>
      }
      action={{ label: t('driving.close'), onPress: onClose, testID: 'moment-close' }}
      testID="moment-sheet"
    >
      <View style={{ gap: 16 * fit, marginTop: 14 * fit }}>
        {rulesOf(kind).map(({ words, law, sections }) => (
          <RuleLine key={words} words={t(words)} law={law} sections={sections} />
        ))}
        {kind === 'speed' ? (
          <AppText style={styles.quiet}>{t('driving.moment.margin')}</AppText>
        ) : null}
        <Doors key={kind} kind={kind} onLeave={onClose} />
      </View>
      {rows.length === 0 ? null : (
        <WhiteCard title={t('driving.onTheRound')} testID="moment-places">
          {rows.map((row, i) => (
            <Fragment key={row.key}>
              {i === 0 ? null : <Hairline start={rowMark.text} />}
              {row}
            </Fragment>
          ))}
          {!isPlace || shown.length === others.length ? null : (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setAll(true);
              }}
              style={({ pressed }) => [
                styles.all,
                { minHeight: minTouchSize * fit },
                pressed && styles.pressed,
              ]}
              testID="moment-all"
            >
              <AppText style={styles.allText}>
                {t('driving.moment.all', { count: others.length + notices.length })}
              </AppText>
            </Pressable>
          )}
        </WhiteCard>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  map: {
    overflow: 'hidden',
    backgroundColor: partColours.drive.tint,
  },
  sign: {
    position: 'absolute',
  },
  quiet: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  all: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  allText: {
    color: partColours.drive.ink,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
