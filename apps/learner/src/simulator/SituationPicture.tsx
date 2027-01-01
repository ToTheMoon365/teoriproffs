// A situation as a picture (S34, S53 and S44, D-224): a small round world with
// everyone at the line, which floats on the page. `pnpm world:pictures` takes
// it in the app's own 3D world, in daylight.
import type { StoredSituation } from '@teoriproffs/local-store';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';

import { colours } from '../design/tokens';
import { partColours } from '../home/parts';

import { linesOfRoads } from './fromAbove';
import { situationPictures } from './situationPictures';
import { worldPictures } from './worldPictures';

/** A picture, in points: its width and height, and the ground of its world (island.ts). */
const picture = { wide: 720, high: 640 } as const;
const ground = { x: 360, y: 298, across: 340, down: 209 } as const;

/** The shape of a picture: its width by its height. */
export const pictureShape = picture.wide / picture.high;
/** How far down in its picture the middle of a world is, and where its ground begins and its stone ends, of 1. */
export const worldIn = {
  middle: ground.y / picture.high,
  top: (ground.y - ground.down) / picture.high,
  bottom: 0.87,
} as const;

const look = partColours.sim;

/** The shape of a world: its round ground, and the stone under it. */
const box = `0 0 ${String(picture.wide)} ${String(picture.high)}`;
const ellipse = { cx: ground.x, cy: ground.y, rx: ground.across, ry: ground.down } as const;
const bowl = 'M20 298C20 628 700 628 700 298Z';

/**
 * The picture of a situation, as wide as its style says. The app has none of a
 * situation that is newer than the app, and shows the lines of the roads on
 * the same round ground instead, as they are drawn before the scene
 * (SWR-APP-375).
 */
export function SituationPicture({
  situation,
  large = false,
  locked = false,
  style,
  testID,
}: {
  situation: Pick<StoredSituation, 'id' | 'place'>;
  /** Whether it fills a page, as the one that stands for an exercise does on S34, which has a larger picture for that. */
  large?: boolean;
  /** Whether it comes with Hela vägen, and is pale until then. */
  locked?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const taken =
    (large ? worldPictures[situation.id] : undefined) ?? situationPictures[situation.id];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.picture, style]}
      testID={testID}
    >
      {locked ? (
        // Nothing behind a pale world shines through it.
        <Svg style={StyleSheet.absoluteFill} viewBox={box}>
          <Path d={bowl} fill={colours.background} />
          <Ellipse {...ellipse} fill={colours.background} />
        </Svg>
      ) : null}
      {taken === undefined ? (
        <Roads place={situation.place} locked={locked} />
      ) : (
        <Image
          source={taken}
          resizeMode="contain"
          resizeMethod="resize"
          fadeDuration={0}
          accessibilityIgnoresInvertColors
          style={[styles.world, locked && styles.pale]}
        />
      )}
    </View>
  );
}

/** The screen that the lines are drawn for, in dp, and how much of it from the middle the ground shows. */
const drawn = { width: 393, height: 852, covered: 196, half: 165 } as const;
/** The lines of the roads, of a crossing, of a roundabout and of a road, once something needs them. */
const lines: Record<string, string> = {};

function Roads({ place, locked }: Pick<StoredSituation, 'place'> & { locked: boolean }) {
  const { kind = 'crossing' } = place;
  const path = (lines[kind] ??= linesOfRoads(
    drawn.width,
    drawn.height,
    drawn.covered / drawn.height,
    place,
  )
    .map((line) => line.path)
    .join(''));
  const { x, y, across, down } = ground;
  const middle = [drawn.width / 2, (drawn.height - drawn.covered) / 2].map((at) => String(-at));
  const scale = across / drawn.half;
  return (
    <Svg width="100%" height="100%" viewBox={box} style={locked && styles.pale}>
      <Defs>
        <ClipPath id="ground">
          <Ellipse {...ellipse} />
        </ClipPath>
      </Defs>
      <Path d={bowl} fill={look.line} />
      <Ellipse {...ellipse} fill={look.pill} />
      <G clipPath="url(#ground)">
        <Path
          d={path}
          transform={`translate(${String(x)} ${String(y)}) scale(1 ${String(down / across)}) rotate(-30) scale(${String(scale)}) translate(${middle.join(' ')})`}
          fill="none"
          stroke={look.line}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  picture: {
    aspectRatio: pictureShape,
  },
  world: {
    width: '100%',
    height: '100%',
  },
  pale: {
    opacity: 0.5,
  },
});
