import { colours } from '../../design/tokens';
import { partColours } from '../../home/parts';

const look = partColours.signs;

/** The ground of every page of the road signs (S18, WP-258): the colour of the part from the top, which goes over into the paper of the app. */
export const signsGround = {
  backgroundColor: colours.background,
  experimental_backgroundImage: `linear-gradient(180deg, ${look.pill}, ${look.tint} 42%, #fdf9ea 66%, ${colours.background} 84%)`,
} as const;
