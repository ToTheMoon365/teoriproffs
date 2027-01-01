// What stands in the ring on the page of Hela vägen (S28, WP-258), one thing at a
// time: the way to the test first, then each part with how much of it opens, how
// the learner knows that it is time, and last the guarantee.
import { useTranslation } from 'react-i18next';

import { useHeld } from '../../access/HeldThings';
import type { Versions } from '../../access/versions';
import type { RingThing } from '../../part/RingPage';
import { guaranteeDays } from '../guarantee';
import type { Told } from '../taste';

/**
 * Whether Övningskörning stands there: only where the app has its pages, so that
 * nobody pays for what is not there yet (SWR-APP-591).
 */
const drives = __DEV__;

export type OfferThing = RingThing & ({ kind: 'way' | 'guarantee' } | { kind: 'part'; part: Told });

export function useOfferRow(
  versions: Versions,
  /** What the page says of the way itself. */
  way: { name: string; line: string },
): readonly OfferThing[] {
  const { t } = useTranslation();
  const partOf = (part: Told, name: string): OfferThing => ({
    kind: 'part',
    key: part,
    part,
    name,
    line: t(part === 'progress' ? 'purchase.ready.progress' : `purchase.part.${part}`),
  });
  return [
    { kind: 'way', key: 'way', ...way },
    ...useHeld(versions, 'whole').flatMap(({ part, count }) => [
      partOf(part, count),
      // What the learner met on the road comes after what they practise here, as on Home.
      ...(part === 'sim' && drives ? [partOf('drive', t('home.parts.drive'))] : []),
    ]),
    partOf('progress', t('purchase.ready.title')),
    {
      kind: 'guarantee',
      key: 'guarantee',
      name: t('purchase.sure.title'),
      line: t('purchase.sure.text', { days: guaranteeDays }),
    },
  ];
}
