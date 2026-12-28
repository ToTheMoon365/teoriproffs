// The sketch of Övningskörning (EP-024) through the app's router: from its door
// on Home to a drive, its replay and the learner's own turn. The 3D world is a
// stand-in, which says what the test lets it say (world.ts).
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
  it('leads from the last drive to its replay, and from what to practise to the simulator', async () => {
    await open('/driving');
    header('Kör. Se. Kör om.');
    // The numbers are made up, and the page says so.
    expect(screen.getByText('Exempel')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Höger axel 1 av 9/u)).toBeOnTheScreen();
    expectAccessible();
    await press('open-replay');
    await wait(600);
    pageIs('/driving/replay');
  });

  it('says what stands ready before a drive, stays silent during it, and then shows the replay', async () => {
    await open('/driving');
    await press('start-drive');
    await wait(400);
    header('Innan ni rullar');
    expect(screen.getByText('När du övar räknas hen som förare.')).toBeOnTheScreen();
    await press('go-drive');
    await wait(600);
    header('Nu kör ni');
    expect(screen.getByText('Skiss: kameran är inte på.')).toBeOnTheScreen();
    await press('end-drive');
    await wait(600);
    pageIs('/driving/replay');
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
