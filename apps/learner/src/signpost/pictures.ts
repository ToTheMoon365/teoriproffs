import type { ImageSourcePropType } from 'react-native';

import drive from '../../assets/signpost/driving.webp';
import exam from '../../assets/signpost/exam.webp';
import ground from '../../assets/signpost/ground.webp';
import post from '../../assets/signpost/post.webp';
import practice from '../../assets/signpost/practice.webp';
import shade from '../../assets/signpost/shade.webp';
import shadeSide from '../../assets/signpost/shade-side.webp';
import signs from '../../assets/signpost/signs.webp';
import sim from '../../assets/signpost/simulator.webp';
import spread from '../../assets/signpost/spread.webp';
import book from '../../assets/signpost/theory.webp';
import openBook from '../../assets/signpost/things/book.webp';
import wheel from '../../assets/signpost/things/drive.webp';
import stopwatch from '../../assets/signpost/things/exam.webp';
import plan from '../../assets/signpost/things/plan.webp';
import deck from '../../assets/signpost/things/practice.webp';
import world from '../../assets/signpost/things/sim.webp';
import elk from '../../assets/signpost/things/signs.webp';
import largeBook from '../../assets/signpost/things/large/book.webp';
import largeWheel from '../../assets/signpost/things/large/drive.webp';
import largeStopwatch from '../../assets/signpost/things/large/exam.webp';
import calendar from '../../assets/signpost/things/large/plan.webp';
import largeDeck from '../../assets/signpost/things/large/practice.webp';
import gauge from '../../assets/signpost/things/large/progress.webp';
import largeElk from '../../assets/signpost/things/large/signs.webp';
import largeWorld from '../../assets/signpost/things/large/sim.webp';

import type { Sign } from './layout';

/** The signs with their words from straight in front, drawn in the sketch in 3D and in the typeface of Swedish road signs. */
export const signPictures: Readonly<Record<Sign, ImageSourcePropType>> = {
  book,
  signs,
  practice,
  exam,
  sim,
  drive,
};
/** The things that fly from their signs to their pages. */
export const flyingThings: Readonly<Record<Sign, ImageSourcePropType>> = {
  book: openBook,
  signs: elk,
  practice: deck,
  exam: stopwatch,
  sim: world,
  drive: wheel,
};
/** The calendar with its check, which is Din plan wherever it stands in a small size. */
export const planPicture: ImageSourcePropType = plan;
/** The same in the size of a popup, and those of Din plan and Framsteg. Nothing stands on the calendar. */
export type LargeThing = Sign | 'plan' | 'progress';
export const largeThings: Readonly<Record<LargeThing, ImageSourcePropType>> = {
  book: largeBook,
  signs: largeElk,
  practice: largeDeck,
  exam: largeStopwatch,
  sim: largeWorld,
  drive: largeWheel,
  plan: calendar,
  progress: gauge,
};
/** A white disc with a soft edge, which spreads the colour of a page over its card. */
export const spreadPicture: ImageSourcePropType = spread;
/** The soft shadow of a card that grows: its upper edge, which is the lower one too, and its sides. */
export const shadePictures: Readonly<Record<'edge' | 'sides', ImageSourcePropType>> = {
  edge: shade,
  sides: shadeSide,
};
export const postPicture: ImageSourcePropType = post;
/** Soft colours that go down into the milk white of the app. */
export const groundPicture: ImageSourcePropType = ground;
