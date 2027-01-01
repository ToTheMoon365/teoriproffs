// The cards with questions in each part of the app that asks them (WP-258), as
// a deck has its suits: the colours of the part, the card right under the
// question, and the hills of paper of a question without a picture.
import type { ImageSourcePropType } from 'react-native';

import lilacHills from '../../../assets/exam/no-picture.webp';
import greenHills from '../../../assets/practice/no-picture.webp';
import { partColours, type PartColours } from '../../home/parts';

export interface Suit {
  look: PartColours;
  /** The colour of the card right under the question, which lies on a navy one. */
  second: string;
  hills: ImageSourcePropType;
}

/** In Övning: the mint card of its deck. */
export const practiceSuit: Suit = {
  look: partColours.practice,
  second: '#4bcf9d',
  hills: greenHills,
};

/** In Prov. */
export const examSuit: Suit = { look: partColours.exam, second: '#a58ee6', hills: lilacHills };
