// The drive once more on the map (EP-024): the car goes the way that they went,
// the map glides after it, the way lights up behind it, and the signs stand up
// beside it. It is there so that one sees where everything was. A finger can
// take the map away from the car (hands.ts), and the car to another place
// (chase.ts).
import { LngLat, MercatorCoordinate, type Map as MapView } from 'maplibre-gl';

import { blinks } from '../../../simulator/world/blinks';
import { Track as Way } from '../../../simulator/world/round/track';

import type { MapCar } from './car';
import { Chase } from './chase';
import { Flight, type Look } from './flight';
import { Ground, metresOfDp } from './ground';
import { handsOn } from './hands';
import { LaneLayer } from './lanes';
import { isRing, isSlip } from './stand';
import { ringScenesOn, scenesOn, shortest, slipScenesOn, Tour, wideBends, type Shot } from './tour';
import type { Asphalt, Degrees, Seat, Track, TrackStop } from './track';
import { Trail } from './trail';

interface RideEvents {
  /** Where the car is, in seconds of the drive. */
  readonly moves: (second: number) => void;
  /** The film is over, and one sees the whole drive again. */
  readonly rests: () => void;
  /** The map's own way, signs and pins go while the film shows its own, and come back after it. */
  readonly takes: (over: boolean) => void;
  /** Puts the map so that one sees the whole drive. */
  readonly finds: () => void;
  /** The map has left the car, or is with it again. */
  readonly frees: (isFree: boolean) => void;
}

export interface RideProps {
  readonly open: boolean;
  readonly tilted: boolean;
  readonly covered: { readonly top: number; readonly bottom: number };
}

/** How much the map leans in the film, and how much more of the ground one sees from above. */
const side = { pitch: 60, out: 0.7 };
/** From the side the car stands low in the picture, by so many dp, so that one sees far ahead of it. */
const low = 150;
/** How long each flight lasts, in milliseconds: into the film, to another place, and up to the whole drive. */
const flies = { in: 2100, to: 1050, up: 2600 };
/** How fast the car runs to where a finger wants it, and how much of the film is left where it is as good as home, in seconds. */
const runs = { pull: 17, home: 3 };
/** How far a finger can bring the film nearer and farther away, in steps of the zoom, and how near and far one is at most. */
const nears = { out: -4.5, in: 2.2, far: 10.5, near: 18.8 };
/** Before the car is at a place that one asks for, so many seconds of the film are left. */
const comes = 1.1;
/** How long the app waits between two words of where the car is, in milliseconds. */
const says = 110;
/** A car that slows down by so much has its brake lights lit, in m/s². */
const braking = 0.7;
/** How far it is between the axles of a car, in metres, and the most that its front wheels steer. */
const wheels = { axles: 2.7, most: 0.55 };

export class Ride {
  readonly trail = new Trail();
  readonly lanes = new LaneLayer();
  car: MapCar | undefined;
  /** Which drive it is. */
  private of = '';
  private way = new Way([]);
  private tour = new Tour(this.way, [], 0);
  private ground = new Ground([0, 0]);
  private earth: Track['earth'] = { at: [0, 0], metre: [0, 0] };
  private stops: readonly TrackStop[] = [];
  /** Where one sees the lanes of the drive. */
  private asphalt: Asphalt = { lanes: [], rings: [], slips: [] };
  /** Where the car signals, in metres of the whole way, and since when it does. */
  private signals: readonly Omit<Track['signals'][number], 'way'>[] = [];
  private blinker: { side: Seat['signals']; since: number } = { side: undefined, since: 0 };
  /** When in the film it is, in seconds, how fast it goes, from 0 to 1, and whether it shall go. */
  private time = 0;
  private goes = 0;
  private plays = false;
  /** Whether the car stands on the map, and whether the film has the whole screen. */
  private isOut = false;
  private isFilm = false;
  private flight: Flight | undefined;
  /** What one sees after the film, while the map flies up to it. */
  private rises: Look | undefined;
  /** How much one sees it from the side, from 0 to 1. */
  private leans = 0;
  /** Whether the map goes with the car, and whether a finger lies on it now. */
  private follows = true;
  private isHeld = false;
  private isFree = false;
  /** How much nearer than the film itself the fingers want it, and how much it is. */
  private near = { shall: 0, is: 0 };
  /** Where in the film a finger wants the car, how fast the car runs there, and how one sees that. */
  private aims: number | undefined;
  private runs = 0;
  private chase: Chase | undefined;
  private along = 0;
  private frame: number | undefined;
  private before = 0;
  private said = 0;
  /** How long the last pictures took, in milliseconds. */
  private readonly took: number[] = [];

  private readonly map: MapView;
  private readonly events: RideEvents;
  private props: RideProps;

  constructor(map: MapView, props: RideProps, events: RideEvents) {
    [this.map, this.props, this.events] = [map, props, events];
    const isPinched = handsOn(map, {
      moves: () => this.isFilm && this.follows && this.frame !== undefined,
      holds: (on) => {
        if (this.isHeld === on) return;
        this.isHeld = on;
        // Whoever only touched it sees the film go on, softly.
        if (!on && this.isFilm && this.follows) this.softens();
      },
      nears: (by) => {
        this.nears(by);
      },
    });
    // A finger takes the map away from the car.
    for (const event of ['dragstart', 'pitchstart', 'rotatestart', 'zoomstart'] as const) {
      map.on(event, (moved) => {
        if (moved.originalEvent !== undefined && !isPinched()) this.lets();
      });
    }
  }

  /** The way of a drive. When the two in the car have said something of the drive that is there, the car stays where it is. */
  draws(track: Track, stops: readonly TrackStop[], few: boolean): void {
    if (track.of !== this.of) this.halts();
    this.of = track.of;
    this.earth = track.earth;
    this.way = new Way(track.ways, wideBends);
    [this.stops, this.asphalt] = [[], track];
    this.signals = track.signals.map(({ way, from, to, side: of }) => ({
      ...{ from: this.way.on(way, from), to: this.way.on(way, to), side: of },
    }));
    // The map of all drives, and that of one outside the maps of the app, have no film.
    if (this.way.long === 0) return;
    const middle = this.way.spot(this.way.long / 2);
    this.ground = new Ground(this.placeOf(middle.x, middle.y));
    this.trail.draws(track, this.way, this.ground, this.placeOf);
    this.lanes.draws(track, this.way, this.ground, this.placeOf);
    this.shows(stops, few);
    if (!this.isOut) return;
    if (this.isOn && this.flight === undefined) this.softens();
    else this.wakes();
  }

  /** The signs that stand along the way, all of them or those of one kind. Whoever looks for the changes of lanes, for the roundabouts or for the slip roads sees the lanes at each of them, and for another kind at none. */
  shows(stops: readonly TrackStop[], few: boolean): void {
    if (this.way.long === 0) return;
    this.stops = stops;
    const second = this.tour.at(this.time).second;
    const calm = stops.filter((stop) => stop.calm).map((stop) => this.way.on(stop.way, stop.along));
    const most = (are: (stop: TrackStop) => boolean, all: readonly unknown[]) =>
      few ? (stops.some(are) ? all.length : 0) : undefined;
    const { lanes, rings, slips } = this.asphalt;
    this.tour = new Tour(this.way, calm, this.ground.at[1], {
      lanes: [
        ...scenesOn(lanes, this.way, most(isChange, lanes)),
        ...slipScenesOn(slips, this.way, most(isSlip, slips)),
      ],
      rings: ringScenesOn(rings, this.way, most(isRing, rings)),
    });
    this.time = this.isOut ? this.tour.time(second) : 0;
    this.stands();
  }

  /** The car is read later than the map. */
  gets(car: MapCar): void {
    this.car = car;
    this.stands();
    if (this.isOut) this.wakes();
  }

  private stands(): void {
    if (this.way.long === 0) return;
    const { stops, way, asphalt, ground, placeOf } = this;
    void this.car?.posts.sets(stops, way, asphalt, ground, placeOf).then(() => {
      this.map.triggerRepaint();
    });
  }

  update(props: RideProps): void {
    const before = this.props;
    this.props = props;
    if (props.open && !before.open && this.plays) {
      this.begins(flies.in);
      this.wakes();
    }
    if (!props.open && before.open) this.halts();
    if (props.tilted !== before.tilted && this.isFilm) this.wakes();
  }

  /** Whether the film has the map now. */
  get isOn(): boolean {
    return this.isFilm && this.follows;
  }

  /** The map stays where it is, and the car drives on alone. */
  lets(): void {
    if (!this.isFilm || !this.follows) return;
    // On the way up to the whole drive there is nothing left to follow.
    if (this.rises !== undefined) {
      this.halts();
      return;
    }
    this.follows = false;
    this.flight = undefined;
    this.tellsFree();
  }

  /** The map flies back to the car. */
  goesAlong(): void {
    if (!this.isFilm || this.follows) return;
    this.begins(flies.to);
    this.wakes();
  }

  /** Brings the film nearer by so many steps of the zoom. Without a film to bring nearer it says no. */
  nears(by: number): boolean {
    if (!this.isFilm || !this.follows || this.rises !== undefined) return false;
    const { near } = this;
    near.shall = Math.min(Math.max(near.shall + by, nears.out), nears.in);
    this.wakes();
    return true;
  }

  private tellsFree(): void {
    const isFree = this.isFilm && !this.follows;
    if (isFree === this.isFree) return;
    this.isFree = isFree;
    this.events.frees(isFree);
  }

  /** Lets the car drive on from where it stands, or lets it roll out and stop. A car that is home begins again. */
  play(on: boolean, from: number | null): void {
    if (this.way.long === 0) return;
    this.plays = on;
    if (!on) return;
    const isNew = !this.isOut || this.rises !== undefined;
    const time = from === null ? 0 : this.tour.time(from);
    this.time = time > this.tour.lasts - runs.home ? 0 : time;
    this.stopsRunning();
    this.isOut = true;
    if (this.props.open) this.begins(this.isFilm && !isNew ? flies.to : flies.in);
    this.wakes();
  }

  /** Lets the car run to where it was at a second of the drive, as a finger wants it, or takes it away. */
  seek(second: number | null): void {
    if (this.way.long === 0) return;
    if (second === null) {
      this.halts();
      return;
    }
    const isNew = !this.isOut;
    [this.plays, this.goes, this.isOut] = [false, 0, true];
    const begins = this.aims === undefined;
    this.aims = this.tour.time(second);
    if (isNew) this.time = this.aims;
    if (begins) {
      this.runs = 0;
      this.along = this.tour.at(this.time).along;
      if (this.props.open) this.chases();
    }
    this.wakes();
  }

  /** From what one sees now, the map begins to go with the finger. */
  private chases(): void {
    const from = this.now();
    const isNear = this.isFilm && this.follows && this.rises === undefined;
    this.events.finds();
    const whole = this.now();
    this.puts(from);
    this.begins();
    this.chase = new Chase(whole, { part: isNear ? 1 : 0, bearing: isNear ? from.bearing : 0 });
    this.flight = new Flight(from, this.picture(0), performance.now());
  }

  private stopsRunning(): void {
    this.aims = this.chase = undefined;
    this.runs = 0;
  }

  /** Flies to a second of the drive. A car that drives comes up to the place, and one that stands is there. */
  go(second: number): void {
    if (this.way.long === 0) return;
    this.isOut = true;
    this.goes = 0;
    this.stopsRunning();
    this.time = Math.max(this.tour.time(second) - (this.plays ? comes : 0), 0);
    if (this.props.open) this.begins(this.isFilm ? flies.to : flies.in);
    this.wakes();
  }

  /** The sign on its post that a finger met. */
  hit(x: number, y: number): number | undefined {
    return this.isFilm ? this.car?.posts.hit(x, y) : undefined;
  }

  /** Takes the car and all of the film away at once. */
  halts(): void {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = this.flight = this.rises = undefined;
    [this.plays, this.goes, this.isOut, this.follows] = [false, 0, false, true];
    this.near = { shall: 0, is: 0 };
    this.stopsRunning();
    this.leaves();
    this.tellsFree();
    this.car?.stands(undefined);
  }

  private leaves(): void {
    if (!this.isFilm) return;
    this.isFilm = false;
    this.trail.shows = 0;
    if (this.car !== undefined) this.car.posts.shows = 0;
    this.events.takes(false);
  }

  /** The map flies to the car from what one sees now, or follows it without a flight of its own. */
  private begins(lasts?: number): void {
    this.follows = true;
    this.rises = undefined;
    if (!this.isFilm) {
      this.isFilm = true;
      this.leans = this.props.tilted ? 1 : 0;
      this.trail.shows = 1;
      this.events.takes(true);
    }
    this.flight = new Flight(this.now(), this.picture(0), performance.now(), lasts);
    this.tellsFree();
  }

  /** From where the map was held it goes to the car again, as fast as a finger is followed. */
  private softens(): void {
    this.flight = new Flight(this.now(), this.picture(0), performance.now());
    this.wakes();
  }

  private wakes(): void {
    if (this.frame !== undefined) return;
    this.before = performance.now();
    this.frame = requestAnimationFrame(this.steps);
  }

  private readonly steps = (now: number): void => {
    const lasted = now - this.before;
    if (__DEV__ && this.plays) this.took.push(lasted);
    const passed = Math.min(Math.max(lasted, 0), 80) / 1000;
    this.before = now;
    const { tour, flight, props } = this;
    // The film gets under way as the flight ends, and rolls out when it stops.
    const shall = this.plays && (flight?.part(now) ?? 1) > 0.7;
    this.goes += ((shall ? 1 : 0) - this.goes) * (1 - Math.exp(-passed * (shall ? 3.4 : 9)));
    if (this.goes < 0.004 && !shall) this.goes = 0;
    this.time = Math.min(this.time + passed * this.goes, tour.lasts);
    this.runsTo(passed);
    const goal = props.tilted ? 1 : 0;
    this.leans = towards(this.leans, goal, passed * 5);
    const { near } = this;
    near.is = towards(near.is, near.shall, passed * 13);

    const shot = tour.at(this.time);
    this.car?.stands(this.seat(shot, now));
    this.trail.far = shot.along;
    const dp = metresOfDp(this.map, this.ground.at[1]);
    let moves = false;
    if (this.car !== undefined && this.isFilm) {
      const { posts } = this.car;
      if (this.rises === undefined) posts.shows = Math.min(posts.shows + passed * 1.6, 1);
      moves = posts.moves(shot.along, passed, dp) || posts.shows < 1;
    }
    if (this.isFilm && this.follows && !this.isHeld) this.sees(this.picture(passed), now);
    if (this.plays && now - this.said > says) {
      this.said = now;
      this.events.moves(shot.second);
    }
    if (flight?.isOver(now) === true) {
      this.flight = undefined;
      if (this.rises !== undefined) {
        this.halts();
        return;
      }
    }
    if (this.plays && this.time >= tour.lasts) this.ends();
    const isStill =
      !this.plays && this.goes === 0 && this.flight === undefined && this.aims === undefined;
    const stays = isStill && !moves && this.leans === goal && near.is === near.shall;
    this.frame = stays ? undefined : requestAnimationFrame(this.steps);
  };

  /** The car runs to where the finger is, without a jerk when the finger moves on. */
  private runsTo(passed: number): void {
    const { aims, time } = this;
    if (aims === undefined) return;
    const away = time - aims;
    const push = this.runs + runs.pull * away;
    const rest = Math.exp(-runs.pull * passed);
    this.time = aims + (away + push * passed) * rest;
    this.runs = (this.runs - runs.pull * push * passed) * rest;
    const isThere = Math.abs(this.time - aims) < 0.003 && Math.abs(this.runs) < 0.02;
    if (isThere) this.time = aims;
    const isSeen = this.chase === undefined || this.chase.isAt(this.look(this.tour.at(aims)));
    if (isThere && isSeen && !this.isHeld) this.stopsRunning();
  }

  /** What one shall see now, so much after the picture before. */
  private picture(passed: number): Look {
    if (this.rises !== undefined) return this.rises;
    const shot = this.tour.at(this.time);
    const film = this.look(shot);
    const { chase, along } = this;
    this.along = shot.along;
    if (chase === undefined) return film;
    const speed = passed > 0 ? Math.abs(shot.along - along) / passed : 0;
    return chase.look(
      film,
      speed,
      metresOfDp(this.map, this.ground.at[1]) * 2 ** this.map.getZoom(),
      passed,
    );
  }

  /** The car is home. The map rises until one sees the whole drive. */
  private ends(): void {
    [this.plays, this.goes] = [false, 0];
    this.events.moves(this.tour.at(this.time).second);
    if (__DEV__) this.tells();
    this.events.rests();
    if (!this.isFilm) return;
    const from = this.now();
    this.events.finds();
    this.rises = this.now();
    this.puts(from);
    this.follows = true;
    this.flight = new Flight(from, this.rises, performance.now(), flies.up);
  }

  /** How smooth the film was on this phone, for whoever builds the app. */
  private tells(): void {
    const all = this.took.splice(0).sort((one, other) => one - other);
    const at = (share: number) => (all[Math.floor(share * (all.length - 1))] ?? 0).toFixed(1);
    console.warn(
      `The film on the map: ${String(all.length)} pictures, half of them within ${at(0.5)} ms, 95 of 100 within ${at(0.95)}, the slowest ${at(1)}.`,
    );
  }

  private sees(goal: Look, now: number): void {
    this.puts(this.flight === undefined ? goal : this.flight.look(goal, now));
  }

  private puts({ x, y, zoom, bearing, pitch, top, bottom }: Look): void {
    this.map.jumpTo({
      center: new MercatorCoordinate(x, y).toLngLat(),
      zoom,
      bearing,
      pitch,
      // What lies over the map may get lower on the way there, and the library stops at a padding under zero.
      padding: { top: Math.max(top, 0), bottom: Math.max(bottom, 0), left: 0, right: 0 },
    });
  }

  /** What one sees of the map now. */
  private now(): Look {
    const { map } = this;
    const { x, y } = MercatorCoordinate.fromLngLat(map.getCenter());
    const { top = 0, bottom = 0 } = map.getPadding();
    return {
      ...{ x, y, top, bottom },
      ...{ zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() },
    };
  }

  /** What one sees at a moment of the film. */
  private look({ zoom, bearing, ...middle }: Shot): Look {
    const { covered } = this.props;
    const { x, y } = MercatorCoordinate.fromLngLat(new LngLat(...this.placeOf(middle.x, middle.y)));
    return {
      x,
      y,
      zoom: Math.min(
        Math.max(zoom - side.out * (1 - this.leans) + this.near.is, nears.far),
        nears.near,
      ),
      bearing: shortest(bearing) * this.leans,
      pitch: side.pitch * this.leans,
      top: covered.top + low * this.leans,
      bottom: covered.bottom,
    };
  }

  private readonly placeOf = (x: number, y: number): Degrees => {
    const { at, metre } = this.earth;
    return [at[0] + x * metre[0], at[1] + y * metre[1]];
  };

  /** The side whose turn signal shines. It blinks while the car drives, and stays lit while the car stands in the film. */
  private shines(along: number, now: number): Seat['signals'] {
    const on = this.signals.find(({ from, to }) => along >= from && along < to)?.side;
    if (on !== this.blinker.side) this.blinker = { side: on, since: now };
    return this.plays && !blinks((now - this.blinker.since) / 1000) ? undefined : on;
  }

  private seat({ along, second, heading }: Shot, now: number): Seat {
    const { way } = this;
    const { x, y } = way.spot(along);
    const turns = way.angle(along + 3.5, 3.5) - way.angle(along - 3.5, 3.5);
    const bends = Math.atan2(Math.sin(turns), Math.cos(turns));
    const steer = Math.atan((bends * wheels.axles) / 7);
    const [was, is, becomes] = [second - 1, second, second + 1].map((at) => way.at(at));
    return {
      at: this.placeOf(x, y),
      bearing: heading,
      along,
      steer: Math.min(Math.max(steer, -wheels.most), wheels.most),
      brakes: 2 * is! - was! - becomes! > braking,
      signals: this.shines(along, now),
    };
  }
}

const isChange = ({ picture }: TrackStop): boolean =>
  picture === 'changesLane' || picture === 'changesLaneRight';

/** A number on its way to another, a part of what is left each time, until it is there. */
function towards(from: number, to: number, part: number): number {
  const next = from + (to - from) * (1 - Math.exp(-part));
  return Math.abs(to - next) < 0.002 ? to : next;
}
