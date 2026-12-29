// What stands over the scene: for each road user the sign of its road with its
// number, a name at the edge for who is outside the picture (SWR-APP-359), the
// rule after a mistake (SWR-APP-364), and in a drive the mark of whom the
// teacher speaks of. They are plain elements that are moved in every picture,
// so that they follow the cars without a delay.
import { clamp, learner, smooth, type OwnSign, type YieldRule } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { signPictures } from '../signPictures';
import type { View } from '../view';
import type { Actor } from './actors';
import { mirrorOn } from './mirror-place';

/** The words over the scene, in the learner's language. */
export interface LabelWords {
  /** The learner's own car. */
  readonly you: string;
  /** What everyone else is called, by their IDs. */
  readonly names: Readonly<Record<string, string>>;
  /** What is said of the one who drives first in a mistake. */
  readonly first: Readonly<Record<YieldRule, string>>;
  /** Where the learner or another one should have waited. */
  readonly youWait: string;
  readonly waits: string;
  /** Where no mirror reaches, which the learner looks at before their arrow comes on. */
  readonly blind?: string;
}

/** A label that belongs to someone, or to a point on the road or over it. */
export interface Label {
  readonly of: string | readonly [x: number, y: number, high?: number];
  readonly look: 'plate' | 'number' | 'free' | 'mark' | 'say' | 'mirror' | 'waits' | 'waitsBeyond';
  readonly sign?: OwnSign | undefined;
  readonly number?: number | undefined;
  readonly text?: string | undefined;
  /** How much of its width lies to the left of its point, which is half of it otherwise. */
  readonly before?: number;
  /** A place in the learner's car or beside it, when it belongs there: ahead of its middle, to the left and up, in metres. */
  readonly beside?: readonly [ahead: number, left: number, high: number];
  /** How much one sees of it, from 0 to 1. */
  readonly strength?: number;
  /** True when it stays over what the app covers from below. */
  readonly keeps?: boolean;
  /** True when a tap on it is a tap on its road user, who then also has a name at the edge of the picture. */
  readonly tapped?: boolean;
}

/** The buttons that lie over the picture: at which side, from and to how far down, and how far in, in dp. */
export interface Bar {
  readonly side: 'left' | 'right';
  readonly from: number;
  readonly to: number;
  readonly wide: number;
}

/** Where a finger finds someone by its label. */
interface Spot {
  readonly x: number;
  readonly y: number;
  readonly half: number;
}

export const labelStyle = `
.labels { position: absolute; inset: 0; overflow: hidden; pointer-events: none; font: 600 18px 'Readex Pro', sans-serif; color: #1e2a3b; font-variant-numeric: tabular-nums; }
.label { position: absolute; left: 0; top: 0; display: flex; align-items: center; justify-content: center; white-space: nowrap; background: #fff; box-shadow: 0 2px 10px rgba(16, 22, 32, .32); will-change: transform; }
.label i { font-style: normal; display: block; flex: none; text-align: center; background: #29588e; color: #fff; }
.solved .label i, .solved .number { background: #166534; }
.label u { display: block; flex: none; box-shadow: inset 0 0 0 2px #d9d2c5; }
.label img { position: relative; z-index: 1; display: block; flex: none; object-fit: contain; }
.label svg { flex: none; color: #4a5568; }
.number, .mark { margin-top: -9px; width: 36px; height: 36px; border-radius: 18px; background: #29588e; color: #fff; box-shadow: 0 0 0 3px #fff, 0 4px 14px rgba(16, 22, 32, .4); }
.mark { background: #b42318; font-size: 20px; }
.free { margin-top: -9px; width: 36px; height: 36px; border-radius: 18px; box-shadow: 0 0 0 3px #fff, 0 4px 14px rgba(16, 22, 32, .4); }
.free u { width: 30px; height: 30px; border-radius: 15px; }
.plate { margin-top: -9px; height: 46px; padding: 0 6px 0 5px; gap: 5px; border-radius: 15px; }
.plate img { width: 36px; height: 36px; }
.plate :is(i, b, u) { width: 32px; height: 32px; border-radius: 16px; font-size: 17px; line-height: 32px; text-align: center; }
.plate b { font-size: 15px; line-height: 31px; }
.plate b.long { width: auto; min-width: 32px; padding: 0 4px; }
.say, .mirror, .waits, .waitsBeyond { height: 28px; padding: 0 11px 1px; border-radius: 14px; font-size: 14px; }
.say { margin-top: -9px; }
.mirror { margin-top: 12px; }
.waits, .waitsBeyond { margin-top: 12px; background: #ffd777; }
.waitsBeyond { margin-top: -12px; }
.signed { height: 36px; padding: 0 12px 0 5px; gap: 7px; border-radius: 13px; }
.signed img { width: 27px; height: 27px; }
.plate::after, .say::after, .mirror::after, .waits::after, .waitsBeyond::after { content: ''; position: absolute; left: var(--point, 50%); bottom: -4px; width: 11px; height: 11px; margin-left: -5.5px; border-radius: 2px; background: inherit; transform: rotate(45deg); }
.mirror::after, .waits::after { top: -4px; bottom: auto; }
.edge { height: 34px; padding: 0 12px 1px 10px; gap: 7px; border-radius: 17px; font-size: 14px; }
.edge.right { padding: 0 10px 1px 12px; }
.edge i { width: 22px; height: 22px; margin: 0 -1px; border-radius: 11px; font-size: 13px; line-height: 22px; }
.edge.high { height: 42px; border-radius: 21px; }
.edge img { width: 31px; height: 31px; }
`;

const signImage = (sign: OwnSign): string =>
  `<img alt="" src="data:image/svg+xml,${encodeURIComponent(signPictures[sign])}">`;
/** Whether a label over someone looks as before, without making its inside again in every picture. */
const keyOf = (looks: string, { sign, number, text, before }: Label, name: string): string =>
  [looks, sign, number, text, before, name].join(' ');
const chevron = (side: 'left' | 'right'): string =>
  `<svg viewBox="0 0 8 14" width="7" height="12"><path d="${
    side === 'left' ? 'M7 1 1 7l6 6' : 'm1 1 6 6-6 6'
  }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** The words come from the app, and go into the page as text. */
const safe = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** What a label over someone looks like. The place of the number stands empty until it comes, so that nothing moves. */
function insideOf({ look, sign, number, text = '' }: Label): string {
  const picture = sign === undefined ? '' : signImage(sign);
  if (look === 'plate') {
    const long = text.length > 3 ? ' class="long"' : '';
    return (
      picture +
      (number === undefined
        ? text === ''
          ? '<u></u>'
          : `<b${long}>${safe(text)}</b>`
        : `<i>${String(number)}</i>`)
    );
  }
  if (look === 'number') return String(number);
  if (look === 'mark') return '!';
  return look === 'free' ? '<u></u>' : picture + safe(text);
}

/** At the edge of the picture: which way to look, who stands there, its number when it has one, and its sign. */
function edgeOf(side: 'left' | 'right', { sign, number }: Label, name: string): string {
  const parts = [
    chevron(side),
    number === undefined ? '' : `<i>${String(number)}</i>`,
    sign === undefined ? '' : signImage(sign),
    `<span>${safe(name)}</span>`,
  ];
  return (side === 'left' ? parts : parts.reverse()).join('');
}

/** How far under the upper edge of the buttons a name or a mark has to point so that it stands clear of what the app shows over them, in dp. */
const clear = [20, 44] as const;
/** How high over the ground the label of a tall one is, in metres. */
const tops: Readonly<Record<string, number>> = { truck: 3.4, bus: 3.3, walker: 2.05 };
/** Where the hub of the steering wheel is in the learner's car: ahead, to the left, and up. */
const hub = [0.5, 0.36, 0.82] as const;

/** The point in the world that a label belongs to: over someone, on the wheel of who sits in the car, or beside them. */
export function anchorOf(
  { mover, pose }: Actor,
  { look, beside }: Pick<Label, 'look' | 'beside'>,
  view: View,
  point: THREE.Vector3,
): THREE.Vector3 {
  const inside = mover.id === learner && view === 'seat';
  // Over the driver, who sits far ahead in a bus and in a truck.
  const over = look === 'say' ? 0 : Math.max(0, mover.size.front - 2.6) * 0.8;
  const [ahead, left, high] =
    beside ??
    (inside ? hub : ([over, 0, tops[mover.kind] ?? (view === 'above' ? 2.1 : 1.6)] as const));
  const [cos, sin] = [Math.cos(pose.angle), Math.sin(pose.angle)];
  return point.set(pose.x + ahead * cos - left * sin, pose.y + ahead * sin + left * cos, high);
}

/** A label on the page. */
interface Drawn {
  readonly element: HTMLElement;
  is: string;
  half: number;
}

export class Labels {
  private readonly drawn: Drawn[] = [];
  private readonly spots = new Map<string, Spot>();
  /** Those who are outside the picture, and have their names at its edge. */
  private readonly outside = new Set<string>();
  private readonly point = new THREE.Vector3();
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    // A stage before this one may have left its labels.
    root.replaceChildren();
  }

  /** Whether someone is outside the picture. */
  hides(id: string): boolean {
    return this.outside.has(id);
  }

  /** Who has the label under a finger. */
  at(x: number, y: number): string | undefined {
    for (const [id, spot] of this.spots) {
      if (Math.abs(spot.x - x) < spot.half + 8 && Math.abs(spot.y - y) < 26) return id;
    }
    return undefined;
  }

  /** Places the labels where their road users are in this picture. */
  show(
    labels: readonly Label[],
    where: {
      readonly camera: THREE.Camera;
      readonly view: View;
      readonly size: readonly [wide: number, high: number];
      readonly bar: Bar;
      readonly actors: ReadonlyMap<string, Actor>;
      readonly words: LabelWords;
      /** Whether the numbers are those of a right order, where they are green. */
      readonly right: boolean;
      /** How far up the app reaches from below, in dp. */
      readonly floor: number;
    },
  ): void {
    const { camera, view, bar, actors, words } = where;
    this.root.classList.toggle('solved', where.right);
    const [wide, high] = where.size;
    const count = { left: 0, right: 0 };
    const kept: Spot[] = [];
    this.spots.clear();
    this.outside.clear();
    while (this.drawn.length < labels.length) {
      const element = document.createElement('div');
      this.root.append(element);
      this.drawn.push({ element, is: '', half: 0 });
    }
    this.drawn.forEach((drawn, index) => {
      const label = labels[index];
      const { element } = drawn;
      const actor = typeof label?.of === 'string' ? actors.get(label.of) : undefined;
      if (label === undefined || (typeof label.of === 'string' && actor === undefined)) {
        element.style.display = 'none';
        return;
      }
      const { point } = this;
      if (typeof label.of === 'string') anchorOf(actor!, label, view, point);
      else {
        const [x, y, high = 0] = label.of;
        point.set(x, y, high);
      }
      point.applyMatrix4(camera.matrixWorldInverse);
      const hangs = label.look === 'mirror';
      const ahead = point.z < 0 || hangs;
      const side = point.x < 0 ? 'left' : 'right';
      point.applyMatrix4(camera.projectionMatrix);
      if (hangs) {
        // The mirror that hangs over the road is a part of the screen, and not of the scene.
        const { middle, low } = mirrorOn(where.size, bar);
        point.set((2 * middle) / wide - 1, 1 - (2 * low) / high, 0);
      }
      const out = !ahead || Math.abs(point.x) > 1;
      const id = typeof label.of === 'string' ? label.of : undefined;
      const named = out && label.tapped === true && id !== undefined && id !== learner;
      if (named) this.outside.add(id);
      if (!named && (out || actor?.moment.gone === true)) {
        element.style.display = 'none';
        return;
      }
      element.style.display = '';
      const looks = named
        ? `label edge ${side}${label.sign === undefined ? '' : ' high'}`
        : `label ${label.look}${
            label.sign !== undefined && label.look !== 'plate' ? ' signed' : ''
          }`;
      const name = named ? (words.names[id] ?? '') : '';
      const is = keyOf(looks, label, name);
      if (drawn.is !== is) {
        drawn.is = is;
        element.className = looks;
        element.innerHTML = named ? edgeOf(side, label, name) : insideOf(label);
        element.style.setProperty('--point', `${String(100 * (label.before ?? 0.5))}%`);
        drawn.half = element.offsetWidth / 2;
      }
      let [x, y] = [((point.x + 1) / 2) * wide, ((1 - point.y) / 2) * high];
      const fades = label.look === 'say' || label.look === 'mark';
      const seen = fades ? smooth(bar.from + clear[0], bar.from + clear[1], y) : 1;
      element.style.opacity = String((label.strength ?? 1) * seen);
      const { half } = drawn;
      const before = label.before ?? 0.5;
      const under = hangs || label.look === 'waits';
      let shift = `${String(-100 * before)}%, ${under ? '0' : '-100%'}`;
      if (named) {
        x = side === 'left' ? 8 : wide - 8;
        // Under the buttons of the views, and under each other.
        y = bar.to + 32 + 48 * count[side];
        count[side] += 1;
        shift = side === 'left' ? '0, -50%' : '-100%, -50%';
      } else {
        // A label beside the buttons of the views stays clear of them.
        const room = y > bar.from && y < bar.to ? bar.wide : 6;
        const [left, right] = bar.side === 'left' ? [room, 6] : [6, room];
        x = clamp(x, 2 * half * before + left, wide - right - 2 * half * (1 - before));
        if (label.keeps === true) {
          y = Math.min(y, high - where.floor - 14);
          // Two that would lie on each other stand one over the other.
          for (const other of kept) {
            if (Math.abs(other.x - x) < other.half + half + 6 && Math.abs(other.y - y) < 36) {
              y = other.y - 38;
            }
          }
          kept.push({ x, y, half });
        }
      }
      element.style.transform = `translate(${String(x)}px, ${String(y)}px) translate(${shift})`;
      if (id !== undefined && label.tapped === true) {
        this.spots.set(id, {
          x: named ? (side === 'left' ? 8 + half : wide - 8 - half) : x,
          y: named ? y : y - 26,
          half,
        });
      }
    });
  }
}
