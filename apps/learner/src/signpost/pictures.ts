import type { ImageSourcePropType } from 'react-native';

import drive from '../../assets/signpost/driving.webp';
import exam from '../../assets/signpost/exam.webp';
import ground from '../../assets/signpost/ground.webp';
import post from '../../assets/signpost/post.webp';
import practice from '../../assets/signpost/practice.webp';
import signs from '../../assets/signpost/signs.webp';
import sim from '../../assets/signpost/simulator.webp';
import book from '../../assets/signpost/theory.webp';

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
export const postPicture: ImageSourcePropType = post;
/** Soft colours that go down into the milk white of the app. */
export const groundPicture: ImageSourcePropType = ground;
