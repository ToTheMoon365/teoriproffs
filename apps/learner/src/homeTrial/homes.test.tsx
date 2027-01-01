// The two new Homes that the PO tries (WP-257), through the app's real layout,
// router and local store with the test package. Their pictures need the phone's
// Skia, so a stand-in tells here that they are ready.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { BackHandler } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import * as releases from '../content/releases';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { accessibilityProblems } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { must } from '../test/must';

import { homeChoice } from './choice';
import { placeNames, places, type HomeView } from './facts';
import { MistHome } from './mist/MistHome';
import { PlanetHome } from './planet/PlanetHome';
import * as stage from './stage';

/** Tells that the scene stands on the screen, as the phone does when it has drawn it. */
function mockScene(name: string) {
  const { useEffect, createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<{ View: 'View' }>('react-native');
  return function Scene({ onReady }: { onReady: () => void }) {
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it is told once
    useEffect(onReady, []);
    return createElement(View, { testID: name });
  };
}
jest.mock('./mist/MistWorld', () => ({ MistWorld: mockScene('mist-world') }));
jest.mock('./planet/PlanetWorld', () => ({ PlanetWorld: mockScene('planet-world') }));

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** Where each part has its page. */
const pages = {
  book: '/book',
  signs: '/signs',
  practice: '/practice',
  exam: '/exam',
  sim: '/simulator',
  drive: '/driving',
} as const;

/** The two Homes, with how a part is chosen in each. */
const homes = [
  { home: 'mist', choice: (place: string) => `signpost-${place}`, back: 'signpost-back' },
  { home: 'planet', choice: (place: string) => `choose-${place}`, back: 'choose-back' },
] as const;

/** The listeners of the phone's Back, the last one first in line. */
let backs: (() => unknown)[] = [];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-30T08:00:00+01:00') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  // An iPhone 15, in whose size the scenes are drawn.
  jest.spyOn(stage, 'useStage').mockReturnValue(stage.placeStage(393, 852));
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  learnerAnswers.begin('');
  learnerAnswers.set({ name: 'Elin', test: '2027-02-05' });
  backs = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    const back = () => listener({ type: 'hardwareBackPress', timeStamp: Date.now() });
    backs.push(back);
    return {
      remove: () => {
        backs = backs.filter((other) => other !== back);
      },
    };
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

async function goBack() {
  await act(() => {
    router.back();
  });
  await wait(300);
  expect(screen).toHavePathname('/');
}

async function open(home: 'mist' | 'planet' | 'today', url = '/') {
  homeChoice.set({ home });
  await renderRouter('./app', { initialUrl: url });
  await wait(1200);
}

/** Whether the learner can choose a part now, and not only see Home. */
const chooses = (home: 'mist' | 'planet') =>
  screen.getByTestId(home === 'mist' ? 'signpost' : 'choose-place', {
    includeHiddenElements: true,
  }).props.importantForAccessibility === 'auto';

/**
 * Names, roles and touch targets hold for the new Homes as for the rest of the
 * app. Room for larger texts comes with the one that the PO chooses.
 */
function expectReachable() {
  const problems = accessibilityProblems(must(screen.root ?? undefined));
  expect(problems.filter((problem) => !problem.endsWith('outside the scroll view'))).toEqual([]);
}

describe('the choice of Home in the settings of a development build', () => {
  it("shows today's Home until another is chosen, and keeps the choice", async () => {
    await open('today');
    expect(screen.getByTestId('door-book')).toBeOnTheScreen();
    await screen.unmount();

    await open('today', '/settings');
    const choice = within(screen.getByTestId('settings-home-choice'));
    expect(choice.getByRole('radio', { name: 'Dagens' })).toBeChecked();
    // The day that Home shows belongs to the new ones.
    expect(choice.queryByRole('radio', { name: 'Provklar' })).toBeNull();
    await press('home-choice-planet');
    expect(choice.getByRole('radio', { name: 'Planeten' })).toBeChecked();
    expect(choice.getByRole('radio', { name: 'Dagens' })).not.toBeChecked();
    await press('home-stage-ready');
    expect(choice.getByRole('radio', { name: 'Provklar' })).toBeChecked();
    expectReachable();
    expect(homeChoice.get()).toEqual({ home: 'planet', stage: 'ready' });
    await screen.unmount();

    await renderRouter('./app', { initialUrl: '/' });
    await wait(1200);
    expect(screen.getByTestId('planet-home')).toBeOnTheScreen();
    await act(() => {
      homeChoice.set({ home: 'mist' });
    });
    await wait(200);
    expect(screen.getByTestId('mist-home')).toBeOnTheScreen();
    await act(() => {
      homeChoice.set({ home: 'today' });
    });
    expect(screen.getByTestId('door-book')).toBeOnTheScreen();
    expect(screen.queryByTestId('mist-home')).toBeNull();
  });

  it("is only in Swedish, and the other languages have today's Home", async () => {
    setDeviceLanguage('en');
    await open('mist');
    expect(screen.getByTestId('door-book')).toBeOnTheScreen();
    expect(screen.queryByTestId('mist-home')).toBeNull();
    await screen.unmount();
    await open('mist', '/settings');
    expect(screen.queryByTestId('settings-home-choice')).toBeNull();
  });
});

describe.each(homes)('the new Home $home', ({ home, choice, back }) => {
  it('greets the learner with one question, whose step Börja starts', async () => {
    await open(home);
    expect(screen.getByTestId('new-home-hello')).toHaveTextContent('God morgon, Elin');
    const question = within(screen.getByTestId('new-home-question'));
    // A moment of the test package has no question of its own, so its name stands there.
    expect(question.getByRole('header')).toHaveTextContent('Testmoment 1 i testområde 1');
    expectReachable();

    const start = screen.getByTestId('start');
    expect(start.props.accessibilityLabel).toBe('Börja');
    await fireEvent.press(start);
    // A second tap on the way opens nothing more.
    await fireEvent.press(start);
    expect(screen).toHavePathname('/');
    await wait(900);
    expect(screen).toHavePathname('/book/lesson');
    await goBack();
  });

  it('leads to every part from Välj själv, and stands as before on the way back', async () => {
    await open(home);
    for (const place of places) {
      expect(chooses(home)).toBe(false);
      await press('new-home-choose');
      await wait(900);
      expect(chooses(home)).toBe(true);
      expectReachable();
      expect(screen.getByTestId(choice(place)).props.accessibilityLabel).toBe(placeNames[place]);
      await press(choice(place));
      await wait(300);
      expect(screen).toHavePathname(pages[place]);
      await wait(900);
      await goBack();
    }
    expect(chooses(home)).toBe(false);
    expect(screen.getByTestId('start')).toBeEnabled();
  });

  it("closes the choice with Tillbaka, and with the phone's Back", async () => {
    await open(home);
    await press('new-home-choose');
    await wait(900);
    await press(back);
    await wait(900);
    expect(chooses(home)).toBe(false);

    await press('new-home-choose');
    await wait(900);
    let taken: unknown;
    await act(() => {
      taken = backs.at(-1)?.();
    });
    await wait(900);
    expect(taken).toBe(true);
    expect(chooses(home)).toBe(false);
    expect(screen).toHavePathname('/');
  });

  it('leads to what belongs to the learner from their picture', async () => {
    await open(home);
    for (const [row, pathname] of ['/plan', '/progress', '/settings'].entries()) {
      await press('new-home-me');
      await wait(400);
      expect(within(screen.getByTestId('new-home-me-sheet')).getByText('Elin')).toBeOnTheScreen();
      expectReachable();
      await press(`new-home-me-${String(row)}`);
      await wait(500);
      expect(screen).toHavePathname(pathname);
      expect(screen.queryByTestId('new-home-me-sheet')).toBeNull();
      await wait(900);
      await goBack();
    }
  });
});

describe('the road of the mist', () => {
  const at = (pageX: number, pageY: number) => ({ nativeEvent: { pageX, pageY } });

  it('leads to Din plan with a tap, and not when a finger strokes the mist away', async () => {
    await open('mist');
    const road = screen.getByTestId('mist-road');
    await fireEvent(road, 'pressIn', at(200, 500));
    await fireEvent(road, 'press', at(260, 520));
    await wait(300);
    expect(screen).toHavePathname('/');

    await fireEvent(road, 'pressIn', at(200, 500));
    await fireEvent(road, 'press', at(204, 503));
    await wait(300);
    expect(screen).toHavePathname('/plan');
  });
});

describe('the planet', () => {
  /** A finger that goes `across` dp over the planet and lets go. */
  async function swipe(across: number) {
    const finger = createGestureController('planet-turn');
    await act(() => {
      finger.begin();
      finger.activate();
      finger.update({ translationX: across, velocityX: 0 });
      finger.end({ translationX: across, velocityX: 0 });
    });
  }
  const button = () => String(screen.getByTestId('start').props.accessibilityLabel);

  it('turns to the next place with a swipe, and round to the first', async () => {
    await open('planet');
    for (const place of places) {
      await swipe(-150);
      expect(button()).toBe(`Öppna ${placeNames[place]}`);
      expect(screen.getByTestId('planet-turn').props.accessibilityValue).toEqual({
        text: placeNames[place],
      });
    }
    await swipe(-150);
    expect(button()).toBe('Börja');
    // The other way it goes to the last place.
    await swipe(150);
    expect(button()).toBe('Öppna Övningskörning');
    // A short way turns nothing.
    await swipe(-20);
    expect(button()).toBe('Öppna Övningskörning');
    await press('start');
    await wait(700);
    expect(screen).toHavePathname('/driving');
  });

  it('turns for a screen reader, which hears the place', async () => {
    await open('planet');
    const turn = async (actionName: string) => {
      await fireEvent(screen.getByTestId('planet-turn'), 'accessibilityAction', {
        nativeEvent: { actionName },
      });
    };
    await turn('increment');
    expect(button()).toBe('Öppna Teorikunskap');
    await turn('decrement');
    expect(button()).toBe('Börja');
  });
});

/** A Home as it stands without the rest of the app. */
const view: HomeView = {
  hello: 'Hej, Elin',
  learner: { name: 'Elin', picture: '', test: '' },
  question: 'Vem kör först?',
  line: 'Högerregeln, 7 min',
  start: 'Börja',
  leaves: true,
  goal: undefined,
  level: 0.4,
  lines: {
    book: '12 av 60 moment förstådda',
    signs: 'Du kan 40 av 300 skyltar',
    practice: 'Frågor från hela teorin',
    exam: '70 frågor på 50 minuter',
    sim: '3 av 25 situationer klarade',
    drive: 'Inför nästa körlektion',
  },
  plan: 'Idag 0 av 10 min',
  progress: 'Så långt har du kommit',
};

describe.each([
  ['mist', MistHome, 'signpost-exam'],
  ['planet', PlanetHome, 'choose-exam'],
] as const)('a locked part in the new Home %s', (_name, Home, board) => {
  it('says so, and leaves Home as it is for the next choice', async () => {
    const onOpen = jest.fn();
    const locks = {
      plan: 'open',
      book: 'open',
      signs: 'locked',
      practice: 'locked',
      exam: 'locked',
      sim: 'locked',
      drive: 'open',
    } as const;
    const nothing = () => undefined;
    const index = () => (
      <GestureHandlerRootView>
        <LanguageProvider>
          <Home
            view={view}
            locks={locks}
            inView
            onStart={nothing}
            onOpen={onOpen}
            onProgress={nothing}
            onSettings={nothing}
          />
        </LanguageProvider>
      </GestureHandlerRootView>
    );
    await renderRouter({ index }, { initialUrl: '/' });
    await press('new-home-choose');
    await wait(900);
    expect(screen.getByTestId(board).props.accessibilityLabel).toBe('Prov, ingår i Hela vägen');
    await press(board);
    await press(board);
    expect(onOpen.mock.calls).toEqual([['exam'], ['exam']]);
    expect(screen.getByTestId(board)).toBeOnTheScreen();
  });
});
