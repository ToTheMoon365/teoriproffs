// What a small world (island.ts) needs when it is a piece of the country road:
// whom the situation is about has to be near enough to stand on it, and the
// signs and the animals have to be large enough to see on a small picture.
// Only a development build has this file.
/* eslint-disable @typescript-eslint/dot-notation -- the stage has no words for what only a picture needs */
import { roadAt, type LongRoad, type Pose, type Post } from '@teoriproffs/simulator';
import type * as THREE from 'three';

import { countryPictures, nameOfSign } from '../countrySigns';

import { otherPosts } from './country/surroundings';
import { signPosts } from './signs';
import type { Stage } from './stage';

/** Who is nearer in a picture than in the drive: somebody by name, or else the first of the animals, so many metres ahead of the learner's car. */
export interface Nearer {
  readonly metres: number;
  readonly who?: string | undefined;
}

/** How much larger the signs and the animals of a picture are than in a drive. */
const larger = { signs: 1.6, animals: 1.4 } as const;

/** How far to the left of the line of a road somebody is, in metres. */
export function asideOf(line: LongRoad['line'], s: number, { x, y }: Pose): number {
  const here = line.at(s, 0);
  return (y - here.y) * Math.cos(here.angle) - (x - here.x) * Math.sin(here.angle);
}

/** Moves whom the situation is about to where the picture has them. The next picture of the drive has them where they were. */
export function bring(stage: Stage, { metres, who }: Nearer, from: number): void {
  const to = from + metres;
  const { beside } = stage['act']!;
  const [first] = beside?.animals ?? [];
  if (beside?.animals !== undefined && first !== undefined) {
    const animals = beside.animals.map((one) => ({
      ...one,
      s: one.s - first.s + to,
      large: larger.animals,
    }));
    stage['place']!.show?.({ ...beside, animals }, stage['clock']);
  }
  const actor = who === undefined ? undefined : stage['byId'].get(who);
  if (actor === undefined) return;
  const { line } = roadAt({ kind: 'countryRoad' });
  const { at } = actor.moment;
  const [was, is] = [line.at(at, 0), line.at(to, asideOf(line, at, actor.pose))];
  const { object } = actor.figure;
  object.position.set(is.x, is.y, object.position.z);
  object.rotation.z += is.angle - was.angle;
  actor.pose = { ...actor.pose, x: is.x, y: is.y };
}

/** The signs that stand less than `reach` metres from a point, larger than on the road. */
export async function signsNear(
  [x, y]: readonly [x: number, y: number],
  reach: number,
): Promise<THREE.Group> {
  const road = roadAt({ kind: 'countryRoad' });
  const own = road.posts.map(({ s, d, code, says, wide, low }): Post<string> => {
    // The cross at a railway stays on the pole of the lights.
    const grows = code === 'A39' ? 1 : larger.signs;
    const edge = road.asphalt[0]!.right(s);
    const { angle, ...at } = road.line.at(s, edge + (d - edge) * grows);
    return {
      signs: [{ code: nameOfSign({ code, says }), wide: wide * grows }],
      low,
      at: [at.x, at.y],
      angle,
    };
  });
  const near = [...own, ...otherPosts(road)].filter(
    ({ at }) => Math.hypot(at[0] - x, at[1] - y) < reach,
  );
  return (await signPosts(near, countryPictures, larger.signs)).object;
}
