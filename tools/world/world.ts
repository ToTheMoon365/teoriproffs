// The app's own 3D world, World.tsx, in a headless Chrome. The development
// server of the app gives it, as it does to a phone, and this file says what
// the app would say.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { RightOfWay, type Scene } from '@teoriproffs/simulator';
import { loadTestPackage } from '@teoriproffs/test-package';

import { Page } from './chrome.ts';
import { meterScript, type Picture } from './meter.ts';

const file = path.join(import.meta.dirname, '../../apps/learner/src/simulator/world/World.tsx');

export const views = ['above', 'behind', 'seat'] as const;
type View = (typeof views)[number];

/** A situation of the test package, with an order that the rules allow and one that they do not. */
export interface Situation {
  readonly number: number;
  readonly scene: Scene;
  readonly right: readonly string[];
  readonly wrong: readonly string[];
}

/** The nine situations of the test package, or those with these numbers. */
export function situations(numbers?: readonly number[]): Situation[] {
  return loadTestPackage()
    .situations.map(({ place, light, weather, roadUsers }, index) => {
      const scene: Scene = { place, light, weather, roadUsers };
      const right = new RightOfWay(scene).order ?? [];
      return { number: index + 1, scene, right, wrong: right.toReversed() };
    })
    .filter(({ number }) => numbers === undefined || numbers.includes(number));
}

/** What the app tells the world (StageProps in stage.ts). */
interface Told {
  readonly scene: Scene;
  readonly light: Scene['light'];
  readonly weather: Scene['weather'];
  readonly view: View;
  readonly phase: 'ask' | 'drive' | 'mistake' | 'solved';
  readonly order: readonly string[];
  readonly run: number;
  /** True for pictures that are the same each time: nothing moves in them. */
  readonly still: boolean;
}

/** The screen of a phone, in dp. */
const phone = { width: 393, height: 852 };

/** The words over the scene, and where the app's sheet and buttons lie on that phone, or on one so many times as large. */
const around = (larger: number) => ({
  covered: 196 * larger,
  bar: { side: 'right', from: 90 * larger, to: 319 * larger, wide: 66 * larger },
  words: {
    you: 'Du',
    names: { taxi: 'Taxin', bus: 'Bussen', truck: 'Lastbilen', bike: 'Cyklisten' },
    first: {
      rightHand: 'Från höger',
      leftTurn: 'Mötande',
      giveWay: 'Huvudled',
      stop: 'Huvudled',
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
const names = ['onReady', 'onPick', 'onPlayed', 'onSharpness', 'onTurned', 'onLost'];

export class World {
  private readonly page: Page;
  private readonly around: object;
  private told: Told;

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
    { scene }: Situation,
    { port, still, scale, steady = false, slow = 1, free = false, soft = false }: Opening,
  ): Promise<World> {
    const told: Told = {
      scene,
      light: scene.light,
      weather: scene.weather,
      view: 'above',
      phase: 'ask',
      order: [],
      run: 0,
      still,
    };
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
  async become({ scene }: Situation): Promise<number> {
    const times = await this.times('onReady');
    const from = performance.now();
    await this.tell({
      scene,
      light: scene.light,
      weather: scene.weather,
      view: 'above',
      phase: 'ask',
      order: [],
    });
    await this.heard('onReady', times + 1);
    return performance.now() - from;
  }

  /** Lets everyone drive in an order. */
  async drive(order: readonly string[]): Promise<void> {
    await this.tell({ phase: 'ask', order });
    await this.tell({ phase: 'drive', run: this.told.run + 1 });
  }

  private async times(name: string): Promise<number> {
    return Number(await this.page.run(`window.heard.filter((said) => said === '${name}').length`));
  }

  /** Waits until the world has called something in the app so many times. */
  async heard(name: string, times: number): Promise<void> {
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
