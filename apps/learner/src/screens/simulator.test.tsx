// The traffic situations of the simulator (S36) through the app's router and
// store, with the nine situations of the test package. The 3D world is a
// stand-in (src/test/setup.ts), so these tests check what the page says and
// what it tells the world.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { RightOfWay } from '@teoriproffs/simulator';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { AccessibilityInfo, AppState, BackHandler, type AppStateStatus } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { labelsOver } from '../simulator/world/over';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { takeHaptics } from '../test/haptics';
import { expectRoundPresses } from '../test/press';
import {
  endDrive,
  hasWorld,
  loseScene,
  setDrawing,
  takeMadeWorlds,
  tapInScene,
  told,
} from '../test/world';

import { PartUnderDevelopmentScreen } from './PartUnderDevelopmentScreen';
import { SimulatorScreen } from './SimulatorScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  simulator: SimulatorScreen,
  soon: PartUnderDevelopmentScreen,
};

const testRelease = releases
  .bundledReleases()
  .map(parseRelease)
  .find((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** Lets what comes by itself come, in short steps, because React runs its effects when an act() ends. */
async function wait(milliseconds: number) {
  for (let left = milliseconds; left > 0; left -= 100) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

/** Gives the sheets the heights that the phone would, without which they do not come up. */
async function layOut() {
  for (const sheet of ['situation-sheet', 'air-sheet']) {
    await fireEvent(screen.getByTestId(sheet, { includeHiddenElements: true }), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 210 } },
    });
  }
  await wait(100);
}

/** Opens the situation with a number of the test package, or the one that comes next. */
async function open(number?: number) {
  const named = number === undefined ? '' : `?situation=test-situation-${String(number)}`;
  await renderRouter(routes, { initialUrl: `/simulator${named}` });
  await layOut();
}

/** The scene of a situation, as the world gets it. */
function sceneOf(number: number) {
  const situation = testRelease?.situations[number - 1];
  if (situation === undefined) throw new Error(`No situation has the number ${String(number)}.`);
  const { place, light, weather, roadUsers } = situation;
  return { place, light, weather, roadUsers };
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

function title(name: string) {
  expect(screen.getByRole('header', { name })).toBeOnTheScreen();
}

/** Gives an order in the scene, lets everyone drive and waits for what the page says. */
async function drive(...order: string[]) {
  await tapInScene(...order);
  await press('Kör');
  await endDrive();
}

/** The phone's own Back, which tells whether something in the app has taken it. */
function takePhonesBack() {
  type Listener = Parameters<typeof BackHandler.addEventListener>[1];
  const listeners: Listener[] = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    listeners.push(listener);
    return { remove: () => void listeners.splice(listeners.indexOf(listener), 1) };
  });
  // The last one that listens is asked first.
  return () => {
    const event = { type: 'hardwareBackPress', timeStamp: Date.now() } as const;
    [...listeners].reverse().some((listener) => listener(event) === true);
  };
}

/** Lets the learner go to another app and come back. */
function takeAppState() {
  const listeners = new Set<(state: AppStateStatus) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener);
    return { remove: () => void listeners.delete(listener) };
  });
  return (state: AppStateStatus) =>
    act(() => {
      AppState.currentState = state;
      for (const listener of listeners) listener(state);
    });
}

/** What stands over the scene, as the world works it out from what the app has told it. */
function overScene() {
  const props = told();
  const task = new RightOfWay(props.scene);
  return labelsOver(props, task, task.mistakeIn(props.order));
}

/** The reasons under a right order, as a screen reader says them. */
const reasons = () =>
  screen.getAllByLabelText(/^\d\. /u).map((row) => String(row.props.accessibilityLabel));

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  setDrawing('draws');
  AppState.currentState = 'active';
  // The stand-in of React Native keeps what an earlier test gave it.
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  takeHaptics();
  jest.mocked(Speech.speak).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('who drives first (SWR-APP-350, SWR-APP-358 to SWR-APP-369)', () => {
  it('TC-APP-289 gives each road user its number by a tap, and takes it back by another', async () => {
    await open(1);
    title('Vem kör först?');
    expect(screen.getByRole('button', { name: 'Kör' })).toBeDisabled();
    takeHaptics();

    await tapInScene('taxi', 'you', 'truck');
    expect(told().order).toEqual(['taxi', 'you', 'truck']);
    expect(screen.getByRole('button', { name: 'Kör' })).toBeEnabled();

    // The learner takes the second number back, and the third becomes the second.
    await tapInScene('you');
    expect(told().order).toEqual(['taxi', 'truck']);
    expect(screen.getByRole('button', { name: 'Kör' })).toBeDisabled();
    await tapInScene('you');
    expect(told().order).toEqual(['taxi', 'truck', 'you']);
    expect(takeHaptics()).toEqual(['rigid', 'rigid', 'rigid', 'rigid', 'rigid']);

    await press('Kör');
    expect(told()).toMatchObject({ phase: 'drive', run: 1 });
    // A tap that comes late changes nothing.
    await tapInScene('taxi');
    expect(told().order).toEqual(['taxi', 'truck', 'you']);
    await expectRoundPresses();
  });

  it('TC-APP-290 shows where two almost met, says why, and then plays the right order', async () => {
    await open(1);
    await tapInScene('you', 'taxi', 'truck');
    await press('Kör');
    takeHaptics();
    await endDrive();

    expect(told()).toMatchObject({ phase: 'mistake', view: 'above' });
    title('Inte riktigt');
    expect(screen.getByTestId('why')).toHaveTextContent(
      'Taxin kommer från höger. Du väjer för den.',
    );
    expect(screen.getByRole('link', { name: 'Trafikförordningen 3 kap. 18 §' })).toBeOnTheScreen();
    expect(takeHaptics()).toEqual(['warning']);
    // The scene marks the one who drives first, and the line of the one who waits.
    expect(overScene()).toMatchObject([
      { of: 'taxi', text: 'Från höger' },
      { of: [expect.any(Number), expect.any(Number)], text: 'Här väntar du' },
    ]);

    await press('Se rätt ordning');
    expect(told()).toMatchObject({
      phase: 'drive',
      order: ['taxi', 'you', 'truck'],
      run: 2,
    });
    await endDrive();
    title('Rätt ordning');
    expect(reasons()).toEqual([
      '1. Taxin har ingen till höger.',
      '2. Du har taxin till höger.',
      '3. Lastbilen har dig till höger.',
    ]);
    expect(told().phase).toBe('solved');
  });

  it('TC-APP-291 says why a right order is right, and plays it again', async () => {
    await open(1);
    await drive('taxi', 'you', 'truck');
    title('Rätt');
    expect(takeHaptics()).toContain('success');
    expect(reasons()).toHaveLength(3);
    expect(screen.queryByTestId('at-once')).toBeNull();

    // The provision opens its wording, and leads back.
    await fireEvent.press(screen.getByRole('link', { name: 'Trafikförordningen 3 kap. 18 §' }));
    title('3 kap. 18 §');
    expect(screen.getByTestId('provision-wording')).toHaveTextContent(
      /^När två fordons kurser skär varandra/u,
    );
    await press('Tillbaka till situationen');
    expect(screen.queryByTestId('provision-wording')).toBeNull();

    await press('Se igen');
    expect(told()).toMatchObject({ phase: 'drive', order: ['taxi', 'you', 'truck'], run: 2 });
    await endDrive();
    title('Rätt');
  });

  it.each([[['bus', 'truck', 'you']], [['truck', 'bus', 'you']]])(
    'TC-APP-291 takes both orders of two that may drive at the same time: %s',
    async (order) => {
      await open(3);
      await drive(...order);
      title('Rätt');
      expect(screen.getByTestId('at-once')).toHaveTextContent(
        'Bussen och lastbilen kan köra samtidigt.',
      );
      expect(reasons().at(-1)).toBe('3. Du har väjningsplikt.');
    },
  );

  it('TC-APP-302 goes on to the next situation, and begins next time after the last answered', async () => {
    await open(8);
    await drive('bus', 'taxi', 'you');
    await press('Nästa');
    await wait(500);
    title('Vem kör först?');
    expect(told()).toMatchObject({ phase: 'ask', order: [], scene: sceneOf(9), light: 'day' });

    // Situation 9 has no answer yet, so it comes again.
    await screen.unmount();
    await open();
    expect(told().scene).toEqual(sceneOf(9));
  });

  it('counts the time in a situation as study time (SWR-APP-173)', async () => {
    await open(1);
    await wait(2000);
    await press('Stäng simulatorn');
    const [counted, ...others] = openStore().getAllSync<{ activity: string; ms: number }>(
      'SELECT activity, ms FROM study_time',
      [],
    );
    expect(counted?.activity).toBe('situation');
    expect(counted?.ms).toBeGreaterThanOrEqual(2000);
    expect(others).toEqual([]);
  });
});

describe('the scene (SWR-APP-352 to SWR-APP-354, SWR-APP-376, SWR-APP-377, SWR-APP-379)', () => {
  it('TC-APP-292 starts from above, and then from the view that the learner chose last', async () => {
    await open(1);
    expect(told().view).toBe('above');
    expect(screen.getByRole('radio', { name: 'Uppifrån' })).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Förarplatsen' }));
    expect(told().view).toBe('seat');
    expect(screen.getByRole('radio', { name: 'Förarplatsen' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Uppifrån' })).not.toBeChecked();
    // The hint of the head comes once, and goes when the learner has turned it.
    await wait(1800);
    expect(screen.getByText('Dra i sidled för att se dig om')).toBeOnTheScreen();
    await act(() => told().onTurned());
    await wait(500);
    expect(screen.queryByText('Dra i sidled för att se dig om')).toBeNull();

    await screen.unmount();
    await open(1);
    expect(told().view).toBe('seat');
    // Two that almost meet show from above, and the next question from the seat again.
    await drive('you', 'taxi', 'truck');
    expect(told().view).toBe('above');
    await press('Se rätt ordning');
    expect(told().view).toBe('seat');
  });

  it('TC-APP-295 lets the learner change the light and the weather while everyone waits', async () => {
    await open(1);
    await press('Ljus och väder');
    title('Ljus och väder');
    expect(told().holds).toBe(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'Natt' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Snö' }));
    expect(told()).toMatchObject({ light: 'night', weather: 'snow' });
    // A tap on somebody behind the sheet gives no number.
    await tapInScene('taxi');
    expect(told().order).toEqual([]);

    await press('Klar');
    expect(told()).toMatchObject({ holds: false, light: 'night', weather: 'snow' });
    title('Vem kör först?');

    // The phone's own Back closes the sheet, and does not leave the situation.
    const back = takePhonesBack();
    await press('Ljus och väder');
    expect(told().holds).toBe(true);
    await act(back);
    expect(told().holds).toBe(false);
    title('Vem kör först?');
  });

  it('TC-APP-295 reads the question aloud with what to go by, until the page says something else', async () => {
    await open(1);
    await press('Läs upp');
    await wait(100);
    expect(jest.mocked(Speech.speak).mock.calls.map(([text]) => text)).toEqual([
      'Vem kör först?',
      'Inga skyltar, och alla ska rakt fram.',
      'Tryck i den ordning de får köra.',
    ]);
    jest.mocked(Speech.stop).mockClear();
    await tapInScene('taxi', 'you', 'truck');
    await press('Kör');
    expect(Speech.stop).toHaveBeenCalled();
  });

  it('TC-APP-299 shows the sign of each road beside the place of the number', async () => {
    await open(3);
    expect(overScene()).toEqual([
      expect.objectContaining({ of: 'you', look: 'plate', sign: 'B1', text: 'Du' }),
      expect.objectContaining({ of: 'bus', look: 'plate', sign: 'B4', number: undefined }),
      expect.objectContaining({ of: 'truck', look: 'plate', sign: 'B4', number: undefined }),
    ]);
    await tapInScene('bus', 'truck');
    expect(overScene().map(({ sign, number }) => [sign, number])).toEqual([
      ['B1', undefined],
      ['B4', 1],
      ['B4', 2],
    ]);
    // While they drive, only the numbers go with them.
    await tapInScene('you');
    await press('Kör');
    expect(overScene().map(({ look, sign, number }) => [look, sign, number])).toEqual([
      ['number', undefined, 3],
      ['number', undefined, 1],
      ['number', undefined, 2],
    ]);
    await endDrive();
    expect(overScene().map(({ sign, number }) => [sign, number])).toEqual([
      ['B1', 3],
      ['B4', 1],
      ['B4', 2],
    ]);
  });

  it('TC-APP-299 shows only the place of the number where the roads have no signs', async () => {
    await open(1);
    expect(overScene()).toEqual([
      expect.objectContaining({ of: 'you', look: 'say', text: 'Du' }),
      expect.objectContaining({ of: 'taxi', look: 'free' }),
      expect.objectContaining({ of: 'truck', look: 'free' }),
    ]);
    expect(overScene().every(({ sign }) => sign === undefined)).toBe(true);
  });
});

describe('without the scene (SWR-APP-370 to SWR-APP-372, SWR-APP-381 to SWR-APP-384)', () => {
  const rows = () =>
    screen.queryAllByTestId(/^road-user-/u).map((row) => String(row.props.accessibilityLabel));

  /** The buttons that change the scene, and those that do not need it. */
  function expectButtonsOfScene(there: boolean) {
    for (const button of ['view-above', 'view-behind', 'view-seat', 'air']) {
      expect(screen.queryByTestId(button) !== null).toBe(there);
    }
    expect(screen.getByRole('button', { name: 'Läs upp' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Stäng simulatorn' })).toBeOnTheScreen();
  }

  it('TC-APP-293 lists the road users for a screen reader, which reads the reason', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await open(3);
    // What the page opens with a screen reader reads by itself.
    expect(announce).not.toHaveBeenCalled();
    expect(rows()).toEqual([
      'Du. Kör rakt fram. Väjningsplikt',
      'Bussen. Från höger, kör rakt fram. Huvudled',
      'Lastbilen. Från vänster, kör rakt fram. Huvudled',
    ]);
    expect(
      screen.getAllByTestId(/^sign-/u, { includeHiddenElements: true }).map(({ props }) => {
        return String(props.testID);
      }),
    ).toEqual(['sign-B1', 'sign-B4', 'sign-B4']);
    // The picture is one image, whose text says what it shows.
    expect(screen.getByRole('image', { name: 'Din väg korsar en större väg.' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('road-user-you'));
    await fireEvent.press(screen.getByTestId('road-user-bus'));
    expect(rows().slice(0, 2)).toEqual([
      'Du. Kör rakt fram. Väjningsplikt. Nummer 1',
      'Bussen. Från höger, kör rakt fram. Huvudled. Nummer 2',
    ]);
    expect(announce.mock.calls).toEqual([['Nummer 1'], ['Nummer 2']]);
    // Another press takes the number back.
    await fireEvent.press(screen.getByTestId('road-user-you'));
    expect(rows().slice(0, 2)).toEqual([
      'Du. Kör rakt fram. Väjningsplikt',
      'Bussen. Från höger, kör rakt fram. Huvudled. Nummer 1',
    ]);
    await fireEvent.press(screen.getByTestId('road-user-you'));
    await fireEvent.press(screen.getByTestId('road-user-truck'));
    await press('Kör');
    await endDrive();
    expect(announce).toHaveBeenLastCalledWith(
      'Inte riktigt. Du har väjningsplikt. Lastbilen är på huvudled och kör först.',
    );
    await press('Se rätt ordning');
    await endDrive();
    expect(announce).toHaveBeenLastCalledWith(
      'Rätt ordning. Bussen och lastbilen kan köra samtidigt. Bussen är på huvudled. ' +
        'Lastbilen är på huvudled. Du har väjningsplikt.',
    );
    await press('Nästa');
    await wait(500);
    expect(announce).toHaveBeenLastCalledWith(
      'Vem kör först? Inga skyltar, och du ska till vänster. Tryck i den ordning de får köra.',
    );
  });

  it('TC-APP-293 shows the list and still pictures when the phone asks for less motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await open(1);
    expect(told().still).toBe(true);
    expect(rows()).toHaveLength(3);
    for (const id of ['taxi', 'you', 'truck']) {
      await fireEvent.press(screen.getByTestId(`road-user-${id}`));
    }
    await press('Kör');
    await endDrive();
    title('Rätt');
    // The pictures are still, so there is nothing to see again, but every view shows them.
    expect(screen.queryByRole('button', { name: 'Se igen' })).toBeNull();
    expectButtonsOfScene(true);
  });

  it('TC-APP-294 asks in the list on a phone that cannot draw the scene', async () => {
    setDrawing('cannot');
    await open(1);
    expect(rows()).toHaveLength(3);
    expect(hasWorld()).toBe(false);
    expectButtonsOfScene(false);
    for (const id of ['you', 'taxi', 'truck']) {
      await fireEvent.press(screen.getByTestId(`road-user-${id}`));
    }
    // Nothing drives, so the answer comes at once.
    await press('Kör');
    title('Inte riktigt');
    await press('Se rätt ordning');
    title('Rätt ordning');
    expect(screen.queryByRole('button', { name: 'Se igen' })).toBeNull();
    await press('Nästa');
    await wait(500);
    title('Vem kör först?');
    expect(rows()[1]).toBe('Cyklisten. Från höger, kör rakt fram');
    expect(hasWorld()).toBe(false);
  });

  it('TC-APP-294 asks in the list when the scene never comes, and does not count the time in another app', async () => {
    const turnTo = takeAppState();
    setDrawing('silent');
    await open(1);
    await wait(19_000);
    expect(rows()).toEqual([]);

    await turnTo('background');
    await wait(60_000);
    await turnTo('active');
    await wait(19_000);
    expect(rows()).toEqual([]);
    await wait(1_100);
    expect(rows()).toHaveLength(3);
    expect(hasWorld()).toBe(false);
  });

  it('TC-APP-301 builds a scene again that the phone has lost, with what the learner has done', async () => {
    await open(3);
    takeMadeWorlds();
    await tapInScene('bus', 'truck');
    await loseScene();
    expect(takeMadeWorlds()).toBe(1);
    expect(told()).toMatchObject({ phase: 'ask', order: ['bus', 'truck'], scene: sceneOf(3) });
    expect(rows()).toEqual([]);

    // The next time is later, and in the middle of the drive.
    await wait(31_000);
    await tapInScene('you');
    await press('Kör');
    await loseScene();
    expect(takeMadeWorlds()).toBe(1);
    expect(told()).toMatchObject({ phase: 'drive', order: ['bus', 'truck', 'you'], run: 1 });
    await endDrive();
    title('Rätt');
  });

  it('TC-APP-301 waits with the scene until the learner is back from another app', async () => {
    const turnTo = takeAppState();
    await open(3);
    await tapInScene('bus');
    takeMadeWorlds();
    await turnTo('background');
    await loseScene();
    await wait(60_000);
    expect(hasWorld()).toBe(false);
    expect(takeMadeWorlds()).toBe(0);

    await turnTo('active');
    expect(takeMadeWorlds()).toBe(1);
    expect(told()).toMatchObject({ phase: 'ask', order: ['bus'] });
    expect(rows()).toEqual([]);
  });

  it('TC-APP-301 goes on in the list when the phone soon loses the scene again', async () => {
    await open(3);
    await tapInScene('bus');
    await loseScene();
    await press('Ljus och väder');
    await loseScene();
    expect(hasWorld()).toBe(false);
    title('Vem kör först?');
    expect(screen.queryByRole('header', { name: 'Ljus och väder' })).toBeNull();
    expectButtonsOfScene(false);
    expect(rows()).toEqual([
      'Du. Kör rakt fram. Väjningsplikt',
      'Bussen. Från höger, kör rakt fram. Huvudled. Nummer 1',
      'Lastbilen. Från vänster, kör rakt fram. Huvudled',
    ]);
  });

  it('TC-APP-301 answers at once when the scene is lost for good while everyone drives', async () => {
    await open(3);
    await loseScene();
    await tapInScene('you', 'bus', 'truck');
    await press('Kör');
    takeHaptics();
    await loseScene();
    title('Inte riktigt');
    expect(takeHaptics()).toEqual(['warning']);
  });
});

describe('TC-APP-298 the door of the simulator (SWR-APP-378)', () => {
  it('opens the situations when the release has any', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await wait(500);
    await press(/^Simulator, /u);
    await wait(500);
    title('Vem kör först?');
  });

  it('opens the page Under utveckling when it has none', async () => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([{ ...testRelease, situations: [] }]);
    await renderRouter(routes, { initialUrl: '/' });
    await wait(500);
    await press(/^Simulator, /u);
    await wait(500);
    title('Under utveckling');
  });

  it('leads there from its own address too', async () => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([{ ...testRelease, situations: [] }]);
    await renderRouter(routes, { initialUrl: '/simulator' });
    await wait(500);
    title('Under utveckling');
  });
});
