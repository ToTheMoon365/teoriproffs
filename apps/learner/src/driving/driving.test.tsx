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
import { showLearner } from './sketch';
import { standAfter, stages } from './stages';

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
  showLearner('onTheWay');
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
  it('leads from the last drive to its replay', async () => {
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

  it('has the road to the driving test under it, with the next drive and its one goal', async () => {
    await open('/driving');
    expect(screen.getByLabelText(/Du kör 11 av 30 moment själv/u)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Manövrering, 6 av 6' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Halka, 0 av 3' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', {
        name: 'Nästa körning: Svänga i korsning. Titta över höger axel innan du blinkar.',
      }),
    ).toBeOnTheScreen();
    await press('stage-of-next');
    await wait(600);
    pageIs('/driving/stage');
    header('Stad');
    expect(screen.getByText('Med påminnelse')).toBeOnTheScreen();
    expectAccessible();
    // Only the stage of the next drive leads on to it.
    await press('prepare-drive');
    await wait(600);
    pageIs('/driving/before');
  });

  it('shows a learner who has never driven an example, and the first moment of all', async () => {
    await open('/driving');
    await press('sketch-switch');
    await wait(100);
    expect(screen.getByText('Så blir er repris')).toBeOnTheScreen();
    expect(screen.queryByTestId('traffic-eye-card')).toBeNull();
    expect(screen.getByLabelText(/Du kör 0 av 30 moment själv/u)).toBeOnTheScreen();
    await press('next-drive');
    await wait(600);
    header('Sitta rätt och kolla bilen');
    expect(screen.getAllByText('Råd')).toHaveLength(3);
    expect(screen.getByText('4 kap. 10 §')).toBeOnTheScreen();
  });
});

describe('a drive', () => {
  /** From the door to the page on which the two say how it went. */
  async function drive() {
    await press('prepare-drive');
    await wait(600);
    await press('ready');
    await wait(400);
    await press('go-drive');
    await wait(600);
    await press('end-drive');
    await wait(600);
    pageIs('/driving/answers');
  }
  /** Each of the two chooses an answer, the learner first. */
  async function answer(mine: string, theirs: string) {
    await press(`grade-${mine}`);
    await press('answer');
    await press(`grade-${theirs}`);
    await press('answer');
    await wait(600);
  }

  it('gives both the same steps from their own seat, each with its law or as advice', async () => {
    await open('/driving/before');
    header('Svänga i korsning');
    expect(screen.getByText('Backspegel, höger spegel, döda vinkeln.')).toBeOnTheScreen();
    expect(screen.getByText('3 kap. 26 § och 65 §')).toBeOnTheScreen();
    expect(screen.queryByText('Råd')).toBeNull();
    await press('seat-them');
    expect(screen.getByText('Titta du också. Säg stopp om eleven inte ser dem.')).toBeOnTheScreen();
    expect(screen.getByText('4 kap. 7 §')).toBeOnTheScreen();
    expect(screen.getByText('Råd')).toBeOnTheScreen();
    expectAccessible();
  });

  it('stays silent on the way, asks the learner first, and hides that answer from the supervisor', async () => {
    await open('/driving');
    await press('prepare-drive');
    await wait(600);
    await press('ready');
    await wait(400);
    header('Innan ni rullar');
    expect(screen.getByText('Hen räknas som förare. Beviset är med.')).toBeOnTheScreen();
    await press('go-drive');
    await wait(600);
    header('Nu kör ni');
    expect(screen.getByText('Skiss: kameran är inte på.')).toBeOnTheScreen();
    await press('end-drive');
    await wait(600);
    header('Hur gick det?');
    expect(screen.getByTestId('answer')).toBeDisabled();
    expectAccessible();
    await press('grade-alone');
    await press('answer');
    header('Vad såg du?');
    expect(screen.getByTestId('grade-alone')).not.toBeChecked();
    expect(screen.getByTestId('answer')).toBeDisabled();
    await press('grade-reminded');
    await press('answer');
    await wait(600);
    pageIs('/driving/replay');
    // The end of the drive follows the replay.
    await press('close-replay');
    await wait(600);
    pageIs('/driving/result');
    header('Ni ser olika på det');
    expect(screen.getByLabelText('Du: Själv')).toBeOnTheScreen();
    expect(screen.getByLabelText('Din handledare: Med påminnelse')).toBeOnTheScreen();
    expect(screen.getByText('Samma mål nästa gång')).toBeOnTheScreen();
    expectAccessible();
  });

  it('asks whether the phone saw right, and believes the learner', async () => {
    await open('/driving/result');
    expect(screen.getByText('Telefonen såg 1 av 3 blickar')).toBeOnTheScreen();
    expect(screen.getByLabelText('Över axeln, missad')).toBeOnTheScreen();
    await press('phone-wrong');
    expect(screen.getByLabelText('Över axeln, inte än')).toBeOnTheScreen();
    expect(screen.getByText(/Då räknas de inte/u)).toBeOnTheScreen();
    // The door says so too, and tells nobody off for a look that they made.
    await press('end-result');
    await wait(600);
    pageIs('/driving');
    expect(screen.getByText('Telefonen missade två blickar')).toBeOnTheScreen();
    expect(screen.queryByText('Hit tittade du aldrig')).toBeNull();
  });

  it('is done when both have said alone after two drives, and the road goes on', async () => {
    await open('/driving');
    for (const now of ['Själv en gång', 'Momentet är klart']) {
      await drive();
      await answer('alone', 'alone');
      await press('close-replay');
      await wait(600);
      header('Ni ser lika på det');
      expect(screen.getByText(now)).toBeOnTheScreen();
      await press('end-result');
      await wait(600);
      pageIs('/driving');
    }
    expect(screen.getByLabelText(/Du kör 12 av 30 moment själv/u)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Nästa körning: Rondell/u })).toBeOnTheScreen();
    // The sketch has no replay of a roundabout.
    await drive();
    await answer('helped', 'alone');
    pageIs('/driving/result');
    expect(screen.queryByTestId('phone-saw')).toBeNull();
    expect(screen.getByText('Samma mål nästa gång')).toBeOnTheScreen();
  });
});

describe('the moments', () => {
  it('are 30, and each stands once', () => {
    const all = stages.flatMap(({ moments }) => [...moments]);
    expect(all).toHaveLength(30);
    expect(new Set(all).size).toBe(30);
  });

  it('stand as the lower of the two answers says', () => {
    expect(standAfter('new', 'alone', 'reminded')).toBe('reminded');
    expect(standAfter('once', 'helped', 'alone')).toBe('helped');
    expect(standAfter('reminded', 'alone', 'alone')).toBe('once');
    expect(standAfter('once', 'alone', 'alone')).toBe('done');
    expect(standAfter('done', 'alone', 'alone')).toBe('done');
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
