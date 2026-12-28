// What stands over the scene of a replay (EP-024), and how the chain stands.
import {
  chainOf,
  poseOf,
  sectorAt,
  sectors,
  type Figure,
  type LookTarget,
  type Moment,
} from '@teoriproffs/simulator';

import type { LinkState, ReplayNames } from '../../driving/chapters';

import type { Label } from './labels';

/** How far out in its light the name of a look stands, in metres. */
const out = (target: LookTarget): number => (target.startsWith('blind') ? 6.4 : 11);

/** The name of what a look shows, in the light of that look. */
export function nameOfLook(
  target: Exclude<LookTarget, 'ahead'>,
  names: ReplayNames,
  [car, now]: readonly [Figure, Moment],
  strength: number,
): Label {
  const { x, y, angle } = sectorAt(sectors[target], poseOf(car, now.at, now));
  const text =
    target === 'mirror' ? names.mirror : target.startsWith('side') ? names.side : names.blind;
  return {
    of: [x + Math.cos(angle) * out(target), y + Math.sin(angle) * out(target), 0.4],
    look: 'say',
    text,
    strength,
    keeps: true,
  };
}

/**
 * How each link of a chain stands so many seconds into a drive, or with
 * Infinity as the drive has it now. `signals` and `moves` are when its turn
 * signal came and its turn began, if they did.
 */
export function statesOf(
  chain: ReturnType<typeof chainOf>,
  now: number,
  { signals, moves }: { signals?: number | undefined; moves?: number | undefined },
): readonly LinkState[] {
  return chain.map(({ link, at }) => {
    if (at !== undefined) return now >= at + 0.3 ? 'done' : 'waits';
    // A look that comes after the arrow comes too late, and so does an arrow after the turn has begun.
    const late = link === 'signal' ? moves : (signals ?? moves);
    return late !== undefined && now >= late ? 'missed' : 'waits';
  });
}
