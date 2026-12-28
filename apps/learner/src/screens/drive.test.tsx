// The drives with a teacher beside (S36) through the app's router and store,
// with the roundabouts of the test package. The 3D world is a stand-in
// (src/test/setup.ts) in which the app's own engine drives, so these tests take
// a drive from the pedal to what the teacher saw.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { situationAnswers } from '@teoriproffs/local-store';
import type { Line } from '@teoriproffs/simulator';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import { AccessibilityInfo } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import * as releases from '../content/releases';
import { keepSeen } from '../simulator/choices';
import { isOnRoad } from '../simulator/ride';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { holdPedal, letGoOfPedal, sceneSays, tapArrow, toldDrive } from '../test/drives';
import { takeHaptics } from '../test/haptics';
import {
  drive,
  layOutSheets,
  nextScene,
  press,
  releaseOfTestPackage,
  wait,
} from '../test/situations';
import {
  endDrive,
  goOnDriving,
  hasWorld,
  loseScene,
  moments,
  ride,
  setDrawing,
  takeDrive,
  told,
} from '../test/world';

const appDirectory = './app';
const testRelease = releaseOfTestPackage();
const speak = jest.mocked(Speech.speak);

/** The drives of the test package, by the numbers of its roundabouts. */
const drives = { empty: 1, someoneLeaves: 4, row: 5, busy: 6 };

/** Opens a round with one of the roundabouts of the test package, or with all of them. */
const open = (number?: number) =>
  openRound(
    number === undefined ? 'place=test-place-3' : `situation=test-situation-ring-${String(number)}`,
  );
async function openRound(scope: string) {
  await renderRouter(appDirectory, { initialUrl: `/simulator/practice?${scope}` });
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
const well = () => String(screen.getByTestId('went-well').props.accessibilityLabel);
/** How fast the learner's car drives now, in m/s. */
const speed = () => moments()[0]?.speed ?? 0;
const spoken = () => speak.mock.calls.map(([text]) => text);
const stored = () => situationAnswers(openStore(), 'test');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  // introduction.test.tsx has what comes before the first drive.
  keepSeen('driveInRing');
  keepSeen('letWalkInRing');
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

describe('a drive with a teacher beside (SWR-APP-407 to SWR-APP-424)', () => {
  it('TC-APP-324 asks for a road out, and lets nobody move before the pedal is held', async () => {
    await open(drives.empty);
    expect(teacher()).toEqual({ says: 'Ta andra avfarten', tone: 'task' });
    expect(screen.getByTestId('way-to-north')).toBeOnTheScreen();
    expect(screen.queryByRole('header')).toBeNull();
    expect(ride().moves).toBe(false);
    await goOnDriving(3);
    expect(ride().drive.seconds).toBe(0);

    await holdPedal();
    expect(toldDrive().pressed).toBe(true);
    expect(takeHaptics()).toEqual(['soft']);
    await goOnDriving(1);
    const before = speed();
    expect(ride().drive.seconds).toBeCloseTo(1, 1);

    // Whoever lets go brakes, and the time goes on.
    await letGoOfPedal();
    expect(toldDrive().pressed).toBe(false);
    await goOnDriving(2);
    expect(speed()).toBeLessThan(before);
    expect(ride().drive.seconds).toBeCloseTo(3, 1);
    expectAccessible();
  });

  it('TC-APP-324 shows with an arrow what the learner tapped, until another tap or the car turns it off', async () => {
    await open(drives.empty);
    await tapArrow('left');
    expect(takeHaptics()).toEqual(['rigid']);
    expect(ride().drive.signal).toBe('left');
    expect(screen.getByTestId('on-left')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Blinka vänster' })).toBeSelected();

    await tapArrow('right');
    expect(screen.getByTestId('on-right')).toBeOnTheScreen();
    expect(screen.queryByTestId('on-left')).toBeNull();
    await tapArrow('right');
    expect(screen.queryByTestId('on-right')).toBeNull();
    expect(toldDrive().taps).toEqual(['left', 'right', 'right']);

    // The scene says when the car itself turns it off.
    await sceneSays({ line: { says: 'takeExit', tone: 'task' }, signal: 'left' });
    expect(screen.getByTestId('on-left')).toBeOnTheScreen();
    await sceneSays({ line: { says: 'takeExit', tone: 'task' }, signal: 'straight' });
    expect(screen.queryByTestId('on-left')).toBeNull();
  });

  it('TC-APP-324 says each line in its colour, with a ring round the control that it is about', async () => {
    await open(drives.empty);
    const lines: [line: Line, says: string, ring?: string][] = [
      [
        { says: 'giveWay', tone: 'tip', about: 'pedal', who: 'red-1' },
        'Väj för den röda bilen',
        'ring-pedal',
      ],
      [{ says: 'giveWay', tone: 'tip', who: 'bike-2' }, 'Väj för cyklisten'],
      [{ says: 'waitForRoom', tone: 'tip' }, 'Vänta på en lucka'],
      [{ says: 'driveIn', tone: 'good', about: 'pedal' }, 'Nu är det fritt, kör in', 'ring-pedal'],
      [
        { says: 'signalNext', tone: 'tip', about: 'signal' },
        'Nästa är din, blinka höger',
        'ring-right',
      ],
      [
        { says: 'stopsTraffic', tone: 'warn', about: 'pedal' },
        'Kör vidare, du stoppar trafiken',
        'ring-pedal',
      ],
      [{ says: 'hadToBrake', tone: 'warn', who: 'bus-3' }, 'Bussen fick bromsa'],
      [{ says: 'hadToSlow', tone: 'warn', who: 'silver-4' }, 'Den silvriga bilen fick sakta in'],
      [{ says: 'missedExit', tone: 'tip' }, 'Du missade avfarten, ta ett varv till'],
      [{ says: 'stop', tone: 'stop' }, 'Stopp!'],
    ];
    for (const [line, says, ring] of lines) {
      await sceneSays({ line, signal: 'straight' });
      expect(teacher()).toEqual({ says, tone: line.tone });
      const rings = screen.queryAllByTestId(/^ring-/u).map(({ props }) => String(props.testID));
      expect(rings).toEqual(ring === undefined ? [] : [ring]);
    }
  });

  it('TC-APP-324 gives the views and the light also while the learner drives, and stands still for the sheet', async () => {
    await open(drives.empty);
    await holdPedal();
    await goOnDriving(1);
    await press('Ljus och väder');
    await wait(300);
    // The foot is off the pedal, and the scene holds the time.
    expect(told().holds).toBe(true);
    expect(toldDrive().pressed).toBe(false);
    expect(screen.queryByTestId('pedal')).toBeNull();
    await press('Klar');
    await wait(300);
    expect(told().holds).toBe(false);
    expect(screen.getByTestId('pedal')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('view-seat'));
    expect(told().view).toBe('seat');
  });
});

describe('a drive whose scene the phone took back (SWR-APP-440)', () => {
  it('TC-APP-301 begins again in the new scene, with nothing of what was tapped before', async () => {
    await open(drives.empty);
    await tapArrow('left');
    await holdPedal();
    await goOnDriving(2);
    const { run } = toldDrive();
    expect(ride().drive.seconds).toBeCloseTo(2, 1);

    await loseScene();
    await wait(600);
    expect(toldDrive()).toMatchObject({ run: run + 1, taps: [], pressed: false });
    expect(ride().drive.seconds).toBe(0);
    expect(teacher()).toEqual({ says: 'Ta andra avfarten', tone: 'task' });
    expect(screen.queryByTestId('on-left')).toBeNull();
    await holdPedal();
    await goOnDriving(1);
    expect(ride().drive.seconds).toBeCloseTo(1, 1);
  });
});

describe('what the teacher saw (SWR-APP-428 to SWR-APP-431)', () => {
  it('TC-APP-325 says how it went without a remark, and stores the drive', async () => {
    await open(drives.empty);
    await holdPedal();
    takeHaptics();
    await takeDrive();
    expect(takeHaptics()).toEqual(['success']);
    expect(told().view).toBe('above');
    expect(stored()).toMatchObject([
      { situationId: 'test-situation-ring-1', given: [], right: true },
    ]);
    expect(screen.queryByTestId('pedal')).toBeNull();
    await result();
    title('Bra kört');
    expect(screen.queryByTestId(/^teacher-/u)).toBeNull();
    expect(screen.getByTestId('drive-summary')).toHaveTextContent(
      'Du körde in när det var fritt.Du blinkade höger i god tid.',
    );
    expect(remarks()).toEqual([]);
    expect(well()).toBe('Det här gick bra: Väjning, Blinkers, Flyt');
    expect(screen.getByRole('button', { name: 'Kör igen' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Se resultatet' })).toBeOnTheScreen();
    expectAccessible();
  });

  it('TC-APP-325 says what needed help, which is no fault', async () => {
    await open(drives.empty);
    await holdPedal();
    await takeDrive({ signals: 3 });
    await result();
    title('Bra, med lite hjälp');
    expect(remarks()).toEqual(['Du blinkade sent. Trafikförordningen 3 kap. 65 §']);
    expect(well()).toBe('Det här gick bra: Väjning, Flyt');
    expect(stored()).toMatchObject([{ given: ['signals:late'], right: true }]);
    expect(screen.getByRole('button', { name: 'Se resultatet' })).toBeOnTheScreen();
  });

  it('TC-APP-325 says what was a fault, and lets the drive come back in the round', async () => {
    await open(drives.empty);
    await holdPedal();
    takeHaptics();
    await takeDrive({ stops: 9 });
    expect(takeHaptics()).toEqual(['warning']);
    await result();
    title('Inte riktigt');
    expect(remarks()).toEqual([
      expect.stringMatching(
        /^Du stod still i \d+ sekunder fast det var fritt\. Trafikförordningen 3 kap\. 16 §$/u,
      ),
    ]);
    expect(stored()).toMatchObject([{ given: ['flow:stood'], right: false }]);
    expect(screen.getByRole('button', { name: 'Försök igen' })).toBeOnTheScreen();

    await press('Nästa');
    await nextScene();
    expect(teacher().says).toBe('Ta andra avfarten');
    expect(ride().moves).toBe(false);
    await holdPedal();
    await takeDrive();
    await result();
    expect(screen.getByTestId('round-place')).toHaveTextContent('En gång till');
    title('Bra kört');
  });

  it('TC-APP-325 says that the teacher braked, and whom for', async () => {
    await open(drives.row);
    await holdPedal();
    takeHaptics();
    await takeDrive({ blind: true });
    const { ended, marks } = ride().drive;
    expect(marks).toBeDefined();
    await result();
    if (ended === 'stopped') title('Jag bromsade');
    else title('Inte riktigt');
    const [first] = remarks();
    expect(first).toMatch(/Trafikförordningen 3 kap\. 22 §$/u);
    expect(first).toMatch(/^(Den .+ bilen|Taxin|Bussen|Lastbilen|Cyklisten) (var|fick) /u);
    expect(stored()).toMatchObject([{ right: false }]);
  });

  it('TC-APP-325 says that another road out is the wrong way and no fault', async () => {
    await open(drives.empty);
    await holdPedal();
    await takeDrive({ takes: 'west' });
    await result();
    title('Bra, med lite hjälp');
    // No provision says which road one has to take.
    expect(remarks()).toEqual(['Du tog tredje avfarten. Det är fel väg, men inget trafikfel.']);
    expect(stored()).toMatchObject([{ given: ['exit:other'], right: true }]);
  });

  it('TC-APP-326 shows the moment of a remark again, more slowly and from above', async () => {
    await open(drives.row);
    await fireEvent.press(screen.getByTestId('view-behind'));
    await holdPedal();
    await takeDrive({ blind: true });
    await result();
    await fireEvent.press(screen.getByTestId('view-seat'));
    const heading = String(screen.getByRole('header').props.children);
    const [first] = remarks();
    await fireEvent.press(screen.getByTestId('remark-yielding'));
    title('Väjning');
    expect(first).toContain(String(screen.getByTestId('moment-text').props.children));
    expect(told().view).toBe('above');
    const { again } = toldDrive();
    expect(again).toMatchObject({ run: 1, who: ride().drive.marks });

    // It begins 3.4 seconds before, and the one who had to brake gets the mark when it happens.
    expect(ride().moves).toBe(true);
    expect(ride().marked).toBeUndefined();
    const before = moments()[0]?.at ?? 0;
    await goOnDriving(1);
    const drove = (moments()[0]?.at ?? 0) - before;
    expect(drove).toBeGreaterThan(0);
    await goOnDriving(10);
    expect(ride().moves).toBe(false);
    expect(ride().marked).toBe(again?.who);

    await press('Se igen');
    expect(toldDrive().again?.run).toBe(2);
    expect(ride().moves).toBe(true);
    await press('Tillbaka');
    title(heading);
    expect(remarks()[0]).toBe(first);
    expect(toldDrive().again).toBeUndefined();
    // To see a moment is no new drive.
    expect(stored()).toHaveLength(1);
  });

  it('TC-APP-326 opens the wording of the provision behind a remark', async () => {
    await open(drives.empty);
    await holdPedal();
    await takeDrive({ stops: 9 });
    await result();
    await fireEvent.press(screen.getByTestId('remark-flow'));
    title('Flyt');
    await fireEvent.press(screen.getByRole('link', { name: 'Trafikförordningen 3 kap. 16 §' }));
    await wait(400);
    title('3 kap. 16 §');
    expect(screen.getByTestId('provision-wording')).toHaveTextContent(/utan giltigt skäl/u);
  });
});

describe('somebody who walks over the road (SWR-APP-487 to SWR-APP-489)', () => {
  /** The first drive of the exercise in the preview, in which somebody walks over the road on the way in. */
  const openWalk = async () => {
    const preview = releases
      .bundledReleases()
      .map(parseRelease)
      .find((one) => one.package.id === 'se-b-preview');
    if (preview === undefined) throw new Error('The development build has no preview.');
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([preview]);
    await openRound('situation=se-b-situation-ring-walkers-1');
  };
  const kept = () => situationAnswers(openStore(), 'se-b-preview');
  const chosen = async (choice: string) => {
    await fireEvent.press(screen.getByTestId(`choice-${choice}`));
    await result();
  };

  beforeEach(() => {
    jest.mocked(releases.bundledReleases).mockRestore();
  });

  it('TC-APP-390 is told of in time, with a ring round the pedal, and praised for', async () => {
    await openWalk();
    await sceneSays({
      line: { says: 'letWalk', tone: 'tip', about: 'pedal', who: 'woman-0' },
      signal: 'straight',
    });
    expect(teacher()).toEqual({ says: 'Släpp fram gående', tone: 'tip' });
    expect(screen.getByTestId('ring-pedal')).toBeOnTheScreen();
    await sceneSays({ line: { says: 'letWell', tone: 'good' }, signal: 'straight' });
    expect(teacher()).toEqual({ says: 'Bra, du släppte fram gående', tone: 'good' });

    await holdPedal();
    await takeDrive();
    await result();
    title('Bra kört');
    expect(well()).toBe('Det här gick bra: Väjning, Gående, Blinkers, Flyt');
    expect(kept()).toMatchObject([{ given: [], right: true }]);
  });

  it('TC-APP-391 is a fault to drive on before, with the provision that says so', async () => {
    await openWalk();
    await holdPedal();
    await takeDrive({ hurries: true });
    const { ended } = ride().drive;
    await result();
    title(ended === 'stopped' ? 'Jag bromsade' : 'Inte riktigt');
    const says =
      ended === 'stopped'
        ? 'Någon gick över vägen, så jag bromsade.'
        : 'Någon skulle just gå över.';
    expect(remarks()).toEqual([
      `${says} Vid övergångsstället väjer du. Trafikförordningen 3 kap. 61 §`,
    ]);
    expect(kept()).toMatchObject([
      { given: [ended === 'stopped' ? 'walkers:stopped' : 'walkers:first'], right: false },
    ]);
  });

  it('TC-APP-393 is what one decides about in the list', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await openWalk();
    title('Vad gör du?');
    expect(screen.getByTestId('who-comes')).toHaveTextContent(
      'Någon ska gå över vägen framför dig.',
    );
    const rows = within(screen.getByTestId('drive-choices')).getAllByRole('button');
    expect(rows.map((row) => within(row).getByText(/./u).props.children as string)).toEqual([
      'Du kör före den som går',
      'Du saktar in och släpper fram den som går',
      'Du tutar så att den som går väntar',
    ]);
    await chosen('horn');
    expect(remarks()[0]).toMatch(/3 kap\. 61 §$/u);

    await press('Försök igen');
    await wait(600);
    await chosen('letWalk');
    title('Bra kört');
  });
});

describe('the sound of a drive (SWR-APP-433, SWR-APP-434)', () => {
  it('TC-APP-327 reads each new line aloud once, and not the task once more', async () => {
    await open(drives.empty);
    expect(spoken()).toEqual(['Ta andra avfarten']);
    await holdPedal();
    await sceneSays({
      line: { says: 'signalNext', tone: 'tip', about: 'signal' },
      signal: 'straight',
    });
    await wait(50);
    await sceneSays({
      line: { says: 'signalNext', tone: 'tip', about: 'signal' },
      signal: 'right',
    });
    await wait(50);
    await sceneSays({ line: { says: 'takeExit', tone: 'task' }, signal: 'right' });
    await wait(50);
    expect(spoken()).toEqual(['Ta andra avfarten', 'Nästa är din, blinka höger']);
    expect(toldDrive().sounds).toBe(true);
  });

  it('TC-APP-327 is silent on a phone without a voice for Swedish', async () => {
    jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValueOnce([]);
    await open(drives.empty);
    expect(spoken()).toEqual([]);
  });

  it('TC-APP-327 is silent when the learner has turned the sound off, also in the next round', async () => {
    await open(drives.empty);
    await press('Stäng av ljudet');
    expect(toldDrive().sounds).toBe(false);
    speak.mockClear();
    await holdPedal();
    await sceneSays({
      line: { says: 'driveOn', tone: 'warn', about: 'pedal' },
      signal: 'straight',
    });
    await wait(50);
    expect(spoken()).toEqual([]);

    await screen.unmount();
    await open(drives.empty);
    expect(toldDrive().sounds).toBe(false);
    expect(spoken()).toEqual([]);
    await press('Sätt på ljudet');
    expect(toldDrive().sounds).toBe(true);
    await wait(400);
    expect(spoken()).toEqual(['Ta andra avfarten']);
  });

  it('TC-APP-327 has the button of the read-aloud when there is a sheet to read', async () => {
    await open(drives.empty);
    await holdPedal();
    await takeDrive();
    await result();
    speak.mockClear();
    expect(screen.queryByRole('button', { name: 'Stäng av ljudet' })).toBeNull();
    await press('Läs upp');
    await wait(50);
    expect(spoken()).toEqual([
      'Bra kört',
      'Du körde in när det var fritt.',
      'Du blinkade höger i god tid.',
    ]);
  });
});

describe('the list in place of the pedal (SWR-APP-435, SWR-APP-436)', () => {
  const choices = () =>
    within(screen.getByTestId('drive-choices'))
      .getAllByRole('button')
      .map((row) => String(row.props.testID).replace('choice-', ''));
  const words = () =>
    within(screen.getByTestId('drive-choices'))
      .getAllByRole('button')
      .map((row) => within(row).getByText(/./u).props.children as string);

  async function choose(choice: string) {
    await fireEvent.press(screen.getByTestId(`choice-${choice}`));
    await result();
  }

  it('TC-APP-328 says who comes, and lists what one could do, for a screen reader', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    await open(drives.row);
    title('Vad gör du?');
    expect(screen.getByTestId('who-comes')).toHaveTextContent(/ är redan i rondellen\.$/u);
    expect(choices()).toEqual(['before', 'gap', 'stop']);
    expect(words().slice(1)).toEqual(['Du väntar på en lucka', 'Du kör in och stannar i ringen']);
    expect(screen.queryByTestId('pedal')).toBeNull();
    expect(screen.queryByTestId(/^teacher-/u)).toBeNull();
    // The list has no voice of its own beside the screen reader.
    expect(spoken()).toEqual([]);
    expectAccessible();

    await choose('gap');
    title('Bra kört');
    expect(stored()).toMatchObject([{ given: [], right: true }]);
  });

  it('TC-APP-328 leads each choice to the remark that belongs to it, with less motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await open(drives.row);
    expect(told().still).toBe(true);
    await choose('before');
    expect(remarks()[0]).toMatch(/3 kap\. 22 §$/u);
    await fireEvent.press(screen.getByTestId('remark-yielding'));
    // Nothing moves, so there is nothing to see again.
    expect(screen.queryByRole('button', { name: 'Se igen' })).toBeNull();
    await press('Tillbaka');

    await press('Försök igen');
    await wait(600);
    title('Vad gör du?');
    await choose('stop');
    expect(stored().at(-1)).toMatchObject({ given: ['flow:stood'], right: false });
  });

  it('TC-APP-328 asks about the turn signal where nobody has to be let in', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await open(drives.busy);
    expect(screen.getByTestId('who-comes')).toHaveTextContent('Du ska ta första avfarten.');
    expect(words()).toEqual([
      'Du blinkar höger före rondellen',
      'Du blinkar höger efter första avfarten',
      'Du blinkar inte',
    ]);
    await choose('noSignal');
    expect(remarks()[0]).toBe(
      'Du glömde blinka, så det blev ett varv till. Trafikförordningen 3 kap. 65 §',
    );
  });

  it('TC-APP-328 says who turns out before the learner', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await open(drives.someoneLeaves);
    expect(screen.getByTestId('who-comes')).toHaveTextContent(
      / blinkar höger och ska ut före dig\.$/u,
    );
    expect(choices()).toEqual(['now', 'wait', 'stop']);
    await choose('wait');
    expect(remarks()).toEqual([
      'Det fanns en lucka tidigare som du hade hunnit med. Trafikförordningen 3 kap. 16 §',
    ]);
  });

  it('TC-APP-328 works the drive out in the app when the phone cannot draw it', async () => {
    setDrawing('cannot');
    await open(drives.empty);
    await wait(100);
    expect(hasWorld()).toBe(false);
    title('Vad gör du?');
    expect(screen.getByTestId('who-comes')).toHaveTextContent(
      'Ingen kommer från vänster i rondellen.',
    );
    await choose('now');
    title('Bra kört');
    expect(stored()).toMatchObject([{ given: [], right: true }]);
  });
});

describe('new traffic for each drive (SWR-APP-418)', () => {
  it('TC-APP-329 never gives the same traffic or the same place twice in a row', async () => {
    const met: { seed: number; turned: number }[] = [];
    const note = () => {
      const { seed, task } = toldDrive();
      if (isOnRoad(task)) throw new Error('The learner drives on a long road.');
      met.push({ seed, turned: task.place.turned });
    };
    const ending = { by: 'out', judged: [], took: 2, laps: 0, stoodFor: 0 } as const;
    await open(drives.empty);
    for (let time = 1; time <= 13; time += 1) {
      note();
      await sceneSays({ line: { says: 'takeExit', tone: 'task' }, signal: 'straight', ending });
      await result();
      if (time % 4 === 0) {
        // A round of its own, and not only once more in the same one.
        await screen.unmount();
        await open(drives.empty);
      } else {
        await press('Kör igen');
        await wait(600);
      }
    }
    expect(new Set(met.slice(0, 12).map(({ seed }) => seed)).size).toBe(12);
    met.slice(1).forEach((now, index) => {
      expect(now.seed).not.toBe(met[index]?.seed);
      expect(now.turned).not.toBe(met[index]?.turned);
    });
    expect(stored()).toHaveLength(13);
  });
});

describe('who drives first in a roundabout (SWR-APP-405, SWR-APP-406)', () => {
  const sheet = () => screen.getByTestId('situation-sheet');
  const reasons = () =>
    screen.getAllByLabelText(/^\d\. /u).map((row) => String(row.props.accessibilityLabel));

  it('TC-APP-317 lets the one in the roundabout go first, and says why', async () => {
    await open(2);
    title('Vem kör först?');
    // The facts to go by, and never the rule.
    expect(sheet()).toHaveTextContent(/Du ska ut vid andra avfarten\./u);
    expect(sheet()).not.toHaveTextContent(/3 kap\./u);

    await drive('you', 'taxi');
    title('Inte riktigt');
    expect(sheet()).toHaveTextContent(/Taxin är i rondellen\. Du väjer för den\./u);
    expect(screen.getByRole('link', { name: 'Trafikförordningen 3 kap. 22 §' })).toBeOnTheScreen();
    await press('Se rätt ordning');
    await endDrive();
    title('Rätt ordning');
    expect(reasons()).toEqual([
      expect.stringMatching(/^1\. Taxin är i rondellen\./u),
      expect.stringMatching(/^2\. Du väjer för taxin/u),
    ]);
  });

  it('TC-APP-317 says that the learner is in the roundabout already', async () => {
    await open(3);
    expect(sheet()).toHaveTextContent(/Du är i rondellen och ska ut vid tredje avfarten\./u);
    await drive('you', 'truck');
    title('Rätt');
    expect(reasons()[0]).toMatch(/^1\. Du är i rondellen\./u);
  });

  it('TC-APP-317 says in the list who waits and who is in the roundabout', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await open(2);
    const rows = () =>
      screen.getAllByTestId(/^road-user-/u).map((row) => String(row.props.accessibilityLabel));
    expect(rows()).toEqual([
      'Du. Vid linjen, ska köra in. Väjningsplikt',
      'Taxin. I rondellen till vänster, kör förbi dig',
    ]);
    for (const id of ['taxi', 'you']) await fireEvent.press(screen.getByTestId(`road-user-${id}`));
    await press('Kör');
    await endDrive();
    title('Rätt');
  });
});
