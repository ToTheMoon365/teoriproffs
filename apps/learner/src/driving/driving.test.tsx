// The pages of Övningskörning (EP-024) through the app's router: the list of
// the drives, the page of one with its places, a drive that is recorded, and
// the example of the learner's looks. The map and the 3D world are stand-ins,
// which say what the test lets them say (map.ts and world.ts).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { useKeepAwake } from 'expo-keep-awake';
import Storage from 'expo-sqlite/kv-store';
import {
  AppState,
  BackHandler,
  Linking,
  StyleSheet,
  type AppStateStatus,
  type ViewStyle,
} from 'react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import * as releases from '../content/releases';
import { deleteStoresFromDevice } from '../store/StoreProvider';
import { accessibilityProblems, expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { holdPedal, letGoOfPedal } from '../test/drives';
import { must } from '../test/must';
import { takeHaptics } from '../test/haptics';
import { letMapDraw, mapSays, mapTold, takeOrders } from '../test/map';
import * as toComputer from '../tester/toComputer';
import { isHeard, letPhone, takePhoneAlong } from '../test/phone';
import { filmContent, filmSays, filmTold } from '../test/round';
import { releaseOfTestPackage, wait } from '../test/situations';
import { plain } from '../test/tester';
import { told } from '../test/world';

import {
  marks,
  pointOn,
  roadKinds,
  stepAt,
  type RoadKind,
  type RoadPack,
  type SignPack,
} from '@teoriproffs/simulator/route';
import type { LinkState, ReplayOrders, ReplayState } from './chapters';
import { noAnswers } from './record/answers';
import {
  closeDrives,
  drives,
  drivesFile,
  feltOf,
  fixesOf,
  forget,
  keep,
  recordedDrives,
} from './record/drives';
import { endRecording } from './record/recorder';
import * as areas from './route/areas';
import example from './route/example.json';
import { signsAt } from './route/knowHow';
import { exerciseAt, theoryAt } from './route/lessons';
import { placePictures } from './route/placePictures';
import { exampleFelt, exampleFixes, follow, judged } from './route/round';
import { stopsOf } from './route/stops';

/** The test package has signs of its own, and the first of them is the one with this code here. */
function hasSign(code: string): void {
  const [first, ...others] = testRelease.roadSigns;
  const sign = { ...must(first), id: `test-sign-${code}` };
  jest
    .spyOn(releases, 'bundledReleases')
    .mockReturnValue([{ ...testRelease, roadSigns: [sign, ...others] }]);
}

/** A sign that somebody photographed on the way of the example, so many metres along it, with its face to the car. */
function photographed(code: string, along: number): SignPack {
  const { roads, ways } = follow(undefined);
  const [here, next] = [along, along + 5].map((far) => pointOn(roads, must(ways[0]), far));
  const { north, east } = roads.earthOf(must(here));
  const [up, right] = [must(next).y - must(here).y, must(next).x - must(here).x];
  const faces = (Math.round((Math.atan2(right, up) * 180) / Math.PI) + 540) % 360;
  const place = [north, east].map((degrees) => Math.round(degrees * 1e6));
  return {
    ...{ area: 'Test', day: '2027-03-01', credit: 'Mapillary', codes: [code] },
    signs: [0, ...place, faces, 2508].join(' '),
  };
}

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
/** Gives the page of the film its size, as the phone does, and waits until the film stands there. */
async function layOutFilm() {
  await wait(400);
  await fireEvent(screen.getByTestId('film-panel'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 214 } },
  });
  await wait(400);
}
const chain = (...states: LinkState[]): readonly LinkState[] => states;
const whole = chain('done', 'done', 'done', 'done');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2027, 2, 10, 13) });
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

/** Puts the example on the phone as a drive that began then, or a drive so many degrees north of it. */
function drove(began: Date, farther = 0): number {
  const drive = began.getTime();
  for (const { at, north, east, accuracy, speed, heading } of exampleFixes()) {
    keep(drive, {
      ms: at * 1000,
      north: north + farther,
      east,
      accuracy,
      speed: speed ?? null,
      heading: heading ?? null,
    });
  }
  return drive;
}
/** Presses the way back of the phone, which the newest of those who listen for it answers. */
function takeBacks() {
  let backs: (() => unknown)[] = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    const back = () => listener({ type: 'hardwareBackPress', timeStamp: Date.now() });
    backs.push(back);
    return {
      remove: () => {
        backs = backs.filter((other) => other !== back);
      },
    };
  });
  return async () => {
    await act(async () => {
      backs.at(-1)?.();
      await Promise.resolve();
    });
    await wait(500);
  };
}
const goesTo = async (drive: number) => {
  await act(async () => {
    router.replace({ pathname: '/driving/round', params: { drive: String(drive) } });
    await Promise.resolve();
  });
  await wait(600);
};
const labelsOf = (id: RegExp) =>
  screen.getAllByTestId(id).map(({ props }) => String(props.accessibilityLabel));

describe('the door of the practice drives', () => {
  it('TC-APP-429 offers the first drive, and an example until they have one', async () => {
    await open('/driving');
    header('Er första körning');
    expect(screen.getByRole('button', { name: 'Starta körning' })).toBeOnTheScreen();
    // The example stands where their last drive will be.
    await wait(1000);
    expect(labelsOf(/^example$/u)).toEqual([
      'Se ett exempel. Påhittad körning. 2 saker att öva på',
    ]);
    expect(screen.getByText('© OpenStreetMap contributors, Trafikverket')).toBeOnTheScreen();
    expectAccessible();
    await press('example');
    await wait(600);
    pageIs('/driving/round');
    header('Exempel');
    // Nobody drove it, and the page says so.
    expect(screen.getByText('Påhittad körning')).toBeOnTheScreen();
    // There is nothing to name or to delete.
    expect(screen.queryByTestId('edit')).toBeNull();
  });

  it('TC-APP-430 shows the last drives, and all of them month by month, the newest first', async () => {
    drove(new Date(2026, 11, 28, 9, 5));
    drove(new Date(2026, 11, 29, 9, 5));
    drove(new Date(2026, 11, 30, 9, 5));
    drove(new Date(2027, 2, 9, 16, 20));
    drove(new Date(2027, 2, 10, 11));
    await open('/driving');
    header('Era körningar');
    expect(screen.getByText('5 körningar, 51,7 km')).toBeOnTheScreen();
    const last = [
      'I dag 11:00–11:18. 10,4 km på 18 minuter',
      'I går 16:20–16:38. 10,3 km på 18 minuter',
      '30 dec. 09:05–09:23. 10,3 km på 18 minuter',
      '29 dec. 09:05–09:23. 10,3 km på 18 minuter',
    ];
    expect(labelsOf(/^drive-\d/u)).toEqual(last);
    // The example has done its work, and outside the maps of the app nothing is judged.
    expect(screen.queryByTestId('example')).toBeNull();
    header('Tidigare');
    expectAccessible();
    await fireEvent.press(screen.getByRole('button', { name: 'Visa alla 4' }));
    expect(labelsOf(/^drive-\d/u)).toEqual([...last, '28 dec. 09:05–09:23. 10,3 km på 18 minuter']);
    header('Mars');
    header('December 2026');
    expectAccessible();
  });

  it('TC-APP-430 shows the last drive on its map, and in short how each one went', async () => {
    const pack = example.pack as unknown as RoadPack;
    jest.spyOn(areas, 'areaOf').mockReturnValue({ file: 'example', pack });
    const first = drove(new Date(2027, 2, 9, 7));
    drove(new Date(2027, 2, 10, 8));
    await open('/driving');
    await wait(1000);
    expect(screen.getByText('© OpenStreetMap contributors, Trafikverket')).toBeOnTheScreen();
    // Around it stand the places that say most of the drive.
    const around = Object.entries(placePictures).flatMap(([kind, picture]) =>
      screen.root?.queryAll(({ props }) => props.source === picture).length === 0 ? [] : [kind],
    );
    expect(around).toEqual(expect.arrayContaining(['ring', 'ringTwo', 'joins', 'signals']));
    expect(labelsOf(/^drive-\d/u)).toEqual([
      'I dag 08:00–08:18. 10,5 km på 18 minuter. 2 saker att öva på',
      'I går 07:00–07:18. 10,5 km på 18 minuter. 2 saker att öva på',
    ]);
    expectAccessible();
    await press(`drive-${String(first)}`);
    await wait(600);
    header('9 mars 2027');
    // The map had the wrong limit. What they say of a drive counts in the list too.
    await press('practise-1');
    await wait(400);
    await press('place-wrong');
    await wait(400);
    await act(async () => {
      router.back();
      await Promise.resolve();
    });
    await wait(600);
    expect(labelsOf(/^drive-\d/u)).toEqual([
      'I dag 08:00–08:18. 10,5 km på 18 minuter. 2 saker att öva på',
      'I går 07:00–07:18. 10,5 km på 18 minuter. En sak att öva på',
    ]);
  });

  it('TC-APP-431 sends a drive to the computer at home when the tester asks for it', async () => {
    const drive = drove(new Date(2027, 2, 10, 11));
    const sent = jest
      .spyOn(toComputer, 'sendDrive')
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    await open(`/driving/round?drive=${String(drive)}`);
    expect(sent).not.toHaveBeenCalled();
    await press('sends-drive');
    expect(sent).toHaveBeenCalledWith(drive);
    expect(screen.getByText('Datorn har körningen.')).toBeOnTheScreen();
    await press('sends-drive');
    expect(screen.getByText(/^Datorn svarar inte/u)).toBeOnTheScreen();
  });

  it('TC-APP-432 gives a drive a name, and deletes one after a question', async () => {
    const drive = drove(new Date(2027, 2, 10, 11));
    drove(new Date(2027, 2, 9, 16, 20));
    await open('/driving');
    await press(`drive-${String(drive)}`);
    await wait(600);
    header('10 mars 2027');
    await press('edit');
    await wait(400);
    expectAccessible();
    await fireEvent.changeText(screen.getByTestId('drive-name'), ' Till mormor ');
    await press('save-name');
    await wait(400);
    header('Till mormor');
    expect(screen.getByText('10 mars 2027')).toBeOnTheScreen();
    await act(async () => {
      router.back();
      await Promise.resolve();
    });
    await wait(600);
    expect(labelsOf(/^drive-\d/u)[0]).toBe('Till mormor. I dag 11:00–11:18, 10,4 km på 18 minuter');

    await press(`drive-${String(drive)}`);
    await wait(600);
    await press('edit');
    await wait(400);
    await press('remove-drive');
    await press('keeps');
    await wait(400);
    expect(recordedDrives()).toHaveLength(2);
    await press('edit');
    await wait(400);
    await press('remove-drive');
    header('Ta bort körningen?');
    await press('removes');
    await wait(600);
    pageIs('/driving');
    expect(labelsOf(/^drive-\d/u)).toEqual(['I går 16:20–16:38. 10,4 km på 18 minuter']);
    expect(fixesOf(drive)).toEqual([]);
  });
});

describe('the page of a drive', () => {
  it('TC-APP-433 says when it was and what there is to practise, and then shows every place as a picture', async () => {
    await open('/driving/round');
    expect(screen.getByLabelText('Start 16:01, framme 16:20')).toBeOnTheScreen();
    expect(screen.getByText('10,5 km på 19 minuter')).toBeOnTheScreen();
    // Whoever waits at a red light drives right, and the page says so.
    expect(screen.getByText('2 stopp vid trafikljus räknas inte.')).toBeOnTheScreen();
    expect(labelsOf(/^practise-\d/u)).toEqual([
      'Över hastighetsgränsen. Bildradiogatan, 44 sekunder. Som mest 40 km/h där gränsen är 30.',
      'Hård inbromsning. Från 65 till 24 km/h på ett par sekunder. Vad hände?',
    ]);
    expect(labelsOf(/^met-/u)).toEqual([
      'Rondell. 6 gånger. Gick bra',
      'Korsning. 10 gånger',
      'Sväng. 11 gånger',
      'Filbyte. 2 gånger',
      'Påfart och avfart. 4 gånger. Gick bra',
      'Gående och cyklister. 33 gånger',
      'Längs vägen. 9 gånger',
    ]);
    // Where a roundabout is, the sign of giving way stands too.
    expect(labelsOf(/^way-sign-/u)).toEqual([
      'Väjningsplikt, 7 gånger',
      'Övergångsställe, 17 gånger',
      'Huvudled, 4,4 km',
      'Högst 30, 0,9 km',
      'Högst 50, 4,1 km',
      'Högst 70, 2,6 km',
      'Högst 80, 2,5 km',
      'Rondell, 6 gånger',
      'Busshållplats, 2 gånger',
      'Avfart, 2 gånger',
    ]);
    expect(labelsOf(/^moment-/u)).toEqual([
      'Rondell med ett körfält, 5 av 5 gick bra',
      'Rondell med två körfält, 1 av 1 gick bra',
      'Trafikljus, 6 gånger',
      // They came in beside the others, where no phone knows whether they gave way.
      'Väjningsplikt, 1 gång',
      'Högerregeln, 1 gång',
      'T-korsning med högerregeln, 2 gånger',
      'Huvudled, 4,4 km',
      'Högersväng, 5 gånger',
      'Vänstersväng, 6 gånger',
      'Påfart, 2 av 2 gick bra',
      'Avfart, 2 gånger',
      'Övergångsställe, 18 gånger',
      'Cykelpassage, 15 gånger',
      'Hållplats, 2 gånger',
      'Farthinder, 5 gånger',
      'Parkering, 2 gånger',
      'Hastighet. 94 % av tiden höll ni gränsen.',
      'Inbromsning. 23 av 24 inbromsningar var mjuka.',
    ]);
    // What the phone cannot see is the teacher's.
    expect(
      screen.getByText(/^Speglar, blinkers och placering ser inte telefonen/u),
    ).toBeOnTheScreen();
    // The map has only what there is to practise.
    expect(labelsOf(/^pin-\d/u)).toEqual(['Över hastighetsgränsen', 'Hård inbromsning']);
    expect(screen.queryAllByTestId(/^sign-\d/u)).toHaveLength(0);
    expect(screen.getByText('© OpenStreetMap contributors, Trafikverket')).toBeOnTheScreen();
    expectAccessible();
  });

  it('TC-APP-433 lets each press through the way behind the car, which reaches over the page above it', async () => {
    await open('/driving/round');
    for (const [i, place] of screen.getAllByTestId(/^met-/u).entries()) {
      await fireEvent(place, 'layout', {
        nativeEvent: { layout: { x: 0, y: 200 * i, width: 393, height: 190 } },
      });
    }
    // On a phone it took every press on what there is to practise.
    expect(screen.getByTestId('driven-way').props.pointerEvents).toBe('none');
  });

  it('TC-APP-434 opens a kind of place with what one does there and its places, and a place with its street', async () => {
    await open('/driving/round');
    await press('moment-ring');
    await wait(400);
    pageIs('/driving/moment');
    header('Rondell med ett körfält');
    expect(screen.getByText('5 gånger på rundan. 5 av 5 gick bra.')).toBeOnTheScreen();
    // The knowledge stands on the page itself, step by step, each with its provision.
    const steps = within(screen.getByTestId('steps'));
    expect(steps.getByText('Släpp fram dem i rondellen')).toBeOnTheScreen();
    expect(steps.getAllByText(/ kap\. /u).map(({ props }) => plain(props.children))).toEqual(
      ['15', '22', '65', '61'].map((section) => `3 kap. ${section} §`),
    );
    expect(labelsOf(/^place-1$/u)).toEqual(['Musikvägen. Andra utfarten. Som lägst 14 km/h.']);
    expectAccessible();
    await press('place-1');
    await wait(400);
    header('Rondell på Musikvägen');
    const sheet = within(screen.getByTestId('place-sheet'));
    expect(sheet.getByText('Andra utfarten. Som lägst 14 km/h.')).toBeOnTheScreen();
    expectAccessible();
    // The street itself, as they came to it, shows a sign that the map lacks.
    const opens = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await press('place-street');
    expect(opens).toHaveBeenCalledWith(
      expect.stringMatching(
        /^https:\/\/www\.google\.com\/maps\/@\?api=1&map_action=pano&viewpoint=57\.6\d{5},11\.9\d{5}&heading=\d{1,3}$/u,
      ),
    );
  });

  it('TC-APP-434 drives through the place by itself, and on from the step that one presses', async () => {
    await open('/driving/moment?kind=ring');
    expect(labelsOf(/^step-\d/u)).toEqual([
      'Steg 1 av 4: Sakta ner',
      'Steg 2 av 4: Släpp fram dem i rondellen',
      'Steg 3 av 4: Titta, sedan blinka',
      'Steg 4 av 4: Kör ut sakta',
    ]);
    expect(screen.getByTestId('step-1')).toBeSelected();
    await wait(4_000);
    expect(screen.getByTestId('step-2')).toBeSelected();
    await press('step-4');
    expect(screen.getByTestId('step-4')).toBeSelected();
    // It rests while one looks at it, and goes on from there.
    await press('lens');
    expect(screen.getByTestId('lens')).toHaveAccessibleName('Spela filmen');
    await wait(20_000);
    expect(screen.getByTestId('step-4')).toBeSelected();
    await press('lens');
    expect(screen.getByTestId('lens')).toHaveAccessibleName('Pausa filmen');
    // After the last step it begins again.
    await wait(9_000);
    expect(screen.getByTestId('step-1')).toBeSelected();
  });

  it.each([
    ['theory', '/book/lesson'],
    ['film', '/simulator/practice'],
    ['practice', '/simulator/practice'],
  ])('TC-APP-436 leads from a moment to its %s', async (door, address) => {
    jest.replaceProperty(theoryAt, 'ring', '1-1');
    // An exercise with an introduction, whose film shows how one does it.
    jest.replaceProperty(exerciseAt, 'ring', 'test-exercise-5-1');
    await open('/driving/round');
    await press('moment-ring');
    await wait(400);
    expectAccessible();
    await press(`door-${door}`);
    await wait(600);
    pageIs(address);
  });

  it('TC-APP-434 goes from one type of the same main kind to another on its page', async () => {
    await open('/driving/moment?kind=ring');
    expect(screen.getByTestId('type-ring')).toBeChecked();
    await press('type-ringTwo');
    header('Rondell med två körfält');
    expect(screen.getByText('Välj fil i god tid')).toBeOnTheScreen();
    expect(screen.getByTestId('type-ring')).not.toBeChecked();
    expectAccessible();
  });

  it('TC-APP-436 leads from the sign of a place to its own sheet among the road signs', async () => {
    jest.replaceProperty(signsAt, 'ring', ['01']);
    await open('/driving/moment?kind=ring');
    header('Skylten');
    const { name, meaning } = must(
      releaseOfTestPackage().roadSigns.find(({ id }) => id === 'test-sign-01'),
    );
    expect(labelsOf(/^sign-/u)).toEqual([`${name.sv}. ${meaning.sv}`]);
    await press('sign-test-sign-01');
    await wait(600);
    pageIs('/signs/group');
    expect(within(screen.getByTestId('sign-sheet')).getByText(name.sv)).toBeOnTheScreen();
  });

  it('TC-APP-436 opens a sign that they met in its own sheet among the road signs', async () => {
    hasSign('d3');
    await open('/driving/round');
    await press('way-sign-d3');
    await wait(600);
    pageIs('/signs/group');
    expect(screen.getByTestId('sign-sheet')).toBeOnTheScreen();
  });

  it('TC-APP-434 says of a step without a provision that it is advice', async () => {
    await open('/driving/moment?kind=park');
    const steps = within(screen.getByTestId('steps'));
    expect(steps.getAllByText(/ kap\. /u).length).toBeGreaterThan(0);
    expect(steps.getByText('Råd')).toBeOnTheScreen();
  });

  it('TC-APP-434 shows the traffic lights, whether they had to wait, and what red and yellow mean', async () => {
    await open('/driving/round');
    await press('moment-signals');
    await wait(400);
    // How that went the phone cannot know, because it sees no colour. So it says only how often.
    expect(screen.getByText('6 gånger på rundan.')).toBeOnTheScreen();
    // The meaning of the lights is in another law than the rest, and each step names its own.
    expect(screen.getByLabelText('Trafikförordningen (1998:1276) 3 kap. 19 §')).toBeOnTheScreen();
    expect(screen.getByLabelText('Vägmärkesförordningen (2007:90) 3 kap. 6 §')).toBeOnTheScreen();
    await press('place-1');
    await wait(400);
    expect(screen.getByRole('header', { name: /^Trafikljus på /u })).toBeOnTheScreen();
    const sheet = within(screen.getByTestId('place-sheet'));
    expect(
      sheet.getByText(/^Ni (stod still i \d+ sekunder|körde igenom utan att stanna)\.$/u),
    ).toBeOnTheScreen();
    expectAccessible();
  });

  it('TC-APP-461 shows where they changed lanes, to which side and how fast, and how one does it', async () => {
    await open('/driving/round');
    await press('met-lanes');
    await wait(400);
    pageIs('/driving/moment');
    header('Filbyte');
    expect(screen.getByText('2 gånger på rundan.')).toBeOnTheScreen();
    expect(labelsOf(/^step-\d/u)).toEqual([
      'Steg 1 av 5: Kolla linjen',
      'Steg 2 av 5: Titta, sedan blinka',
      'Steg 3 av 5: Byt när det är fritt',
      'Steg 4 av 5: Blinkers av',
      'Steg 5 av 5: Tillbaka till höger',
    ]);
    header('Här bytte ni fil');
    const [out, back] = labelsOf(/^place-\d$/u);
    expect(out).toMatch(/^\S.+\. Till vänster, i \d\d km\/h\.$/u);
    expect(back).toMatch(/^\S.+\. Till höger, i \d\d km\/h\.$/u);
    expectAccessible();
    await press('place-1');
    await wait(400);
    expect(screen.getByRole('header', { name: /^Filbyte på /u })).toBeOnTheScreen();
    const sheet = within(screen.getByTestId('place-sheet'));
    expect(sheet.getByText('3 kap. 43 §')).toBeOnTheScreen();
    // Whether they looked and signalled no phone knows, so nothing says that it went well.
    expect(sheet.queryByText(/gick bra/u)).toBeNull();
    expectAccessible();
  });

  it('TC-APP-461 says when the phone could not tell where they changed lanes, and what helps', async () => {
    const pack = example.pack as unknown as RoadPack;
    jest.spyOn(areas, 'areaOf').mockReturnValue({ file: 'example', pack });
    await open('/driving/round');
    expect(screen.queryByText(/^Filbytena kunde appen inte se/u)).toBeNull();
    // A phone that did not feel how the car turned, and whose headings are poor.
    const drive = drove(new Date(2027, 2, 10, 9));
    await open(`/driving/round?drive=${String(drive)}`);
    expect(follow(drive).changes).toBeUndefined();
    expect(labelsOf(/^met-/u)).not.toContain('Filbyte. 2 gånger');
    expect(screen.getByText(/^Filbytena kunde appen inte se/u)).toBeOnTheScreen();
  });

  it('TC-APP-433 says how much was in a town, on country roads and in car parks', async () => {
    await open('/driving/round');
    const grounds = within(screen.getByTestId('grounds'));
    const shares = grounds.getAllByText(/min$/u);
    expect(shares.map(({ props }) => String(props.children))).toEqual(['13 min', '3 min', '3 min']);
    for (const ground of ['Stad', 'Landsväg', 'Parkering']) {
      expect(grounds.getByText(new RegExp(`^${ground}`, 'u'))).toBeOnTheScreen();
    }
  });

  it('TC-APP-437 believes the two in the car, who saw the sign on the street', async () => {
    await open('/driving/round');
    await press('practise-1');
    await wait(400);
    header('Över hastighetsgränsen');
    const sheet = within(screen.getByTestId('place-sheet'));
    expect(
      sheet.getByText('Bildradiogatan, 44 sekunder. Som mest 40 km/h där gränsen är 30.'),
    ).toBeOnTheScreen();
    // The curve shows the same as the words: how fast, and for how long.
    const curve = within(screen.getByTestId('over-limit', { includeHiddenElements: true }));
    expect(curve.getByText('40 km/h', { includeHiddenElements: true })).toBeTruthy();
    expect(curve.getByText('44 sekunder', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('3 kap. 17 §')).toBeOnTheScreen();
    await press('place-wrong');
    await wait(400);
    expect(labelsOf(/^practise-\d/u)).toHaveLength(1);
    expect(labelsOf(/^moment-speed/u)).toEqual(['Hastighet. 100 % av tiden höll ni gränsen.']);
    expect(labelsOf(/^pin-\d/u)).toEqual(['Hård inbromsning']);
  });

  it('TC-APP-437 asks why they braked, because only they know, and each answer has its own rule', async () => {
    await open('/driving/round');
    await press('practise-2');
    await wait(400);
    header('Hård inbromsning');
    expect(screen.getByText('3 kap. 14 §')).toBeOnTheScreen();
    await press('reason-walker');
    expect(screen.getByTestId('reason-walker')).toBeChecked();
    expect(screen.getByText('3 kap. 61 §')).toBeOnTheScreen();
    expectAccessible();
  });

  it('TC-APP-437 blames nobody for the right-hand rule before they have said that no sign stands there', async () => {
    await open('/driving/round');
    expect(labelsOf(/^practise-\d/u).join()).not.toMatch(/högerregel/iu);
    await press('ask-signs');
    await wait(400);
    header('Fanns det en skylt här?');
    expect(
      screen.getByText('Kartan visar ingen. Utan skylt gäller högerregeln, och ni kom i 46 km/h.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Se Musikvägen i Google Maps' })).toBeOnTheScreen();
    expect(screen.getByText('3 kap. 18 §')).toBeOnTheScreen();
    expectAccessible();
    await press('sign-no');
    await wait(400);
    expect(screen.queryByTestId('ask-signs')).toBeNull();
    expect(labelsOf(/^moment-(rightHand|tRight)$/u)).toEqual([
      'Högerregeln, 1 gång',
      'T-korsning med högerregeln, 0 av 1 gick bra',
    ]);
    await press('practise-1');
    await wait(400);
    header('Högerregeln på Musikvägen');
    expect(screen.getByText('27 m')).toBeOnTheScreen();
    // They can take it back, and the app does not ask again.
    await press('place-wrong');
    await wait(400);
    expect(screen.queryByText('Högerregeln på Musikvägen')).toBeNull();
    expect(screen.queryByTestId('ask-signs')).toBeNull();
  });

  it('TC-APP-437 remembers a sign on the next drive there, and what was not right on its own drive', async () => {
    const pack = example.pack as unknown as RoadPack;
    jest.spyOn(areas, 'areaOf').mockReturnValue({ file: 'example', pack });
    const [first, second] = [drove(new Date(2027, 2, 9, 7)), drove(new Date(2027, 2, 10, 8))];
    await open(`/driving/round?drive=${String(first)}`);
    await press('ask-signs');
    await wait(400);
    await press('sign-yes');
    await wait(400);
    expect(screen.queryByTestId('ask-signs')).toBeNull();
    await press('practise-1');
    await wait(400);
    await press('place-wrong');
    await wait(400);
    await goesTo(second);
    header('10 mars 2027');
    expect(screen.queryByTestId('ask-signs')).toBeNull();
    expect(labelsOf(/^moment-speed/u)).toEqual(['Hastighet. 94 % av tiden höll ni gränsen.']);
    await goesTo(first);
    header('9 mars 2027');
    expect(labelsOf(/^moment-speed/u)).toEqual(['Hastighet. 100 % av tiden höll ni gränsen.']);
  });

  it('TC-APP-438 shows only the way where the app has no map', async () => {
    const drive = drove(new Date(2027, 2, 10, 11));
    await open(`/driving/round?drive=${String(drive)}`);
    header('10 mars 2027');
    expect(screen.getByLabelText('Start 11:00, framme 11:18')).toBeOnTheScreen();
    expect(screen.getByText('Kartan saknas här. Rutten finns kvar.')).toBeOnTheScreen();
    expect(screen.queryByTestId('to-practise')).toBeNull();
    expectAccessible();
  });

  it('TC-APP-438 goes to the list when the drive is gone', async () => {
    await open('/driving/round?drive=1');
    pageIs('/driving');
  });
});

describe('the map of a drive', () => {
  let back: ReturnType<typeof takeBacks>;
  beforeEach(() => {
    letMapDraw(true);
    back = takeBacks();
  });
  afterEach(() => {
    letMapDraw(false);
  });
  /** A finger on the picture of the speed, so many dp from its start, and the places that it moves on to. */
  const looksAt = async (x: number, ...on: readonly number[]) => {
    const finger = createGestureController('pace-gesture');
    await act(() => {
      finger.begin({ x });
      finger.activate({ x });
      for (const next of on) finger.update({ x: next });
      finger.end({ x: on.at(-1) ?? x });
    });
  };

  it('TC-APP-454 keeps the finished map, so that the pages have it at once the next time', async () => {
    const pack = example.pack as unknown as RoadPack;
    jest.spyOn(areas, 'areaOf').mockReturnValue({ file: 'example', pack });
    const drive = drove(new Date(2027, 2, 10, 8));
    const draws = () =>
      mapSays(async ({ onPicture, track }) => {
        await onPicture?.('data:image/jpeg;base64,AAAA', track.of);
      });
    const opensIt = async () => {
      await press(`drive-${String(drive)}`);
      await wait(600);
    };
    const kept = () => drives().getAllSync('SELECT place FROM pictures', []);
    await open('/driving');
    await wait(1000);
    await draws();
    await opensIt();
    expect(mapTold().still).toBe(false);
    await draws();
    expect(kept()).toHaveLength(2);
    await screen.unmount();

    await open('/driving');
    // The round map needs no web part now, and the page of the drive only to look closer.
    expect(mapTold).toThrow('No map');
    await opensIt();
    expect(mapTold().still).toBe(true);
    forget(drive);
    expect(kept()).toHaveLength(0);
  });

  describe('in the list of the earlier drives', () => {
    /** The app has a map where the example is, and none farther north. */
    beforeEach(() => {
      const pack = example.pack as unknown as RoadPack;
      jest
        .spyOn(areas, 'areaOf')
        .mockImplementation(([first]) =>
          must(first).north > 58 ? undefined : { file: 'example', pack },
        );
    });
    const gives = (picture: string) =>
      mapSays(async ({ onPicture, track }) => {
        await onPicture?.(picture, track.of);
      });
    const seen = (picture: string) =>
      screen.root?.queryAll(
        ({ props }) => (props.source as { uri?: string } | undefined)?.uri === picture,
      )[0];
    const draws = () => screen.queryByTestId('draws-small-maps', { includeHiddenElements: true });
    const opensList = async () => {
      await open('/driving');
      // The phone reads one drive after the other.
      await wait(2000);
    };

    it('TC-APP-479 draws the small maps one after the other, and has them at once the next time', async () => {
      const [first, second] = [3, 4, 5].map((day) => drove(new Date(2027, 2, day, 7)));
      await opensList();
      // The large map of the last drive comes first. Its picture takes its place, so the phone never draws two maps at a time.
      expect(mapTold().card.isSmall).toBeUndefined();
      await gives('data:,last');
      expect(draws()).toBeNull();
      await fireEvent(must(seen('data:,last')), 'loadEnd');
      expect(draws()).not.toBeNull();
      expect(mapTold()).toMatchObject({ card: { isSmall: true }, track: { of: String(second) } });
      await gives('data:,second');
      expect(seen('data:,second')).toBeDefined();
      expect(mapTold().track.of).toBe(String(first));
      await gives('data:,first');
      // Then there is nothing more to draw, and the web part goes.
      expect(draws()).toBeNull();
      expect(seen('data:,first')).toBeDefined();
      expectAccessible();
      await screen.unmount();

      await opensList();
      expect(mapTold).toThrow('No map');
      for (const name of ['last', 'second', 'first']) expect(seen(`data:,${name}`)).toBeDefined();
    });

    it('TC-APP-479 shows only the way where the app has no map, and names whose map the others are', async () => {
      drove(new Date(2027, 2, 6, 7));
      drove(new Date(2027, 2, 7, 7), 1);
      drove(new Date(2027, 2, 8, 7), 1);
      await opensList();
      // The last drive has no map, so the first of the list that has one is drawn at once.
      expect(mapTold().track.of).toBe(String(new Date(2027, 2, 6, 7).getTime()));
      expect(screen.getByText('© OpenStreetMap contributors, Trafikverket')).toBeOnTheScreen();
      await gives('data:,only');
      expect(draws()).toBeNull();
      expectAccessible();
    });

    it('TC-APP-479 has the way alone on a phone that cannot draw a map', async () => {
      letMapDraw(false);
      drove(new Date(2027, 2, 6, 9));
      drove(new Date(2027, 2, 7, 9));
      await opensList();
      expect(draws()).toBeNull();
      expect(mapTold).toThrow('No map');
      expect(labelsOf(/^drive-\d/u)).toHaveLength(2);
    });
  });

  it('TC-APP-477 shows a sign that somebody photographed, with who found it, and opens it among the road signs', async () => {
    const pack = example.pack as unknown as RoadPack;
    jest.spyOn(areas, 'areaOf').mockReturnValue({ file: 'example', pack });
    jest.spyOn(areas, 'signsOf').mockReturnValue(photographed('a19', 400));
    hasSign('a19');
    // The app follows a drive once, so this one is no other test's.
    const drive = drove(new Date(2027, 2, 12, 8));
    await open(`/driving/round?drive=${String(drive)}`);
    expect(labelsOf(/^way-sign-a/u)).toEqual(['Varning för djur, 1 gång']);
    // Whoever shows the signs of Mapillary shows its logo, with the way to its home page.
    const opens = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await fireEvent.press(
      screen.getByRole('link', { name: 'Skyltarna på fotona kommer från Mapillary' }),
    );
    expect(opens).toHaveBeenCalledWith('https://www.mapillary.com');
    await press('play-pill');
    await wait(500);
    expectAccessible();
    const post = must(mapTold().stops.find(({ picture }) => picture === 'sign-a19'));
    expect(post.along).toBeCloseTo(400, -1);
    await mapSays(({ onPlace }) => onPlace(post.id));
    await wait(600);
    pageIs('/signs/group');
    expect(screen.getByTestId('sign-sheet')).toBeOnTheScreen();
  });

  it('TC-APP-477 names nobody where the app has no signs from photographs', async () => {
    await open('/driving/round');
    expect(screen.queryByTestId('signs-by')).toBeNull();
    // Where a limit begins along the road the map knows, and there its sign stands.
    expect(mapTold().stops.map(({ picture }) => picture)).toContain('limit-80');
    expect(mapTold().stops.some(({ picture }) => picture.startsWith('sign-'))).toBe(false);
  });

  it('TC-APP-439 opens in full screen, and the way back closes it first', async () => {
    await open('/driving/round');
    expect(mapTold()).toMatchObject({ open: false, tilted: false });
    expect(mapTold().stops.length).toBeGreaterThan(30);
    expect(mapTold().pins.map(({ picture }) => picture)).toEqual(['limit-30', 'braking']);
    // The finger on the map of the page goes to the map, which says what it met.
    await fireEvent.press(screen.getByRole('button', { name: 'Öppna kartan' }), {
      nativeEvent: { locationX: 40, locationY: 80 },
    });
    expect(takeOrders()).toEqual([{ kind: 'tap', x: 40, y: 80 }]);
    await mapSays(({ onOpen }) => onOpen());
    await wait(500);
    expect(mapTold().open).toBe(true);
    expectAccessible();
    await press('tilt-map');
    expect(mapTold().tilted).toBe(true);
    await back();
    expect(mapTold()).toMatchObject({ open: false, tilted: false });
    pageIs('/driving/round');
  });

  it('TC-APP-440 shows the car, the speed, the street and the limit where a finger is on the speed', async () => {
    await open('/driving/round');
    takeOrders();
    await looksAt(12);
    const [order] = takeOrders();
    expect(order).toMatchObject({ kind: 'seek' });
    expect(screen.getByText(/^\d+ km\/h$/u)).toBeOnTheScreen();
    const { accessibilityValue } = screen.getByTestId('pace').props as {
      accessibilityValue: { text: string };
    };
    expect(accessibilityValue.text).toMatch(/^\d+ km\/h\. .+\. gränsen \d+$/u);
  });

  it('TC-APP-440 lets the car follow a finger that hurries, and stand where the finger lets go', async () => {
    await open('/driving/round');
    takeOrders();
    // The finger says where it is some twenty times a second, however often the phone feels it.
    await looksAt(10, ...Array.from({ length: 60 }, (_, i) => 11 + i), 10_000);
    const asked = takeOrders();
    expect(asked.length).toBeLessThan(6);
    expect(asked[0]).toMatchObject({ kind: 'seek' });
    expect(asked.at(-1)).toEqual({ kind: 'seek', second: 1123 });
  });

  it('TC-APP-439 comes nearer and goes farther away with a button, shows everything, and finds the car again', async () => {
    await open('/driving/round');
    // On the page itself the map is small, and a press on it opens it.
    expect(screen.queryByTestId('map-tools')).toBeNull();
    await press('play-pill');
    await wait(500);
    takeOrders();
    await press('zoom-in');
    await press('zoom-out');
    await fireEvent.press(screen.getByRole('button', { name: 'Visa hela kartan' }));
    expect(takeOrders()).toEqual([
      { kind: 'zoom', by: 1 },
      { kind: 'zoom', by: -1 },
      { kind: 'sees', what: 'drive' },
    ]);
    // A finger has taken the map away from the car, which drives on.
    await mapSays(({ onFree }) => onFree(true));
    expectAccessible();
    await fireEvent.press(screen.getByRole('button', { name: 'Följ bilen' }));
    expect(takeOrders()).toEqual([{ kind: 'sees', what: 'car' }]);
    await mapSays(({ onFree }) => onFree(false));
    expect(screen.getByRole('button', { name: 'Visa hela kartan' })).toBeOnTheScreen();
  });

  it('TC-APP-441 lets the car drive the way again from the side, and stops for a finger', async () => {
    await open('/driving/round');
    takeOrders();
    // One press opens the map in full screen and lets the car go.
    await press('play-pill');
    await wait(500);
    expect(mapTold()).toMatchObject({ open: true, tilted: true });
    expect(takeOrders()).toEqual([{ kind: 'play', on: true, from: null }]);
    expect(screen.getByRole('button', { name: 'Pausa' })).toBeOnTheScreen();
    await mapSays(({ onMoves }) => onMoves(12));
    expect(screen.getByText(/^\d+ km\/h$/u)).toBeOnTheScreen();
    // Past its end the last second of the drive stands.
    await looksAt(10_000);
    expect(takeOrders()).toEqual([{ kind: 'seek', second: 1123 }]);
    expect(screen.getByRole('button', { name: 'Spela upp körningen' })).toBeOnTheScreen();
    // What the map said before it heard of the finger comes late, and changes nothing.
    const { children } = screen.getByTestId('speed-now').props as { children: unknown };
    await mapSays(({ onMoves }) => onMoves(12));
    expect(screen.getByTestId('speed-now').props).toMatchObject({ children });
    await press('play-drive');
    await mapSays(({ onMoves }) => onMoves(12));
    expect(screen.getByTestId('speed-now').props).not.toMatchObject({ children });
    await mapSays(({ onRests }) => onRests());
    expect(screen.getByRole('button', { name: 'Spela upp körningen' })).toBeOnTheScreen();
  });

  it('TC-APP-441 has its button before the map is drawn, and opens the film when it is', async () => {
    letMapDraw('later');
    await open('/driving/round');
    await press('play-pill');
    // A ring turns in the button, and one can change one's mind.
    expect(screen.getByTestId('play-pill')).toBeBusy();
    expect(screen.getByTestId('play-waits')).toBeOnTheScreen();
    expectAccessible();
    await press('play-pill');
    expect(screen.getByTestId('play-pill')).not.toBeBusy();
    await press('play-pill');
    expect(mapTold().open).toBe(false);
    await mapSays(({ onReady }) => onReady());
    await wait(500);
    expect(mapTold()).toMatchObject({ open: true, tilted: true });
    expect(takeOrders()).toEqual([{ kind: 'play', on: true, from: null }]);
    await back();
    expect(screen.getByTestId('play-pill')).not.toBeBusy();
  });

  it('TC-APP-439 begins with the map again when it has said nothing for long', async () => {
    letMapDraw('later');
    await open('/driving/round');
    letMapDraw(true);
    await wait(15_000);
    expect(screen.queryByTestId('open-map')).toBeNull();
    await wait(6000);
    expect(screen.getByTestId('open-map')).toBeOnTheScreen();
    // The new map hears what the page tells it.
    await press('play-pill');
    expect(takeOrders()).toEqual([{ kind: 'play', on: true, from: null }]);
  });

  it('TC-APP-441 goes from place to place, and shows one main kind of them alone', async () => {
    await open('/driving/round');
    await press('play-pill');
    await wait(500);
    const all = mapTold().stops.length;
    expect(labelsOf(/^kind-/u)).toEqual([
      'Alla',
      'Hastighet, 1',
      'Inbromsning, 1',
      'Rondell, 6',
      // Three main roads begin without a sign on the way, so nothing stands there.
      'Korsning, 13',
      'Sväng, 10',
      'Filbyte, 2',
      'Påfart och avfart, 4',
      'Gående och cyklister, 16',
      'Längs vägen, 9',
    ]);
    await press('kind-rings');
    expect(screen.getByTestId('kind-rings')).toBeSelected();
    expect(mapTold().stops).toHaveLength(6);
    expect(mapTold().few).toBe(true);
    takeOrders();
    await press('stop-next');
    const [first] = mapTold().stops;
    expect(takeOrders()).toMatchObject([{ kind: 'go' }]);
    // The card says which place it is: first the main kind, and then the type of it.
    expect(first?.picture).toBe('ring');
    expect(within(screen.getByTestId('told')).getByText('Rondell')).toBeOnTheScreen();
    expect(within(screen.getByTestId('told')).getByText(/^Ett körfält · /u)).toBeOnTheScreen();
    expect(screen.getByText('1 av 6')).toBeOnTheScreen();
    expectAccessible();
    await press('told');
    await wait(400);
    expect(screen.getByRole('header', { name: /^Rondell på /u })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('place-sheet-scrim', { includeHiddenElements: true }));
    await wait(400);
    await press('kind-rings');
    expect(mapTold().stops).toHaveLength(all);
  });

  it('TC-APP-433 has the ways on to a road and off it beside the motorway, by the name of what they drove', async () => {
    const round = judged(follow(undefined), noAnswers);
    /** The first road of each way off. */
    const off = round.places.flatMap(({ kind, way, to }) => {
      const steps = round.ways[way];
      return kind === 'leaves' && steps !== undefined
        ? [round.roads.step(stepAt(steps, to + 1)).road]
        : [];
    });
    expect(off).toHaveLength(2);
    /** The example's map with its great road as a motorway, and with other roads as the test says. */
    const mapWith = (kindOf: (road: number) => RoadKind | undefined) => {
      const pack = example.pack as unknown as RoadPack;
      const numbers = pack.roads.split(' ').map(Number);
      const great: Partial<Record<RoadKind, RoadKind>> = {
        trunk: 'motorway',
        trunkLink: 'motorwayLink',
      };
      for (let i = 0, road = 0; i < numbers.length; i += 5 + must(numbers[i + 4]), road += 1) {
        const kind = must(roadKinds[must(numbers[i])]);
        numbers[i] = roadKinds.indexOf(kindOf(road) ?? great[kind] ?? kind);
      }
      jest
        .spyOn(areas, 'areaOf')
        .mockReturnValue({ file: 'example', pack: { ...pack, roads: numbers.join(' ') } });
    };

    mapWith(() => undefined);
    await open(`/driving/round?drive=${String(drove(new Date(2027, 2, 9, 5)))}`);
    expect(labelsOf(/^met-(slips|great)/u)).toEqual([
      'Påfart och avfart. 4 gånger. Gick bra',
      'Motorväg. 2,7 km',
    ]);
    expect(labelsOf(/^moment-(joins|leaves|motorway)/u)).toEqual([
      'Påfart, 2 av 2 gick bra',
      'Avfart, 2 gånger',
    ]);
    await press('play-pill');
    await wait(500);
    expect(labelsOf(/^kind-(slips|great)/u)).toEqual(['Påfart och avfart, 4', 'Motorväg, 2']);

    // Whoever leaves it at a crossroads has only driven on to it.
    mapWith((road) => (off.includes(road) ? 'primary' : undefined));
    await goesTo(drove(new Date(2027, 2, 10, 5)));
    expect(labelsOf(/^met-(slips|great)/u)).toEqual([
      'Påfart. 2 gånger. Gick bra',
      'Motorväg. 2,7 km',
    ]);
    await press('met-slips');
    await wait(400);
    header('Påfart');
  });

  it('TC-APP-439 opens the place of a sign and of a pin', async () => {
    await open('/driving/round');
    const ring = mapTold().stops.find(({ picture }) => picture === 'ring');
    if (ring === undefined) throw new Error('The example has no roundabout.');
    await mapSays(({ onPlace }) => onPlace(ring.id));
    await wait(400);
    expect(screen.getByRole('header', { name: /^Rondell på /u })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('place-sheet-scrim', { includeHiddenElements: true }));
    await wait(400);
    await mapSays(({ onNotice }) => onNotice(1));
    await wait(400);
    header('Hård inbromsning');
  });

  it('TC-APP-437 asks whether they had a lane of their own, and tells the rule that holds there', async () => {
    // On a map without its lights nobody knows who gives way where they come in beside the others on Sisjövägen.
    const pack = example.pack as unknown as RoadPack;
    const pairs = pack.marks.match(/\d+ \d+/gu) ?? [];
    const dark = pairs.filter((pair) => !/signals/iu.test(must(marks[Number(pair.split(' ')[1])])));
    const area = { file: 'example', pack: { ...pack, marks: dark.join(' ') } };
    jest.spyOn(areas, 'areaOf').mockReturnValue(area);
    const [first, second] = [drove(new Date(2027, 2, 9, 6)), drove(new Date(2027, 2, 10, 6))];
    const told = 'Ni kom in i en egen fil. Utan väjningsskylt har ni då ingen väjningsplikt.';
    const either =
      'Går er fil vidare som en egen fil, utan väjningsskylt, har ni ingen väjningsplikt. Annars väjer ni för dem på huvudleden.';
    /** The sheet of that turn, six kilometres from the start, says so. */
    const saysThere = async (words: string) => {
      const turns = mapTold().stops.filter(({ picture }) => picture === 'right');
      const turn = must(turns.find(({ along }) => along > 6000 && along < 6100));
      await mapSays(({ onPlace }) => onPlace(turn.id));
      await wait(400);
      header('Högersväng på Sisjövägen');
      const sheet = within(screen.getByTestId('place-sheet'));
      expect(sheet.getByText(words)).toBeOnTheScreen();
      expect(sheet.getByText(/^3 kap\. 21 §/u)).toBeOnTheScreen();
      expect(sheet.getByText('3 kap. 43 §')).toBeOnTheScreen();
      await press('place-close');
      await wait(400);
    };

    await open(`/driving/round?drive=${String(first)}`);
    await saysThere(either);
    await press('ask-signs');
    await wait(400);
    header('Fanns det en skylt här?');
    await press('sign-yes');
    await wait(400);
    header('Hade ni en egen fil här?');
    const question = within(screen.getByTestId('sign-sheet'));
    expect(question.getByText('Kartan visar ingen väjningsskylt.')).toBeOnTheScreen();
    expect(question.getByText(either)).toBeOnTheScreen();
    await press('sign-yes');
    await wait(400);
    expect(screen.queryByTestId('ask-signs')).toBeNull();
    await saysThere(told);
    // The next drive there knows it.
    await goesTo(second);
    expect(screen.queryByTestId('ask-signs')).toBeNull();
    await saysThere(told);
  });

  it.each([
    ['the page of the drive', '/driving/round', 'met-lanes'],
    ['nowhere', '/driving/moment?kind=changesLane', undefined],
  ])(
    'TC-APP-461 shows a change of lanes on the map for whoever came from %s',
    async (_, address, leads) => {
      await open(address);
      if (leads !== undefined) await press(leads);
      await wait(400);
      await press('place-2');
      await wait(400);
      // The car signals, but no phone knows whether they did.
      expect(
        screen.getByText('Bilen visar hur man blinkar. Telefonen ser inte om ni gjorde det.'),
      ).toBeOnTheScreen();
      takeOrders();
      await press('see-change');
      await wait(600);
      pageIs('/driving/round');
      const second = must(follow(undefined).changes?.[1]).at;
      // The car drives there from a little before it, and the map shows the changes of lanes alone.
      expect(takeOrders()).toEqual([{ kind: 'play', on: true, from: Math.round(second) - 5 }]);
      expect(mapTold()).toMatchObject({ open: true, tilted: true, few: true });
      expect(mapTold().stops.map(({ picture }) => picture)).toEqual([
        'changesLane',
        'changesLaneRight',
      ]);
      expect(screen.getByTestId('kind-lanes')).toBeSelected();
      // The way back closes the map, and it stays closed.
      await back();
      pageIs('/driving/round');
      expect(mapTold()).toMatchObject({ open: false, few: false });
      expect(takeOrders()).toEqual([{ kind: 'seek', second: null }]);
    },
  );

  it('TC-APP-471 shows a roundabout with its lanes, and takes their word for the one that they took', async () => {
    await open('/driving/moment?kind=ringTwo');
    expect(labelsOf(/^place-1$/u)).toEqual([
      'Näsetvägen. Inre filen. Andra utfarten. Ni stannade.',
    ]);
    await press('place-1');
    await wait(400);
    const sheet = within(screen.getByTestId('place-sheet'));
    expect(sheet.getByText('Vilken fil hade ni i rondellen?')).toBeOnTheScreen();
    expect(screen.getByTestId('ring-lane-inner')).toBeChecked();
    expect(sheet.getByText(/^Telefonen såg det på er väg\./u)).toBeOnTheScreen();
    // The lane comes first, before who gives way and the turn signal.
    expect(sheet.getAllByText(/ kap\. /u).map(({ props }) => String(props.children))).toEqual(
      ['25', '22', '65'].map((section) => `3 kap. ${section} §`),
    );
    expectAccessible();
    await press('ring-lane-outer');
    await wait(400);
    expect(screen.getByTestId('ring-lane-outer')).toBeChecked();
    expect(screen.getByTestId('ring-lane-inner')).not.toBeChecked();
    expect(sheet.getByText('Tack! Nu visar kartan er fil.')).toBeOnTheScreen();
    expect(sheet.getByText(/^Yttre filen\. Andra utfarten\./u)).toBeOnTheScreen();
  });

  it('TC-APP-473 asks how many lanes a roundabout has where the map does not know, and takes their word', async () => {
    const { id } = must(
      stopsOf(judged(follow(undefined), noAnswers)).find(({ places }) =>
        places.some(({ place }) => place.kind === 'ring' && place.knownBy === undefined),
      ),
    );
    await open('/driving/round');
    await mapSays(({ onPlace }) => onPlace(id));
    await wait(400);
    header('Rondell på Marconigatan');
    const sheet = within(screen.getByTestId('place-sheet'));
    expect(sheet.getByText('Hur många körfält har rondellen?')).toBeOnTheScreen();
    expect(sheet.getByText(/^Troligen ett körfält\. Andra utfarten\./u)).toBeOnTheScreen();
    expect(
      sheet.getByText('Kartan vet inte, så appen gissar. Ert svar gäller varje gång ni kör här.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('ring-count-one')).toBeChecked();
    expect(screen.getByTestId('ring-count-two')).not.toBeChecked();
    expect(screen.queryByTestId('ring-lane-inner')).toBeNull();
    expect(screen.queryByTestId('ring-count-wrong')).toBeNull();
    expect(accessibilityProblems(screen.getByTestId('place-sheet'))).toEqual([]);

    // With two lanes it has another name, and there is a lane that they took.
    await press('ring-count-two');
    await wait(400);
    header('Rondell med två körfält på Marconigatan');
    expect(screen.queryByTestId('ring-count-two')).toBeNull();
    expect(sheet.getByText('Vilken fil hade ni i rondellen?')).toBeOnTheScreen();
    expect(mapTold().track.said).toMatch(/t[io]-/u);

    // One press takes it back.
    expect(sheet.getByText('Rondellen har bara ett körfält')).toBeOnTheScreen();
    await press('ring-count-wrong');
    await wait(400);
    header('Rondell på Marconigatan');
    expect(sheet.getByText(/^Andra utfarten\./u)).toBeOnTheScreen();
    expect(screen.queryByTestId('ring-lane-inner')).toBeNull();
    expect(sheet.queryByText('Hur många körfält har rondellen?')).toBeNull();
    expect(sheet.getByText('Rondellen har två körfält')).toBeOnTheScreen();
  });

  it('TC-APP-473 lets the page go with a roundabout to its other type', async () => {
    await open('/driving/moment?kind=ringTwo');
    await press('place-1');
    await wait(400);
    expectAccessible();
    await press('ring-count-wrong');
    await wait(400);
    header('Rondell på Näsetvägen');
    await press('place-close');
    await wait(400);
    header('Rondell med ett körfält');
    // It is the only type now, so there is nothing to choose from.
    expect(screen.queryByTestId('type-ringTwo')).toBeNull();
  });

  it('TC-APP-468 shows a roundabout on the map from well before it', async () => {
    await open('/driving/moment?kind=ringTwo');
    await press('place-1');
    await wait(400);
    takeOrders();
    await press('see-ring');
    await wait(600);
    pageIs('/driving/round');
    const { places, ways } = judged(follow(undefined), noAnswers);
    const ring = must(places.find((place) => place.kind === 'ring' && place.took !== undefined));
    const [order] = takeOrders();
    expect(order).toMatchObject({ kind: 'play', on: true });
    const from = order?.kind === 'play' ? (order.from ?? 0) : 0;
    const there = must(must(ways[ring.way]).moments.find(({ at }) => at >= from));
    // One often waits before a roundabout, so it is some way before it and not some seconds.
    expect(ring.from - there.along).toBeGreaterThan(110);
    expect(ring.from - there.along).toBeLessThan(136);
    expect(mapTold()).toMatchObject({ open: true, tilted: true, few: true });
    expect(screen.getByTestId('kind-rings')).toBeSelected();
  });

  it('TC-APP-439 gives way to the simple map when the phone cannot draw it', async () => {
    await open('/driving/round');
    await mapSays(({ onLost }) => onLost());
    expect(screen.queryByTestId('open-map')).toBeNull();
    // Without the map there is nothing to drive on.
    expect(screen.queryByTestId('play-pill')).toBeNull();
    expect(screen.getAllByTestId(/^pin-\d/u)).toHaveLength(2);
  });
});

describe('the film of a drive', () => {
  it('TC-APP-442 shows the whole drive from its map, and stands still only at what the map is sure of', async () => {
    await open('/driving/film');
    await layOutFilm();
    pageIs('/driving/film');
    header('Er runda');
    const { scene } = filmContent();
    expect(scene.whole).toBe(true);
    expect(scene.stops.map(({ kind }) => kind).sort()).toEqual(['braked', 'fast']);
    expect(screen.getByText('© OpenStreetMap contributors, Trafikverket')).toBeOnTheScreen();
    await filmSays({ chapter: 1, passed: 6 });
    header('Det här mötte ni');
    await filmSays({ chapter: 1, words: 1, passed: 6 });
    header('Här körde ni 40 km/h');
    expect(screen.getByText('3 kap. 17 §')).toBeOnTheScreen();
    expectAccessible();
    // One goes to a part of it, and stops it with a finger on the picture.
    await press('film-part-3');
    expect(filmTold().orders).toMatchObject({ chapter: 2, plays: true });
    await press('film');
    expect(filmTold().orders.plays).toBe(false);
    // The whole drive has nothing to drive again.
    await filmSays({ chapter: 3, words: 1, over: true });
    expect(screen.queryByTestId('film-drive')).toBeNull();
    await press('film-done');
    pageIs('/driving');
  });

  it('TC-APP-442 shows one place, and lets the learner drive it again with the brake', async () => {
    await open('/driving/round');
    await press('practise-1');
    await wait(400);
    await press('watch-place');
    await layOutFilm();
    const { scene } = filmContent();
    expect(scene).toMatchObject({ whole: false, stops: [{ kind: 'fast', limit: 30 }] });
    header('Här körde ni 40 km/h');
    await filmSays({ chapter: 1, over: true });
    header('Tänk om en boll rullar ut');
    expect(screen.getByText('Räknat på torr väg och en sekund att reagera.')).toBeOnTheScreen();

    await press('film-drive');
    header('Håll 30 här');
    expect(filmTold().orders.again).toMatchObject({ tries: 1, brakes: false });
    expectAccessible();
    await holdPedal('brake');
    expect(filmTold().orders.again?.brakes).toBe(true);
    await letGoOfPedal('brake');
    expect(filmTold().orders.again?.brakes).toBe(false);

    // The words never say that the ball comes. The learner has to see it.
    await filmSays({ again: { tries: 1, now: 'sees' } });
    header('Håll 30 här');
    takeHaptics();
    const hit = { kind: 'hit', speed: 40, still: 32 } as const;
    await filmSays({ again: { tries: 1, now: 'over', end: hit } });
    header('Bollen var där före dig');
    expect(takeHaptics()).toEqual(['warning']);
    expect(screen.queryByTestId('brake')).toBeNull();

    await press('film-once-more');
    expect(filmTold().orders.again).toMatchObject({ tries: 2, brakes: false });
    // What the film said of the drive before is no longer true.
    header('Håll 30 här');
    takeHaptics();
    const stopped = { kind: 'stopped', speed: 29, room: 5, reacted: 0.6 } as const;
    await filmSays({ again: { tries: 2, now: 'over', end: stopped } });
    header('Du hann stanna!');
    expect(
      screen.getByText('Bilen stod 5 meter före bollen. Foten kom efter 0,6 sekunder.'),
    ).toBeOnTheScreen();
    expect(takeHaptics()).toEqual(['success']);
    expectAccessible();
    await press('film-done');
    pageIs('/driving/round');
  });

  it('TC-APP-442 has somebody from the right only when they have said that no sign stands there', async () => {
    await open('/driving/round');
    await press('ask-signs');
    await wait(400);
    // The question itself has no film.
    expect(screen.queryByTestId('watch-place')).toBeNull();
    await press('sign-no');
    await wait(400);
    await press('practise-1');
    await wait(400);
    await press('watch-place');
    await layOutFilm();
    expect(filmContent().scene.stops).toMatchObject([
      { kind: 'couldNotStop', waits: 'rightHand', name: 'Musikvägen' },
    ]);
    header('Ni kom i 46 km/h');
    await filmSays({ chapter: 2, over: true });
    header('Tänk om någon kom från höger');
    expect(screen.getByText('3 kap. 18 §')).toBeOnTheScreen();
    expect(
      screen.getByText('Bilen är påhittad. Appen vet inte vem som var där.'),
    ).toBeOnTheScreen();
    await press('film-drive');
    header('Håll bandet före korsningen');
    await filmSays({ again: { tries: 1, now: 'sees' } });
    header('Kommer någon från höger?');
    await filmSays({ again: { tries: 1, now: 'waits' } });
    header('Vänta, den kör först');
    await filmSays({ again: { tries: 1, now: 'free' } });
    header('Fritt!');
    const waited = { kind: 'waited', speed: 24, room: 3 } as const;
    await filmSays({ again: { tries: 1, now: 'over', end: waited } });
    header('Nu hann du!');
    expect(
      screen.getByText('Du kom i 24 km/h och stod still 3 meter före korsningen.'),
    ).toBeOnTheScreen();
    expectAccessible();
  });
});

describe('a drive', () => {
  const began = new Date(2027, 2, 10, 13).getTime();
  /** From the door to the page of the drive, with a yes to the recording when the app asks. */
  async function setOff() {
    await press('drive');
    await wait(400);
    if (screen.queryByTestId('consent-yes') !== null) {
      await press('consent-yes');
    }
    await wait(600);
  }

  it('TC-APP-443 asks once for a yes, before it records and before the phone asks', async () => {
    await open('/driving');
    await press('drive');
    await wait(400);
    header('Får appen spela in era körningar?');
    expect(screen.getByText('Var ni kör och hur fort')).toBeOnTheScreen();
    expect(screen.getByText('Ingen annan får den, inte vi heller.')).toBeOnTheScreen();
    expect(screen.getByText('Varje körning går att ta bort när ni vill.')).toBeOnTheScreen();
    expectAccessible();
    await press('consent-no');
    await wait(400);
    pageIs('/driving');
    expect(isHeard()).toBe(false);
    await setOff();
    pageIs('/driving/drive');
    expect(isHeard()).toBe(true);
    await press('end-drive');
    await wait(600);
    pageIs('/driving');
    // They have said yes, and from now on one press begins a drive.
    await press('drive');
    await wait(600);
    pageIs('/driving/drive');
    expect(screen.queryByTestId('consent-yes')).toBeNull();
  });

  it('TC-APP-444 says what has to be ready while the car still stands', async () => {
    await open('/driving');
    await setOff();
    const ready = ['Telefonen i hållaren', 'Handledaren bredvid, beviset med', 'Skylten bak'];
    for (const words of ready) expect(screen.getByText(words)).toBeOnTheScreen();
    expectAccessible();
    await takePhoneAlong(began, exampleFixes().slice(0, 4));
    header('Nu kör ni');
    expect(screen.getByText('Skylten bak')).toBeOnTheScreen();
    await takePhoneAlong(began, exampleFixes().slice(4, 40));
    for (const words of ready) expect(screen.queryByText(words)).toBeNull();
  });

  it('TC-APP-445 goes dark when nobody touches it, lights up at a touch, and has one button', async () => {
    await open('/driving');
    await setOff();
    const fixes = exampleFixes();
    await takePhoneAlong(began, fixes.slice(0, 40));
    const light = () => {
      const foot = must(screen.getByTestId('end-drive').parent ?? undefined);
      return StyleSheet.flatten(foot.props.style as ViewStyle | undefined)?.opacity;
    };
    await wait(5_500);
    await takePhoneAlong(began, fixes.slice(40, 41));
    expect(light()).toBe(1);
    await wait(600);
    expect(light()).toBe(0.14);
    expect(screen.getAllByRole('button').map(({ props }) => String(props.testID))).toEqual([
      'end-drive',
    ]);
    await press('driving-now');
    await takePhoneAlong(began, fixes.slice(41, 42));
    expect(light()).toBe(1);
    // Android gives a place only while the app is open on a screen that is on.
    expect(useKeepAwake).toHaveBeenCalled();
  });

  it('TC-APP-445 goes on when somebody presses the way back of the phone by mistake', async () => {
    const back = takeBacks();
    await open('/driving');
    await setOff();
    await takePhoneAlong(began, exampleFixes().slice(0, 200));
    await back();
    pageIs('/driving/drive');
    header('Nu kör ni');
    expect(isHeard()).toBe(true);
  });

  it('TC-APP-444 waits for a good place, stays silent on the way, and ends with their own round', async () => {
    const asked = jest.spyOn(globalThis, 'fetch');
    await open('/driving');
    await setOff();
    header('Snart kör ni');
    const fixes = exampleFixes();
    // An old place that the phone remembers, and one that may be a street wrong.
    await takePhoneAlong(began - 90_000, fixes.slice(0, 1));
    await takePhoneAlong(
      began - 2_000,
      fixes.slice(0, 2).map((fix) => ({ ...fix, accuracy: 60 })),
    );
    header('Snart kör ni');
    await takePhoneAlong(began, fixes);
    header('Nu kör ni');
    expect(screen.getByText('19 min · 10,4 km')).toBeOnTheScreen();
    expectAccessible();

    await press('end-drive');
    await wait(600);
    pageIs('/driving/round');
    header('10 mars 2027');
    expect(screen.getByLabelText('Start 13:00, framme 13:18')).toBeOnTheScreen();
    expect(isHeard()).toBe(false);
    expect(recordedDrives()).toEqual([
      expect.objectContaining({ id: began, lasted: 1123, name: undefined }),
    ]);
    expect(fixesOf(began)).toHaveLength(fixes.length);
    // Nothing of it has left the phone.
    expect(asked).not.toHaveBeenCalled();
    // The way back from a drive goes to the list, which has it.
    await act(async () => {
      router.back();
      await Promise.resolve();
    });
    await wait(600);
    pageIs('/driving');
    expect(labelsOf(/^drive-\d/u)).toHaveLength(1);
  });

  it('TC-APP-462 feels how the car turns, and so finds where it changed lanes', async () => {
    const pack = example.pack as unknown as RoadPack;
    jest.spyOn(areas, 'areaOf').mockReturnValue({ file: 'example', pack });
    await open('/driving');
    await setOff();
    // Another time than in the other tests, because the app follows each drive once.
    await takePhoneAlong(began + 5_000, exampleFixes(), exampleFelt());
    await press('end-drive');
    await wait(600);
    const drive = must(recordedDrives()[0]).id;
    const changes = follow(undefined).changes ?? [];
    expect(changes.map(({ side }) => side)).toEqual(['left', 'right']);
    expect(follow(drive).changes).toMatchObject(
      changes.map(({ side, from, to }) => ({
        side,
        from: expect.closeTo(from, -1.5),
        to: expect.closeTo(to, -1.5),
      })),
    );
    // What it felt is as personal as the places, and goes with them.
    expect(feltOf(drive).length).toBeGreaterThan(5_000);
    forget(drive);
    expect(feltOf(drive)).toEqual([]);
  });

  it('TC-APP-463 asks again when they said yes before it felt the turns of the car', async () => {
    Storage.setItemSync('driving.records', 'yes');
    await open('/driving');
    await press('drive');
    await wait(400);
    header('Får appen spela in era körningar?');
    expect(screen.getByText('Och hur bilen svänger. Bara medan ni kör.')).toBeOnTheScreen();
  });

  it('TC-APP-430 leaves the drive that they are on out of the list until they arrive', async () => {
    await open('/driving');
    await setOff();
    await takePhoneAlong(began, exampleFixes().slice(0, 200));
    await act(async () => {
      router.back();
      await Promise.resolve();
    });
    await wait(600);
    header('Er första körning');
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka till körningen' }));
    await wait(600);
    pageIs('/driving/drive');
    header('Nu kör ni');
  });

  it('TC-APP-446 says in a popup that a short drive was not kept, each time', async () => {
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
      header('Er första körning');
      expect(recordedDrives()).toEqual([]);
    }
  });

  it('TC-APP-446 takes a phone that lies still for no drive, however long it lies there', async () => {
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

  it('TC-APP-447 says what to do when the phone does not give its place', async () => {
    letPhone('never');
    await open('/driving');
    await setOff();
    header('Appen får inte se var ni är');
    expect(screen.getByText('Öppna inställningar')).toBeOnTheScreen();
    expectAccessible();
  });

  it('TC-APP-447 needs the exact place', async () => {
    letPhone('roughly');
    await open('/driving');
    await setOff();
    header('Appen behöver exakt plats');
  });

  it('TC-APP-447 tries again when they have turned on the place of the phone', async () => {
    letPhone('always', false);
    await open('/driving');
    await setOff();
    header('Platsen är avstängd');
    letPhone('always');
    await press('end-drive');
    await wait(100);
    header('Snart kör ni');
    expect(isHeard()).toBe(true);
  });

  it('TC-APP-447 drives with the satellites alone', async () => {
    letPhone('always', 'satellites');
    await open('/driving');
    await setOff();
    header('Snart kör ni');
    expect(isHeard()).toBe(true);
  });

  it('TC-APP-447 looks again by itself when they come back from the settings of the phone', async () => {
    const listeners = new Set<(state: AppStateStatus) => void>();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    });
    const opens = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    letPhone('never');
    await open('/driving');
    await setOff();
    header('Appen får inte se var ni är');
    await press('end-drive');
    expect(opens).toHaveBeenCalled();
    letPhone('always');
    await act(async () => {
      for (const listener of listeners) listener('active');
      await Promise.resolve();
    });
    await wait(100);
    header('Snart kör ni');
    expect(isHeard()).toBe(true);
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
