// The lamps on the instrument, drawn after the symbols of UN/ECE Regulation No 121
// in a field of 64 by 64. The page draws them with these lines, and so do the
// pictures of the instrument, so that a lamp looks the same everywhere (D-242).
import type { LampColour } from './lampColours';

/** A line of a symbol, or an area when it is full. `cut` takes a line out of what lies under it. */
export interface LampLine {
  readonly d: string;
  readonly width?: number;
  readonly full?: true;
  readonly cut?: true;
}

/** The two brake shoes round the wheel, and the wheel itself. */
const shoes: readonly LampLine[] = [
  { d: 'M13.6 13.2A26 26 0 0 0 13.6 50.8' },
  { d: 'M50.4 13.2A26 26 0 0 1 50.4 50.8' },
  { d: 'M32 14.6A17.4 17.4 0 1 1 32 49.4A17.4 17.4 0 1 1 32 14.6Z' },
];

/** The glass of a headlamp, whose light goes to the left. */
const headlamp: LampLine = {
  d: 'M34.5 13.5H38C49.8 13.5 58.5 21.6 58.5 32S49.8 50.5 38 50.5H34.5C31.6 45 30.2 38.8 30.2 32S31.6 19 34.5 13.5Z',
};

export const lampShapes = {
  brake: [...shoes, { d: 'M32 22V34.6', width: 5 }, { d: 'M32 41.6V41.7', width: 5.6 }],
  oil: [
    { d: 'M17.5 28.6H40.6L55.4 21.6L57.4 25L44 43.4H17.5Z' },
    { d: 'M17.5 35.4L7 30.2L9.4 24L17.5 28' },
    { d: 'M28.6 28V22.8M23.4 21.6H33.8' },
    {
      d: 'M58.4 31.6C58.4 31.6 54.8 36.6 54.8 39.4A3.6 3.6 0 0 0 62 39.4C62 36.6 58.4 31.6 58.4 31.6Z',
      full: true,
    },
  ],
  charge: [
    { d: 'M8 20.5H56V50.5H8Z' },
    { d: 'M13.5 12.5H23.5V20H13.5ZM40.5 12.5H50.5V20H40.5Z', full: true },
    { d: 'M15.5 34H25.5M38.5 34H48.5M43.5 29V39' },
  ],
  coolant: [
    { d: 'M31 9V36', width: 5.4 },
    { d: 'M34 11.4H43.6M34 19.4H43.6M34 27.4H43.6' },
    { d: 'M31 33.6A7 7 0 1 1 31 47.6A7 7 0 1 1 31 33.6Z', full: true },
    { d: 'M4.6 41.4C7.6 37.4 10.6 37.4 13.4 40.6S19 43.4 21.4 40.2' },
    { d: 'M40.8 40.2C43.4 43.4 46.2 43.4 49 40.6S55.6 37.4 58.4 41.4' },
    {
      d: 'M9.4 54C12.4 50 15.4 50 18.2 53.2S24.2 56.4 27 53.2S33 50 35.8 53.2S41.8 56.4 44.6 53.2S50.6 50 53.6 54',
    },
  ],
  belt: [
    { d: 'M30 4.6A7.4 7.4 0 1 1 30 19.4A7.4 7.4 0 1 1 30 4.6Z', full: true },
    {
      d: 'M30 22C21.6 22 17.4 26 16.6 33L14.6 48.2H45.4L43.4 33C42.6 26 38.4 22 30 22Z',
      full: true,
    },
    { d: 'M52 13L13 49', width: 10, cut: true },
    { d: 'M52.6 12.4L20.4 42.2', width: 4.6 },
    { d: 'M15 45.6C24 51.4 36 51.4 45 45.6', width: 7.6, cut: true },
    { d: 'M7.4 53.4L15.6 47.4C24.6 52.4 35.4 52.4 44.4 47.4L52.6 53.4', width: 4.6 },
    { d: 'M20.8 55V60.6M39.2 55V60.6', width: 8.6 },
  ],
  airbag: [
    { d: 'M20.6 9.6A12.4 12.4 0 1 1 20.6 34.4A12.4 12.4 0 1 1 20.6 9.6Z', full: true },
    { d: 'M47.4 7A6.6 6.6 0 1 1 47.4 20.2A6.6 6.6 0 1 1 47.4 7Z', full: true },
    { d: 'M46.4 28L40.2 44.6', width: 12.6 },
    { d: 'M39.6 45.4L19 47.6L10 58', width: 8.6 },
    { d: 'M59.6 17.4L30.6 46.6', width: 8.4, cut: true },
    { d: 'M60 17L33.4 43.8', width: 3.8 },
  ],
  engine: [
    {
      d: 'M17.4 27H23.6L28.4 21.6H41.6L46 27H49.6V33.2H53.6V27.6H58.6V47.6H53.6V42H49.6V45L45.2 50H28.8L23 44.4H17.4Z',
    },
    { d: 'M27.2 13.4H43M35 13.4V21' },
    { d: 'M7.6 28.4V43M8 35.7H17' },
  ],
  abs: [
    ...shoes,
    { d: 'M20.4 37.4L24.2 26.6L28 37.4M21.7 34H26.7', width: 2.7 },
    {
      d: 'M30.6 26.8V37.2H33.4A2.9 2.9 0 0 0 33.4 31.6H30.6M33.2 31.6A2.4 2.4 0 0 0 33.2 26.8H30.6',
      width: 2.7,
    },
    {
      d: 'M43.6 28.4C43 27.2 42 26.6 40.7 26.6C39 26.6 38 27.6 38 29C38 32.6 43.8 30.8 43.8 34.6C43.8 36.4 42.5 37.4 40.8 37.4C39.2 37.4 38.1 36.6 37.6 35.2',
      width: 2.7,
    },
  ],
  skid: [
    {
      d: 'M20.6 6H43.4C45 6 46.2 7 46.7 8.5L49.6 17.4C51 18.3 51.8 19.7 51.8 21.4V32.4C51.8 33.6 51 34.4 49.8 34.4H46C44.8 34.4 44 33.6 44 32.4V30.6H20V32.4C20 33.6 19.2 34.4 18 34.4H14.2C13 34.4 12.2 33.6 12.2 32.4V21.4C12.2 19.7 13 18.3 14.4 17.4L17.3 8.5C17.8 7 19 6 20.6 6Z',
      full: true,
    },
    { d: 'M21.6 10.4H42.4L44.4 16.8H19.6Z', full: true, cut: true },
    { d: 'M19.6 38.6C29.6 42.4 10.6 48.4 21 58.4', width: 5 },
    { d: 'M43.4 38.6C53.4 42.4 34.4 48.4 44.8 58.4', width: 5 },
  ],
  tyre: [
    {
      d: 'M20.4 7.6C19.8 17 10.8 24.4 10.8 35.4C10.8 42.4 13.8 47.4 18 50.8H46C50.2 47.4 53.2 42.4 53.2 35.4C53.2 24.4 44.2 17 43.6 7.6',
    },
    { d: 'M19.6 52V57.4M25.8 52V57.4M32 52V57.4M38.2 52V57.4M44.4 52V57.4', width: 3.6 },
    { d: 'M32 16.4V34', width: 5.4 },
    { d: 'M32 42.2V42.3', width: 6 },
  ],
  dipped: [
    headlamp,
    { d: 'M24.4 14.6L6 20M23 23.4L6 28.6M22.4 32.2L6 37.2M23 41L6 45.8M24.4 49.6L6 54.4' },
  ],
  main: [headlamp, { d: 'M24.4 14.8H6M23 23.4H6M22.4 32H6M23 40.6H6M24.4 49.2H6' }],
  indicator: [{ d: 'M29.4 12.4V24.6H56V39.4H29.4V51.6L7.4 32Z', full: true }],
  parked: [...shoes, { d: 'M27.6 41V23H33.6A5.6 5.6 0 0 1 33.6 34.2H28', width: 4.4 }],
} as const satisfies Record<string, readonly LampLine[]>;

export type Lamp = keyof typeof lampShapes;

/** The width of a line of a symbol, unless it has one of its own. */
export const lampLine = 4;

/** The colour of each lamp, as the table of the regulation gives it. */
export const lampColourOf: Readonly<Record<Lamp, LampColour>> = {
  brake: 'red',
  parked: 'red',
  oil: 'red',
  charge: 'red',
  coolant: 'red',
  belt: 'red',
  airbag: 'red',
  engine: 'amber',
  abs: 'amber',
  skid: 'amber',
  tyre: 'amber',
  dipped: 'green',
  indicator: 'green',
  main: 'blue',
};
