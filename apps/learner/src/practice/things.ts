// The things on the cards of Övning (S43, WP-258): those of the chapters of
// Teorikunskap for the test areas, and one for each other way to practise. They
// are modelled in one family with the things on the signs of Home, each large
// for a card of the deck and small for one on the table.
import type { ImageSourcePropType } from 'react-native';

import bookmark from '../../assets/cards/bookmark.webp';
import bubble from '../../assets/cards/bubble.webp';
import cross from '../../assets/cards/cross.webp';
import leaf from '../../assets/cards/leaf.webp';
import licence from '../../assets/cards/licence.webp';
import light from '../../assets/cards/light.webp';
import smallBookmark from '../../assets/cards/small/bookmark.webp';
import smallBubble from '../../assets/cards/small/bubble.webp';
import smallCross from '../../assets/cards/small/cross.webp';
import smallWatch from '../../assets/cards/small/watch.webp';
import triangle from '../../assets/cards/triangle.webp';
import watch from '../../assets/cards/watch.webp';
import wheel from '../../assets/cards/wheel.webp';
import smallLeaf from '../../assets/chapters/leaf.webp';
import smallLicence from '../../assets/chapters/licence.webp';
import smallLight from '../../assets/chapters/light.webp';
import smallTriangle from '../../assets/chapters/triangle.webp';
import smallWheel from '../../assets/chapters/wheel.webp';

export interface Thing {
  large: ImageSourcePropType;
  small: ImageSourcePropType;
}

const car: Thing = { large: wheel, small: smallWheel };

const areas: Readonly<Record<string, Thing>> = {
  'vehicle-and-manoeuvring': car,
  environment: { large: leaf, small: smallLeaf },
  'traffic-safety': { large: triangle, small: smallTriangle },
  'traffic-rules': { large: light, small: smallLight },
  'personal-conditions': { large: licence, small: smallLicence },
};

/** The thing of a test area of car B. The areas of another package take the wheel. */
export const areaThing = (testArea: string): Thing => areas[testArea] ?? car;

/** Dina fel, the saved questions, the conversations with the coach, and a whole exam. */
export const wayThings = {
  mistakes: { large: cross, small: smallCross },
  saved: { large: bookmark, small: smallBookmark },
  coach: { large: bubble, small: smallBubble },
  exam: { large: watch, small: smallWatch },
} as const satisfies Readonly<Record<string, Thing>>;
