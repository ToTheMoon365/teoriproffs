// Which page grows out of which sign, and when (WP-258). Home says what the
// next page grows out of, and the navigator asks for each new page. A page
// that the learner opens in another way has nothing to grow out of.
//
// On Android, Home stays drawn under the page, which comes over it at once and
// shows when its card is there. An iPhone has the swipe back only for an
// ordinary page, so there the page opens when the card fills the screen, and
// closes as every other page.
import { Animated, Platform } from 'react-native';

import { calm, grown, times, type Opening } from './growth';

/** Whether Home stays drawn under the page that grows out of it. */
export const homeStaysUnder = Platform.OS !== 'ios';

/** In ms: Home answers the finger before the page is built, a page that never comes is not waited for, and when an iPhone opens it. */
const time = { first: 32, patience: 1500, iphone: 420, iphoneRest: 700 } as const;

/** A page as the navigator knows it. */
export interface Route {
  key?: string | undefined;
  name: string;
}

let expected: { opening: Opening; until: number } | undefined;
const pages = new Map<string, Opening | undefined>();
/** When the card on its way has all but come to rest. */
let atRest: Promise<void> = Promise.resolve();
/** Until when Home takes no touch, since its card is on the way back. */
let backUntil = 0;
/** The words that go with the card. */
let lifted: Animated.Value | undefined;
/** Puts Home in order once its card should be back in its sign. */
let order: ReturnType<typeof setTimeout> | undefined;

/** How much of Home is hidden behind a page that covers all of it, so that the phone does not draw it. */
export const covered = new Animated.Value(0, { useNativeDriver: true });

/** What a new page grows out of, or undefined. A page keeps what it got the first time. */
export function openingOf({ key, name }: Route): Opening | undefined {
  if (key === undefined) return undefined;
  if (!pages.has(key)) {
    const grows = expected !== undefined && name !== 'index' && Date.now() < expected.until;
    pages.set(key, grows ? expected?.opening : undefined);
    if (grows) expected = undefined;
  }
  return pages.get(key);
}

function grow({ words }: Opening): void {
  atRest = new Promise((resolve) => {
    setTimeout(resolve, times.there * times.restAt);
  });
  grown.setValue(0);
  if (lifted !== words) lifted?.setValue(0);
  words?.setValue(1);
  lifted = words;
  Animated.timing(grown, {
    toValue: 1,
    duration: times.there,
    easing: calm,
    useNativeDriver: true,
  }).start();
}

/** Comes when the card on its way now has all but come to rest, and a halt does not show. */
export const cardAtRest = (): Promise<void> => atRest;

/** Whether the last page is still on its way back into its sign. */
export const onWayBack = (): boolean => Date.now() < backUntil;

/**
 * Opens a page out of its sign. The card grows at once, and `open` builds the
 * page meanwhile. What may be a popup instead, such as the next step of the
 * plan, waits until there is a page (`pageStands`).
 *
 * @param noPage Home stands as before, because no page came.
 */
export function openFrom(opening: Opening, open: () => void, noPage: () => void): void {
  clearTimeout(order);
  const waits = opening.waits === true;
  if (homeStaysUnder || !waits) expected = { opening, until: Date.now() + time.patience };
  if (waits) {
    open();
    return;
  }
  grow(opening);
  setTimeout(open, homeStaysUnder ? time.first : time.iphone);
  setTimeout(() => {
    // The card never stays over Home without a page.
    if (expected?.opening !== opening) return;
    expected = undefined;
    rest();
    noPage();
  }, time.patience);
  if (!homeStaysUnder) setTimeout(rest, time.iphone + time.iphoneRest);
}

/** There is a page, and its card grows now when it has waited for that. */
export function pageStands(opening: Opening): void {
  if (opening.waits === true) grow(opening);
}

/** The card goes back into its sign. */
function shrink(delay: number): void {
  covered.setValue(0);
  backUntil = Date.now() + delay + times.back * times.backAt;
  Animated.timing(grown, {
    toValue: 0,
    delay,
    duration: times.back,
    easing: calm,
    useNativeDriver: true,
  }).start();
}

/** The page fades out and closes, and its card goes back into the sign. */
export function goBack(shown: Animated.Value, close: () => void): void {
  shrink(times.fade);
  Animated.timing(shown, { toValue: 0, duration: times.out, useNativeDriver: true }).start(close);
}

/** The page has closed. When it did not go back by itself, its card does now. */
export function pageGone(key: string | undefined): void {
  if (key !== undefined) pages.delete(key);
  if (!onWayBack()) shrink(times.out);
}

/** Home is in view. Whatever stopped its card on the way back, Home is whole again once the card should be there. */
export function homeInView(): void {
  clearTimeout(order);
  order = setTimeout(rest, times.out + times.back + 100);
}

/** Home as it stands, without a card. */
function rest(): void {
  covered.setValue(0);
  grown.setValue(0);
}
