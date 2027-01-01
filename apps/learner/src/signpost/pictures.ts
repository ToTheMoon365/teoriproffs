import type { ImageSourcePropType } from 'react-native';

import driveAr from '../../assets/signpost/ar/driving.webp';
import examAr from '../../assets/signpost/ar/exam.webp';
import practiceAr from '../../assets/signpost/ar/practice.webp';
import signsAr from '../../assets/signpost/ar/signs.webp';
import simAr from '../../assets/signpost/ar/simulator.webp';
import bookAr from '../../assets/signpost/ar/theory.webp';
import driveEn from '../../assets/signpost/en/driving.webp';
import examEn from '../../assets/signpost/en/exam.webp';
import practiceEn from '../../assets/signpost/en/practice.webp';
import signsEn from '../../assets/signpost/en/signs.webp';
import simEn from '../../assets/signpost/en/simulator.webp';
import bookEn from '../../assets/signpost/en/theory.webp';
import ground from '../../assets/signpost/ground.webp';
import post from '../../assets/signpost/post.webp';
import shade from '../../assets/signpost/shade.webp';
import shadeSide from '../../assets/signpost/shade-side.webp';
import driveSo from '../../assets/signpost/so/driving.webp';
import examSo from '../../assets/signpost/so/exam.webp';
import practiceSo from '../../assets/signpost/so/practice.webp';
import signsSo from '../../assets/signpost/so/signs.webp';
import simSo from '../../assets/signpost/so/simulator.webp';
import bookSo from '../../assets/signpost/so/theory.webp';
import spread from '../../assets/signpost/spread.webp';
import driveSv from '../../assets/signpost/sv/driving.webp';
import examSv from '../../assets/signpost/sv/exam.webp';
import practiceSv from '../../assets/signpost/sv/practice.webp';
import signsSv from '../../assets/signpost/sv/signs.webp';
import simSv from '../../assets/signpost/sv/simulator.webp';
import bookSv from '../../assets/signpost/sv/theory.webp';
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

import type { Language } from '../i18n/languages';

import type { Sign } from './layout';

/**
 * The signs with their words from straight in front, drawn in the sketch in 3D:
 * in the typeface of Swedish road signs, and in that of the app in Arabic. A
 * sign has the shortest word that says what it leads to.
 */
export const signPictures: Readonly<Record<Language, Readonly<Record<Sign, ImageSourcePropType>>>> =
  {
    sv: {
      book: bookSv,
      signs: signsSv,
      practice: practiceSv,
      exam: examSv,
      sim: simSv,
      drive: driveSv,
    },
    en: {
      book: bookEn,
      signs: signsEn,
      practice: practiceEn,
      exam: examEn,
      sim: simEn,
      drive: driveEn,
    },
    ar: {
      book: bookAr,
      signs: signsAr,
      practice: practiceAr,
      exam: examAr,
      sim: simAr,
      drive: driveAr,
    },
    so: {
      book: bookSo,
      signs: signsSo,
      practice: practiceSo,
      exam: examSo,
      sim: simSo,
      drive: driveSo,
    },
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
