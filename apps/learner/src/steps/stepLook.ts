import { skyShadow } from '../design/tokens';
import { settingsColours } from '../settings/settingsLook';

/** The colours of the way in (WP-258): the blue of the sky and of the settings, which hold the same answers later. */
export const stepLook = settingsColours;

/** What is white on the sky has a soft shadow in the place of a line. */
export const onSky = { boxShadow: skyShadow } as const;
