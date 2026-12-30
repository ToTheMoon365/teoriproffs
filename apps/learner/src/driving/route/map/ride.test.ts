// The drive once more on the map (EP-024), without drawing it: a map that only
// remembers where it was put, and pictures that come one by one. So the film can
// be looked at as a learner sees it, with a finger on the map and on the speed.
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import type { Map as MapView } from 'maplibre-gl';

import { Track as Way } from '../../../simulator/world/round/track';
import { must } from '../../../test/must';
import { noAnswers } from '../../record/answers';
import { follow, judged } from '../round';
import { stopsIn, stopsOf, type Stop } from '../stops';

import type { MapCar } from './car';
import { Ride } from './ride';
import { wideBends } from './tour';
import { trackOf } from './trackOf';
import type { Seat, TrackStop } from './track';

// The library itself draws in a browser only. Here is what it knows of the earth.
jest.mock(
  'maplibre-gl',
  () => {
    class LngLat {
      readonly lng: number;
      readonly lat: number;
      constructor(lng: number, lat: number) {
        [this.lng, this.lat] = [lng, lat];
      }
    }
    class MercatorCoordinate {
      readonly x: number;
      readonly y: number;
      constructor(x: number, y: number) {
        [this.x, this.y] = [x, y];
      }
      static fromLngLat(at: LngLat | [number, number]) {
        const [lng, lat] = Array.isArray(at) ? at : [at.lng, at.lat];
        const up = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
        return new MercatorCoordinate((180 + lng) / 360, (180 - (180 / Math.PI) * up) / 360);
      }
      toLngLat() {
        const up = Math.exp(((180 - this.y * 360) * Math.PI) / 180);
        return new LngLat(this.x * 360 - 180, (360 / Math.PI) * Math.atan(up) - 90);
      }
    }
    return { __esModule: true, LngLat, MercatorCoordinate };
  },
  { virtual: true },
);

interface Put {
  readonly center: { readonly lng: number; readonly lat: number };
  readonly zoom: number;
  readonly bearing: number;
  readonly pitch: number;
  readonly padding: { readonly top: number; readonly bottom: number };
}
type Finger = (event: {
  touches: { clientX: number; clientY: number }[];
  timeStamp: number;
}) => void;

const round = judged(follow(undefined), noAnswers);
const track = trackOf(round, 'example');
const signsOf = (all: readonly Stop[]) => all.map((stop): TrackStop => ({ ...stop, at: [0, 0] }));
const stops = signsOf(stopsOf(round));
/** How long a picture stands, in milliseconds. */
const picture = 1000 / 60;

let now = 0;
let next: FrameRequestCallback | undefined;
beforeEach(() => {
  now = 1000;
  next = undefined;
  jest.spyOn(performance, 'now').mockImplementation(() => now);
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((draws) => {
    next = draws;
    return 1;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {
    next = undefined;
  });
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.assign(globalThis, { window: Object.assign(globalThis, { addEventListener: jest.fn() }) });
});
afterEach(() => {
  jest.restoreAllMocks();
});

/** A map with a drive on it in full screen, seen from the side, with so much air over and under what one sees at first. */
function film(padding: Put['padding'] = { top: 60, bottom: 40 }) {
  let at: Put = {
    center: { lng: track.earth.at[0], lat: track.earth.at[1] },
    ...{ zoom: 12, bearing: 0, pitch: 0, padding },
  };
  const whole = at;
  const fingers: Record<string, Finger> = {};
  const moves: Record<string, (event: { originalEvent?: object }) => void> = {};
  const map = {
    getCanvasContainer: () => ({
      addEventListener: (kind: string, hears: Finger) => (fingers[kind] = hears),
    }),
    on: (kind: string, hears: (event: object) => void) => (moves[kind] = hears),
    getCenter: () => at.center,
    getZoom: () => at.zoom,
    getBearing: () => at.bearing,
    getPitch: () => at.pitch,
    getPadding: () => at.padding,
    jumpTo: (put: Put) => {
      // The library takes no padding under zero, and then the film would stand still.
      if (put.padding.top < 0 || put.padding.bottom < 0) throw new Error('Invalid edge-insets');
      at = put;
    },
    stop: () => undefined,
    triggerRepaint: () => undefined,
  };
  const heard = { second: 0, rests: 0, free: false };
  const ride = new Ride(
    map as unknown as MapView,
    { open: true, tilted: true, covered: { top: 60, bottom: 200 } },
    {
      moves: (second) => (heard.second = second),
      rests: () => (heard.rests += 1),
      takes: () => undefined,
      finds: () => (at = whole),
      frees: (isFree) => (heard.free = isFree),
    },
  );
  ride.draws(track, stops, false);
  /** Lets so many seconds go by, and gives what one saw at each picture. */
  const passes = (seconds: number): Put[] => {
    const seen: Put[] = [];
    for (let i = 0; i < seconds * 60 && next !== undefined; i += 1) {
      now += picture;
      const draws = next;
      next = undefined;
      draws(now);
      seen.push(at);
    }
    return seen;
  };
  const touches = (kind: string, ...spots: readonly number[]) => {
    must(fingers[kind])({
      touches: spots.map((x) => ({ clientX: x, clientY: 300 })),
      timeStamp: now,
    });
  };
  return { ride, heard, passes, touches, moves, sees: () => at };
}

/** Gives the ride a car that only remembers where it stood and what it showed. */
function carOn(ride: Ride): readonly Seat[] {
  const seats: Seat[] = [];
  const car = {
    stands: (seat: Seat | undefined) => {
      if (seat !== undefined) seats.push(seat);
    },
    posts: { shows: 0, sets: () => Promise.resolve(), moves: () => false },
  };
  ride.gets(car as unknown as MapCar);
  return seats;
}

/** How many dp the ground under the middle of the picture goes from one picture to the next. */
const flows = (all: readonly Put[]) =>
  all.slice(1).map((put, i) => {
    const before = must(all[i]);
    const wide = (512 * 2 ** put.zoom) / 360;
    const high = wide / Math.cos((put.center.lat * Math.PI) / 180);
    return Math.hypot(
      (put.center.lng - before.center.lng) * wide,
      (put.center.lat - before.center.lat) * high,
    );
  });

describe('TC-APP-441 the play of a drive on the map', () => {
  test('begins anew when the car is home, whether it drove there or a finger took it there', () => {
    const { ride, heard, passes } = film();
    ride.play(true, null);
    passes(165);
    expect(heard.rests).toBe(1);
    expect(heard.second).toBeGreaterThan(1100);
    // The map has risen to the whole drive. One more press, and it all comes again.
    ride.play(true, null);
    passes(6);
    expect(heard.second).toBeGreaterThan(0);
    expect(heard.second).toBeLessThan(200);
    // A finger on the speed runs to the end of the drive, and there is nothing left to play.
    ride.seek(round.lasted);
    passes(4);
    heard.second = 0;
    ride.play(true, round.lasted);
    passes(6);
    expect(heard.second).toBeGreaterThan(0);
    expect(heard.second).toBeLessThan(200);
    expect(heard.rests).toBe(1);
  });

  test('goes on from where it stands when a finger has stopped it on the way', () => {
    const { ride, heard, passes } = film();
    ride.play(true, null);
    passes(8);
    ride.seek(600);
    passes(4);
    ride.play(true, 600);
    passes(3);
    expect(heard.second).toBeGreaterThan(599);
    expect(heard.second).toBeLessThan(800);
  });

  test('comes nearer with two fingers while the car drives on', () => {
    const { ride, heard, passes, touches, sees } = film();
    ride.play(true, null);
    passes(8);
    const before = sees().zoom;
    // Another film just like it, without the fingers, says how near it would have been.
    touches('touchstart', 100);
    touches('touchstart', 100, 200);
    touches('touchmove', 50, 250);
    passes(1);
    touches('touchend');
    const { second } = heard;
    passes(1);
    expect(sees().zoom - before).toBeGreaterThan(0.6);
    expect(heard.second).toBeGreaterThan(second);
    expect(heard.free).toBe(false);
    // As far away as one likes, but the earth stays larger than the picture.
    for (let i = 0; i < 9; i += 1) ride.nears(-1);
    passes(3);
    expect(sees().zoom).toBeGreaterThanOrEqual(10.5);
    expect(sees().zoom).toBeLessThan(before - 3);
  });

  test('lets a finger take the map away from the car, and flies back to it', () => {
    const { ride, heard, passes, touches, moves, sees } = film();
    ride.play(true, null);
    passes(8);
    touches('touchstart', 100);
    must(moves.dragstart)({ originalEvent: {} });
    expect(heard.free).toBe(true);
    const held = sees();
    const { second } = heard;
    passes(3);
    // The car drives on, and the map stays where the finger wants it.
    expect(sees()).toBe(held);
    expect(heard.second).toBeGreaterThan(second);
    touches('touchend');
    ride.goesAlong();
    expect(heard.free).toBe(false);
    passes(3);
    expect(sees()).not.toBe(held);
    expect(heard.rests).toBe(0);
  });

  test('follows a finger that runs over the whole drive without rushing the ground by', () => {
    const { ride, passes, sees } = film();
    ride.play(true, null);
    passes(8);
    const seen: Put[] = [];
    // From one end to the other in a second and a half, told some twenty times a second.
    for (let i = 0; i <= 30; i += 1) {
      ride.seek(200 + (i / 30) * 850);
      seen.push(...passes(0.05));
    }
    const near = sees();
    seen.push(...passes(5));
    // The map rises as the finger hurries, and comes down to the car where it stops.
    expect(Math.min(...seen.map(({ zoom }) => zoom))).toBeLessThan(14);
    expect(sees().zoom).toBeGreaterThan(near.zoom + 0.5);
    // Near the ground it never goes by faster than the eye can follow, in dp from one picture to the next.
    const flow = flows(seen).filter((_, i) => must(seen[i]).zoom > 15);
    expect(flow.length).toBeGreaterThan(60);
    expect(Math.max(...flow)).toBeLessThan(30);
  });

  test('goes on when what lies over the map gets a little lower as the film begins', () => {
    const { ride, passes, sees } = film({ top: 0, bottom: 0 });
    ride.play(true, null);
    passes(0.05);
    ride.update({ open: true, tilted: true, covered: { top: 59.6, bottom: 199.7 } });
    const [first] = passes(3);
    expect(must(first).padding).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(sees().padding.bottom).toBeCloseTo(199.7, 1);
  });

  test('TC-APP-471 stays where it is when they say which lane they took, and the car goes over to it', () => {
    const { ride, passes, sees } = film();
    const seats = carOn(ride);
    const { at } = must(round.places.find((one) => one.kind === 'ring' && one.took !== undefined));
    ride.play(true, at - 2);
    passes(4);
    ride.play(false, null);
    passes(2);
    const [stood, seen] = [must(seats.at(-1)), sees()];
    const other = judged(follow(undefined), { ...noAnswers, lanes: [{ at, lane: 'outer' }] });
    ride.draws(trackOf(other, 'example', 'outer'), signsOf(stopsOf(other)), false);
    const after = passes(2);
    const stands = must(seats.at(-1));
    const [east, north] = [0, 1].map(
      (i) => (must(stands.at[i]) - must(stood.at[i])) / must(track.earth.metre[i]),
    );
    // Over to the other lane, and hardly on along the way.
    expect(Math.hypot(must(east), must(north))).toBeGreaterThan(3);
    expect(Math.hypot(must(east), must(north))).toBeLessThan(7);
    expect(Math.abs(stands.along - stood.along)).toBeLessThan(4);
    // The map goes there softly, and as near as it was.
    expect(Math.max(...flows([seen, ...after]))).toBeLessThan(20);
    expect(Math.abs(sees().zoom - seen.zoom)).toBeLessThan(0.2);
    // The car of another drive has not begun to drive.
    ride.draws(trackOf(round, 'another'), stops, false);
    expect(ride.isOn).toBe(false);
  });

  describe('comes down to what one looks for, and not to it for another kind', () => {
    const nearest = (at: number, shows: (ride: Ride) => void) => {
      const { ride, passes } = film();
      shows(ride);
      ride.play(true, at - 4);
      return Math.max(...passes(8).map(({ zoom }) => zoom));
    };
    const looksFor = (group: 'lanes' | 'rings' | 'people') => (ride: Ride) => {
      ride.shows(signsOf(stopsIn(stopsOf(round), group)), true);
    };

    test('TC-APP-460 at a change of lanes', () => {
      const { at } = must(round.changes?.[0]);
      expect(nearest(at, () => undefined)).toBeGreaterThan(18);
      expect(nearest(at, looksFor('lanes'))).toBeGreaterThan(18);
      expect(nearest(at, looksFor('people'))).toBeLessThan(17);
    });

    test('TC-APP-468 at a roundabout', () => {
      const { at } = must(
        round.places.find((one) => one.kind === 'ring' && one.took !== undefined),
      );
      expect(nearest(at, () => undefined)).toBeGreaterThan(17.5);
      expect(nearest(at, looksFor('rings'))).toBeGreaterThan(17.5);
      expect(nearest(at, looksFor('people'))).toBeLessThan(17);
    });
  });

  describe('TC-APP-459 at a change of lanes', () => {
    const { way: on, at, side, ...change } = must(round.changes?.[0]);
    const way = new Way(track.ways, wideBends);
    const [from, to] = [change.from, change.to].map((along) => way.on(on, along));
    const around = (seats: readonly Seat[]) =>
      seats.filter(({ along }) => along > must(from) - 90 && along < must(to) + 40);

    test('blinks to its side in good time before the car goes over, and until it is there', () => {
      const { ride, passes } = film();
      const seats = carOn(ride);
      ride.play(true, at - 8);
      passes(12);
      const seen = around(seats);
      const lit = seen.filter(({ signals }) => signals !== undefined);
      expect(new Set(lit.map(({ signals }) => signals))).toEqual(new Set([side]));
      expect(must(from) - must(lit[0]).along).toBeGreaterThan(65);
      expect(must(lit.at(-1)).along).toBeLessThan(must(to));
      expect(must(seen.at(-1)).along).toBeGreaterThan(must(to) + 30);
      // It has come on three times before the car moves to the side.
      const comesOn = seen.filter(
        ({ along, signals }, i) =>
          along < must(from) && signals !== undefined && seen[i - 1]?.signals === undefined,
      );
      expect(comesOn.length).toBeGreaterThanOrEqual(3);
    });

    test('keeps its lamps lit while the film stands still', () => {
      const { ride, passes } = film();
      const seats = carOn(ride);
      ride.play(true, at - 2);
      passes(3);
      ride.play(false, null);
      passes(3);
      const still = seats.slice(-20);
      expect(around(still)).toHaveLength(20);
      expect(new Set(still.map(({ signals }) => signals))).toEqual(new Set([side]));
    });
  });

  test('goes from picture to picture so evenly that nothing jerks', () => {
    const { ride, passes } = film();
    ride.play(true, null);
    const steps = flows(passes(110)).slice(150);
    // How much the step over the ground changes from one picture to the next, in dp.
    const jerks = steps.slice(1).map((step, i) => Math.abs(step - must(steps[i])));
    expect(Math.max(...jerks)).toBeLessThan(1.5);
  });
});
