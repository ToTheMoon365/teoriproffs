// The pages of the simulator by place and exercise (S34, S53), its rounds (S36)
// and their end (S44), through the app's real routes, layout and local store
// (D-218). The test package has seven situations at its first place, two at its
// second, six roundabouts at its third, five drives on a motorway at its fifth,
// and two places that are still to come. The 3D world is a stand-in.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { recordSituationAnswer, situationAnswers } from '@teoriproffs/local-store';
import { RightOfWay } from '@teoriproffs/simulator';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { BackHandler, ScrollView, StyleSheet, type ViewStyle } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { keepSeen } from '../simulator/choices';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, lockAsTheApp, setDeviceLanguage } from '../test/device';
import { expectRoundPresses } from '../test/press';
import {
  drive,
  layOutSheets,
  nextScene,
  press,
  releaseOfTestPackage,
  sceneOfCrossing,
  wait,
} from '../test/situations';
import { endDrive, setDrawing, tapInScene, told, toldCrossing } from '../test/world';

const appDirectory = './app';
const testRelease = releaseOfTestPackage();
/** The nine crossings come first, then the six roundabouts, the five drives on the motorway, and last the five on a country road. */
const groups = [
  { after: 20, name: 'country-' },
  { after: 15, name: 'road-' },
  { after: 9, name: 'ring-' },
  { after: 0, name: '' },
];
const idOf = (number: number): string => {
  const { after, name } = groups.find((group) => number > group.after) ?? { after: 0, name: '' };
  return `test-situation-${name}${String(number - after)}`;
};

let made = 0;
/** Stores an answer in a situation from an earlier round, an hour ago or longer. */
function answered(number: number, right = true, hoursAgo = 1) {
  made += 1;
  recordSituationAnswer(
    openStore(),
    {
      package: 'test',
      situationId: idOf(number),
      given: ['you'],
      right,
      roundId: `round-${String(made)}`,
    },
    { now: Date.now() - hoursAgo * 60 * 60_000, random: new Uint8Array(10).fill(made) },
  );
}

async function open(initialUrl: string) {
  await renderRouter(appDirectory, { initialUrl });
  await wait(600);
}
async function openRound(scope = '') {
  await open(`/simulator/practice${scope}`);
  await layOutSheets();
}
async function tap(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

/** How high each row of the road is on the page of these tests, in dp. */
const high = 140;
const ofRow =
  /^(?:place-test-place-\d|exercise-test-exercise-\d-\d|next-situation-card|places-coming)$/u;
/** The rows of the road by their names, from the first place to the clouds. */
const rows = () =>
  within(screen.getByTestId('simulator-road'))
    .getAllByTestId(ofRow)
    .map(({ props }) => String(props.testID));
/** How much larger than on a phone everything is on the screen of these tests, which is 750 dp wide. */
const fit = 1.2;
/** How far under the top of its row the car stands before the card of the next situation, in dp. */
const under = 28 * fit;
/** Gives each row of the road its place, as a phone does by itself, which lays the road and puts the car on it. */
async function layOutRoad() {
  const layOut = async (testID: string, y: number) => {
    let view = screen.getByTestId(testID);
    // What the page measures is the row round a card or a world.
    while (view.props.onLayout === undefined && view.parent !== null) view = view.parent;
    await fireEvent(view, 'layout', {
      nativeEvent: { layout: { x: 0, y, width: 393, height: high } },
    });
  };
  await layOut('simulator-road', 90);
  for (const [index, row] of rows().entries()) await layOut(row, index * high);
  await wait(100);
  // The stand-in of Reanimated shows where the car is when the road is drawn again.
  await layOut('simulator-road', 90);
  await wait(100);
}
/** Which rows of the page the road goes to in green. */
const greenTo = () =>
  screen
    .getAllByTestId(/^road-to-.+-driven$/u, { includeHiddenElements: true })
    .map(({ props }) => String(props.testID).replace(/^road-to-(?:test-)?(.+)-driven$/u, '$1'));
/** How far down the road the middle of the car is, in dp. */
function carAt(): number {
  const car = screen.getByTestId('road-car', { includeHiddenElements: true });
  const { transform, height } = StyleSheet.flatten(car.props.style as ViewStyle | undefined) ?? {};
  const moves = transform as readonly Readonly<Record<string, number>>[];
  return (moves.find((move) => 'translateY' in move)?.translateY ?? NaN) + Number(height) / 2;
}
function title(name: string) {
  expect(screen.getByRole('header', { name })).toBeOnTheScreen();
}
const place = () => screen.getByTestId('round-place');

/** The number of the situation of the test package that stands in the scene, also as one of its variants. */
function numberNow(): number {
  const label = String(screen.getByRole('image').props.accessibilityLabel);
  const now = testRelease.situations.find(({ summary }) => summary.sv === label);
  return testRelease.situations.findIndex((_, index) => idOf(index + 1) === now?.id) + 1;
}

/** Answers the situation in the scene, right or wrong, and sees the right order after a mistake. */
async function answer(right = true) {
  const task = new RightOfWay(toldCrossing());
  const order = task.order ?? [];
  await drive(...(right ? order : [...order].reverse()));
  if (right) return;
  await press('Se rätt ordning');
  await endDrive();
}
/** Goes on to the next situation, whose sheet comes up. */
async function goOn() {
  await tap('next-situation');
  await nextScene();
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  setDrawing('draws');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the page of the simulator (S34)', () => {
  const card = () => within(screen.getByTestId('next-situation-card'));

  it('TC-APP-305 shows the next situation, the places with what is solved, and those to come', async () => {
    await open('/simulator');
    title('Du väljer, bilarna kör');
    expect(card().getByText('Börja här')).toBeOnTheScreen();
    expect(card().getByText('Vem kör först?')).toBeOnTheScreen();
    expect(card().getByText('Testövning 1.1')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Testplats 1, du har klarat 0 av 7' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Testplats 2, du har klarat 0 av 2' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Testplats 3, du har klarat 0 av 6' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('places-coming')).toHaveTextContent('Snart: testplats 4');
    expect(screen.queryByTestId('simulator-unlock')).toBeNull();
  });

  it('TC-APP-305 follows what the learner has solved, with the missed one next', async () => {
    answered(1);
    await open('/simulator');
    expect(card().getByText('Nästa situation')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Testplats 1, du har klarat 1 av 7' }),
    ).toBeOnTheScreen();

    answered(4, false);
    await tap('place-test-place-1');
    await wait(300);
    await tap('back-button');
    await wait(300);
    expect(card().getByText('Att öva igen')).toBeOnTheScreen();
    expect(
      screen.getByTestId(`next-situation-${idOf(4)}`, { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('TC-APP-305 begins with the situation on the card, as its picture shows it', async () => {
    // Two days later both are due, and come later in the round with others in them.
    // The first of the third exercise comes before the second of the first one.
    answered(1, true, 48);
    answered(3, true, 48);
    await open('/simulator');
    expect(card().getByText('Nästa situation')).toBeOnTheScreen();
    expect(
      screen.getByTestId(`next-situation-${idOf(8)}`, { includeHiddenElements: true }),
    ).toBeTruthy();
    await press('Börja');
    await wait(600);
    expect(told().scene).toEqual(sceneOfCrossing(8));
  });

  it('TC-APP-305 says when every situation is solved, and still practises', async () => {
    for (let number = 1; number <= 25; number += 1) answered(number);
    await open('/simulator');
    expect(card().getByText('Du har klarat alla')).toBeOnTheScreen();
    await press('Börja');
    await wait(600);
    expect(screen).toHavePathname('/simulator/practice');
    expect(place()).toHaveTextContent('1 av 5');
  });
});

describe('the road of the simulator (S34)', () => {
  const dots = (exercise: string, state: string) =>
    screen.queryAllByTestId(`exercise-test-exercise-${exercise}-dots-${state}`).length;

  it('TC-APP-359 goes from place to place through every exercise, with its state and its situations', async () => {
    answered(1, true, 3);
    answered(3, false, 3);
    answered(8, true, 3);
    await open('/simulator');
    // The missed one is next, in the second exercise.
    expect(rows().slice(0, 7)).toEqual([
      'place-test-place-1',
      'exercise-test-exercise-1-1',
      'next-situation-card',
      'exercise-test-exercise-1-3',
      'exercise-test-exercise-1-4',
      'place-test-place-2',
      'exercise-test-exercise-2-1',
    ]);
    expect(rows().at(-1)).toBe('places-coming');
    for (const name of [
      'Testövning 1.1, på väg, du har klarat 1 av 3, risk 1 av 3',
      'Testövning 1.3, klarad, du har klarat 1 av 1, risk 3 av 3',
      'Testövning 1.4, ny, du har klarat 0 av 1, risk 1 av 3',
    ]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
    expect(screen.getByTestId('exercise-test-exercise-1-1-line')).toHaveTextContent('1 av 3');
    expect([dots('1-1', 'solved'), dots('1-1', 'missed'), dots('1-1', 'new')]).toEqual([1, 0, 2]);
    expect([dots('1-2', 'solved'), dots('1-2', 'missed'), dots('1-2', 'new')]).toEqual([0, 1, 1]);

    await tap('exercise-test-exercise-1-1');
    await wait(600);
    await layOutSheets();
    expect(screen).toHavePathname('/simulator/practice');
    expect(place()).toHaveTextContent('1 av 3');
  });

  it('TC-APP-360 has the car before the next exercise, and takes it there after a round', async () => {
    await open('/simulator');
    await layOutRoad();
    const before = () => rows().indexOf('next-situation-card') * high;
    expect(before()).toBe(high);
    expect(carAt()).toBeCloseTo(before() + under, 0);
    // The road and the car say nothing that the exercises do not say.
    expect(screen.queryByTestId('road-car')).toBeNull();

    answered(1);
    answered(3);
    await tap('place-test-place-1');
    await wait(300);
    await tap('back-button');
    await wait(300);
    await layOutRoad();
    expect(before()).toBe(3 * high);
    expect(carAt()).toBeCloseTo(before() + under, 0);
  });

  it('TC-APP-360 turns the road green where the learner has practised, also away from the car', async () => {
    answered(1, true, 3);
    await open('/simulator');
    await layOutRoad();
    expect(greenTo()).toEqual(['exercise-1-1']);

    // The next one is still the second exercise, and the learner takes the fourth.
    answered(6);
    await tap('place-test-place-1');
    await wait(300);
    await tap('back-button');
    await wait(300);
    expect(rows().indexOf('next-situation-card')).toBe(2);
    expect(greenTo()).toEqual(['exercise-1-1', 'exercise-1-4']);
  });

  it('TC-APP-360 opens at the car when the learner has come further, and stands still with reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    // React Native's own stand-in, which also remembers the tests before.
    const goTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockClear();
    answered(1);
    answered(3);
    await open('/simulator');
    await layOutRoad();
    expect(goTo).toHaveBeenCalledTimes(1);
    expect(carAt()).toBeCloseTo(3 * high + under, 0);
    expect(goTo).toHaveBeenCalledWith({ y: 90 + carAt() - 128 * fit, animated: false });
    expectAccessible();
  });

  it('TC-APP-361 shows how one does an exercise that has an introduction, also when it is seen', async () => {
    keepSeen('driveInRing');
    await open('/simulator');
    expect(screen.queryByTestId('film-test-exercise-1-1')).toBeNull();
    await press('Se hur man gör: Testövning 3.1');
    await wait(600);
    await layOutSheets();
    expect(screen).toHavePathname('/simulator/practice');
    expect(told().drive?.film).toMatchObject({ shows: 'driveInRing', step: 0, plays: true });

    await press('Hoppa över');
    await nextScene();
    expect(told().drive?.film).toBeUndefined();
    // Then it is the learner's turn, in the first drive of that exercise.
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
    expect(numberNow()).toBe(10);
  });

  it('TC-APP-423 begins an exercise with its film, also when it is seen, and goes on where the learner is', async () => {
    keepSeen('driveInRing');
    answered(10);
    for (const page of ['/simulator', '/simulator/place?id=test-place-3']) {
      await open(page);
      await tap('exercise-test-exercise-3-1');
      await wait(600);
      await layOutSheets();
      expect(screen).toHavePathname('/simulator/practice');
      expect(told().drive?.film).toMatchObject({ shows: 'driveInRing', step: 0, plays: true });
      await press('Hoppa över');
      await nextScene();
      expect(told().drive?.film).toBeUndefined();
      expect(screen.getByTestId('pedal')).toBeOnTheScreen();
      // The first drive is solved. The two after it ask for an order, which the film does not show, so the next drive comes.
      expect(numberNow()).toBe(13);
    }
  });

  it('TC-APP-423 begins what the learner starts beside the car with its film too', async () => {
    keepSeen('driveInRing');
    for (let number = 1; number <= 9; number += 1) answered(number);
    for (const start of ['next-situation-card', 'simulator-start']) {
      await open('/simulator');
      await tap(start);
      await wait(600);
      await layOutSheets();
      expect(told().drive?.film).toMatchObject({ shows: 'driveInRing', step: 0, plays: true });
      await press('Hoppa över');
      await nextScene();
      expect(numberNow()).toBe(10);
    }
  });

  it('TC-APP-423 asks at once where an exercise has no film', async () => {
    for (const page of ['/simulator', '/simulator/place?id=test-place-1']) {
      await open(page);
      await tap('exercise-test-exercise-1-2');
      await wait(600);
      await layOutSheets();
      expect(told().drive).toBeUndefined();
      expect(numberNow()).toBe(3);
    }
  });
});

describe('the page of a place (S53)', () => {
  it('TC-APP-306 shows the exercises with their states, and starts a round of one or of the place', async () => {
    answered(1);
    answered(3, false);
    answered(8);
    await open('/simulator');
    await tap('place-test-place-1');
    await wait(300);
    expect(screen).toHavePathname('/simulator/place');
    title('Testplats 1');
    expect(screen.getByText('2 av 7 situationer')).toBeOnTheScreen();
    expect(screen.getByTestId('place-tally')).toHaveTextContent('2 klarade1 öva igen4 nya');
    for (const name of [
      'Testövning 1.1, på väg, du har klarat 1 av 3, risk 1 av 3',
      'Testövning 1.2, öva igen, du har klarat 0 av 2, risk 2 av 3',
      'Testövning 1.3, klarad, du har klarat 1 av 1, risk 3 av 3',
      'Testövning 1.4, ny, du har klarat 0 av 1, risk 1 av 3',
    ]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }

    await tap('exercise-test-exercise-1-2');
    await wait(600);
    await layOutSheets();
    expect(place()).toHaveTextContent('1 av 2');
    expect(numberNow()).toBe(3);
    await press('Stäng simulatorn');
    await wait(300);
    // Nothing is answered, so the learner is back at the place.
    title('Testplats 1');

    await press('Öva testplats 1');
    await wait(600);
    expect(place()).toHaveTextContent('1 av 5');
  });

  it('TC-APP-306 counts one of a kind in the singular', async () => {
    answered(4);
    await open('/simulator/place?id=test-place-2');
    expect(screen.getByTestId('place-tally')).toHaveTextContent('1 klarad0 öva igen1 ny');
  });

  it('TC-APP-420 says how many died at such places, in which accidents, and what one practises against them', async () => {
    await open('/simulator/place?id=test-place-1');
    const row = () => screen.getByRole('button', { name: /^I verkligheten/u });
    expect(row()).toHaveTextContent('I verkligheten20 dog på testplats 1 2020');
    expect(screen.queryByTestId('in-reality-kinds')).toBeNull();
    await fireEvent.press(row());
    await wait(600);
    title('20 dog på testplats 1 2020');
    expect(screen.getByText('Flest dog i en mötesolycka.')).toBeOnTheScreen();
    for (const spoken of [
      'Mötesolycka, 10 av 20. Öva testövning 1.1 och testövning 1.3',
      'Singelolycka, 5 av 20. Öva testplats 2',
      'Viltolycka, 1 av 20',
    ]) {
      expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
    }
    expect(screen.getByTestId('in-reality-sources')).toHaveTextContent(
      'Källa: Testmyndigheten, Testskador 2020, tabell 1.',
    );
    expectAccessible();
    await tap('in-reality-close');
    await wait(600);
    expect(screen.queryByTestId('in-reality-kinds')).toBeNull();
    expect(screen).toHavePathname('/simulator/place');

    await fireEvent.press(row());
    await wait(600);
    await tap('in-reality-practise');
    await wait(600);
    expect(screen).toHavePathname('/simulator/practice');
    expect(place()).toHaveTextContent('1 av 5');
  });

  it('TC-APP-420 names the source of what the numbers do not say, and says nothing where there are none', async () => {
    await open('/simulator/place?id=test-place-2');
    await tap('in-reality');
    await wait(600);
    title('1 dog på testplats 2 2020');
    expect(screen.queryByTestId('in-reality-kinds')).toBeNull();
    expect(screen.getByTestId('in-reality-sources')).toHaveTextContent(
      'Källa: Testmyndigheten, Testskador 2020, tabell 1.Källa: Testverket, Säkra testplatser, sidan 7.',
    );

    await open('/simulator/place?id=test-place-3');
    expect(screen.getByRole('header', { name: 'Testplats 3' })).toBeOnTheScreen();
    expect(screen.queryByTestId('in-reality')).toBeNull();
  });

  it('TC-APP-427 marks how dangerous each exercise is, and says what one, two and three triangles mean', async () => {
    const hidden = { includeHiddenElements: true };
    await open('/simulator/place?id=test-place-1');
    for (const exercise of ['1-1', '1-2', '1-3', '1-4'])
      expect(
        screen.getByTestId(`exercise-test-exercise-${exercise}-risk`, hidden),
      ).toHaveTextContent('Risk');
    await tap('in-reality');
    await wait(600);
    expect(screen.getByTestId('risk-scale')).toHaveTextContent(
      'Risken på övningarnaFärre än 10 dog på fem år10 till 99 dog på fem år100 eller fler dog på fem årDet gäller den olycka som övningen handlar om. Skalan är vår egen.',
    );
    for (const spoken of [
      'risk 1 av 3: Färre än 10 dog på fem år',
      'risk 2 av 3: 10 till 99 dog på fem år',
      'risk 3 av 3: 100 eller fler dog på fem år',
    ]) {
      expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
    }
    expectAccessible();

    await open('/simulator');
    expect(screen.getByTestId('next-situation-risk', hidden)).toHaveTextContent('Risk');
    expect(screen.getByTestId('next-situation-card')).toHaveAccessibleName(/\. Risk 1 av 3\.$/u);
    expect(screen.getByTestId('exercise-test-exercise-1-3')).toHaveAccessibleName(/risk 3 av 3$/u);
  });

  it('TC-APP-306 says so when the package has no such place', async () => {
    await open('/simulator/place?id=nowhere');
    expect(screen.getByText('Paketet har inga situationer ännu.')).toBeOnTheScreen();
  });
});

describe('a round of situations (S36)', () => {
  it('TC-APP-308 takes one from each exercise in turn, and counts them', async () => {
    await openRound();
    const met: number[] = [];
    for (let at = 1; at <= 5; at += 1) {
      expect(place()).toHaveTextContent(`${String(at)} av 5`);
      met.push(numberNow());
      await answer();
      if (at < 5) {
        expect(screen.getByRole('button', { name: 'Nästa' })).toBeOnTheScreen();
        await goOn();
      }
    }
    expect(met).toEqual([1, 3, 8, 6, 4]);
    await press('Se resultatet');
    await wait(600);
    title('Omgången är klar');
  });

  it('TC-APP-309 lets a missed one come back after two others, with others in it', async () => {
    await openRound('?place=test-place-1');
    const first = told().scene;
    await answer(false);
    await goOn();
    await answer();
    await goOn();
    expect(place()).toHaveTextContent('3 av 5');
    await answer();
    await goOn();
    expect(place()).toHaveTextContent('En gång till');
    // TC-APP-310: it is not the same picture again.
    expect(told().scene).not.toEqual(first);
    await answer();
    await goOn();
    expect(place()).toHaveTextContent('4 av 5');
  });

  it('TC-APP-309 asks a round of one again until it is right', async () => {
    await openRound(`?situation=${idOf(8)}`);
    await answer(false);
    expect(screen.getByRole('button', { name: 'Nästa' })).toBeOnTheScreen();
    await goOn();
    expect(place()).toHaveTextContent('En gång till');
    await answer();
    expect(screen.getByRole('button', { name: 'Se resultatet' })).toBeOnTheScreen();
  });

  it('TC-APP-311 keeps the first try of each one before anybody drives', async () => {
    await openRound(`?situation=${idOf(1)}`);
    await tapInScene('you', 'taxi', 'truck');
    await press('Kör');
    const [kept, ...others] = situationAnswers(openStore(), 'test');
    expect(kept).toMatchObject({
      situationId: idOf(1),
      given: ['you', 'taxi', 'truck'],
      right: false,
    });
    expect(others).toEqual([]);
    await endDrive();
    await press('Se rätt ordning');
    await endDrive();
    expect(situationAnswers(openStore(), 'test')).toHaveLength(1);
  });

  it('TC-APP-313 keeps the light and the weather that the learner chose', async () => {
    await openRound('?place=test-place-2');
    expect(told()).toMatchObject({ light: 'day', weather: 'dry' });
    await press('Ljus och väder');
    await fireEvent.press(screen.getByRole('radio', { name: 'Natt' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Regn' }));
    await press('Klar');
    await answer();
    await goOn();
    expect(told()).toMatchObject({ light: 'night', weather: 'rain' });

    await screen.unmount();
    await openRound('?place=test-place-1');
    expect(told()).toMatchObject({ light: 'night', weather: 'rain' });
  });
});

describe('the end of a round (S44)', () => {
  it('TC-APP-312 shows the first tries, what is solved now, and what was practised', async () => {
    answered(5);
    await openRound('?place=test-place-2');
    await answer(false);
    await goOn();
    await answer();
    await goOn();
    await answer();
    await press('Se resultatet');
    // The end comes over the last scene, which goes once it is covered.
    await wait(400);
    title('Omgången är klar');
    expect(screen.getByTestId('situation')).toBeOnTheScreen();
    await wait(400);
    expect(screen.queryByTestId('situation')).toBeNull();

    title('Omgången är klar');
    expect(screen.getByTestId('situations-end-sub')).toHaveTextContent('2 situationer på 1 minut.');
    const card = within(screen.getByTestId('situations-end-card'));
    expect(card.getByText('1 av 2 rätt')).toBeOnTheScreen();
    expect(card.getByText('2 av 25')).toBeOnTheScreen();
    expect(card.getByText('Klarade situationer, 1 fler än förut')).toBeOnTheScreen();
    expect(screen.getByTestId('practised-test-exercise-2-1')).toBeOnTheScreen();
    // The round had every situation of the place, so the next has the same ones.
    expect(screen.getByTestId('situations-go-on')).toHaveTextContent('Öva igen');

    await press('Klar');
    await wait(300);
    expect(screen).toHavePathname('/simulator');
  });

  it('TC-APP-312 says what went well, and starts the next round', async () => {
    // introduction.test.tsx has what comes before the first drive.
    keepSeen('driveInRing');
    await openRound();
    for (let at = 1; at <= 5; at += 1) {
      await answer();
      if (at < 5) await goOn();
    }
    await press('Se resultatet');
    await wait(600);
    expect(screen.getAllByLabelText(/Rätt på första försöket$/u)).toHaveLength(5);
    await press('Öva 5 till');
    await wait(600);
    await layOutSheets();
    // It begins with the exercise that is not begun: the first drive, whose teacher says where to.
    expect(numberNow()).toBe(10);
    expect(screen.getByLabelText('Ta andra avfarten')).toBeOnTheScreen();
  });

  it('TC-APP-312 shows the end when the learner closes a round with an answer, also by the phone’s Back', async () => {
    const listeners: Parameters<typeof BackHandler.addEventListener>[1][] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
      listeners.push(listener);
      return { remove: () => void listeners.splice(listeners.indexOf(listener), 1) };
    });
    await openRound();
    await answer(false);
    await act(() => {
      const event = { type: 'hardwareBackPress', timeStamp: Date.now() } as const;
      [...listeners].reverse().some((listener) => listener(event) === true);
    });
    await wait(600);
    title('Omgången är klar');
    expect(screen.getByText('0 av 1 rätt')).toBeOnTheScreen();
    expect(screen.getByText('Klarade situationer')).toBeOnTheScreen();
  });
});

describe('TC-APP-314 the free version of the simulator (SWR-APP-401)', () => {
  beforeEach(() => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    lockAsTheApp();
  });

  it('has the first situation of each place, with the way to the others', async () => {
    await open('/simulator');
    await wait(3000);
    const unlock = screen.getByTestId('simulator-unlock');
    expect(within(unlock).getByText('Lås upp alla 25 situationer')).toBeOnTheScreen();
    expect(within(unlock).getByText('5 situationer är fria att prova')).toBeOnTheScreen();
    await tap('simulator-unlock');
    await wait(500);
    title('Alla 25 situationer');
    await tap('lock-not-now');
    await wait(500);

    await tap('place-test-place-1');
    await wait(500);
    await press('Testövning 1.3, 1 situation, risk 3 av 3. Låst, ingår i Hela vägen.');
    await wait(500);
    title('Alla 25 situationer');
    await tap('lock-not-now');
    await wait(500);

    // The free one plays, and alone in its round.
    await tap('exercise-test-exercise-1-1');
    await wait(600);
    await layOutSheets();
    expect(place()).toHaveTextContent('1 av 1');
  });

  it('shows a locked situation next when the free ones are solved', async () => {
    answered(1);
    answered(4);
    answered(10);
    answered(16);
    answered(21);
    await open('/simulator');
    await wait(3000);
    expect(screen.getByTestId('next-situation-lock', { includeHiddenElements: true })).toBeTruthy();
    // It is the one that a round would go on with: the first of the next exercise.
    expect(
      screen.getByTestId(`next-situation-${idOf(3)}`, { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.queryByTestId('simulator-unlock')).toBeNull();
    await press('Lås upp');
    await wait(500);
    title('Alla 25 situationer');
  });

  it('says so on a round that comes with Hela vägen', async () => {
    await open('/simulator/practice?exercise=test-exercise-1-3');
    await wait(3000);
    expect(screen.getByTestId('locked-page')).toBeOnTheScreen();
    title('Alla 25 situationer');
  });
});

describe('TC-APP-315 the door of the simulator (SWR-APP-402)', () => {
  it('says how many are solved, and how many to practise again', async () => {
    answered(1);
    answered(2);
    await open('/');
    expect(screen.getByTestId('door-sim-line')).toHaveTextContent('2 av 25 klarade');
    answered(3, false);
    await press('Simulator, 2 av 25 klarade');
    await wait(500);
    await tap('back-button');
    await wait(500);
    expect(screen.getByTestId('door-sim-line')).toHaveTextContent('2 av 25');
    expect(screen.getByTestId('door-sim-flag')).toHaveTextContent('1 att öva igen');
  });
});

describe('TC-APP-053 and TC-APP-055: the states of the simulator', () => {
  async function checkShown() {
    expectAccessible();
    await expectRoundPresses();
  }

  it('the page, a place, a round with a mistake, the light and the weather, and the end', async () => {
    answered(1);
    answered(3, false);
    await open('/simulator');
    await checkShown();
    await tap('place-test-place-1');
    await wait(300);
    await checkShown();

    await press('Öva testplats 1');
    await wait(600);
    await layOutSheets();
    expectAccessible();
    await press('Ljus och väder');
    await wait(300);
    expectAccessible();
    await press('Klar');
    await wait(300);
    await answer(false);
    expectAccessible();
    await press('Stäng simulatorn');
    await wait(800);
    title('Omgången är klar');
    await checkShown();
  });

  it('the free version, with the popup of a lock', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    lockAsTheApp();
    await open('/simulator');
    await wait(3000);
    await checkShown();
    await tap('place-test-place-1');
    await wait(500);
    await checkShown();
    await tap('exercise-test-exercise-1-3');
    await wait(500);
    title('Alla 25 situationer');
    expectAccessible();
  });
});
