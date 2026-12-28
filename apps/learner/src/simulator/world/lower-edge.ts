// What stands at the lower edge of the picture while one drives on a long road:
// the speed beside the sign with the highest speed that is allowed (C78,
// SWR-APP-448), with the signs that warn of what comes on a country road, and
// those who come from behind outside the picture (SWR-APP-450). They are plain
// elements as the labels are (labels.ts), so that they follow the drive without
// a message to the app.
import * as THREE from 'three';

import { countryPictures } from '../countrySigns';
import { limitPicture } from '../signPictures';

/** The speed of the learner's car, and the highest that is allowed where it is, in km/h. */
export interface Speed {
  readonly now: number;
  readonly most: number;
  /** The signs that the learner has read and still has to think of, by the names of their pictures. */
  readonly signs?: readonly string[];
  /** Whether the red lights blink at the railway ahead. They stand in the place of the last sign then. */
  readonly red?: boolean;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Someone who comes from behind: its colour, how far it is from the learner's car, in metres, where its front is, and where it would be beside that car. */
export interface Comes {
  readonly colour: string;
  readonly metres: number;
  readonly front: Point;
  readonly beside: Point;
}

export const lowerEdgeStyle = `
.speed, .comes { position: absolute; left: 0; bottom: 0; display: flex; align-items: center; background: #fff; color: #1e2a3b; box-shadow: 0 2px 10px rgba(16, 22, 32, .32); font: 600 24px 'Readex Pro', sans-serif; font-variant-numeric: tabular-nums; white-space: nowrap; will-change: transform; }
.speed { gap: 7px; height: 48px; padding: 0 14px 0 6px; border-radius: 24px; }
.speed img { display: block; width: 36px; height: 36px; }
.speed b { font-weight: 600; }
.speed small { font-size: 13px; color: #4a5568; margin-left: -2px; }
.speed.over b { color: #b42318; }
.speed i { display: flex; align-items: center; gap: 5px; height: 36px; margin-left: 3px; }
.speed i:empty { display: none; }
.speed i u { position: relative; width: 38px; height: 34px; border-radius: 9px 9px 14px 14px; background: #14161a; }
.speed i u::before, .speed i u::after { content: ''; position: absolute; top: 9px; width: 13px; height: 13px; border-radius: 7px; background: #ff2d20; box-shadow: 0 0 7px 1px rgba(255, 60, 40, .75); animation: rails .667s steps(1) infinite; }
.speed i u::before { left: 4px; }
.speed i u::after { right: 4px; animation-delay: -.333s; }
@keyframes rails { 0% { opacity: 1; } 50% { opacity: .16; } }
.speed i .new { animation: read .32s cubic-bezier(.2, .9, .3, 1.25); }
@keyframes read { from { transform: scale(.6); opacity: 0; } }
.comes { gap: 7px; height: 34px; padding: 0 12px 1px 9px; border-radius: 17px; font-size: 15px; }
.comes u { width: 13px; height: 13px; border-radius: 7px; box-shadow: inset 0 0 0 1px rgba(16, 22, 32, .3); }
.comes svg { color: #4a5568; }
`;

/** How far the row is from the sides of the screen and over the sheet or the controls, how far it is between two in it, and how high it is up to its middle, in dp. */
const side = 16;
const over = 12;
const gap = 8;
const middleUp = 24;
/** An arrow down: they come from there. */
const down =
  '<svg viewBox="0 0 14 8" width="12" height="7"><path d="M1 1l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** The most that a sign beside the speed takes, in dp. */
const signs = { wide: 52, high: 36 };
/** How large a picture is there: as its own form says, so that the pill has its width before the picture is read. */
function sizeOf(picture: string): readonly [wide: number, high: number] {
  const [wide = 1, high = 1] = (/viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(picture) ?? [])
    .slice(1)
    .map(Number);
  const scale = Math.min(signs.wide / wide, signs.high / high);
  return [wide * scale, high * scale];
}

const addressOf = (picture: string): string => `data:image/svg+xml,${encodeURIComponent(picture)}`;

/** The two red lights of a railway, among the names of the signs, and where an element keeps its name. */
const lights = 'red';
const named = 'data-sign';

/** A sign beside the speed, or the red lights. */
function signOf(name: string): HTMLElement {
  const picture = countryPictures[name] ?? '';
  const element = document.createElement(name === lights ? 'u' : 'img');
  element.setAttribute(named, name);
  element.className = 'new';
  if (element instanceof HTMLImageElement) {
    const [wide, high] = sizeOf(picture);
    element.alt = '';
    element.style.width = `${wide.toFixed(1)}px`;
    element.style.height = `${high.toFixed(1)}px`;
    element.src = addressOf(picture);
  }
  return element;
}

const make = (kind: string, inside: string): HTMLElement => {
  const element = document.createElement('div');
  element.className = kind;
  element.innerHTML = inside;
  element.style.display = 'none';
  return element;
};

export class LowerEdge {
  private readonly speed = make('speed', '<img alt=""><b></b><small>km/h</small><i></i>');
  private readonly comes = [0, 1].map(() => make('comes', `${down}<u></u><span></span>`));
  private readonly point = new THREE.Vector3();
  private said = '';
  private limit = 0;
  /** The signs that warn now, by their names. */
  private warns = '';
  /** How wide the speed is, in dp. */
  private wide = 0;

  constructor(root: HTMLElement) {
    root.append(this.speed, ...this.comes);
  }

  /** Shows them in a picture of which the app covers so many dp from below. */
  show(
    speed: Speed | undefined,
    comes: readonly Comes[],
    { camera, size, up }: { camera: THREE.Camera; size: readonly [number, number]; up: number },
  ): void {
    const [wide, high] = size;
    const lift = `${(-up - over).toFixed(1)}px`;
    this.showSpeed(speed, lift);
    /** Where a point on the road is in the picture, in dp. */
    const project = (at: Point): readonly [x: number, y: number] => {
      const { x, y, z } = this.point.set(at.x, at.y, 0).project(camera);
      return z > 1 ? [wide / 2, Infinity] : [((x + 1) / 2) * wide, ((1 - y) / 2) * high];
    };
    const outside = comes.filter(({ front }) => project(front)[1] > high - up - over - middleUp);
    // The one farthest to the left is the first, and nobody lies over another.
    let from = side + (speed === undefined ? 0 : this.wide + gap);
    this.comes.forEach((element, index) => {
      const one = outside[index];
      element.style.display = one === undefined ? 'none' : '';
      if (one === undefined) return;
      const [, dot, metres] = element.children as unknown as [Element, HTMLElement, Element];
      dot.style.background = one.colour;
      const says = `${String(Math.max(5, Math.round(one.metres / 5) * 5))} m`;
      if (metres.textContent !== says) metres.textContent = says;
      const { offsetWidth } = element;
      const [middle] = project(one.beside);
      const left = Math.min(Math.max(middle - offsetWidth / 2, from), wide - side - offsetWidth);
      element.style.transform = `translate(${left.toFixed(1)}px, ${lift})`;
      from = left + offsetWidth + gap;
    });
  }

  private showSpeed(speed: Speed | undefined, lift: string): void {
    const now = Math.round(speed?.now ?? 0);
    const warns = [...(speed?.signs ?? []), ...(speed?.red === true ? [lights] : [])].join();
    const says = speed === undefined ? '' : `${String(now)} ${String(speed.most)} ${warns} ${lift}`;
    if (says === this.said) return;
    this.said = says;
    const element = this.speed;
    element.style.display = speed === undefined ? 'none' : '';
    if (speed === undefined) return;
    const [sign, number] = element.children as unknown as [HTMLImageElement, HTMLElement];
    if (speed.most !== this.limit) {
      this.limit = speed.most;
      sign.src = addressOf(limitPicture(speed.most));
    }
    if (warns !== this.warns) {
      this.warns = warns;
      this.showSigns(element.lastElementChild!, speed);
    }
    number.textContent = String(now);
    element.classList.toggle('over', now > speed.most);
    element.style.transform = `translate(${String(side)}px, ${lift})`;
    this.wide = element.offsetWidth;
  }

  /** The signs of a post, side by side. The red lights take the place of the board under them. */
  private showSigns(place: Element, { signs = [], red = false }: Speed): void {
    const shown = red ? [...signs.slice(0, 1), lights] : signs;
    const there = new Map([...place.children].map((one) => [one.getAttribute(named), one]));
    // A new one comes in softly, and one that stays does not move.
    for (const one of there.values()) one.classList.remove('new');
    place.replaceChildren(...shown.map((name) => there.get(name) ?? signOf(name)));
  }
}
