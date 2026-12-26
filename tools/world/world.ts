// The app's own 3D world, World.tsx, in a headless Chrome. The development
// server of the app gives it, as it does to a phone, and this file says what
// the app would say.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { RightOfWay, isRoundabout, type Scene } from '@teoriproffs/simulator';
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

/** The nine crossings of the test package, or those with these numbers. */
export function situations(numbers?: readonly number[]): Situation[] {
  return loadTestPackage()
    .situations.flatMap((situation, index): Situation[] => {
      if (situation.task !== 'order' || isRoundabout(situation.place)) return [];
      const { place, light, weather, roadUsers } = situation;
      const scene: Scene = { place, light, weather, roadUsers };
      const right = new RightOfWay(scene).order ?? [];
      return [{ number: index + 1, scene, right, wrong: right.toReversed() }];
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

/** The words over the scene, and where the app's sheet and buttons lie on a phone of 393 by 852 dp. */
const around = {
  covered: 196,
  bar: { side: 'right', from: 90, to: 319, wide: 66 },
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
};

/** What the world calls in the app. */
const names = ['onReady', 'onPick', 'onPlayed', 'onSharpness', 'onTurned', 'onLost'];

export class World {
  private readonly page: Page;
  private told: Told;

  private constructor(page: Page, told: Told) {
    this.page = page;
    this.told = told;
  }

  get faults(): readonly string[] {
    return this.page.faults;
  }

  /** Opens the world with a situation, and waits until it stands there. */
  static async open(
    { scene }: Situation,
    { port, scale, slow, still }: { port: number; scale: number; slow: number; still: boolean },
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
