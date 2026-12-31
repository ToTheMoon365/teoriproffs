// The finished pictures of the road signs (`pnpm signs:pictures`), a large one
// for the stage of Vägmärken and a small one for everywhere else. A phone
// draws an official SVG on the thread that also moves the page, and so a sign
// that comes in would halt whatever moves. It reads a finished picture in the
// background instead.
//
// The signs come from the content, which may be newer than the app. A sign
// whose SVG is not the one that its picture was drawn from is drawn from its
// SVG.
import type { StoredRoadSign } from '@teoriproffs/local-store';

import { imageXml } from '../content/images';

import { drawnFaces } from './faces';
import { printOf } from './print';

/** A sign's finished pictures, as Metro numbers them, each with one point in a hundred of air round it. */
export interface SignFaces {
  large: number;
  small: number;
}

const known = new Map<string, SignFaces | undefined>();

export function facesOf({
  id,
  package: pack,
  image,
}: Pick<StoredRoadSign, 'id' | 'package' | 'image'>): SignFaces | undefined {
  const key = `${pack} ${id}`;
  if (!known.has(key)) known.set(key, read(id, imageXml(pack, image)));
  return known.get(key);
}

function read(id: string, xml: string | undefined): SignFaces | undefined {
  const drawn = drawnFaces[id];
  if (drawn === undefined || xml === undefined) return undefined;
  const [print, large, small] = drawn;
  return printOf(xml) === print ? { large, small } : undefined;
}
