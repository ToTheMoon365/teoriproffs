// Which page grows out of which sign, and when (WP-258). Home says what the
// next page grows out of, and the navigator asks for each new page. A page
// that the learner opens in another way has nothing to grow out of.
//
// While Home rests, it makes a page behind its sign ahead (`makeAhead`). Such
// a page is there as soon as a finger opens it, and lies in its card all the
// way. A page that is not ready is made while its card grows, and shows when
// it is there.
//
// On Android, Home stays drawn under the page. An iPhone has the swipe back
// only for an ordinary page, so there the page opens when the card fills the
// screen, and closes as every other page.
import { Animated, Platform } from 'react-native';

import { calm } from '../part/motion';

import { grown, times, type Opening } from './growth';

/** Whether Home stays drawn under the page that grows out of it. */
export const homeStaysUnder = Platform.OS !== 'ios';

/**
 * In ms: Home answers the finger before a page is made that was not there; the
 * most that a card waits for a page that was made ahead; a page that never
 * comes is not waited for; and when an iPhone opens its page.
 */
const time = { first: 32, ready: 160, patience: 1500, iphone: 420, iphoneRest: 700 } as const;

/** A page as the navigator knows it. */
export interface Route {
  key?: string | undefined;
  name: string;
}

/** What the next page grows out of, until a page has taken it. */
interface Expected {
  opening: Opening;
  until: number;
}
/** The page that a finger opens now, and those that are made ahead, by the name of their route. */
let expected: Expected | undefined;
const ahead = new Map<string, Expected>();
/** What each page has grown out of, and whether it was made ahead. */
const pages = new Map<string, { opening: Opening; ahead: boolean } | undefined>();
/** The things on Home whose page stands ready, with what that page grows out of. */
const ready = new Map<string, Opening>();
/** The card that waits for its page, and starts at once when that is there. */
let waiting: { opening: Opening; start: ReturnType<typeof setTimeout> } | undefined;
/** When the card on its way has all but come to rest, and a halt does not show. */
let atRest = 0;
/** Until when Home takes no touch, since its card is on the way back. */
let backUntil = 0;
/** The words that go with the card. */
let lifted: Animated.Value | undefined;
/** Puts Home in order once its card should be back in its sign. */
let order: ReturnType<typeof setTimeout> | undefined;
/** Who hears that the thing of the sign has landed on the page, and that the card has come to rest. */
interface Landing {
  lands: () => void;
  rests: () => void;
}
const landing = new Set<Landing>();
let touchDown: ReturnType<typeof setTimeout> | undefined;

/** How much of Home is hidden behind a page that covers all of it, so that the phone does not draw it. */
export const covered = new Animated.Value(0, { useNativeDriver: true });

const holds = (one: Expected | undefined): one is Expected =>
  one !== undefined && Date.now() < one.until;

/** What a new page grows out of, or undefined. A page keeps what it got the first time. */
export function openingOf({ key, name }: Route): Opening | undefined {
  if (key === undefined) return undefined;
  if (!pages.has(key)) {
    const early = ahead.get(name);
    if (holds(early)) {
      ahead.delete(name);
      pages.set(key, { opening: early.opening, ahead: true });
    } else if (name !== 'index' && holds(expected)) {
      pages.set(key, { opening: expected.opening, ahead: false });
      expected = undefined;
    } else pages.set(key, undefined);
  }
  return pages.get(key)?.opening;
}

/** Whether a page was made before a finger opened it. */
export const madeAhead = (key: string): boolean => pages.get(key)?.ahead === true;

/** Makes the page behind a thing on Home, which nobody sees yet: `make` asks the navigator for the page of this route. */
export function makeAhead(opening: Opening, route: string, make: () => void): void {
  ahead.set(route, { opening, until: Date.now() + time.patience });
  make();
}

/** A page that was made ahead stands ready behind its thing, until it is opened or gone. */
export function standsReady(opening: Opening): () => void {
  ready.set(opening.thing, opening);
  return () => {
    if (ready.get(opening.thing) === opening) ready.delete(opening.thing);
  };
}

/** Whether the page of a thing stands ready for this screen, which may have turned. */
export function isReady({ thing, screen: { width, height } }: Opening): boolean {
  const screen = ready.get(thing)?.screen;
  return screen?.width === width && screen.height === height;
}

function grow({ words, tile }: Opening, flies: boolean): void {
  atRest = Date.now() + times.there * times.restAt;
  grown.setValue(0);
  if (lifted !== words) lifted?.setValue(0);
  words?.setValue(1);
  tile?.flies.setValue(flies ? 1 : 0);
  lifted = words;
  clearTimeout(touchDown);
  touchDown = setTimeout(() => {
    for (const { lands } of landing) lands();
  }, times.there * times.landsAt);
  Animated.timing(grown, {
    toValue: 1,
    duration: times.there,
    easing: calm,
    useNativeDriver: true,
  }).start(({ finished }) => {
    if (!finished) return;
    for (const { rests } of landing) rests();
  });
}

/** Tells each time that a thing has landed and that its card has come to rest as the whole screen. */
export function onLanding(hears: Landing): () => void {
  landing.add(hears);
  return () => {
    landing.delete(hears);
  };
}

/** How long it is until the card on its way has all but come to rest, in ms. */
export const untilRest = (): number => atRest - Date.now();

/** Whether the last page is still on its way back into its sign. */
export const onWayBack = (): boolean => Date.now() < backUntil;

/**
 * Opens a page out of its sign. The card grows as soon as a page that was made
 * ahead is on the screen, or else at once, and `open` makes the page meanwhile.
 * What may be a popup instead, such as the next step of the plan, waits until
 * there is a page (`pageStands`).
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
  setTimeout(() => {
    // The card never stays over Home without a page.
    if (expected?.opening !== opening) return;
    expected = undefined;
    rest();
    noPage();
  }, time.patience);
  if (homeStaysUnder && isReady(opening)) {
    waiting = { opening, start: setTimeout(begin, time.ready) };
    open();
    return;
  }
  grow(opening, false);
  setTimeout(open, homeStaysUnder ? time.first : time.iphone);
  if (!homeStaysUnder) setTimeout(rest, time.iphone + time.iphoneRest);
}

/** The card that waits for its page grows, and the thing on it flies along. */
function begin(): void {
  if (waiting === undefined) return;
  clearTimeout(waiting.start);
  const { opening } = waiting;
  waiting = undefined;
  grow(opening, true);
}

/** Whether Home opens the page behind this thing now. Another page may open the same one. */
export const opensNow = ({ thing }: Opening): boolean =>
  holds(expected) && expected.opening.thing === thing;

/** There is a page, and its card grows now when it has waited for that. */
export function pageStands(opening: Opening): void {
  if (expected?.opening.thing === opening.thing) expected = undefined;
  if (waiting !== undefined) begin();
  else if (opening.waits === true) grow(opening, false);
}

/** The page goes back into its sign in its card, with the thing of the sign when it `flies`, and closes when it is there. */
export function goBack({ tile }: Opening, flies: boolean, close: () => void): void {
  covered.setValue(0);
  clearTimeout(touchDown);
  tile?.flies.setValue(flies ? 1 : 0);
  backUntil = Date.now() + times.back * times.backAt;
  Animated.timing(grown, {
    toValue: 0,
    duration: times.back,
    easing: calm,
    useNativeDriver: true,
  }).start(close);
}

/** The page has closed. When it did not go back by itself, its card is gone too. */
export function pageGone(key: string, opened: boolean): void {
  pages.delete(key);
  if (opened && !onWayBack()) rest();
}

/** Home is in view. Whatever stopped its card on the way back, Home is whole again once the card should be there. */
export function homeInView(): void {
  clearTimeout(order);
  order = setTimeout(rest, times.back + 200);
}

/** Home as it stands, without a card. */
function rest(): void {
  covered.setValue(0);
  grown.setValue(0);
}
