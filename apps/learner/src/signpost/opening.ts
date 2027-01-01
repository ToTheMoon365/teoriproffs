// Which page grows out of which sign, and when (WP-258). Home says what the
// next page grows out of, and the navigator asks for each new page. A page
// that the learner opens in another way has nothing to grow out of.
//
// While Home rests, it makes the pages behind its signs ahead (`makeAhead`), so
// that each is there as soon as a finger opens it. A card never grows without
// its page: when that is not ready, the sign stays pressed until it is. So
// every way is the same, and nothing is built on the way, which would halt it.
//
// On Android, Home stays drawn under the page. An iPhone has the swipe back
// only for an ordinary page, so there the page opens when the card fills the
// screen, and closes as every other page.
import { Animated, Easing, Platform } from 'react-native';

import { calm } from '../part/motion';

import { canFly } from './FlightLayer';
import { grown, times, type Opening } from './growth';

/** Whether Home stays drawn under the page that grows out of it. */
export const homeStaysUnder = Platform.OS !== 'ios';

/** In ms: a page that never comes is not waited for, nor one that is made ahead while a finger opens another, and an iPhone opens its page while the card grows. */
const time = { patience: 3000, making: 1500, iphone: 420, iphoneRest: 700 } as const;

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
/** The things whose page is being made ahead, with until when one waits for it, and what goes on once they are there. */
const making = new Map<string, number>();
let whenMade: (() => void) | undefined;
/** What waits for its page, and grows as soon as that is on the screen. */
let waiting: Opening | undefined;
/** Until when Home takes no touch, since its card is on the way back. */
let backUntil = 0;
/** The sign that left its post last, whose words and thing go with the card. */
let lifted: Opening | undefined;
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
  making.set(opening.thing, Date.now() + time.making);
  make();
}

/**
 * Calls `then` once no page is on its way to be made ahead, or at once. The
 * navigator makes such a page beside everything else. A page that a finger opens
 * meanwhile would get another key as the two come together, which React takes for
 * another page: the one that had just begun to grow would go away again.
 */
function afterMaking(then: () => void): void {
  const now = Date.now();
  const long = Math.max(0, ...[...making.values()].map((until) => until - now));
  if (long === 0) {
    then();
    return;
  }
  const goesOn = () => {
    if (whenMade !== goesOn) return;
    whenMade = undefined;
    clearTimeout(timer);
    then();
  };
  const timer = setTimeout(goesOn, long);
  whenMade = goesOn;
}

/** A page that was made ahead stands ready behind its thing, until it is opened or gone. */
export function standsReady(opening: Opening): () => void {
  ready.set(opening.thing, opening);
  making.delete(opening.thing);
  if (making.size === 0) whenMade?.();
  return () => {
    if (ready.get(opening.thing) === opening) ready.delete(opening.thing);
  };
}

/** Whether the page of a thing stands ready for this screen, which may have turned. */
export function isReady({ thing, screen: { width, height } }: Opening): boolean {
  const screen = ready.get(thing)?.screen;
  return screen?.width === width && screen.height === height;
}

/** A sign swings back once the finger has let go of it, or its page has come. */
export function letGo(held: Animated.Value): void {
  Animated.timing(held, {
    toValue: 0,
    duration: 420,
    easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
    useNativeDriver: true,
  }).start();
}

function grow(opening: Opening): void {
  const { words, tile, held } = opening;
  const flies = canFly(opening);
  if (held !== undefined) letGo(held);
  grown.setValue(0);
  if (lifted?.thing !== opening.thing) {
    // The words and the thing of another sign stay with it.
    lifted?.words?.setValue(0);
    lifted?.tile?.flies.setValue(0);
  }
  words?.setValue(1);
  tile?.flies.setValue(flies ? 1 : 0);
  lifted = opening;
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

/** Whether the last page is still on its way back into its sign. */
export const onWayBack = (): boolean => Date.now() < backUntil;

/** Whether a finger has opened something whose page is not there yet. */
export const isWaiting = (): boolean => waiting !== undefined;

/**
 * Opens a page out of its sign: `open` asks the navigator for it, and the card
 * grows as soon as the page is on the screen (`pageStands`).
 *
 * @param noPage Home stands as before, because no page came.
 */
export function openFrom(opening: Opening, open: () => void, noPage: () => void): void {
  clearTimeout(order);
  const expects = () => {
    expected = { opening, until: Date.now() + time.patience };
  };
  if (!homeStaysUnder) {
    if (opening.waits === true) {
      open();
      return;
    }
    expects();
    grow(opening);
    setTimeout(open, time.iphone);
    setTimeout(rest, time.iphone + time.iphoneRest);
    return;
  }
  waiting = opening;
  afterMaking(() => {
    expects();
    open();
    setTimeout(() => {
      // The card never stays over Home without a page.
      if (expected?.opening !== opening) return;
      expected = waiting = undefined;
      if (opening.held !== undefined) letGo(opening.held);
      rest();
      noPage();
    }, time.patience);
  });
}

/** Whether Home opens the page behind this thing now. Another page may open the same one. */
export const opensNow = ({ thing }: Opening): boolean =>
  holds(expected) && expected.opening.thing === thing;

/** The page of a thing is on the screen, and its card grows now. */
export function pageStands({ thing }: Opening): void {
  if (expected?.opening.thing === thing) expected = undefined;
  if (waiting?.thing !== thing) return;
  const opening = waiting;
  waiting = undefined;
  grow(opening);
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
  }).start(() => {
    close();
  });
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
