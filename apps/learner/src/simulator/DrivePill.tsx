import { asksIn, type Tone } from '@teoriproffs/simulator';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { overPictureShadow } from '../design/RoundTool';
import { colours } from '../design/tokens';
import { coachAvatar } from '../welcome/art';

import { isOnRoad, type RideTask, type SaidLine } from './ride';
import { RoadDrawing } from './RoadDrawing';
import { WayDrawing } from './WayDrawing';

/** How high the bubble is, in dp at a fit of 1. It grows when the learner has chosen larger text. */
export const pillHeight = 52;

interface Look {
  readonly ground: string;
  readonly ink: string;
  /** The way and the roads of the drawing. */
  readonly way: string;
  readonly roads: string;
}

/** The colours of the words by how much they matter (SWR-APP-421). */
const plain = { ink: colours.text, way: colours.accent, roads: 'rgba(30, 42, 59, 0.17)' };
const looks: Readonly<Record<Tone, Look>> = {
  task: { ...plain, ground: 'rgba(255, 255, 255, 0.97)' },
  good: { ...plain, ground: '#dcf5e3', ink: '#14532d' },
  tip: { ...plain, ground: '#ffe9b5' },
  warn: { ...plain, ground: '#ffc94d' },
  stop: {
    ground: colours.incorrect,
    ink: colours.surface,
    way: colours.surface,
    roads: 'rgba(255, 255, 255, 0.3)',
  },
};

/**
 * What the teacher says in a drive (S36), at the top of the scene: its face,
 * its words on the colour of how much they matter, and the way that it asks
 * for (SWR-APP-407, SWR-APP-408, SWR-APP-421, SWR-APP-443).
 */
export function DrivePill({
  text,
  line: { says, tone },
  task,
}: {
  text: string;
  line: SaidLine;
  task: RideTask;
}) {
  const fit = useFit();
  const { ground, ink, way, roads } = looks[tone];
  return (
    <Animated.View
      accessible
      accessibilityLabel={text}
      accessibilityLiveRegion="polite"
      style={[
        styles.pill,
        {
          minHeight: pillHeight * fit,
          borderRadius: (pillHeight / 2) * fit,
          paddingVertical: 5 * fit,
          paddingStart: 6 * fit,
          paddingEnd: 5 * fit,
          gap: 10 * fit,
          backgroundColor: ground,
          transitionProperty: 'backgroundColor',
          transitionDuration: 220,
        },
      ]}
      testID={`teacher-${tone}`}
    >
      <SvgXml xml={coachAvatar} width={40 * fit} height={40 * fit} />
      <View style={styles.words}>
        <Animated.View key={text} entering={FadeIn.duration(140)}>
          <AppText style={[styles.text, { color: ink }]}>{text}</AppText>
        </Animated.View>
      </View>
      {isOnRoad(task) ? (
        <RoadDrawing
          asks={says === 'followRoad' ? 'follow' : asksIn(task.event)}
          ink={way}
          ground={roads}
        />
      ) : (
        <WayDrawing to={task.to} ink={way} ground={roads} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    boxShadow: overPictureShadow,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  text: {
    fontSize: 16.5,
    lineHeight: 20,
    fontWeight: '600',
  },
});
