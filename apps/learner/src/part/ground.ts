import { colours } from '../design/tokens';
import { mixColours, type PartColours } from '../home/parts';

/** How far down the page its colour at the top has gone over into the tint, as a share of its height. */
const deep = 0.42;

/** The ground of the pages of a part (WP-258): its colour from the top, which goes over into the paper of the app. */
export function groundOf({ pill, tint }: PartColours) {
  const { background } = colours;
  return {
    backgroundColor: background,
    experimental_backgroundImage: `linear-gradient(180deg, ${pill}, ${tint} ${String(100 * deep)}%, ${mixColours(tint, background, 0.5)} 66%, ${background} 84%)`,
  };
}

/** The colour of that ground at a share of the height of its page, as far down as its tint. */
export function groundAt({ pill, tint }: PartColours, share: number): string {
  return mixColours(pill, tint, Math.min(1, share / deep));
}

/** The same for a page that scrolls. It has one colour down to where a picture at its top ends, so that what goes up over it shows no edge. */
export function evenGroundOf({ tint }: PartColours) {
  const { background } = colours;
  return {
    backgroundColor: background,
    experimental_backgroundImage: `linear-gradient(180deg, ${tint}, ${tint} 45%, ${mixColours(tint, background, 0.5)} 68%, ${background} 88%)`,
  };
}
