import { Path } from 'react-native-svg';

import { CornerMark } from '../home/Marked';
import type { PartColours } from '../home/parts';

/**
 * The lock on the outer corner of the tile of something that comes with Hela
 * vägen, such as a group of road signs, in the colours of its part.
 *
 * @param size The size of the tile that the mark is made for, in dp.
 * @param round The share of that size that the tile rounds its corners with.
 */
export function LockCorner({
  size,
  look,
  round = 0.25,
}: {
  size: number;
  look: PartColours;
  round?: number;
}) {
  return (
    <CornerMark size={size} fill={look.pill} round={round}>
      <Path
        d="M8.6 11.2h6.8v5H8.6zM9.9 11.2V9.3a2.1 2.1 0 0 1 4.2 0v1.9"
        fill="none"
        stroke={look.ink}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </CornerMark>
  );
}
