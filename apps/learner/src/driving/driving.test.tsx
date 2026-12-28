// The sketch of Övningskörning (EP-024) through the app's router: the round on
// its door, a place of it, a drive, and the example of the learner's looks. The
// 3D world is a stand-in, which says what the test lets it say (world.ts).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as releases from '../content/releases';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { releaseOfTestPackage, wait } from '../test/situations';
import { told } from '../test/world';

import type { LinkState, ReplayOrders, ReplayState } from './chapters';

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
  setDeviceLanguage('sv');
});

afterEach(() => {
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
    expect(screen.getByText('11 km · 19 min')).toBeOnTheScreen();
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
  it('begins with what the law asks for, stays silent on the way, and ends with the round', async () => {
    await open('/driving');
    await press('drive');
    await wait(400);
    header('Innan ni rullar');
    expect(screen.getByText('Hen räknas som förare. Beviset är med.')).toBeOnTheScreen();
    await press('go-drive');
    await wait(600);
    header('Nu kör ni');
    await press('end-drive');
    await wait(600);
    pageIs('/driving');
    header('Er runda');
    expect(screen.getByText('11 km på 19 minuter.')).toBeOnTheScreen();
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
