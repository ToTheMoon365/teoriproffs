// Din trafikblick (EP-024): the learner's car from above, and behind it the
// light of the five looks that come before one turns or changes lanes. Each is
// as bright as it came often, and the one that came least often is coral.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';

import { lookShares, weakest, type LookShare } from './example';
import { night } from './night';

/** The drawing: how wide and high it is, where the car stands, how far the light reaches, and how wide each look is, in dp and degrees. */
const card = { wide: 336, high: 226, x: 168, y: 42, reach: 124, each: 33, half: 14 };
/** Where the words of each look stand, from the car, in dp: at the end of its light. */
const places: Readonly<Record<LookShare['id'], readonly [number, number]>> = {
  blindLeft: [-122, 74],
  sideLeft: [-78, 128],
  mirror: [0, 143],
  sideRight: [78, 128],
  blindRight: [122, 74],
};
const wide = 92;

/** A place so far from the car, so many degrees round from straight behind it. */
function from(degrees: number, far: number): string {
  const angle = (degrees * Math.PI) / 180;
  const [x, y] = [card.x + Math.sin(angle) * far, card.y + Math.cos(angle) * far];
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

/** The light of a look, which begins at the car. */
function wedge(index: number): string {
  const middle = (index - (lookShares.length - 1) / 2) * card.each;
  const [left, right] = [middle - card.half, middle + card.half];
  const [near, far] = [20, card.reach];
  return `M${from(left, near)}L${from(left, far)}A${String(far)} ${String(far)} 0 0 0 ${from(right, far)}L${from(right, near)}Z`;
}

const share = ({ times, all }: LookShare): number => times / all;

export function TrafficEye() {
  const { t } = useTranslation();
  const fit = useFit();
  const countOf = ({ times, all }: LookShare) => t('driving.eye.of', { times, all });
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={lookShares
        .map((one) => `${t(`driving.eye.${one.id}`)} ${countOf(one)}`)
        .join(', ')}
      style={[styles.fan, { width: card.wide * fit, height: card.high * fit }]}
      testID="traffic-eye"
    >
      <Svg
        width={card.wide * fit}
        height={card.high * fit}
        viewBox={`0 0 ${String(card.wide)} ${String(card.high)}`}
      >
        <Defs>
          {(['light', 'missed'] as const).map((id) => (
            <RadialGradient
              key={id}
              id={id}
              cx={card.x}
              cy={card.y}
              r={card.reach}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0.1" stopColor={id === 'light' ? '#fff9ec' : '#ffab97'} />
              <Stop
                offset="0.62"
                stopColor={id === 'light' ? '#ffe0a0' : '#ff6a4b'}
                stopOpacity={0.88}
              />
              <Stop
                offset="1"
                stopColor={id === 'light' ? '#ffd27a' : '#ff5a3c'}
                stopOpacity={0.14}
              />
            </RadialGradient>
          ))}
        </Defs>
        {lookShares.map((one, index) => (
          <G key={one.id}>
            <Path d={wedge(index)} fill="rgba(255, 255, 255, 0.06)" />
            <Path
              d={wedge(index)}
              fill={`url(#${one === weakest ? 'missed' : 'light'})`}
              opacity={one === weakest ? 1 : 0.1 + 0.9 * share(one) ** 1.6}
            />
          </G>
        ))}
        <Car />
      </Svg>
      {lookShares.map((one) => {
        const [x, y] = places[one.id];
        const box = {
          start: (card.x + x - wide / 2) * fit,
          top: (card.y + y) * fit,
          width: wide * fit,
        };
        return (
          <View key={one.id} style={[styles.words, box]}>
            <AppText style={[styles.count, one === weakest && styles.weakest]}>
              {countOf(one)}
            </AppText>
            <AppText style={[styles.name, one === weakest && styles.weakest]}>
              {t(`driving.eye.${one.id}`)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** The learner's car from above, with its nose up. */
function Car() {
  const { x, y } = card;
  return (
    <G transform={`translate(${String(x - 13)} ${String(y - 33)})`}>
      <Path
        d="M10 2h6c5 0 9 4 9 9v34c0 5-4 9-9 9h-6c-5 0-9-4-9-9V11c0-5 4-9 9-9z"
        fill="rgba(0, 0, 0, 0.35)"
      />
      <Path d="M-2 17.500h4M24 17.500h4" stroke="#4c75a7" strokeWidth={3} strokeLinecap="round" />
      <Path
        d="M7 0h12c4 0 6.500 3 6.500 8v36c0 5-2.500 8-6.500 8H7c-4 0-6.500-3-6.500-8V8C.5 3 3 0 7 0z"
        fill="#8db3de"
      />
      <Path
        d="M4 17c5.500-2.800 12.500-2.800 18 0l-2 7.500c-4.500-1.400-9.500-1.400-14 0z"
        fill="#22334b"
      />
      <Path d="M6 26.500h14v11H6z" fill="#a9c7e8" />
      <Path
        d="M6 39.500c4.500 1 9.500 1 14 0l1.500 5c-5.400 1.600-11.600 1.600-17 0z"
        fill="#22334b"
      />
      <Path
        d="M3.500 3.500h4M18.500 3.500h4"
        stroke="#fff4cf"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <Path
        d="M3 49.500h4.500M18.500 49.500H23"
        stroke="#e5484d"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </G>
  );
}

const styles = StyleSheet.create({
  fan: {
    alignSelf: 'center',
  },
  words: {
    position: 'absolute',
    alignItems: 'center',
  },
  count: {
    color: night.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  name: {
    color: night.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  weakest: {
    color: night.missed,
  },
});
