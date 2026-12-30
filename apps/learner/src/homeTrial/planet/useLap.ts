// Keeps the pictures of the planet that the car is near (WP-257): unpacked they
// take much memory, so only those of one and a half places on each side of the
// car are, and the others lie packed until the car comes near them.
import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { readPicture, unpack } from '../pictures';
import { mod, smooth } from '../stage';

import { carPicture, lap, lapPictures, perPlace, type Growth } from './planetPictures';

/** How many pictures on each side of the car are ready, and how many may stay before they are let go. */
const near = 6;
const keeps = 9;

/** The pictures of a lap that are ready, by their number. */
type Lap = readonly (SkImage | null)[];
export interface Laps {
  /** The stage of growth below what the learner has reached, and the one above it. */
  low: Lap;
  high: Lap;
}

const none: Lap = new Array<SkImage | null>(lap).fill(null);

/** A picture of nothing, which stands in for one that is not ready. */
export const nothing: SkImage = (() => {
  const image = Skia.Image.MakeImage(
    { width: 1, height: 1, alphaType: AlphaType.Premul, colorType: ColorType.RGBA_8888 },
    Skia.Data.fromBytes(new Uint8Array(4)),
    4,
  );
  if (image === null) throw new Error('The phone cannot draw the planet of the new Home.');
  return image;
})();

/** What is unpacked now, also for a Home that mounts again. */
const ready: Record<Growth, (SkImage | null)[]> = {
  white: [...none],
  half: [...none],
  green: [...none],
};
let readyCar: SkImage | undefined;

/** The two pictures nearest to where the car is, how far each is turned, and how much of the second shows. */
export function around(
  pictures: Lap,
  at: number,
): { a: SkImage | null; b: SkImage | null; turnA: number; turnB: number; share: number } {
  'worklet';
  const f = mod(at * perPlace, lap);
  const i = Math.floor(f);
  let below = 0;
  while (below < lap && pictures[mod(i - below, lap)] === null) below += 1;
  let above = 1;
  while (above < lap && pictures[mod(i + above, lap)] === null) above += 1;
  const a = pictures[mod(i - below, lap)] ?? null;
  const b = pictures[mod(i + above, lap)] ?? null;
  const one = (2 * Math.PI) / lap;
  const toA = f - i + below;
  const toB = above - (f - i);
  return {
    a,
    b,
    turnA: -toA * one,
    turnB: toB * one,
    share: a === null || b === null ? 0 : smooth(0.3, 0.7, toA / (toA + toB)),
  };
}

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

/**
 * The pictures round the car at `place`, which counts the places, for the two
 * stages of growth that show now. One without a picture to show is undefined.
 */
export function useLap(
  low: Growth | undefined,
  high: Growth | undefined,
  place: number,
): { laps: SharedValue<Laps>; car: SkImage | undefined; stands: boolean } {
  const now = (): Laps => ({
    low: low === undefined ? none : [...ready[low]],
    high: high === undefined ? none : [...ready[high]],
  });
  const laps = useSharedValue<Laps>(now());
  const [car, setCar] = useState(readyCar);
  /** Whether the planet can stand on the screen: the picture of the place is there in every stage that shows. */
  const [stands, setStands] = useState(false);

  useEffect(() => {
    let here = true;
    const gone = () => !here;
    const centre = mod(place, lap / perPlace) * perPlace;
    const wanted: { growth: Growth; i: number }[] = [];
    for (let step = 0; step <= 2 * near; step += 1) {
      const aside = step % 2 === 0 ? step / 2 : -(step + 1) / 2;
      for (const growth of [low, high]) {
        if (growth !== undefined) wanted.push({ growth, i: mod(centre + aside, lap) });
      }
    }
    const away = (i: number) => Math.min(mod(i - centre, lap), mod(centre - i, lap));
    const read = async () => {
      const packedCar = readyCar === undefined ? readPicture(carPicture) : undefined;
      const packed = wanted.map(({ growth, i }) => readPicture(lapPictures[growth][i] ?? 0));
      if (packedCar !== undefined) {
        readyCar = unpack(await packedCar);
        if (gone()) return;
        setCar(readyCar);
      }
      for (const [n, { growth, i }] of wanted.entries()) {
        if (ready[growth][i] === null) {
          const picture = await packed[n];
          if (gone() || picture === undefined) return;
          ready[growth][i] = unpack(picture);
          laps.set(now());
          // Each picture takes some of a frame, so they come one in each.
          await nextFrame();
          if (gone()) return;
        }
        if (n === (low === undefined || high === undefined ? 0 : 1)) setStands(true);
      }
      // Those far away are let go.
      for (const growth of ['white', 'half', 'green'] as const) {
        const shows = growth === low || growth === high;
        ready[growth].forEach((_, i) => {
          if (!shows || away(i) > keeps) ready[growth][i] = null;
        });
      }
      laps.set(now());
    };
    const start = () => {
      read().catch(() => {
        // The computer that serves the pictures was out of reach. Try again in a while.
        if (!gone()) timer = setTimeout(start, 1500);
      });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    start();
    return () => {
      here = false;
      clearTimeout(timer);
    };
    // The pictures follow the place and the stages, and `now` reads only those.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [low, high, place, laps]);
  return { laps, car, stands };
}
