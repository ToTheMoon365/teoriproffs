import { colours } from '../design/tokens';
import { mixColours, type PartColours } from '../home/parts';

/** The ground of the pages of a part (WP-258): its colour from the top, which goes over into the paper of the app. */
export function groundOf({ pill, tint }: PartColours) {
  const { background } = colours;
  return {
    backgroundColor: background,
    experimental_backgroundImage: `linear-gradient(180deg, ${pill}, ${tint} 42%, ${mixColours(tint, background, 0.5)} 66%, ${background} 84%)`,
  };
}

/** The same for a page that scrolls. It has one colour down to where a picture at its top ends, so that what goes up over it shows no edge. */
export function evenGroundOf({ tint }: PartColours) {
  const { background } = colours;
  return {
    backgroundColor: background,
    experimental_backgroundImage: `linear-gradient(180deg, ${tint}, ${tint} 45%, ${mixColours(tint, background, 0.5)} 68%, ${background} 88%)`,
  };
}
