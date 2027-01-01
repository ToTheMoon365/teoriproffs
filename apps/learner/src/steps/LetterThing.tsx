import { Image } from 'react-native';

import open from '../../assets/welcome/code.webp';
import closed from '../../assets/welcome/letter.webp';

/** How large the picture is against its room. It has air for its shadow. */
const drawn = 1.16;

/** The letter that the sign-in sends (WP-258): closed, and open with the code in it. Both lie in the same place, so that one opens as the other comes over it. */
export function LetterThing({ isOpen, high }: { isOpen: boolean; high: number }) {
  const side = high * drawn;
  return (
    <Image
      source={isOpen ? open : closed}
      resizeMode="contain"
      fadeDuration={0}
      style={{ width: side, height: side, margin: -(side - high) / 2 }}
    />
  );
}
