// A situation as a picture (S34, S53 and S44, D-218): its place from above, with
// everyone at the line, taken in the app's own 3D world in daylight.
import type { StoredSituation } from '@teoriproffs/local-store';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { partColours } from '../home/parts';

import { linesOfRoads } from './fromAbove';
import pictureFrame from './pictureFrame.json';
import { situationPictures } from './situationPictures';

/**
 * What a picture shows: this part of the scene from above, over the whole
 * width of a phone with a sheet under it, in dp. It begins farther down in a
 * roundabout, which is larger, because everyone at the line is to be seen
 * there. `pnpm world:pictures` takes the pictures with it.
 */
const { screen, top, height } = pictureFrame;

/** The shape of a picture: its width by its height. */
export const pictureShape = screen.width / height;

/** The lines of the roads where the picture has them, of a crossing and of a roundabout, once something needs them. */
const lines: Record<string, string> = {};

/**
 * The picture of a situation, which fills its place. The app has none of a
 * situation that is newer than the app, and shows the lines of the roads
 * instead, as they are drawn before the scene (SWR-APP-375).
 */
export function SituationPicture({
  situation,
  style,
  testID,
}: {
  situation: Pick<StoredSituation, 'id' | 'place'>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const picture = situationPictures[situation.id];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.ground, style]}
      testID={testID}
    >
      {picture === undefined ? (
        <Roads place={situation.place} />
      ) : (
        <Image
          source={picture}
          resizeMode="cover"
          resizeMethod="resize"
          fadeDuration={0}
          accessibilityIgnoresInvertColors
          style={styles.picture}
        />
      )}
    </View>
  );
}

function Roads({ place }: Pick<StoredSituation, 'place'>) {
  const { kind = 'crossing' } = place;
  const path = (lines[kind] ??= linesOfRoads(
    screen.width,
    screen.height,
    screen.covered / screen.height,
    place,
  )
    .map((line) => line.path)
    .join(''));
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 ${String(top[kind])} ${String(screen.width)} ${String(height)}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <Path
        d={path}
        fill="none"
        stroke={partColours.sim.line}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  ground: {
    overflow: 'hidden',
    backgroundColor: partColours.sim.tint,
  },
  picture: {
    width: '100%',
    height: '100%',
  },
});
