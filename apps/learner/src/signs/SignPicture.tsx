// A road sign on its ground, on every page of Vägmärken (D-196): as large as
// its place lets it be, whatever its shape, from a direction sign that is
// four times as wide as high to a police sign that is far higher than wide.
import type { StoredRoadSign } from '@teoriproffs/local-store';
import type { ReactNode } from 'react';
import {
  Image,
  PixelRatio,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ContentImage } from '../content/ContentImage';
import { aspectRatioOf, frameCorner, imageXml } from '../content/images';
import { useFit } from '../design/fit';
import type { ShownText } from '../i18n/contentText';

import { facesOf } from './face';

/** The ground of a sign: warm and a little darker than the page, so that a white frame and a white car show. */
export const signGround = '#f1ece2';

/** The share of its room that a sign rounds its corners with, when its picture has no frame that says it. */
const cornerShare = 0.05;

/** How much wider than high the picture of a sign is. */
export function signAspect(sign: Pick<StoredRoadSign, 'package' | 'image'>): number {
  const xml = imageXml(sign.package, sign.image);
  return xml === undefined ? 1 : aspectRatioOf(xml);
}

interface SignPictureProps {
  sign: Pick<StoredRoadSign, 'id' | 'package' | 'image'>;
  /** The most room that the sign takes, in dp at a fit of 1: a wide plate fills its width, a high one its height. */
  room: readonly [width: number, height: number];
  /** What screen readers hear for the picture. Without it they skip it, because the words beside it say it. */
  alt?: ShownText | undefined;
  testID?: string;
}

/** How large a sign gets in its room, in dp at a fit of 1. */
export function signSize(
  sign: SignPictureProps['sign'],
  [width, height]: SignPictureProps['room'],
): { width: number; height: number } {
  const ratio = signAspect(sign);
  const wide = Math.min(width, height * ratio);
  return { width: wide, height: wide / ratio };
}

export function SignPicture({ sign, room, alt, testID }: SignPictureProps) {
  const fit = useFit();
  const { width, height } = signSize(sign, room);
  return (
    <SignFace
      sign={sign}
      width={width * fit}
      height={height * fit}
      corner={cornerShare * Math.min(...room) * fit}
      alt={alt}
      testID={testID}
    />
  );
}

interface SignFaceProps extends Pick<SignPictureProps, 'sign' | 'alt' | 'testID'> {
  /** Its size on the screen, in dp. */
  width: number;
  height: number;
  /** How round its corners are when its picture has no frame that says it. */
  corner: number;
}

/** How many points wide or high a small finished picture is, and how much air every one has round it, as a share of its longest side (`pnpm signs:pictures`). */
const small = 200;
export const airAround = 0.01;

/** The face of a road sign, with the corners of its own frame: its finished picture, or drawn from its SVG when it has none. */
export function SignFace({ sign, width, height, corner, alt, testID }: SignFaceProps) {
  const faces = facesOf(sign);
  if (faces !== undefined) {
    const longest = Math.max(width, height);
    return (
      <View
        accessible={alt !== undefined}
        accessibilityRole={alt === undefined ? undefined : 'image'}
        accessibilityLabel={alt?.text}
        accessibilityLanguage={alt?.language}
        importantForAccessibility={alt === undefined ? 'no-hide-descendants' : 'yes'}
        style={{ width, height }}
        testID={testID}
      >
        <Finished
          source={longest * PixelRatio.get() > small ? faces.large : faces.small}
          width={width}
          height={height}
        />
      </View>
    );
  }
  const frame = frameCorner(imageXml(sign.package, sign.image) ?? '');
  return (
    <ContentImage
      packageId={sign.package}
      file={sign.image}
      alt={alt}
      style={[
        styles.sign,
        { width, borderRadius: frame === undefined ? corner : frame * Math.min(width, height) },
      ]}
      testID={testID}
    />
  );
}

/** Its small finished picture alone, which is there at once where the page already shows it. */
export function SmallFace({
  sign,
  width,
  height,
}: Pick<SignFaceProps, 'sign' | 'width' | 'height'>) {
  const faces = facesOf(sign);
  return faces === undefined ? null : (
    <Finished source={faces.small} width={width} height={height} />
  );
}

function Finished({
  source,
  width,
  height,
}: {
  source: ImageSourcePropType;
  width: number;
  height: number;
}) {
  const air = airAround * Math.max(width, height);
  return (
    <Image
      source={source}
      fadeDuration={0}
      resizeMode="stretch"
      style={[
        styles.face,
        { left: -air, top: -air, width: width + 2 * air, height: height + 2 * air },
      ]}
    />
  );
}

interface SignTileProps extends SignPictureProps {
  /** The height of the tile, in dp at a fit of 1, and its width when the row does not give it. */
  height: number;
  width?: number;
  radius?: number;
  /** The ground, such as white on a tinted card. */
  ground?: string;
  style?: StyleProp<ViewStyle>;
  /** A mark on the tile's outer corner: the state of the sign, or a lock. */
  children?: ReactNode;
}

export function SignTile({
  height,
  width,
  radius = 14,
  ground = signGround,
  style,
  children,
  ...picture
}: SignTileProps) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.tile,
        {
          height: height * fit,
          width: width === undefined ? undefined : width * fit,
          borderRadius: radius * fit,
          backgroundColor: ground,
        },
        style,
      ]}
    >
      <SignPicture {...picture} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { position: 'absolute' },
  sign: {
    overflow: 'hidden',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
