// How one sees the car while a finger moves it over the picture of the speed
// (EP-024). As long as the finger hurries, the whole drive lies still and only
// the car runs along it. As the finger slows down, one comes down to the car.
// So the ground never rushes by, however fast the finger is.
import type { Look } from './flight';
import { shortest } from './tour';

/** So many dp of the ground go by in a second at most: under a car that one follows, and on the way after one that has leapt ahead. */
const flow = { with: 520, after: 900 };
/** So many seconds the map has for the rest of the way to such a car. The longer that way, the higher it goes. */
const catches = 0.3;
/** How hard it pulls one up and down, and how fast the map turns, as the part of what is left in a second. */
const rates = { up: 7.5, down: 3.2, turns: 2.6 };
/** The map turns with the way only as near as from here on, and wholly from there. */
const turnsFrom = { some: 0.55, all: 0.95 };

export class Chase {
  private readonly whole: Look;
  /** How near one is, where 0 is the whole drive and 1 is as near as the film, and how fast that changes. */
  private part: number;
  private comes = 0;
  /** Which way one looks, and which way the film does. That one goes on past 180, so that the map never turns the long way. */
  private bearing: number;
  private film: number;
  /** Where the map takes the car to be. A finger can move the car in no time, and the map comes after it. */
  private at: { readonly x: number; readonly y: number } | undefined;

  constructor(whole: Look, from: { readonly part: number; readonly bearing: number }) {
    this.whole = whole;
    this.part = from.part;
    this.bearing = this.film = from.bearing;
  }

  /** Whether one sees what the film would show. */
  isAt(film: Look): boolean {
    const { at } = this;
    const isWithIt = at?.x === film.x && at.y === film.y;
    return isWithIt && this.part > 0.999 && Math.abs(shortest(film.bearing - this.bearing)) < 0.2;
  }

  /** The next picture: what the film would show there, how fast the car runs in metres a second, how many metres a dp is at zoom 0, and how much time has passed. */
  look(film: Look, speed: number, metres: number, passed: number): Look {
    const { whole } = this;
    const room = Math.max(film.zoom - whole.zoom, 0.01);
    const left = this.follows(film, 2 ** (whole.zoom + room * this.part), passed) * metres;
    const nearest = Math.log2((metres * flow.with) / Math.max(speed, left / catches, 1));
    const goal = Math.min(Math.max((nearest - whole.zoom) / room, 0), 1);
    this.goesTo(goal, passed);
    const { part, at = film } = this;
    const turned = Math.min(
      Math.max((part - turnsFrom.some) / (turnsFrom.all - turnsFrom.some), 0),
      1,
    );
    if (turned === 0) this.film = shortest(film.bearing);
    this.film += shortest(film.bearing - this.film);
    const way = this.film * turned * turned * (3 - 2 * turned);
    this.bearing += shortest(way - this.bearing) * (1 - Math.exp(-passed * rates.turns));
    // The car goes from its place on the whole drive to its place in the film, as straight as one comes down.
    const away = (1 - part) * 2 ** (-room * part);
    const mix = (one: number, other: number) => one + (other - one) * part;
    return {
      x: at.x + (whole.x - at.x) * away,
      y: at.y + (whole.y - at.y) * away,
      zoom: whole.zoom + room * part,
      bearing: this.bearing,
      pitch: mix(whole.pitch, film.pitch),
      top: mix(whole.top, film.top),
      bottom: mix(whole.bottom, film.bottom),
    };
  }

  /** Up and down as on a soft spring, which neither leaves nor arrives with a jerk. */
  private goesTo(goal: number, passed: number): void {
    const pull = goal < this.part ? rates.up : rates.down;
    const away = this.part - goal;
    const push = this.comes + pull * away;
    const rest = Math.exp(-pull * passed);
    this.part = Math.min(Math.max(goal + (away + push * passed) * rest, 0), 1);
    this.comes = (this.comes - pull * push * passed) * rest;
    if (goal === 1 && this.part > 0.9995) this.part = 1;
  }

  /** The map comes after the car as fast as the eye can follow. What is left of the way it gives in dp at zoom 0. */
  private follows(car: Look, scale: number, passed: number): number {
    const { x, y } = this.at ?? car;
    const [east, south] = [car.x - x, car.y - y];
    const away = Math.hypot(east, south) * 512;
    const most = (flow.after * passed) / scale;
    if (away <= most) {
      this.at = { x: car.x, y: car.y };
      return 0;
    }
    this.at = { x: x + (east * most) / away, y: y + (south * most) / away };
    return away - most;
  }
}
