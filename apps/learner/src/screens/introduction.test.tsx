// The introduction before an exercise (S36) through the app's router and store,
// with the motorway of the test package: the scene shows how one does it, step
// by step, and then it is the learner's turn. As in roadDrive.test.tsx the 3D
// world is a stand-in, in which the film goes on by the app's own clock.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { introductions, provisionsOfStep, stepsOf } from '@teoriproffs/simulator';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { AccessibilityInfo } from 'react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import * as Reanimated from 'react-native-reanimated';

import * as releases from '../content/releases';
import { introductionOf } from '../simulator/introduction';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { holdPedal, toldDrive } from '../test/drives';
import { takeHaptics } from '../test/haptics';
import { layOutSheets, nextScene, press, releaseOfTestPackage, wait } from '../test/situations';
import { film, goOnInFilm, hasWorld, ride, setDrawing, takeRoadDrive, told } from '../test/world';

const appDirectory = './app';
const testRelease = releaseOfTestPackage();
const speak = jest.mocked(Speech.speak);
const quiet = jest.mocked(Speech.stop);

/** The drives on the motorway in the test package, by their numbers: one goes on to it, and one off it. */
const drives = { on: 1, off: 2 };
const steps = [
  ['Leta efter en lucka', 'Titta ut på vägen redan på påfarten.', '3 kap. 23 §', 'above'],
  ['Öka farten', 'Kom upp i samma fart som de andra.', '3 kap. 23 §', 'behind'],
  ['Titta först', 'Backspegel, sidospegel och döda vinkeln.', '3 kap. 43 §', 'seat'],
  ['Blinka sedan', 'Nu har du kollat allt. Visa att du vill ut.', '3 kap. 65 §', 'behind'],
  ['Kör ut i luckan', 'Glid över mjukt och håll avstånd.', '3 kap. 2 § och 23 §', 'above'],
] as const;
const yourTurn = 'Nu är det din tur';

async function open(scope: string) {
  await renderRouter(appDirectory, { initialUrl: `/simulator/practice?${scope}` });
  await wait(600);
  await layOutSheets();
}
const openDrive = (number: number) => open(`situation=test-situation-road-${String(number)}`);

/** What the sheet says now. The words beside it are there for nobody but the eyes that see them turn. */
const title = () => screen.getByRole('header').props.children as string;
function says(text: string) {
  expect(screen.getByText(text)).toBeOnTheScreen();
}
const button = (testID: string) => fireEvent.press(screen.getByTestId(testID));
/** Which parts of the line of steps are full. */
const done = () =>
  screen.queryAllByTestId(/^step-\d-done$/u).map(({ props }) => String(props.testID));
/** How far into its step the film is, from 0 to 1. */
const share = () => film().into / (film().lasts[film().step] ?? 0);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  setDrawing('draws');
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  takeHaptics();
  speak.mockClear();
  quiet.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('when it comes (SWR-APP-457, SWR-APP-464)', () => {
  it('TC-APP-346 comes before the first drive that has one, until the learner has seen it', async () => {
    await openDrive(drives.on);
    expect(title()).toBe('Leta efter en lucka');
    expect(told().drive?.film).toMatchObject({ shows: 'joinMotorway', step: 0, plays: true });
    expect(screen.queryByTestId('pedal')).toBeNull();
    expect(screen.queryByTestId('open-introduction')).toBeNull();
    expectAccessible();

    // Whoever leaves in the middle of it has not seen it.
    await button('close-simulator');
    await openDrive(drives.on);
    expect(title()).toBe('Leta efter en lucka');

    await press('Hoppa över');
    await nextScene();
    expect(told().drive?.film).toBeUndefined();
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
    expect(screen.getByLabelText('Kör ut på motorvägen')).toBeOnTheScreen();

    await openDrive(drives.on);
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
  });

  it('TC-APP-346 does not come where there is none, and has no button there', async () => {
    await open('situation=test-situation-1');
    expect(told().drive).toBeUndefined();
    expect(screen.queryByTestId('open-introduction')).toBeNull();
  });

  it('TC-APP-346 comes once for each exercise, with the one that belongs to it', async () => {
    await openDrive(drives.on);
    await press('Hoppa över');
    await nextScene();
    await openDrive(drives.off);
    expect(told().drive?.film).toMatchObject({ shows: 'leaveMotorway', step: 0, plays: true });
    says('Leta efter din avfart i god tid.');
    await press('Hoppa över');
    await nextScene();
    await openDrive(drives.off);
    expect(told().drive?.film).toBeUndefined();
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
  });

  it('TC-APP-346 comes again from its button, before the drive and after it', async () => {
    await openDrive(drives.on);
    await press('Hoppa över');
    await nextScene();
    const { run, seed } = toldDrive();
    expect(run).toBeGreaterThan(0);

    await press('Visa hur man gör');
    await nextScene();
    expect(title()).toBe('Leta efter en lucka');
    expect(told().drive?.run).toBeLessThan(0);
    await press('Hoppa över');
    await nextScene();
    // Nothing is answered, so the same drive begins from its start.
    expect(toldDrive().seed).toBe(seed);

    await holdPedal();
    await takeRoadDrive();
    await wait(1_000);
    expect(title()).toBe('Bra kört');
    await press('Visa hur man gör');
    await nextScene();
    expect(title()).toBe('Leta efter en lucka');
    await press('Hoppa över');
    await nextScene();
    // The learner has seen how this one goes, so there are others in it.
    expect(toldDrive().seed).not.toBe(seed);
    expect(ride().drive.seconds).toBe(0);
  });
});

describe('in a crossing (SWR-APP-477, SWR-APP-478)', () => {
  /** The release of the preview, whose exercises are those of car B. */
  const preview = releases
    .bundledReleases()
    .map(parseRelease)
    .find((one) => one.package.id === 'se-b-preview');
  if (preview === undefined) throw new Error('The development build has no preview.');

  it('TC-APP-395 has one to every exercise, before its first situation', () => {
    const exercises = [...new Set(preview.situations.map(({ exercise }) => exercise))];
    expect(exercises.length).toBeGreaterThan(20);
    const without = exercises.filter((exercise) => {
      const first = preview.situations.find((one) => one.exercise === exercise);
      return first === undefined || introductionOf(first) === undefined;
    });
    expect(without).toEqual([]);
  });

  it('TC-APP-364 has the wording of every provision that an introduction names', () => {
    const citation = ({ number, section }: { number: string; section: string }) =>
      `${number} ${section}`;
    const worded = new Set(preview.provisions.map(citation));
    for (const introduction of introductions) {
      for (const step of stepsOf(introduction)) {
        const named = provisionsOfStep(introduction, step).map(citation);
        expect(named.filter((one) => !worded.has(one))).toEqual([]);
      }
    }
  });

  it('TC-APP-364 shows how one does it before the first order, and then asks for the order', async () => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([preview]);
    await open('situation=se-b-situation-give-way-1');
    expect(title()).toBe('Se skylten');
    says('Väjningsplikt: de andra kör först.');
    expect(told().drive?.film).toMatchObject({ shows: 'giveWay', step: 0, plays: true });
    // The film has a place and road users of its own, and nobody gives an order in it.
    expect(told().scene.roadUsers).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Kör' })).toBeNull();
    expectAccessible();

    await goOnInFilm(60);
    expect(title()).toBe(yourTurn);
    says('Tryck i den ordning de får köra.');
    await press('Prova själv');
    await nextScene();
    expect(told().drive).toBeUndefined();
    expect(told().scene.roadUsers.length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Kör' })).toBeOnTheScreen();

    // The next one of the same exercise does not begin with it, but has its button.
    await open('situation=se-b-situation-give-way-2');
    expect(told().drive).toBeUndefined();
    await press('Visa hur man gör');
    await nextScene();
    expect(title()).toBe('Se skylten');
  });
});

describe('its steps (SWR-APP-458 to SWR-APP-463, SWR-APP-466, SWR-APP-470)', () => {
  it('TC-APP-347 goes through each step by itself, with its words, its provision and its best view', async () => {
    await openDrive(drives.on);
    expect(stepsOf('joinMotorway')).toHaveLength(steps.length);
    for (const [index, [name, text, sections, view]] of steps.entries()) {
      expect(title()).toBe(name);
      says(text);
      expect(
        screen.getByRole('link', { name: `Trafikförordningen ${sections}` }),
      ).toBeOnTheScreen();
      expect(told().view).toBe(view);
      expect(screen.getByLabelText(`Steg ${String(index + 1)} av 5`)).toBeOnTheScreen();
      expect(done()).toEqual(steps.slice(0, index).map((_, one) => `step-${String(one)}-done`));
      expectAccessible();
      await goOnInFilm((film().lasts[index] ?? 0) + 0.01);
    }
    expect(title()).toBe(yourTurn);
    says('Håll in Gas. Titta först, och blinka sedan.');
    expect(done()).toHaveLength(5);
    expect(film().over).toBe(true);
    expectAccessible();
  });

  it('TC-APP-347 opens the wording of a provision, while the film stands still', async () => {
    await openDrive(drives.on);
    await fireEvent.press(screen.getByRole('link', { name: 'Trafikförordningen 3 kap. 23 §' }));
    await wait(400);
    expect(screen.getByTestId('provision-wording')).toHaveTextContent(/accelerationsfält/u);
    expect(film().moves).toBe(false);
    await press('Tillbaka till situationen');
    await wait(400);
    expect(film().moves).toBe(true);
  });

  it('TC-APP-348 begins once more after the last step, or lets the learner try it', async () => {
    await openDrive(drives.on);
    await goOnInFilm(60);
    expect(title()).toBe(yourTurn);
    // There is nothing to go past any more, and no step to go to.
    for (const gone of ['skip-introduction', 'step-back', 'step-forward']) {
      expect(screen.queryByTestId(gone)).toBeNull();
    }
    await press('Se igen');
    expect(title()).toBe('Leta efter en lucka');
    expect(film()).toMatchObject({ step: 0, into: 0, moves: true });
    expect(done()).toEqual([]);

    await goOnInFilm(60);
    await press('Prova själv');
    await nextScene();
    expect(told().drive?.film).toBeUndefined();
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
    expect(ride().drive.seconds).toBe(0);
  });

  it('TC-APP-348 goes to the step before and after with the arrows, and with a finger', async () => {
    await openDrive(drives.on);
    expect(screen.getByTestId('step-back')).toBeDisabled();
    await press('Nästa steg');
    await press('Nästa steg');
    expect(title()).toBe('Titta först');
    expect(film()).toMatchObject({ step: 2, into: 0 });
    await press('Ett steg tillbaka');
    expect(title()).toBe('Öka farten');

    const swipe = async (across: number) => {
      const finger = createGestureController('steps');
      await act(() => {
        finger.begin();
        finger.activate();
        finger.update({ translationX: across });
        finger.end();
      });
    };
    await swipe(-300);
    expect(title()).toBe('Titta först');
    await swipe(300);
    await swipe(300);
    expect(title()).toBe('Leta efter en lucka');
    // Nothing is before the first step, and a short way turns nothing.
    await swipe(300);
    await swipe(-60);
    expect(title()).toBe('Leta efter en lucka');

    for (const [name] of steps) {
      expect(title()).toBe(name);
      await press('Nästa steg');
    }
    expect(title()).toBe(yourTurn);
  });

  it('TC-APP-349 stops the time by a tap on the scene, and goes on by another', async () => {
    await openDrive(drives.on);
    await goOnInFilm(1);
    const before = share();
    expect(before).toBeGreaterThan(0);
    await press('Stanna tiden');
    expect(screen.getByTestId('film-paused')).toBeOnTheScreen();
    expect(film().moves).toBe(false);
    await goOnInFilm(3);
    expect(share()).toBe(before);

    await press('Fortsätt');
    expect(screen.queryByTestId('film-paused')).toBeNull();
    await goOnInFilm(1);
    expect(share()).toBeGreaterThan(before);

    // Whoever goes to another step wants to see it.
    await press('Stanna tiden');
    await press('Nästa steg');
    expect(film().moves).toBe(true);
    // The sheet of the light and the weather stops the time too.
    await press('Ljus och väder');
    expect(film().moves).toBe(false);
  });

  it('TC-APP-349 keeps the view that the learner chooses, also for the drive that follows', async () => {
    await openDrive(drives.on);
    expect(told().view).toBe('above');
    await button('view-behind');
    await goOnInFilm(60);
    expect(told().view).toBe('behind');
    await press('Se igen');
    expect(told().view).toBe('behind');
    await press('Hoppa över');
    await nextScene();
    expect(told().view).toBe('behind');
  });

  it('TC-APP-349 leaves the view of the drives as it was when the learner chooses none', async () => {
    await openDrive(drives.on);
    await press('Nästa steg');
    expect(told().view).toBe('behind');
    await press('Hoppa över');
    await nextScene();
    expect(told().view).toBe('above');
  });

  it('TC-APP-350 says each step aloud, until the learner turns the sound off or stops the time', async () => {
    await openDrive(drives.on);
    const said = () => speak.mock.calls.map(([text]) => text);
    expect(said()).toEqual(['Leta efter en lucka. Titta ut på vägen redan på påfarten.']);
    await press('Nästa steg');
    await wait(100);
    expect(said().at(-1)).toBe('Öka farten. Kom upp i samma fart som de andra.');
    quiet.mockClear();
    await press('Stanna tiden');
    expect(quiet).toHaveBeenCalled();
    await button('drive-sound');
    speak.mockClear();
    await press('Nästa steg');
    await wait(100);
    expect(speak).not.toHaveBeenCalled();
    expect(told().drive?.sounds).toBe(false);
  });
});

describe('the lines between two scenes (SWR-APP-375)', () => {
  it('TC-APP-355 are there until the next one stands in the place that is the same', async () => {
    await openDrive(drives.on);
    const { asked = 0, onReady } = told();
    await press('Hoppa över');
    // The sheet has gone down, the web view has drawn the drive, and the lines are still on their way.
    await wait(700);
    expect(told().asked).toBe(asked + 1);
    expect(told().drive?.film).toBeUndefined();
    expect(screen.queryByTestId('pedal')).toBeNull();
    // What the web view says late of the scene before is not about this one.
    await act(() => onReady(asked));
    expect(screen.queryByTestId('pedal')).toBeNull();
    await wait(600);
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
  });
});

describe('without a picture that moves (SWR-APP-467, SYS-194)', () => {
  it('TC-APP-351 shows a still picture of each step, which the learner turns', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await openDrive(drives.on);
    for (const [index, [name, text, , view]] of steps.entries()) {
      expect(title()).toBe(name);
      says(text);
      expect(told().view).toBe(view);
      expect(film()).toMatchObject({ step: index, moves: false });
      expect(share()).toBeCloseTo(0.6, 5);
      expect(done()).toHaveLength(index + 1);
      await press('Nästa steg');
    }
    expect(title()).toBe(yourTurn);
    // Nothing stops or goes on where nothing moves, and nothing is said.
    expect(screen.queryByTestId('film')).toBeNull();
    expect(speak).not.toHaveBeenCalled();
    await press('Prova själv');
    await nextScene();
    expect(within(screen.getByTestId('drive-choices')).getAllByRole('button')).toHaveLength(3);
  });

  it('TC-APP-351 has the words also on a phone that cannot draw the scene', async () => {
    setDrawing('cannot');
    await openDrive(drives.on);
    await wait(100);
    expect(hasWorld()).toBe(false);
    for (const [name, text] of steps) {
      expect(title()).toBe(name);
      says(text);
      await press('Nästa steg');
    }
    await press('Prova själv');
    await nextScene();
    expect(title()).toBe('Vad gör du?');
  });
});
