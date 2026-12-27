// Those who walk. The engine says where they are and how far they have come,
// and that says where their feet are.
import type { Road, WalkerLooks, WalkerNow } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { Gait, type Manner } from './gait';
import type { Models } from './models';
import { person, type Clothes, type Person } from './people';
import { shared } from './shared';

/** Somebody who walks in a scene. */
export interface Walks {
  readonly id: string;
  readonly looks: WalkerLooks;
  /** The road that they walk over, if they do. */
  readonly over?: { readonly road: Road } | undefined;
}

/** What they wear, and what is their own in how they walk. Nobody has the orange jacket of the cyclist. */
const people: Readonly<
  Record<WalkerLooks, readonly { clothes: Clothes; manner?: Partial<Manner> }[]>
> = {
  woman: [
    {
      clothes: {
        jacket: '#c9704f',
        trousers: '#2f3648',
        shoe: '#4a2f25',
        sole: '#2a1d18',
        hair: '#5a3622',
        skin: '#e3b292',
        lips: '#c06a5e',
        iris: '#3c2a1c',
      },
      manner: { swings: 0.85, rests: -1 },
    },
    {
      clothes: {
        jacket: '#3f6b57',
        scarf: '#d9694f',
        trousers: '#3a3230',
        shoe: '#1f1c1b',
        sole: '#14110f',
        hair: '#1f1713',
        skin: '#a8714e',
        lips: '#94473f',
        iris: '#2a1c14',
      },
      manner: { swings: 0.95 },
    },
  ],
  man: [
    {
      clothes: {
        jacket: '#3d6a8a',
        trousers: '#6b6256',
        shoe: '#e8e4da',
        sole: '#ffffff',
        hair: '#2a211c',
        skin: '#c99270',
        lips: '#a8675a',
        iris: '#2a1c14',
      },
      manner: { swings: 1.05 },
    },
    {
      clothes: {
        jacket: '#7a8450',
        trousers: '#2f3b4f',
        shoe: '#6b4a32',
        sole: '#3a2a1e',
        hair: '#a8794a',
        skin: '#e8bb9c',
        lips: '#bb6f62',
        iris: '#41607a',
      },
      manner: { rests: -1 },
    },
  ],
  child: [
    {
      clothes: {
        jacket: '#f0b429',
        trousers: '#3f638c',
        shoe: '#d8453b',
        sole: '#ffffff',
        hair: '#8a5a33',
        skin: '#edbd9d',
        lips: '#cc7468',
        iris: '#33506b',
      },
      manner: { straps: true },
    },
    {
      clothes: {
        jacket: '#5aa06a',
        trousers: '#4a4660',
        shoe: '#e9b23a',
        sole: '#ffffff',
        hat: '#3f6fa8',
        pack: '#c9553f',
        hair: '#2a1d16',
        skin: '#c08a66',
        lips: '#a8594c',
        iris: '#2a1c14',
      },
      manner: { swings: 1.25, rests: -1 },
    },
  ],
};

const up = new THREE.Vector3(0, 0, 1);

/** Somebody who walks, as the scene shows them. */
export class OnFoot {
  private readonly who: Person;
  private readonly gait: Gait;

  /** `which` tells those of the same looks apart by their clothes. */
  constructor(models: Models, looks: WalkerLooks, which = 0) {
    const model = models[looks];
    const all = people[looks];
    const { clothes, manner } = all[which % all.length]!;
    this.who = person(model, clothes);
    this.gait = new Gait({ k: model.meta.k, ...manner });
  }

  get object(): THREE.Object3D {
    return this.who.object;
  }

  /** Sets them where they are, in the middle of a step. */
  show(now: WalkerNow): void {
    const { object } = this;
    object.position.set(now.x, now.y, 0);
    object.quaternion.setFromAxisAngle(up, now.angle);
    this.who.pose(this.gait.set(now, shared.clock.value));
  }
}

/** Everyone who walks in the scene of a film or of a drive. */
export class Walkers {
  readonly object = new THREE.Group();
  private readonly models: Models;
  private readonly figures = new Map<string, OnFoot>();
  private list: readonly OnFoot[] = [];

  constructor(models: Models) {
    this.models = models;
  }

  /** Says who walks there from now on. A figure that was made before comes back. */
  cast(walkers: readonly Walks[]): void {
    this.object.clear();
    const met = new Map<WalkerLooks, number>();
    this.list = walkers.map(({ looks }) => {
      const count = (met.get(looks) ?? 0) + 1;
      met.set(looks, count);
      const key = `${looks} ${String(count)}`;
      const figure = this.figures.get(key) ?? new OnFoot(this.models, looks, count - 1);
      this.figures.set(key, figure);
      this.object.add(figure.object);
      return figure;
    });
  }

  /** Sets everyone where they are now. */
  show(now: readonly WalkerNow[]): void {
    this.list.forEach((figure, index) => {
      const walker = now[index];
      figure.object.visible = walker !== undefined;
      if (walker !== undefined) figure.show(walker);
    });
  }
}
