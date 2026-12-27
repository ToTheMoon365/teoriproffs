// The app's own 3D world, World.tsx, in a headless Chrome. The development
// server of the app gives it, as it does to a phone, and this file says what
// the app would say.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  RightOfWay,
  choicesIn,
  roadChoicesIn,
  seedOf,
  seedOnRoad,
  type AnyPlace,
  type Choice,
  type DriveTask,
  type Help,
  type RoadChoice,
  type RoadEvent,
  type RoadPlace,
  type Scene,
} from '@teoriproffs/simulator';
import { loadTestPackage } from '@teoriproffs/test-package';

import { Page } from './chrome.ts';
import { meterScript, type Picture } from './meter.ts';

const file = path.join(import.meta.dirname, '../../apps/learner/src/simulator/world/World.tsx');

export const views = ['above', 'behind', 'seat'] as const;
type View = (typeof views)[number];

/** What happens on a long road while the learner drives there. */
interface RoadTask {
  readonly place: RoadPlace;
  readonly event: RoadEvent;
}

/** What the app says of a drive of the learner (RideOrders in ride.ts). */
export interface Driven {
  readonly run: number;
  /** A drive through a roundabout, or one along a motorway or a country road. */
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

/** The situations of the test package, nine crossings, six roundabouts, five drives on a motorway and five on a country road, or those with these numbers. */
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
  const { place, to, traffic, walks } = situation;
  return { task: { place, to, traffic, walks }, seed: seedOf(traffic, number) };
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

/** The screen of a phone, in dp. */
const phone = { width: 393, height: 852 };

/** The words over the scene, and where the app's sheet and buttons lie on that phone, or on one so many times as large. */
const around = (larger: number) => ({
  covered: 196 * larger,
  floor: 220 * larger,
  bar: { side: 'right', from: 90 * larger, to: 319 * larger, wide: 66 * larger },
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
});

/** How the world is opened: on which port the server is, whether it shows still pictures only, and the rest as Screen in chrome.ts says. */
export interface Opening {
  readonly port: number;
  readonly still: boolean;
  readonly scale: number;
  /**
   * True for as many points in every picture. The world gets fewer when a phone
   * is slow, but never less than one for each dp (pace.ts). So each dp has one,
   * and the page is larger instead.
   */
  readonly steady?: boolean;
  readonly slow?: number;
  readonly free?: boolean;
  readonly soft?: boolean;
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
  private readonly around: object;
  private told: Told;
  /** How many drives of the learner have begun. */
  private drives = 1;

  private constructor(page: Page, around: object, told: Told) {
    this.page = page;
    this.around = around;
    this.told = told;
  }

  get faults(): readonly string[] {
    return this.page.faults;
  }

  /** Opens the world with a situation, and waits until it stands there. */
  static async open(
    situation: Situation,
    { port, still, scale, steady = false, slow = 1, free = false, soft = false }: Opening,
  ): Promise<World> {
    const told: Told = { ...begins(situation, 1), run: 0, still };
    const larger = steady ? scale : 1;
    const beside = around(larger);
    // This is how a DOM component of Expo SDK 58 gets its first properties, and how it calls the app.
    const initial = {
      EXPO_DOM_HOST_OS: 'android',
      initialProps: { names, props: { ...told, ...beside } },
    };
    const before = `${meterScript}
      meter.waits = ${String(soft)};
      window.heard = [];
      window.ReactNativeWebView = {
        injectedObjectJson: () => ${JSON.stringify(JSON.stringify(initial))},
        postMessage: (text) => {
          const { type, data } = JSON.parse(text);
          if (type === '$$native_action') window.heard.push(data.actionId);
        },
      };`;
    const address = `http://127.0.0.1:${String(port)}/_expo/@dom/World.tsx?file=${pathToFileURL(file).href}`;
    const page = await Page.open(address, {
      width: Math.round(phone.width * larger),
      height: Math.round(phone.height * larger),
      scale: scale / larger,
      slow,
      free,
      soft,
      before,
    });
    const world = new World(page, beside, told);
    await world.heard('onReady', 1);
    return world;
  }

  /** Tells the world something new, as the app does. */
  async tell(change: Partial<Told>): Promise<void> {
    this.told = { ...this.told, ...change };
    const detail = { type: '$$props', data: { names, props: { ...this.told, ...this.around } } };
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

  /** Shows so many seconds into the drive that is right by the rules. */
  async drivesTo(at: number): Promise<void> {
    await this.toTheLine();
    await this.drivesRight();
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

  /** Waits until so many pictures have been counted. */
  async counted(pictures: number): Promise<void> {
    await this.page.until(`meter.pictures.length >= ${String(pictures)}`);
  }

  /** Counts for a while what the pictures cost. */
  async measure(during: () => Promise<unknown>): Promise<Picture[]> {
    await this.page.run('meter.pictures = []; meter.on = true');
    await during();
    await this.page.run('meter.on = false');
    // The graphics chip says some pictures later how long it took.
    await this.page.until('meter.asked.length === 0', 3000);
    return (await this.page.run('meter.pictures')) as Picture[];
  }

  picture(to: string): Promise<void> {
    return this.page.picture(to);
  }

  close(): Promise<void> {
    return this.page.close();
  }
}
