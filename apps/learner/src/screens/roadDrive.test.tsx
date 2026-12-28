// The drives on a motorway and on a country road with a teacher beside (S36)
// through the app's router and store, with those of the test package. As in
// drive.test.tsx the 3D world is a stand-in, in which the app's own engine
// drives.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { situationAnswers } from '@teoriproffs/local-store';
import { introductions, type RoadLine, type Turn } from '@teoriproffs/simulator';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { AccessibilityInfo } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import * as releases from '../content/releases';
import { keepSeen } from '../simulator/choices';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { holdPedal, letGoOfPedal, sceneSays, tapArrow, toldDrive } from '../test/drives';
import { takeHaptics } from '../test/haptics';
import { layOutSheets, press, releaseOfTestPackage, wait } from '../test/situations';
import {
  goOnDriving,
  hasWorld,
  moments,
  ride,
  sceneStands,
  setDrawing,
  takeRoadDrive,
  told,
} from '../test/world';

const appDirectory = './app';
const testRelease = releaseOfTestPackage();
const speak = jest.mocked(Speech.speak);

/** The drives on the motorway and on the country road in the test package. */
const drives = {
  on: 'road-1',
  off: 'road-2',
  pass: 'road-3',
  fastBehind: 'road-4',
  letIn: 'road-5',
  bend: 'country-1',
  tractor: 'country-2',
  barriers: 'country-3',
  deer: 'country-4',
  village: 'country-5',
};

async function open(name: string) {
  await renderRouter(appDirectory, {
    initialUrl: `/simulator/practice?situation=test-situation-${name}`,
  });
  await wait(600);
  await layOutSheets();
}

/** Lets what the teacher saw come up after the last word. */
async function result() {
  await wait(1_000);
}

function title(name: string) {
  expect(screen.getByRole('header', { name })).toBeOnTheScreen();
}

/** What the teacher says now, and on which colour. */
function teacher(): { says: string; tone: string } {
  const pill = screen.getByTestId(/^teacher-/u);
  return {
    says: String(pill.props.accessibilityLabel),
    tone: String(pill.props.testID).replace('teacher-', ''),
  };
}

const remarks = () =>
  screen.queryAllByTestId(/^remark-/u).map((row) => String(row.props.accessibilityLabel));
/** How fast the learner's car drives now, in km/h. */
const speed = () => (moments()[0]?.speed ?? 0) * 3.6;
/** How far to the left of the middle of the right lane the learner's car is, in metres. */
const aside = () => moments()[0]?.aside ?? 0;
const stored = () => situationAnswers(openStore(), 'test');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  // introduction.test.tsx has what comes before the first drive of each exercise.
  for (const introduction of introductions) keepSeen(introduction);
  deleteStore();
  setDeviceLanguage('sv');
  setDrawing('draws');
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  takeHaptics();
  speak.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('a drive on a motorway (SWR-APP-441 to SWR-APP-444)', () => {
  it.each([
    [drives.on, 'Kör ut på motorvägen', 'on'],
    [drives.off, 'Ta nästa avfart', 'off'],
    [drives.pass, 'Kör om lastbilen', 'pass'],
    [drives.fastBehind, 'Byt till vänster körfält', 'over'],
    [drives.letIn, 'Fortsätt i höger körfält', 'along'],
  ])(
    'TC-APP-337 asks in a few words, with a drawing of the way: %s, %s',
    async (one, says, way) => {
      await open(one);
      expect(teacher()).toEqual({ says, tone: 'task' });
      expect(screen.getByTestId(`way-${way}`)).toBeOnTheScreen();
      expect(screen.queryByRole('header')).toBeNull();
      expect(ride().moves).toBe(false);
      expect(speak.mock.calls.map(([text]) => text)).toEqual([says]);
      expectAccessible();
    },
  );

  it('TC-APP-337 has a pedal for the gas and one for the brake, and rolls on without them', async () => {
    await open(drives.off);
    expect(screen.getByTestId('pedal')).toHaveTextContent(/^Gas/u);
    expect(screen.getByTestId('brake')).toHaveTextContent(/^Broms/u);
    await goOnDriving(3);
    expect(ride().drive.seconds).toBe(0);

    await holdPedal();
    takeHaptics();
    await goOnDriving(2);
    const driving = speed();
    expect(driving).toBeGreaterThan(80);

    // Nobody holds a pedal: the car rolls on, only a little more slowly.
    await letGoOfPedal();
    await goOnDriving(1);
    const rolling = speed();
    expect(rolling).toBeLessThan(driving);
    expect(rolling).toBeGreaterThan(driving - 8);

    await holdPedal('brake');
    expect(toldDrive()).toMatchObject({ pressed: false, brakes: true });
    expect(takeHaptics()).toEqual(['soft']);
    await goOnDriving(1);
    expect(speed()).toBeLessThan(rolling - 8);
    await letGoOfPedal('brake');
    expect(toldDrive().brakes).toBe(false);
  });

  it('TC-APP-337 comes over to the motorway by itself after one tap on the arrow', async () => {
    await open(drives.on);
    await holdPedal();
    await tapArrow('left');
    expect(takeHaptics()).toEqual(['soft', 'rigid']);
    expect(screen.getByRole('button', { name: 'Blinka vänster' })).toBeSelected();
    // The slip road is to the right of the motorway, and the right lane is where the line of the road is.
    expect(aside()).toBeLessThan(-3);
    await goOnDriving(22);
    expect(aside()).toBeCloseTo(0, 1);
    expect(screen.queryByTestId('on-left')).toBeNull();
    expect(toldDrive().taps).toEqual(['left']);
  });

  it('TC-APP-337 stays in its lane when the learner taps the same arrow once more', async () => {
    await open(drives.letIn);
    await holdPedal();
    await tapArrow('left');
    await goOnDriving(1);
    expect(screen.getByTestId('on-left')).toBeOnTheScreen();
    await tapArrow('left');
    expect(screen.queryByTestId('on-left')).toBeNull();
    await goOnDriving(2);
    expect(aside()).toBeCloseTo(0, 1);
  });

  it('TC-APP-337 says each line in its colour, with a ring round the control that it is about', async () => {
    await open(drives.on);
    const lines: [line: RoadLine, says: string, ring?: string][] = [
      [{ says: 'gas', tone: 'tip', about: 'pedal' }, 'Gasa upp i motorvägens fart', 'ring-pedal'],
      [{ says: 'pickGap', tone: 'tip' }, 'Välj en lucka och anpassa farten'],
      [{ says: 'signalLeft', tone: 'tip', about: 'signal' }, 'Blinka vänster', 'ring-left'],
      [{ says: 'signalRight', tone: 'tip', about: 'signal' }, 'Blinka höger', 'ring-right'],
      [
        { says: 'waitBeside', tone: 'tip', about: 'signal', who: 'red-1' },
        'Vänta, den röda bilen är bredvid',
      ],
      [{ says: 'waitFaster', tone: 'tip', who: 'dark-2' }, 'Vänta, den svarta bilen kommer fort'],
      [
        { says: 'backRight', tone: 'tip', about: 'signal' },
        'Blinka höger och byt tillbaka',
        'ring-right',
      ],
      [
        { says: 'easeOff', tone: 'tip', about: 'pedal' },
        'Släpp gasen och håll avstånd',
        'ring-pedal',
      ],
      [
        { says: 'makeRoom', tone: 'tip', about: 'pedal', who: 'white-3' },
        'Släpp gasen och ge plats för den vita bilen',
        'ring-pedal',
      ],
      [{ says: 'brakeNow', tone: 'tip', about: 'brake' }, 'Bromsa nu, i avfarten', 'ring-brake'],
      [{ says: 'notYet', tone: 'warn' }, 'Bromsa inte än, vänta till avfarten'],
      [{ says: 'tooSlow', tone: 'warn', about: 'pedal' }, 'För långsamt, gasa på', 'ring-pedal'],
      [{ says: 'tooClose', tone: 'warn', who: 'truck-5' }, 'Håll avstånd till lastbilen'],
      [
        { says: 'heldBack', tone: 'warn', about: 'signal', who: 'silver-4' },
        'Jag höll emot, den silvriga bilen är för nära',
      ],
      [{ says: 'hadToBrake', tone: 'warn', who: 'red-1' }, 'Den röda bilen fick bromsa'],
      [{ says: 'goodGap', tone: 'good' }, 'Bra, där hade du plats'],
      [{ says: 'stop', tone: 'stop' }, 'Stopp!'],
    ];
    for (const [line, says, ring] of lines) {
      await sceneSays({ line, signal: 'straight' });
      expect(teacher()).toEqual({ says, tone: line.tone });
      const rings = screen.queryAllByTestId(/^ring-/u).map(({ props }) => String(props.testID));
      expect(rings).toEqual(ring === undefined ? [] : [ring]);
    }
  });
});

describe('what the teacher saw on a motorway (SWR-APP-447)', () => {
  it.each([
    [drives.on, 'Du hade motorvägens fart när du bytte körfält.'],
    [drives.off, 'Du bromsade först i avfarten.'],
    [drives.pass, 'Du körde om och bytte tillbaka till höger.'],
    [drives.fastBehind, 'Du bytte körfält där det fanns plats.'],
    [drives.letIn, 'Du gav plats för den som kom på påfarten.'],
  ])('TC-APP-338 has no remark on whoever drives by the rules: %s, %s', async (one, says) => {
    await open(one);
    await holdPedal();
    takeHaptics();
    await takeRoadDrive();
    expect(takeHaptics()).toEqual(['success']);
    await result();
    title('Bra kört');
    expect(screen.getByTestId('drive-summary')).toHaveTextContent(says, { exact: false });
    expect(remarks()).toEqual([]);
    expect(stored()).toMatchObject([
      { situationId: `test-situation-${one}`, given: [], right: true },
    ]);
    expect(told().view).toBe('above');
    expect(screen.queryByTestId('pedal')).toBeNull();
    expect(screen.queryByTestId('brake')).toBeNull();
    expectAccessible();
  });

  it('TC-APP-338 says what was a fault with its provision, and shows the moment again', async () => {
    await open(drives.on);
    await holdPedal();
    await takeRoadDrive({ most: 66 });
    await result();
    title('Inte riktigt');
    expect(remarks()[0]).toBe(
      'Du körde ut för långsamt. Gasa upp farten först. Trafikförordningen 3 kap. 23 §',
    );
    expect(stored()).toMatchObject([
      { given: expect.arrayContaining(['speed:slow']), right: false },
    ]);

    await fireEvent.press(screen.getByTestId('view-seat'));
    await fireEvent.press(screen.getByTestId('remark-speed'));
    title('Fart');
    expect(told().view).toBe('above');
    expect(ride().moves).toBe(true);
    const before = moments()[0]?.at ?? 0;
    await goOnDriving(1);
    expect((moments()[0]?.at ?? 0) - before).toBeGreaterThan(5);
    await fireEvent.press(screen.getByRole('link', { name: 'Trafikförordningen 3 kap. 23 §' }));
    await wait(400);
    title('3 kap. 23 §');
    expect(screen.getByTestId('provision-wording')).toHaveTextContent(/accelerationsfält/u);
  });
});

/** Follows each choice of the list to what the teacher saw: only the right one has no remark. */
async function followList(one: string, says: string, right: string) {
  jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
  await open(one);
  title('Vad gör du?');
  expect(screen.getByTestId('who-comes')).toHaveTextContent(says);
  expect(screen.queryByTestId('pedal')).toBeNull();
  expect(screen.queryByTestId('brake')).toBeNull();
  const rows = within(screen.getByTestId('drive-choices')).getAllByRole('button');
  const listed = rows.map((row) => String(row.props.testID).replace('choice-', ''));
  expect(listed).toHaveLength(3);
  expect(listed).toContain(right);
  for (const [index, choice] of listed.entries()) {
    if (index > 0) {
      await press(/^(Kör igen|Försök igen)$/u);
      await wait(600);
    }
    await fireEvent.press(screen.getByTestId(`choice-${choice}`));
    await result();
    if (choice === right) title('Bra kört');
    else expect(remarks()[0]).toMatch(/\d kap\. \d+ §$/u);
    expect(remarks().length > 0).toBe(choice !== right);
  }
}

describe('the list in place of the pedals on a motorway (SWR-APP-446)', () => {
  it.each([
    [drives.on, 'Du är på påfarten, och det är fritt bredvid dig.', 'withSpeed'],
    [drives.off, 'Du ska ta nästa avfart.', 'brakeInExit'],
    [drives.pass, 'En långsam lastbil kör före dig.', 'passAndBack'],
    [drives.fastBehind, 'En bil kommer fort bakifrån i vänster körfält.', 'whenFree'],
    [drives.letIn, 'Någon kommer på påfarten bredvid dig.', 'makeRoom'],
  ])(
    'TC-APP-339 leads each choice to the remark that belongs to it: %s, %s',
    async (one, says, right) => {
      await followList(one, says, right);
    },
  );

  it('TC-APP-339 works the drive out in the app when the phone cannot draw it', async () => {
    setDrawing('cannot');
    await open(drives.off);
    await wait(100);
    expect(hasWorld()).toBe(false);
    title('Vad gör du?');
    await fireEvent.press(screen.getByTestId('choice-brakeInExit'));
    await result();
    title('Bra kört');
    expect(stored()).toMatchObject([{ given: [], right: true }]);
  });
});

describe('a drive on a country road (SWR-APP-490, SWR-APP-491)', () => {
  it.each([
    [drives.bend, 'Följ vägen', 'follow'],
    [drives.tractor, 'Kör om traktorn när det är fritt', 'overtake'],
    [drives.barriers, 'Kör över järnvägen', 'rails'],
    [drives.deer, 'Följ vägen', 'follow'],
    [drives.village, 'Kör in i samhället', 'village'],
  ])(
    'TC-APP-378 asks in a few words, with a drawing of the way: %s, %s',
    async (one, says, way) => {
      await open(one);
      expect(teacher()).toEqual({ says, tone: 'task' });
      expect(screen.getByTestId(`way-${way}`)).toBeOnTheScreen();
      expect(screen.getByTestId('pedal')).toHaveTextContent(/^Gas/u);
      expect(screen.getByTestId('brake')).toHaveTextContent(/^Broms/u);
      expect(speak.mock.calls.map(([text]) => text)).toEqual([says]);
      expectAccessible();
    },
  );

  it('TC-APP-378 tells the scene how high the controls reach, from before it is there until the sheet comes', async () => {
    setDrawing('silent');
    await open(drives.deer);
    expect(screen.queryByTestId('pedal')).toBeNull();
    const { floor } = told();
    expect(floor).toBeGreaterThan(72);

    await sceneStands();
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
    expect(told().floor).toBe(floor);
    await holdPedal();
    await takeRoadDrive();
    expect(screen.queryByTestId('pedal')).toBeNull();
    expect(told().floor).toBe(floor);
    await result();
    expect(told().floor).toBe(210);
  });

  it('TC-APP-378 says each line in its colour, with a ring round the control that it is about', async () => {
    await open(drives.barriers);
    const lines: [line: RoadLine, says: string, ring?: string][] = [
      [
        { says: 'slowForBend', tone: 'tip', about: 'brake' },
        'Skarp kurva, bromsa före den',
        'ring-brake',
      ],
      [
        { says: 'slowForVillage', tone: 'tip', about: 'brake' },
        'Från skylten gäller 50, sakta in',
        'ring-brake',
      ],
      [
        { says: 'waitForMeeting', tone: 'tip', about: 'signal', who: 'red-1' },
        'Vänta, den röda bilen kommer emot',
      ],
      [
        { says: 'freeToPass', tone: 'tip', about: 'signal' },
        'Nu är det fritt, blinka vänster',
        'ring-left',
      ],
      [
        { says: 'stopForLights', tone: 'tip', about: 'brake' },
        'Rött ljus, stanna vid linjen',
        'ring-brake',
      ],
      [{ says: 'rollToLine', tone: 'tip', about: 'pedal' }, 'Rulla fram till linjen', 'ring-pedal'],
      [
        { says: 'waitForLights', tone: 'tip', about: 'brake' },
        'Vänta tills det röda ljuset slocknar',
        'ring-brake',
      ],
      [{ says: 'freeToGo', tone: 'tip', about: 'pedal' }, 'Nu är det fritt, kör', 'ring-pedal'],
      [{ says: 'brakeForDeer', tone: 'warn', about: 'brake' }, 'Ett rådjur, bromsa', 'ring-brake'],
      [{ says: 'wholeLine', tone: 'tip', about: 'signal' }, 'Heldragen linje, här kör man inte om'],
      // Whoever waits for more deer does not have to press anything.
      [{ says: 'moreDeer', tone: 'tip' }, 'Vänta, det kommer ofta fler'],
      [
        { says: 'tookYouBack', tone: 'stop', who: 'red-1' },
        'Jag styrde tillbaka, den röda bilen kom emot',
      ],
    ];
    for (const [line, says, ring] of lines) {
      await sceneSays({ line, signal: 'straight' });
      expect(teacher()).toEqual({ says, tone: line.tone });
      const rings = screen.queryAllByTestId(/^ring-/u).map(({ props }) => String(props.testID));
      expect(rings).toEqual(ring === undefined ? [] : [ring]);
    }
  });
});

describe('the words of a left turn off the country road (SWR-APP-537)', () => {
  it('TC-APP-424 has a ring round the left arrow only when the learner is to tap it', async () => {
    await open(drives.barriers);
    const queue = 'Kö bakom och tät trafik emot, kör vidare';
    const lines: [line: RoadLine, signal: Turn, says: string, ring?: string][] = [
      [
        { says: 'signalLeft', tone: 'tip', about: 'signal' },
        'straight',
        'Blinka vänster',
        'ring-left',
      ],
      [
        { says: 'slowForTurn', tone: 'tip', about: 'brake' },
        'left',
        'Sakta in mjukt före svängen',
        'ring-brake',
      ],
      [
        { says: 'lookBehindLorry', tone: 'tip', about: 'brake' },
        'left',
        'Vänta tills du ser bakom lastbilen',
        'ring-brake',
      ],
      [
        { says: 'freeToTurn', tone: 'tip', about: 'pedal' },
        'left',
        'Nu är det fritt, sväng',
        'ring-pedal',
      ],
      // Whoever drives on takes the arrow off again.
      [{ says: 'driveOnWithQueue', tone: 'tip', about: 'signal' }, 'straight', queue],
      [{ says: 'driveOnWithQueue', tone: 'tip', about: 'signal' }, 'left', queue, 'ring-left'],
      [
        { says: 'stopsQueue', tone: 'warn', about: 'signal' },
        'left',
        'Kör vidare, du stoppar kön bakom dig',
        'ring-left',
      ],
      [
        { says: 'tooFastToTurn', tone: 'stop', about: 'signal' },
        'straight',
        'För fort för att svänga, kör vidare',
      ],
    ];
    for (const [line, signal, says, ring] of lines) {
      await sceneSays({ line, signal });
      expect(teacher()).toEqual({ says, tone: line.tone });
      const rings = screen.queryAllByTestId(/^ring-/u).map(({ props }) => String(props.testID));
      expect(rings).toEqual(ring === undefined ? [] : [ring]);
    }
    // Past the crossing there is only the road.
    await sceneSays({ line: { says: 'followRoad', tone: 'task' }, signal: 'straight' });
    expect(teacher()).toEqual({ says: 'Följ vägen', tone: 'task' });
    expect(screen.getByTestId('way-follow')).toBeOnTheScreen();
  });
});

describe('what the teacher saw on a country road (SWR-APP-496)', () => {
  it.each([
    [drives.bend, 'Du saktade in före kurvan.'],
    [drives.tractor, 'Du körde om när det var fritt.'],
    [drives.barriers, 'Du stannade och väntade tills det var fritt.'],
    [drives.deer, 'Du bromsade och var beredd på fler.'],
    [drives.village, 'Du hade rätt fart redan vid skylten.'],
  ])('TC-APP-379 has no remark on whoever drives by the rules: %s, %s', async (one, says) => {
    await open(one);
    await holdPedal();
    takeHaptics();
    await takeRoadDrive();
    expect(takeHaptics()).toEqual(['success']);
    await result();
    title('Bra kört');
    expect(screen.getByTestId('drive-summary')).toHaveTextContent(says, { exact: false });
    expect(remarks()).toEqual([]);
    expect(stored()).toMatchObject([
      { situationId: `test-situation-${one}`, given: [], right: true },
    ]);
    expectAccessible();
  });

  it('TC-APP-379 says that the teacher had to brake before the railway, with its provision', async () => {
    await open(drives.barriers);
    await holdPedal();
    await takeRoadDrive({ holds: true });
    await result();
    title('Inte riktigt');
    expect(remarks()[0]).toBe(
      'Du bromsade inte före spåret, så jag bromsade. Trafikförordningen 2 kap. 7 §',
    );
    expect(stored()).toMatchObject([
      { given: expect.arrayContaining(['rails:braked']), right: false },
    ]);
    await fireEvent.press(screen.getByTestId('remark-rails'));
    expect(ride().moves).toBe(true);
    await fireEvent.press(screen.getByRole('link', { name: 'Trafikförordningen 2 kap. 7 §' }));
    await wait(400);
    title('2 kap. 7 §');
    expect(screen.getByTestId('provision-wording')).toHaveTextContent(/järnväg/u);
  });
});

describe('the list in place of the pedals on a country road (SWR-APP-495)', () => {
  it.each([
    [drives.bend, 'Snart kommer en skarp kurva.', 'slowBeforeBend'],
    [drives.tractor, 'En långsam traktor kör före dig, och bilar kommer emot.', 'passWhenFree'],
    [drives.barriers, 'Det börjar blinka rött vid järnvägen.', 'stopAtLine'],
    [drives.deer, 'Ett rådjur springer över vägen.', 'brakeAndWait'],
    [drives.village, 'Snart börjar ett samhälle, och där gäller 50.', 'slowBeforeSign'],
  ])(
    'TC-APP-380 leads each choice to the remark that belongs to it: %s, %s',
    async (one, says, right) => {
      await followList(one, says, right);
    },
  );
});
