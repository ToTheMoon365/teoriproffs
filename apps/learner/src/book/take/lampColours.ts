// The colours of the lamps on the instrument, as words on the dark page have them:
// each at 4.5 to 1 or more there (WCAG 1.4.3).
export const lampColours = {
  red: '#ff6a5e',
  amber: '#ffb733',
  green: '#4be07f',
  blue: '#7fb2ff',
} as const;

export type LampColour = keyof typeof lampColours;
