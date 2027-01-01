// The pictures of the new Homes as Skia draws them (WP-257). Each is read once
// and kept, so that a Home that mounts again shows at once.
import { loadData, Skia, type SkImage } from '@shopify/react-native-skia';

const kept = new Map<number, Promise<SkImage>>();

async function read(source: number): Promise<SkImage> {
  const picture = await loadData(source, (data) => Skia.Image.MakeImageFromEncoded(data));
  if (picture === null) throw new Error('A picture of the new Home cannot be read.');
  return picture;
}

/** The picture as it lies in the app, still packed, which takes little memory. */
export function readPicture(source: number): Promise<SkImage> {
  const before = kept.get(source);
  if (before !== undefined) return before;
  const picture = read(source);
  kept.set(source, picture);
  // A picture that did not come, as when the computer was out of reach, is asked for again.
  picture.catch(() => kept.delete(source));
  return picture;
}

/** The picture with all its pixels, so that no frame has to wait for them. */
export function unpack(picture: SkImage): SkImage {
  return picture.makeNonTextureImage() ?? picture;
}
