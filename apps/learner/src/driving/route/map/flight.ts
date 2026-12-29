// How the map gets from what one sees to something else (EP-024) without a leap:
// into the film at its start, to another place, after a finger, and back up to
// the whole drive. The goal may move on meanwhile.
import { shortest } from './tour';

/** What one sees of the map: its middle on the earth from 0 to 1, how near, which way, how much it leans, and how much lies over it above and below, in dp. */
export interface Look {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
  readonly bearing: number;
  readonly pitch: number;
  readonly top: number;
  readonly bottom: number;
}

/** A finger on the picture of the speed pulls the map after it, so fast. */
const pulls = 7;
/** How much of the earth a dp is at zoom 0, and how many dp one may fly without going up. */
const flat = { dp: 1 / 512, far: 900 };

export class Flight {
  private readonly gap: Look;
  private readonly zooms: readonly [from: number, to: number];
  /** How far it goes up on the way, so that one sees where one flies. */
  private readonly up: number;
  private readonly begins: number;
  private readonly lasts: number | undefined;

  /** From what one sees to a goal, beginning at a time, in milliseconds. Without a time that it lasts it only follows. */
  constructor(from: Look, goal: Look, begins: number, lasts?: number) {
    [this.begins, this.lasts] = [begins, lasts];
    this.gap = {
      x: from.x - goal.x,
      y: from.y - goal.y,
      zoom: from.zoom - goal.zoom,
      bearing: shortest(from.bearing - goal.bearing),
      pitch: from.pitch - goal.pitch,
      top: from.top - goal.top,
      bottom: from.bottom - goal.bottom,
    };
    this.zooms = [from.zoom, goal.zoom];
    const away = Math.hypot(this.gap.x, this.gap.y) / (flat.dp / 2 ** Math.min(...this.zooms));
    this.up = lasts === undefined ? 0 : Math.max(Math.log2(away / flat.far), 0) * 0.8;
  }

  /** How much of the flight is done, from 0 to 1. */
  part(now: number): number {
    if (this.lasts === undefined) return 1 - Math.exp((-pulls * (now - this.begins)) / 1000);
    return Math.min(Math.max((now - this.begins) / this.lasts, 0), 1);
  }

  isOver(now: number): boolean {
    return this.part(now) > 0.999;
  }

  /** What one sees at a time, on the way to where the goal is then. */
  look(goal: Look, now: number): Look {
    const part = this.part(now);
    const left = this.lasts === undefined ? 1 - part : 1 - softly(part);
    const { gap } = this;
    const [from, to] = this.zooms;
    // Whoever goes down goes down over one place, as a bird does, and does not sweep over the map.
    const nears = from - to;
    const end = 2 ** nears;
    const slides =
      Math.abs(nears) < 0.02 || this.up > 0 ? left : (2 ** (nears * (1 - left)) - end) / (1 - end);
    return {
      x: goal.x + gap.x * slides,
      y: goal.y + gap.y * slides,
      zoom: goal.zoom + gap.zoom * left - this.up * Math.sin(Math.PI * softly(part)) ** 2,
      bearing: goal.bearing + gap.bearing * left,
      pitch: goal.pitch + gap.pitch * left,
      top: goal.top + gap.top * left,
      bottom: goal.bottom + gap.bottom * left,
    };
  }
}

/** Begins and ends without a jerk. */
const softly = (part: number) => part * part * part * (part * (part * 6 - 15) + 10);
