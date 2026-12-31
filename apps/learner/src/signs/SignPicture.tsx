// A road sign on its ground, on every page of Vägmärken (D-196): as large as
// its place lets it be, whatever its shape, from a direction sign that is
// four times as wide as high to a police sign that is far higher than wide.
import type { StoredRoadSign } from '@teoriproffs/local-store';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ContentImage } from '../content/ContentImage';
import { aspectRatioOf, frameCorner, imageXml } from '../content/images';
import { useFit } from '../design/fit';
import type { ShownText } from '../i18n/contentText';

/** The ground of a sign: warm and a little darker than the page, so that a white frame and a white car show. */
export const signGround = '#f1ece2';

/** The share of its room that a sign rounds its corners with, when its picture has no frame that says it. */
const cornerShare = 0.05;

interface SignPictureProps {
  sign: Pick<StoredRoadSign, 'package' | 'image'>;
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
  const xml = imageXml(sign.package, sign.image);
  const ratio = xml === undefined ? 1 : aspectRatioOf(xml);
  const wide = Math.min(width, height * ratio);
  return { width: wide, height: wide / ratio };
}

export function SignPicture({ sign, room, alt, testID }: SignPictureProps) {
  const fit = useFit();
  const { width, height } = signSize(sign, room);
  const frame = frameCorner(imageXml(sign.package, sign.image) ?? '');
  const corner =
    frame === undefined ? cornerShare * Math.min(...room) : frame * Math.min(width, height);
  return (
    <ContentImage
      packageId={sign.package}
      file={sign.image}
      alt={alt}
      style={[
        styles.sign,
        {
          width: width * fit,
          borderRadius: corner * fit,
        },
      ]}
      testID={testID}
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
  sign: {
    overflow: 'hidden',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
