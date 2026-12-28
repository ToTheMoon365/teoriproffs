// The sketch of Övningskörning (EP-024) through the app's router: the round on
// its door, a place of it, a drive, and the example of the learner's looks. The
// 3D world is a stand-in, which says what the test lets it say (world.ts).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import * as releases from '../content/releases';
import { deleteStoresFromDevice } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { isHeard, letPhone, takePhoneAlong } from '../test/phone';
import { releaseOfTestPackage, wait } from '../test/situations';
import { told } from '../test/world';

import type { LinkState, ReplayOrders, ReplayState } from './chapters';
import { closeDrives, drivesFile, fixesOf, keep, recordedDrives } from './record/drives';
import { endRecording } from './record/recorder';
import { exampleFixes } from './route/round';

const appDirectory = './app';
const testRelease = releaseOfTestPackage();

const header = (name: string) => {
  expect(screen.getByRole('header', { name })).toBeOnTheScreen();
};
const pageIs = (address: string) => {
  expect(screen).toHavePathname(address);
};

/** What the app last told the scene of the replay. */
function orders(): ReplayOrders {
  const { replay } = told();
  if (replay === undefined || !('kind' in replay)) throw new Error('No replay is on the page.');
  return replay;
}
async function sceneTells(state: ReplayState) {
  await act(async () => {
    await told().onReplay?.(state);
  });
}
const press = async (id: string) => {
  await fireEvent.press(screen.getByTestId(id));
};
const chain = (...states: LinkState[]): readonly LinkState[] => states;
const whole = chain('done', 'done', 'done', 'done');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  closeDrives();
  deleteStoresFromDevice([drivesFile]);
  letPhone('always');
  setDeviceLanguage('sv');
});

afterEach(async () => {
  // A drive goes on when its page goes away, so a test ends its own.
  await act(async () => {
    endRecording();
    await Promise.resolve();
  });
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function open(initialUrl: string) {
  await renderRouter(appDirectory, { initialUrl });
  await wait(600);
}

describe('the door of the practice drives', () => {
  it('finds out by itself what the round held', async () => {
    await open('/driving');
    header('Kör er vanliga runda');
    // Nobody drove it, and the page says so.
    expect(screen.getByText('Exempel')).toBeOnTheScreen();
    expect(screen.getByText('10,5 km · 19 min')).toBeOnTheScreen();
    expect(screen.getByText('© OpenStreetMap contributors')).toBeOnTheScreen();
    for (const name of [
      'Högerregel, 7 gånger',
      'Väjning, 4 gånger',
      'Stopplikt, inte än',
      'Trafikljus, 7 gånger',
      'Rondell, 6 gånger',
      'Övergång, 19 gånger',
      'Parkering, 2 gånger',
      '80-väg, 2 gånger',
    ]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
    expectAccessible();
  });

  it('puts the signs of one kind on the map, and opens a place with its rule', async () => {
    await open('/driving');
    expect(screen.queryAllByTestId(/^sign-/u)).toHaveLength(0);
    await press('met-ring');
    // Six roundabouts, and the two that lie too close to another have no room for their sign.
    expect(screen.getAllByTestId(/^sign-/u).length).toBeGreaterThan(3);
    await fireEvent.press(screen.getByRole('button', { name: 'Rondell, Musikvägen' }));
    await wait(400);
    header('Rondell på Musikvägen');
    expect(screen.getByText('Ni tog andra utfarten.')).toBeOnTheScreen();
    expect(screen.getByText('3 kap. 22 §')).toBeOnTheScreen();
    expectAccessible();
    // The street itself, as they came to it, shows a sign that the map lacks.
    const opens = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await press('place-street');
    expect(opens).toHaveBeenCalledWith(
      expect.stringMatching(
        /^https:\/\/www\.google\.com\/maps\/@\?api=1&map_action=pano&viewpoint=57\.6\d{5},11\.9\d{5}&heading=\d{1,3}$/u,
      ),
    );
    await press('place-practise');
    await wait(600);
    pageIs('/simulator/practice');
  });

  it('offers the simulator for what they have never met', async () => {
    await open('/driving');
    await press('met-stop');
    await wait(400);
    header('Stopplikt');
    expect(screen.getByText(/Ni har inte mött någon än/u)).toBeOnTheScreen();
    expect(screen.getByText('3 kap. 19 §')).toBeOnTheScreen();
  });

  it('names a few things to practise, the most dangerous first, and believes the two in the car', async () => {
    await open('/driving');
    const rows = () =>
      screen.getAllByTestId(/^notice-/u).map(({ props }) => String(props.accessibilityLabel));
    expect(rows()).toEqual([
      'Högerregeln på Musikvägen. Ni kom i 48 km/h. Då behöver bilen ungefär 28 meter för att stanna.',
      'För fort på Bildradiogatan. Som mest 41 km/h. Kartan säger 30.',
      'Hård inbromsning. Från 62 till 17 km/h på ett par sekunder. Vad hände?',
    ]);
    await press('notice-1');
    await wait(400);
    header('Högerregeln på Musikvägen');
    expect(screen.getByText('28 m')).toBeOnTheScreen();
    expect(screen.getByText('3 kap. 18 §')).toBeOnTheScreen();
    expectAccessible();
    // The sign on the street rules over the map.
    await press('place-wrong');
    await wait(400);
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toMatch(/^För fort/u);
  });

  it('asks why they braked, because only they know, and each answer is an exercise', async () => {
    await open('/driving');
    await press('notice-3');
    await wait(400);
    header('Hård inbromsning');
    await press('reason-walker');
    await wait(600);
    pageIs('/simulator/practice');
  });
});

describe('a drive', () => {
  const began = new Date('2027-03-10T12:00:00Z').getTime();
  /** From the door to the page of the drive, with a yes to the recording when the app asks. */
  async function setOff() {
    await press('drive');
    await wait(400);
    if (screen.queryByTestId('consent-yes') !== null) {
      await press('consent-yes');
      await wait(400);
    }
    header('Innan ni rullar');
    await press('go-drive');
    await wait(600);
  }

  it('asks once for a yes, before it records and before the phone asks', async () => {
    await open('/driving');
    await press('drive');
    await wait(400);
    header('Får appen spela in er runda?');
    expect(screen.getByText('Ingen annan får den, inte vi heller.')).toBeOnTheScreen();
    expectAccessible();
    await press('consent-no');
    await wait(400);
    pageIs('/driving');
    expect(isHeard()).toBe(false);
    await setOff();
    pageIs('/driving/drive');
    expect(isHeard()).toBe(true);
    await press('end-drive');
    await wait(400);
    await press('drive');
    await wait(400);
    // They have said yes, and the law of the drive comes at once.
    header('Innan ni rullar');
    expect(screen.getByText('Hen räknas som förare. Beviset är med.')).toBeOnTheScreen();
  });

  it('waits for a good place, stays silent on the way, and ends with their own round', async () => {
    await open('/driving');
    await setOff();
    header('Letar efter GPS …');
    const fixes = exampleFixes();
    // An old place that the phone remembers, and one that may be a street wrong.
    await takePhoneAlong(began - 90_000, fixes.slice(0, 1));
    await takePhoneAlong(
      began - 2_000,
      fixes.slice(0, 2).map((fix) => ({ ...fix, accuracy: 60 })),
    );
    header('Letar efter GPS …');
    await takePhoneAlong(began, fixes);
    header('Nu kör ni');
    expect(screen.getByText('19 min · 10,5 km')).toBeOnTheScreen();
    expectAccessible();

    await press('end-drive');
    await wait(600);
    pageIs('/driving');
    header('Er runda');
    expect(screen.getByText('10,5 km på 19 minuter.')).toBeOnTheScreen();
    expect(isHeard()).toBe(false);
    expect(screen.getByText('I dag 13:00')).toBeOnTheScreen();
    expect(recordedDrives()).toEqual([{ id: began, lasted: 1125 }]);
    expect(fixesOf(began)).toHaveLength(fixes.length);
  });

  it('says in a popup that a short drive was not kept, each time', async () => {
    await open('/driving');
    for (const later of [0, 60_000]) {
      await setOff();
      await takePhoneAlong(began + later, exampleFixes().slice(0, 12));
      header('Nu kör ni');
      await press('end-drive');
      await wait(600);
      header('Ingen körning registrerades');
      expect(screen.getByText(/^Ni kom kortare än 150 meter/u)).toBeOnTheScreen();
      expectAccessible();
      await press('no-drive-ok');
      await wait(600);
      expect(screen.queryByTestId('no-drive')).toBeNull();
      header('Kör er vanliga runda');
      expect(recordedDrives()).toEqual([]);
    }
  });

  it('takes a phone that lies still for no drive, however long it lies there', async () => {
    await open('/driving');
    await setOff();
    const [first] = exampleFixes();
    if (first === undefined) throw new Error('The example has no places.');
    // Indoors a phone wanders some metres every second, and says no speed.
    const wanders = Array.from({ length: 900 }, (_, at) => ({
      ...first,
      at,
      accuracy: 14,
      speed: 0,
      north: first.north + Math.sin(at * 1.7) * 0.0001,
      east: first.east + Math.cos(at * 2.3) * 0.0002,
    }));
    await takePhoneAlong(began, wanders);
    await press('end-drive');
    await wait(600);
    header('Ingen körning registrerades');
    expect(recordedDrives()).toEqual([]);
  });

  it('says what to do when the phone does not give its place', async () => {
    letPhone('never');
    await open('/driving');
    await setOff();
    header('Appen får inte se var ni är');
    expect(screen.getByText('Öppna inställningar')).toBeOnTheScreen();
    expectAccessible();
  });

  it('needs the exact place', async () => {
    letPhone('roughly');
    await open('/driving');
    await setOff();
    header('Appen behöver exakt plats');
  });

  it('tries again when they have turned on the place of the phone', async () => {
    letPhone('always', false);
    await open('/driving');
    await setOff();
    header('Platsen är avstängd');
    letPhone('always');
    await press('end-drive');
    await wait(100);
    header('Letar efter GPS …');
    expect(isHeard()).toBe(true);
  });

  it('lets them choose among their rounds, and delete one after a question', async () => {
    const fixes = exampleFixes();
    const drives = [new Date('2027-03-09T15:20:00Z').getTime(), began - 3_600_000];
    for (const drive of drives) {
      for (const { at, north, east, accuracy, speed, heading } of fixes) {
        keep(drive, {
          ms: at * 1000,
          north,
          east,
          accuracy,
          speed: speed ?? null,
          heading: heading ?? null,
        });
      }
    }
    await open('/driving');
    // The newest is on the page.
    expect(screen.getByText('I dag 12:00')).toBeOnTheScreen();
    await press('round-tag');
    await wait(400);
    header('Era rundor');
    expectAccessible();
    await press(`round-${String(drives[1])}-remove`);
    await press('keeps');
    expect(recordedDrives()).toHaveLength(2);
    await press(`round-${String(drives[1])}-remove`);
    await press('removes');
    await wait(400);
    expect(recordedDrives()).toEqual([{ id: drives[0], lasted: 1125 }]);
    await press('rounds-close');
    await wait(400);
    expect(screen.getByText('I går 16:20')).toBeOnTheScreen();
    await press('round-tag');
    await wait(400);
    await press('round-example');
    await wait(400);
    header('Kör er vanliga runda');
    expect(screen.getByText('Exempel')).toBeOnTheScreen();
  });
});

describe('the replay', () => {
  it('goes through its chapters with the words of each, and then lets the learner drive', async () => {
    await open('/driving/replay');
    header('Din högersväng');
    expect(orders()).toMatchObject({ kind: 'story', plays: true });
    await sceneTells({
      kind: 'story',
      jumps: 0,
      chapter: 2,
      chain: chain('done', 'missed', 'missed', 'done'),
      over: false,
    });
    header('Hit tittade du aldrig');
    expect(screen.getByLabelText('Över axeln, missad')).toBeOnTheScreen();
    await sceneTells({ kind: 'story', jumps: 0, chapter: 4, chain: whole, over: true });
    header('Så gör du nästa gång');
    expect(screen.getByText(/3 kap. 26 §/u)).toBeOnTheScreen();
    expectAccessible();
    await press('drive-it');
    header('Nu svänger du höger');
    expect(orders()).toMatchObject({ kind: 'try', plays: false, look: 'ahead' });
  });

  it('follows the learner’s looks in their own turn, and says how it went', async () => {
    await open('/driving/replay');
    await sceneTells({ kind: 'story', jumps: 0, chapter: 4, chain: whole, over: true });
    await press('drive-it');
    // The arrow does nothing before the car has set off.
    await fireEvent(screen.getByTestId('link-signal'), 'pressIn');
    await press('go');
    expect(orders()).toMatchObject({ plays: true, signals: false });
    await fireEvent(screen.getByTestId('link-side'), 'pressIn');
    expect(orders()).toMatchObject({ look: 'sideRight' });
    await wait(1_000);
    expect(orders()).toMatchObject({ look: 'ahead' });
    await fireEvent(screen.getByTestId('link-signal'), 'pressIn');
    expect(orders()).toMatchObject({ signals: true });

    const { run } = orders();
    const ends = { kind: 'try', run, knows: false, ended: 'stopped', over: true } as const;
    // What the scene still says of a turn before this one counts no more.
    await sceneTells({ ...ends, run: run - 1, chain: whole });
    header('Nu svänger du höger');
    await sceneTells({ ...ends, chain: chain('missed', 'done', 'missed', 'done') });
    header('Hit tittade du aldrig');
    await press('drive-it-again');
    expect(orders()).toMatchObject({ kind: 'try', run: run + 1, plays: false, signals: false });
    await sceneTells({ ...ends, run: run + 1, ended: 'turned', chain: whole });
    header('Nu såg du allt');
  });
});
