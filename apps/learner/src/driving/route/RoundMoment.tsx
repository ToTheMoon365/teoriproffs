// One moment of a drive in its sheet (EP-024): where on the round it was, how it
// went, and each of its places.
import { wasJudged, type Notice, type Place } from '@teoriproffs/simulator/route';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useFit } from '../../design/fit';
import { pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { factOf, isAbout, streetFirst, useMomentWords } from './evaluationWords';
import { pictureOfMoment, type DriveMoment } from './lessons';
import { Mark, MomentRow } from './MomentRow';
import { MomentSheet } from './MomentSheet';
import { noticeWords } from './noticeWords';
import { widest } from './pageWidth';
import type { Round } from './round';
import { RouteMap } from './RouteMap';
import { pictureOf, type Met } from './signs';

/** How high the round is in the sheet, in dp. */
const high = 176;
/** So many of its places stand there at first. */
const few = 4;

export function RoundMoment({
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
  const { kind, places, notices } = kept;
  const isPlace = kind !== 'speed' && kind !== 'braking';
  const others = isPlace
    ? places.filter((place) => !notices.some((notice) => isAbout(notice, place)))
    : [];
  const shown = all ? others : others.slice(0, Math.max(few - notices.length, 1));
  const room = [Math.min(width / fit, widest) - 2 * pageMargin, high] as const;
  const opens = (place: Place) => {
    if (isPlace) onPlace(kind, place);
  };
  return (
    <MomentSheet
      open={moment !== undefined}
      kind={kind}
      line={lineOf(kept)}
      art={
        <View style={[styles.map, { borderRadius: 20 * fit }]}>
          <RouteMap
            round={round}
            room={room}
            signs={isPlace ? others.map((place) => ({ met: kind, place })) : []}
            pinned={notices}
            bare
            onPlace={opens}
            onNotice={onNotice}
          />
          <View style={[styles.sign, { top: 12 * fit, start: 12 * fit }]} pointerEvents="none">
            <SvgXml xml={pictureOf(pictureOfMoment(kept))} width={46 * fit} height={46 * fit} />
          </View>
        </View>
      }
      title={t('driving.onTheRound')}
      rows={[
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
        ...shown.map((place, i) => (
          <MomentRow
            key={`place-${String(place.at)}`}
            mark={<Mark of={wasJudged(round, place) ? 'well' : 'place'} />}
            name={place.name === '' ? t('driving.place.unnamed') : streetFirst(place.name)}
            line={factOf(round, place, t)}
            onPress={() => {
              opens(place);
            }}
            testID={`place-${String(i + 1)}`}
          />
        )),
      ]}
      more={
        shown.length === others.length
          ? undefined
          : {
              label: t('driving.moment.all', { count: others.length + notices.length }),
              onPress: () => {
                setAll(true);
              },
            }
      }
      onClose={onClose}
    />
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
});
