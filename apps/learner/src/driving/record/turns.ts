// How the car turns on a drive, as the phone feels it (EP-024). A place is some
// metres wrong, as much as a lane is wide, but the gyroscope feels each small
// turn. Of all that it says the app keeps one number, five times a second: how
// far the car turned to the left or to the right. For that the phone has to know
// which way is up, however it leans in its holder, and its own weight tells.
// Nobody can read from the numbers how it was held or what somebody did with it.
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { Platform } from 'react-native';

/** What a sensor says along the three edges of the phone. */
export interface Along {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Some sums in a row, one for each fifth of a second. */
export interface Row {
  /** When the first one ends, in milliseconds since 1970 by the clock of the places. */
  readonly ms: number;
  /** In ten-thousandths of a radian, positive to the left. */
  readonly felt: readonly number[];
}

/** How fast the car turned at a moment. */
interface Moment {
  readonly at: number;
  readonly speed: number;
}

const settings = {
  /**
   * How often the phone says how fast it turns, in milliseconds. A holder shakes
   * some tens of times a second, and that is nothing in a sum only when the
   * phone hears each shake to and fro (tools/roads/README.md).
   */
  turns: 2,
  /** How often it says how it is pulled. */
  pulls: 200,
  /** How many sums stand in a row of the database. The app loses at most so many when the phone dies. */
  row: 25,
  /** Up is the mean of so many pulls, because the car pulls at the phone too when it brakes and turns. */
  slow: 150,
  /** Somebody has moved the phone when the mean of so few pulls is this far from it, in radians, or when the phone turns faster than a car, in radians a second. */
  quick: 10,
  apart: 0.6,
  faster: 2.5,
  /** After that the sums begin again so much later, in seconds. The engine knows by the gap that nobody felt the turn between. */
  rests: 1.5,
  /** After a longer silence of the phone than this they begin again too. */
  silent: 0.5,
};
/** How long a sum is, in milliseconds. */
export const sumLasts = 200;
/** How many parts a radian has in the numbers that the app keeps. */
export const parts = 10_000;

/** Sums up how far the car has turned, from what the sensors of a phone say. */
class Turning {
  private readonly tell: (at: number, turned: number) => void;
  /** Which way is up, along the edges of the phone: the mean of many pulls, and of the last few. */
  private up: Along | undefined;
  private lately: Along | undefined;
  private pulls = 0;
  /** No sums before this. */
  private calm = -Infinity;
  /** When the phone last said how fast it turns, and how fast the car turned then. */
  private last: Moment | undefined;
  /** When the sum ends that is being made, and how far the car has turned in it. */
  private ends = 0;
  private turned = 0;

  /** The seconds are those of the sensors. A sum is in radians, positive to the left. */
  constructor(tell: (at: number, turned: number) => void) {
    this.tell = tell;
  }

  /** The phone is pulled upwards by what holds it, as much as it weighs. */
  pull(by: Along, at: number): void {
    this.pulls += 1;
    this.up = nearer(this.up, by, Math.min(this.pulls, settings.slow));
    this.lately = nearer(this.lately, by, Math.min(this.pulls, settings.quick));
    if (angleBetween(this.up, this.lately) > settings.apart) this.beginAgain(at);
  }

  /** How fast the phone turns around its edges, in radians a second. */
  turn(speeds: Along, at: number): void {
    if (lengthOf(speeds) > settings.faster) {
      this.beginAgain(at);
      return;
    }
    if (this.up === undefined || at < this.calm) return;
    const speed = dot(speeds, this.up) / Math.max(lengthOf(this.up), 1e-6);
    const before = this.last;
    this.last = { at, speed };
    if (before === undefined || at - before.at > settings.silent) {
      this.ends = at + sumLasts / 1000;
      this.turned = 0;
      return;
    }
    let from = before;
    while (at >= this.ends) {
      const part = (this.ends - from.at) / (at - from.at);
      const there: Moment = { at: this.ends, speed: from.speed + part * (speed - from.speed) };
      this.tell(this.ends, this.turned + turnedBetween(from, there));
      this.turned = 0;
      this.ends += sumLasts / 1000;
      from = there;
    }
    this.turned += turnedBetween(from, this.last);
  }

  private beginAgain(at: number): void {
    this.up = undefined;
    this.lately = undefined;
    this.pulls = 0;
    this.last = undefined;
    this.calm = at + settings.rests;
  }
}

export interface Feeling {
  /** A place came, which tells what the clock of the sensors is in that of the places. */
  readonly heard: (ms: number) => void;
  /** Gives the last row, and feels no more. */
  readonly end: () => void;
}

/** Listens to how the phone turns, and gives a row of sums every few seconds. */
export function feelTurns(keep: (row: Row) => void): Feeling {
  /** The sum that began the row, and those after it. */
  let began = 0;
  let felt: number[] = [];
  /** What is left of a sum when it is made whole, so that nothing is lost over an hour. */
  let left = 0;
  /** The clock of the places less that of the sensors, in milliseconds. A place comes a little late, so the greatest is the nearest. */
  let apart: number | undefined;
  let now = 0;

  const give = () => {
    if (felt.length > 0 && apart !== undefined) {
      keep({ ms: Math.round(began * 1000 + apart), felt });
    }
    felt = [];
  };
  const turning = new Turning((at, turned) => {
    const isNext = Math.abs(at - began - (felt.length * sumLasts) / 1000) < 0.01;
    if (!isNext) {
      give();
      // The sensors may have slept, and their clock with them.
      if (at - now > 1) apart = undefined;
    }
    if (felt.length === 0) began = at;
    now = at;
    const whole = Math.round(turned * parts + left);
    left += turned * parts - whole;
    felt.push(whole);
    if (felt.length === settings.row) give();
  });

  // At rest the sensor points up on Android, and down on an iPhone.
  const up = Platform.OS === 'ios' ? -1 : 1;
  Gyroscope.setUpdateInterval(settings.turns);
  Accelerometer.setUpdateInterval(settings.pulls);
  const listeners = [
    Accelerometer.addListener(({ x, y, z, timestamp }) => {
      turning.pull({ x: x * up, y: y * up, z: z * up }, timestamp);
    }),
    Gyroscope.addListener(({ timestamp, ...speeds }) => {
      turning.turn(speeds, timestamp);
    }),
  ];
  return {
    heard(ms) {
      if (now > 0) apart = Math.max(apart ?? -Infinity, ms - now * 1000);
    },
    end() {
      give();
      for (const listener of listeners) listener.remove();
    },
  };
}

function nearer(mean: Along | undefined, to: Along, times: number): Along {
  if (mean === undefined) return to;
  return {
    x: mean.x + (to.x - mean.x) / times,
    y: mean.y + (to.y - mean.y) / times,
    z: mean.z + (to.z - mean.z) / times,
  };
}

const dot = (one: Along, other: Along): number =>
  one.x * other.x + one.y * other.y + one.z * other.z;
const lengthOf = (one: Along): number => Math.hypot(one.x, one.y, one.z);

function angleBetween(one: Along, other: Along): number {
  const long = Math.max(lengthOf(one) * lengthOf(other), 1e-6);
  return Math.acos(Math.min(Math.max(dot(one, other) / long, -1), 1));
}

/** How far the car turned between two moments, when its speed went evenly from one to the other. */
const turnedBetween = (from: Moment, to: Moment): number =>
  ((from.speed + to.speed) / 2) * (to.at - from.at);
