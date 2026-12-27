// The app's own 3D world, World.tsx, in a headless Chrome. The development
// server of the app gives it, as it does to a phone, and this file says what
// the app would say.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  Drive,
  RightOfWay,
  RoadDrive,
  choicesIn,
  roadChoicesIn,
  seedOf,
  seedOnRoad,
  type AnyPlace,
  type Choice,
  type DriveTask,
  type Help,
  type MotorwayEvent,
  type RoadChoice,
  type RoadPlace,
  type Scene,
} from '@teoriproffs/simulator';
import { loadTestPackage } from '@teoriproffs/test-package';

import { Page } from './chrome.ts';
import { meterScript, type Picture } from './meter.ts';

const file = path.join(import.meta.dirname, '../../apps/learner/src/simulator/world/World.tsx');

export const views = ['above', 'behind', 'seat'] as const;
type View = (typeof views)[number];

/** What happens on a motorway while the learner drives there. */
interface RoadTask {
  readonly place: RoadPlace;
  readonly event: MotorwayEvent;
}

/** What the app says of a drive of the learner (RideOrders in ride.ts). */
export interface Driven {
  readonly run: number;
  /** A drive through a roundabout, or one along a motorway. */
  readonly task: DriveTask | RoadTask;
  readonly seed: number;
  readonly help: Help;
  readonly pressed: boolean;
  readonly brakes: boolean;
  readonly taps: readonly ('left' | 'right')[];
  readonly list: boolean;
  readonly chosen?: Choice | RoadChoice | undefined;
  readonly again?: { readonly run: number; readonly at: number };
  readonly sounds: boolean;
}

/**
 * A situation of the test package: with an order that the rules allow and one
 * that they do not, or with what the learner drives through.
 */
export interface Situation {
  readonly number: number;
  readonly scene: Scene<AnyPlace>;
  readonly right: readonly string[];
  readonly wrong: readonly string[];
  readonly drive?: Pick<Driven, 'task' | 'seed'>;
}

/** The situations of the test package, nine crossings, six roundabouts and five drives on a motorway, or those with these numbers. */
export function situations(numbers?: readonly number[]): Situation[] {
  return loadTestPackage()
    .situations.map((situation, index): Situation => {
      const { light, weather } = situation;
      const number = index + 1;
      if (situation.task !== 'order') {
        const scene = { place: situation.place, light, weather, roadUsers: [] };
        return { number, scene, right: [], wrong: [], drive: driveIn(situation, 0) };
      }
      const { place, roadUsers } = situation;
      const scene = { place, light, weather, roadUsers };
      const right = new RightOfWay(scene).order ?? [];
      return { number, scene, right, wrong: right.toReversed() };
    })
    .filter(({ number }) => numbers === undefined || numbers.includes(number));
}

/** What the learner drives through in a situation, with traffic of its own by its number. */
export function driveIn(
  situation: ({ readonly task: 'drive' } & DriveTask) | ({ readonly task: 'road' } & RoadTask),
  number: number,
): Pick<Driven, 'task' | 'seed'> {
  if (situation.task === 'road') {
    const { place, event } = situation;
    return { task: { place, event }, seed: seedOnRoad(event, number) };
  }
  const { place, to, traffic } = situation;
  return { task: { place, to, traffic }, seed: seedOf(traffic, number) };
}

/** What the app tells the world (StageProps in stage.ts). */
interface Told {
  readonly scene: Situation['scene'];
  readonly light: Scene['light'];
  readonly weather: Scene['weather'];
  readonly view: View;
  readonly phase: 'ask' | 'drive' | 'mistake' | 'solved';
  readonly order: readonly string[];
  readonly run: number;
  readonly drive: Driven | undefined;
  /** True for pictures that are the same each time: nothing moves in them. */
  readonly still: boolean;
}

/** What the app says when a situation begins. In a drive the learner stands at its start. */
function begins({ scene, drive }: Situation, run: number): Omit<Told, 'run' | 'still'> {
  return {
    scene,
    light: scene.light,
    weather: scene.weather,
    view: 'above',
    phase: 'ask',
    order: [],
    drive: drive && {
      ...drive,
      run,
      help: 2,
      pressed: false,
      brakes: false,
      taps: [],
      list: false,
      sounds: false,
    },
  };
}

/** The words over the scene, and where the app's sheet and buttons lie on a phone of 393 by 852 dp. */
const around = {
  covered: 196,
  floor: 220,
  bar: { side: 'right', from: 90, to: 319, wide: 66 },
  words: {
    you: 'Du',
    names: { taxi: 'Taxin', bus: 'Bussen', truck: 'Lastbilen', bike: 'Cyklisten' },
    first: {
      rightHand: 'Från höger',
      leftTurn: 'Mötande',
      giveWay: 'Huvudled',
      stop: 'Huvudled',
      roundabout: 'I rondellen',
    },
    youWait: 'Här väntar du',
    waits: 'Väntar här',
  },
  holds: false,
  sleeps: false,
};

/** When a drive by the rules has come to the line of its roundabout, in seconds. */
function atTheLine(task: DriveTask, options: Pick<Driven, 'seed' | 'help'>): number {
  const drive = new Drive(task, options);
  drive.letDrive({});
  while (drive.toLine > 1 && drive.ended === undefined) drive.step(1 / 60);
  return drive.seconds;
}

/** When a drive by the rules has come to where the learner has to decide on a road, in seconds. */
function happensOn(event: MotorwayEvent, options: Pick<Driven, 'seed' | 'help'>): number {
  const drive = new RoadDrive(event, options);
  drive.letDrive({});
  while (!drive.decides && drive.ended === undefined) drive.step(1 / 60);
  return drive.seconds;
}

/** What the world calls in the app. */
const names = [
  'onReady',
  'onPick',
  'onPlayed',
  'onDrive',
  'onSharpness',
  'onTurned',
  'onLost',
] as const;
type Name = (typeof names)[number];

export class World {
  private readonly page: Page;
  private told: Told;
  /** How many drives of the learner have begun. */
  private drives = 1;

  private constructor(page: Page, told: Told) {
    this.page = page;
    this.told = told;
  }

  get faults(): readonly string[] {
    return this.page.faults;
  }

  /** Opens the world with a situation, and waits until it stands there. */
  static async open(
    situation: Situation,
    { port, scale, slow, still }: { port: number; scale: number; slow: number; still: boolean },
  ): Promise<World> {
    const told: Told = { ...begins(situation, 1), run: 0, still };
    // This is how a DOM component of Expo SDK 58 gets its first properties, and how it calls the app.
    const initial = {
      EXPO_DOM_HOST_OS: 'android',
      initialProps: { names, props: { ...told, ...around } },
    };
    const before = `${meterScript}
      window.heard = [];
      window.ReactNativeWebView = {
        injectedObjectJson: () => ${JSON.stringify(JSON.stringify(initial))},
        postMessage: (text) => {
          const { type, data } = JSON.parse(text);
          if (type === '$$native_action') window.heard.push(data.actionId);
        },
      };`;
    const address = `http://127.0.0.1:${String(port)}/_expo/@dom/World.tsx?file=${pathToFileURL(file).href}`;
    const page = await Page.open(address, { scale, slow, before });
    const world = new World(page, told);
    await world.heard('onReady', 1);
    return world;
  }

  /** Tells the world something new, as the app does. */
  async tell(change: Partial<Told>): Promise<void> {
    this.told = { ...this.told, ...change };
    const detail = { type: '$$props', data: { names, props: { ...this.told, ...around } } };
    await this.page.run(
      `window.dispatchEvent(new CustomEvent('$$dom_event', { detail: ${JSON.stringify(detail)} }))`,
    );
  }

  /** Puts another situation in the world, and waits until it stands there. Gives how long it took, in milliseconds. */
  async become(situation: Situation): Promise<number> {
    const times = await this.times('onReady');
    // Two drives in the same place have the same scene, and the world stays as it is.
    const stays = JSON.stringify(situation.scene) === JSON.stringify(this.told.scene);
    const from = performance.now();
    this.drives += 1;
    await this.tell(begins(situation, this.drives));
    if (!stays) await this.heard('onReady', times + 1);
    return performance.now() - from;
  }

  /** Lets everyone drive in an order. */
  async drive(order: readonly string[]): Promise<void> {
    await this.tell({ phase: 'ask', order });
    await this.tell({ phase: 'drive', run: this.told.run + 1 });
  }

  /** What the world has been told of the learner's drive. */
  private get driven(): Driven {
    if (this.told.drive === undefined) throw new Error('The learner does not drive here.');
    return this.told.drive;
  }

  /** Says something new about the drive of the learner. */
  async say(change: Partial<Driven>): Promise<void> {
    await this.tell({ drive: { ...this.driven, ...change } });
  }

  /** A drive after the list, which stops where the learner has to decide. */
  async toTheLine(): Promise<void> {
    this.drives += 1;
    await this.say({ run: this.drives, list: true });
  }

  /** The drive that is right by the rules, worked out to its end. */
  async drivesRight(): Promise<void> {
    const { task } = this.driven;
    const choices: readonly { choice: Choice | RoadChoice; manner: object }[] =
      'event' in task ? roadChoicesIn(task.event) : choicesIn(task);
    const right = choices.find(({ manner }) => Object.keys(manner).length === 0);
    await this.say({ chosen: right?.choice });
  }

  /** Shows the learner's car where the situation begins: at the line of a roundabout, or where it happens on a road. */
  async whereItHappens(): Promise<void> {
    await this.toTheLine();
    await this.drivesRight();
    const { task, seed, help } = this.driven;
    const at =
      'event' in task ? happensOn(task.event, { seed, help }) : atTheLine(task, { seed, help });
    await this.say({ again: { run: 1, at } });
  }

  private async times(name: Name): Promise<number> {
    return Number(await this.page.run(`window.heard.filter((said) => said === '${name}').length`));
  }

  /** Waits until the world has called something in the app so many times. */
  async heard(name: Name, times: number): Promise<void> {
    await this.page.until(
      `window.heard?.filter((said) => said === '${name}').length >= ${String(times)}`,
    );
  }

  /** Counts for a while what the pictures cost. */
  async measure(during: () => Promise<unknown>): Promise<Picture[]> {
    await this.page.run('meter.pictures = []; meter.on = true');
    await during();
    return (await this.page.run('meter.on = false; meter.pictures')) as Picture[];
  }

  picture(to: string): Promise<void> {
    return this.page.picture(to);
  }

  close(): Promise<void> {
    return this.page.close();
  }
}
