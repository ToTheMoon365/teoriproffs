// What stands at the upper edge of the picture and at its sides while one drives
// on a country road: who is ahead there, but outside the picture. It is the
// other half of the lower edge, where those stand who come from behind
// (lower-edge.ts), and it looks the same. An animal in the picture is so small
// far away that it has its pill with it over the road.
import * as THREE from 'three';

import type { Bar } from './labels';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Somebody ahead. */
export interface Ahead {
  /** Where they are: of those in the same lane only the nearest one outside the picture is told. */
  readonly lane: string;
  /** The colour of a vehicle, or what else it is. */
  readonly who: { readonly colour: string } | 'animal' | 'train' | 'walker';
  /** How far it is from the learner's car, in metres. */
  readonly metres: number;
  /** Points on the ground from near the car to where they are, which say where they come into the picture. */
  readonly along: readonly Point[];
}

export const upperEdgeStyle = `
.ahead { position: absolute; left: 0; top: 0; display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 12px 1px 10px; border-radius: 17px; background: #fff; color: #1e2a3b; box-shadow: 0 2px 10px rgba(16, 22, 32, .32); font: 600 15px 'Readex Pro', sans-serif; font-variant-numeric: tabular-nums; white-space: nowrap; will-change: transform; }
.ahead i { display: flex; width: 12px; height: 12px; align-items: center; justify-content: center; color: #4a5568; }
.ahead[data-edge=left], .ahead[data-edge=right] { flex-wrap: wrap; width: 62px; height: 54px; justify-content: center; align-content: center; gap: 2px 6px; padding: 0; border-radius: 18px; }
.ahead[data-edge=left] span, .ahead[data-edge=right] span { order: 2; }
.ahead[data-edge=left] i { transform: rotate(-90deg); }
.ahead[data-edge=right] i { transform: rotate(90deg); order: 1; }
.ahead[data-edge=over] i, .ahead[data-edge=under] i { display: none; }
.ahead[data-edge=over]::after, .ahead[data-edge=under]::after { content: ''; position: absolute; left: 50%; width: 11px; height: 11px; margin-left: -6px; background: #fff; transform: rotate(45deg); }
.ahead[data-edge=over]::after { bottom: -5px; }
.ahead[data-edge=under]::after { top: -5px; }
.ahead u { width: 13px; height: 13px; border-radius: 7px; box-shadow: inset 0 0 0 1px rgba(16, 22, 32, .3); }
.ahead svg.who { display: none; height: 21px; margin: 0 -1px; }
.ahead[data-who=animal] svg.animal, .ahead[data-who=train] svg.train, .ahead[data-who=walker] svg.walker { display: block; }
.ahead:not([data-who=vehicle]) u { display: none; }
`;

/** An arrow up: they are there. */
const up =
  '<i><svg viewBox="0 0 14 8" width="12" height="7"><path d="M1 7l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></i>';
/** A roe deer that leaps, which is the outline of the one in the world (build-deer.mjs), and the front of a train. */
const animal = `<svg class="who animal" viewBox="-0.6 -0.6 49.4 35.2"><path fill="#9a5b2a" stroke="#9a5b2a" stroke-width="1.1" stroke-linejoin="round" d="M40.6 2.0Q40.5 0.2 40.6 0.5Q40.8 0.7 41.0 2.2Q41.2 3.7 41.9 3.6Q42.6 3.5 43.2 3.7Q43.9 3.9 44.8 4.8Q45.7 5.7 46.7 6.3Q47.8 6.9 47.8 7.2Q47.9 7.5 47.6 7.9Q47.3 8.2 45.6 7.8Q44.0 7.5 43.5 7.5Q43.0 7.5 42.6 7.7Q42.3 7.9 42.0 8.6Q41.7 9.3 41.3 10.9Q41.0 12.5 40.0 13.8Q39.1 15.2 38.7 17.2Q38.3 19.3 37.9 20.0Q37.5 20.6 36.9 21.2Q36.3 21.8 39.5 24.7Q42.7 27.5 43.4 27.8Q44.0 28.2 44.7 28.4Q45.4 28.5 45.5 28.7Q45.6 28.9 45.4 29.2Q45.1 29.5 44.6 29.5Q44.2 29.4 43.5 29.1Q42.8 28.8 40.4 26.7Q38.0 24.7 36.9 24.0Q35.7 23.4 36.4 24.5Q37.1 25.7 38.0 28.3Q38.9 30.9 39.9 32.1Q40.9 33.3 40.4 33.5Q39.9 33.7 39.1 32.8Q38.2 31.8 37.1 29.0Q36.0 26.2 34.5 24.6Q32.9 23.1 30.7 23.1Q28.5 23.0 25.8 22.4Q23.1 21.7 20.3 21.8Q17.5 21.9 17.0 22.4Q16.6 22.8 15.8 23.2Q15.0 23.7 13.3 23.7Q11.6 23.7 10.0 23.4Q8.5 23.0 6.5 25.2Q4.5 27.3 3.8 28.6Q3.2 29.9 3.1 30.0Q2.9 30.0 2.7 29.8Q2.4 29.5 2.4 29.2Q2.4 28.8 2.9 27.9Q3.4 27.0 5.6 24.6Q7.8 22.1 8.6 21.9Q9.5 21.7 8.5 21.3Q7.6 20.9 5.2 22.6Q2.8 24.2 1.9 25.4Q0.9 26.6 0.7 26.5Q0.5 26.4 0.4 26.0Q0.3 25.6 0.9 24.7Q1.6 23.9 4.4 21.8Q7.2 19.8 8.6 19.9Q10.0 20.0 10.7 19.9Q11.4 19.7 10.4 18.1Q9.4 16.5 9.9 15.5Q10.4 14.5 11.6 13.7Q12.8 12.9 14.3 12.5Q15.8 12.1 17.0 12.2Q18.2 12.2 20.9 12.8Q23.6 13.5 25.9 13.3Q28.2 13.1 30.5 13.1Q32.8 13.2 33.6 13.0Q34.5 12.8 35.2 12.3Q36.0 11.8 37.7 9.4Q39.4 6.9 39.5 5.9Q39.6 4.9 40.1 4.4Q40.6 3.9 40.6 2.0Z"/></svg>`;
const train =
  '<svg class="who train" viewBox="0 0 24 28"><path fill="#fdf8ef" stroke="#4a5568" stroke-width="1.6" d="M5.5 24V8.500C5.5 4 8 2 12 2s6.5 2 6.5 6.500V24z"/><path fill="#33415a" d="M7.9 9.300C7.9 6.2 9.3 5 12 5s4.1 1.2 4.1 4.300v3.200H7.900z"/><path fill="#d1553a" d="M6.3 15.200h11.400v3.600H6.300z"/><path fill="none" stroke="#4a5568" stroke-width="2" stroke-linecap="round" d="M4.5 26.600h15"/></svg>';

/** Somebody who walks along the road, in the colours of the one in the world (walkers.ts). */
const walker =
  '<svg class="who walker" viewBox="0 0 15 28"><g fill="none" stroke="#c9704f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7.6 10.500l-.4 7.200"/><path stroke="#2f3648" stroke-width="3" d="M7.200 18l2.900 3.600.9 4.400M7.200 18l-1.500 4.200-2.700 3.300"/><path stroke-width="2.300" d="M7.800 10.200l3.300 3.400 1.900 1.700M7.200 10.200l-3.200 2.900-1 3.100"/></g><circle cx="8" cy="4.600" r="2.900" fill="#e3b292"/><path fill="#5a3622" d="M5.100 4.900c-.3-2.500 1.100-3.900 3-3.900 1.700 0 2.900 1.100 2.900 2.600-1.500.3-3.300 0-4.300-.7-.2 1-.8 1.700-1.600 2z"/></svg>';

/** The four sides between which they stand, in dp. */
export interface Frame {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}
type Place = readonly [x: number, y: number];
type Edge = 'top' | 'left' | 'right';
/** Where a point on the ground is in the picture, in dp. */
type Project = (at: Point) => Place;
/** Somebody with a pill: where they come into the picture, or where they are in it. */
type Told = Ahead & { readonly at: Place; readonly isIn: boolean };

/** How far they stand from the sides of the screen and from each other, and how high they are at a side, in dp. */
const side = 16;
const gap = 8;
const tall = 54;
/** How high a pill is, and how far it is from an animal that it goes with, in dp. */
const pill = { high: 34, away: 13 };
/** An animal and somebody who walks have their pill in the picture too, when they are farther away than this, in metres. */
const small = 38;
/** What stands over the lower edge of the picture takes so much room, in dp. */
const lowest = 78;
/** How many can stand there at once: one in each of the two lanes, and an animal, a train or somebody who walks. */
const most = 3;

const isInside = ([x, y]: Place, { left, right, top, bottom }: Frame): boolean =>
  x > left - side && x < right + side && y > top && y < bottom;

/** The edge of the picture that a place is nearest to. */
function edgeOf([x, y]: Place, { left, right, top }: Frame): Edge {
  const [up, before, after] = [y - top, x - left, right - x];
  if (up <= before && up <= after) return 'top';
  return before < after ? 'left' : 'right';
}

/** Where in the picture somebody will come in: the last place on the way to them that is in it. */
function enters(along: readonly Point[], project: Project, frame: Frame): Place {
  const { left, right, top, bottom } = frame;
  const held = ([x, y]: Place): Place => [
    Math.min(Math.max(x, left), right),
    Math.min(Math.max(y, top), bottom),
  ];
  const last = along.findIndex((at) => !isInside(project(at), frame));
  if (last <= 0) return held(project(along.at(last)!));
  let [from, to] = [along[last - 1]!, along[last]!];
  for (let halves = 0; halves < 6; halves += 1) {
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    if (isInside(project(middle), frame)) from = middle;
    else to = middle;
  }
  return held(project(from));
}

/**
 * Who of those ahead has a pill in a picture, the nearest first: whoever is
 * outside it, and an animal or a walker that one hardly sees in it. A vehicle comes into the
 * picture under the pills, so that nobody is behind the pill of the next one.
 */
export function toldIn(ahead: readonly Ahead[], project: Project, frame: Frame): Told[] {
  const told = new Set<string>();
  const under = { ...frame, top: frame.top + pill.high };
  return ahead
    .flatMap((one): Told[] => {
      const { lane, who, metres, along } = one;
      const there = project(along.at(-1)!);
      const isIn = isInside(there, typeof who === 'string' ? frame : under);
      const isSmall = (who === 'animal' || who === 'walker') && metres > small;
      if (told.has(lane) || (isIn && !isSmall)) return [];
      told.add(lane);
      return [{ ...one, at: isIn ? there : enters(along, project, frame), isIn }];
    })
    .slice(0, most);
}

export class UpperEdge {
  private readonly pills = Array.from({ length: most }, () => {
    const element = document.createElement('div');
    element.className = 'ahead';
    element.innerHTML = `${up}<u></u>${animal}${train}${walker}<span></span>`;
    element.style.display = 'none';
    return element;
  });
  private readonly point = new THREE.Vector3();

  constructor(root: HTMLElement) {
    root.append(...this.pills);
  }

  /** Shows them in a picture of which the app covers so many dp from below, and with its buttons at a side. */
  show(
    ahead: readonly Ahead[],
    where: {
      readonly camera: THREE.Camera;
      readonly size: readonly [wide: number, high: number];
      readonly bar: Bar;
      readonly up: number;
    },
  ): void {
    const { camera, size, bar, up: covered } = where;
    const [wide, high] = size;
    const frame = {
      left: bar.side === 'left' ? bar.wide : side,
      right: wide - (bar.side === 'right' ? bar.wide : side),
      top: bar.from,
      bottom: high - covered - lowest,
    };
    /** Where a point on the ground is in the picture, in dp. Behind the camera it is far out. */
    const project = ({ x: ahead, y: aside }: Point): Place => {
      const { x, y, z } = this.point.set(ahead, aside, 0).project(camera);
      return z > 1 ? [wide / 2, -Infinity] : [((x + 1) / 2) * wide, ((1 - y) / 2) * high];
    };
    this.place(toldIn(ahead, project, frame), frame);
  }

  private place(ahead: readonly Told[], frame: Frame): void {
    // The one farthest to the left is the first.
    const row = [...ahead].sort((one, other) => one.at[0] - other.at[0]);
    const above: { element: HTMLElement; wide: number; left: number }[] = [];
    this.pills.forEach((element, index) => {
      const one = row[index];
      element.style.display = one === undefined ? 'none' : '';
      if (one === undefined) return;
      const { at, isIn } = one;
      write(element, one);
      if (isIn) {
        follow(element, at, frame);
        return;
      }
      const edge = edgeOf(at, frame);
      element.dataset.edge = edge;
      const { offsetWidth: wide } = element;
      if (edge === 'top') above.push({ element, wide, left: at[0] - wide / 2 });
      else move(element, edge === 'left' ? frame.left : frame.right - wide, at[1] - tall / 2);
    });
    // Nobody lies over another: they make room to the right, and back from the side where there is none left.
    let from = frame.left;
    for (const one of above) {
      one.left = Math.max(one.left, from);
      from = one.left + one.wide + gap;
    }
    let to = frame.right;
    for (const one of above.reverse()) {
      one.left = Math.min(one.left, to - one.wide);
      to = one.left - gap;
      move(one.element, one.left, frame.top);
    }
  }
}

const move = (element: HTMLElement, left: number, top: number): void => {
  element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
};

/** Puts a pill over somebody in the picture, or under them where those at the upper edge have no room for it. */
function follow(element: HTMLElement, [x, y]: Place, { left, right, top }: Frame): void {
  const free = top + pill.high + gap;
  const over = y - pill.away - pill.high;
  element.dataset.edge = over < free ? 'under' : 'over';
  const { offsetWidth: wide } = element;
  const from = Math.min(Math.max(x - wide / 2, left), right - wide);
  move(element, from, over < free ? Math.max(y + pill.away, free) : over);
}

/** Says who it is and how far it is to them. */
function write(element: HTMLElement, { who, metres }: Ahead): void {
  element.dataset.who = typeof who === 'string' ? who : 'vehicle';
  const [, dot] = element.children as unknown as [Element, HTMLElement];
  if (typeof who !== 'string') dot.style.background = who.colour;
  const step = metres < 100 ? 5 : 10;
  const says = `${String(Math.max(5, Math.round(metres / step) * step))} m`;
  const words = element.lastElementChild!;
  if (words.textContent !== says) words.textContent = says;
}
