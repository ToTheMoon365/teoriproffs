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
