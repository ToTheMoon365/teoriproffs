// How fast they drove (EP-024), in the card at the end of the page of a drive:
// the picture of the speed under a finger, and how it went with the limits and
// with the brakes, each with its rule and its theory behind a press.
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useFit } from '../../design/fit';
import { pageMargin } from '../../design/tokens';
import { Hairline, WhiteCard } from '../../design/WhiteCard';

import { useMomentWords } from './evaluationWords';
import { isAlong, pictureOfMoment, type DriveMoment } from './lessons';
import { MomentRow, rowMark } from './MomentRow';
import { Pace } from './Pace';
import { widest } from './pageWidth';
import type { Round } from './round';
import { pictureOf } from './signs';
import type { Clock } from './useFilm';

/** The air at the sides of the picture, in dp. */
const pad = 16;

export function Speed({
  round,
  moments,
  clock,
  onAt,
  onMoment,
}: {
  round: Round;
  moments: readonly DriveMoment[];
  clock: Clock;
  onAt: (second: number) => void;
  onMoment: (moment: DriveMoment) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { lineOf } = useMomentWords();
  return (
    <WhiteCard testID="speed-card">
      <View style={{ paddingHorizontal: pad * fit, paddingVertical: 12 * fit }}>
        <Pace
          round={round}
          width={Math.min(width / fit, widest) - 2 * (pageMargin + pad)}
          clock={clock}
          onAt={onAt}
        />
      </View>
      {moments
        .filter(({ kind }) => isAlong(kind))
        .map((moment) => (
          <Fragment key={moment.kind}>
            <Hairline start={pad} />
            <MomentRow
              mark={
                <SvgXml
                  xml={pictureOf(pictureOfMoment(moment))}
                  width={rowMark.size * fit}
                  height={rowMark.size * fit}
                />
              }
              name={t(`driving.met.${moment.kind}`)}
              line={lineOf(moment)}
              onPress={() => {
                onMoment(moment);
              }}
              testID={`moment-${moment.kind}`}
            />
          </Fragment>
        ))}
    </WhiteCard>
  );
}
