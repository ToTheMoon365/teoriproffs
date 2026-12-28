// The drive once more on the map (EP-024): the car goes the way that they went,
// the map glides after it, the way lights up behind it, and the signs stand up
// beside it. It is there so that one sees where everything was. A finger can
// take the map away from the car, and the car to another place.
import { LngLat, MercatorCoordinate, type Map as MapView } from 'maplibre-gl';

import { Track as Way } from '../../../simulator/world/round/track';

import type { MapCar } from './car';
import { Flight, type Look } from './flight';
import { Ground, metresOfDp } from './ground';
import { shortest, Tour, type Shot } from './tour';
import { Trail } from './trail';
import type { Degrees, Seat, Track, TrackStop } from './track';

interface RideEvents {
  /** Where the car is, in seconds of the drive. */
  readonly moves: (second: number) => void;
  /** The film is over, and one sees the whole drive again. */
  readonly rests: () => void;
  /** The map's own way, signs and pins go while the film shows its own, and come back after it. */
  readonly takes: (over: boolean) => void;
  /** Puts the map so that one sees the whole drive. */
  readonly finds: () => void;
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
  car: MapCar | undefined;
  private way = new Way([]);
  private tour = new Tour(this.way, [], 0);
  private ground = new Ground([0, 0]);
  private earth: Track['earth'] = { at: [0, 0], metre: [0, 0] };
  private stops: readonly TrackStop[] = [];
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
  private follows = true;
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
    // A finger takes the map away from the car.
    for (const event of ['dragstart', 'pitchstart', 'rotatestart', 'zoomstart'] as const) {
      map.on(event, (moved) => {
        if (moved.originalEvent === undefined) return;
        this.follows = false;
        this.flight = undefined;
      });
    }
  }

  /** Another drive. */
  draws(track: Track, stops: readonly TrackStop[]): void {
    this.halts();
    this.earth = track.earth;
    this.way = new Way(track.ways);
    this.stops = [];
    // The map of all drives, and that of one outside the maps of the app, have no film.
    if (this.way.long === 0) return;
    const middle = this.way.spot(this.way.long / 2);
    this.ground = new Ground(this.placeOf(middle.x, middle.y));
    this.trail.draws(track, this.way, this.ground, this.placeOf);
    this.shows(stops);
  }

  /** The signs that stand along the way, all of them or those of one kind. */
  shows(stops: readonly TrackStop[]): void {
    if (this.way.long === 0) return;
    this.stops = stops;
    const second = this.tour.at(this.time).second;
    const calm = stops.filter((stop) => stop.calm).map((stop) => this.way.on(stop.way, stop.along));
    this.tour = new Tour(this.way, calm, this.ground.at[1]);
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
    void this.car?.posts.sets(this.stops, this.way, this.ground, this.placeOf).then(() => {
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
    return this.isFilm;
  }

  /** Lets the car drive on from where it stands, or lets it roll out and stop. */
  play(on: boolean, from: number | null): void {
    if (this.way.long === 0) return;
    this.plays = on;
    if (!on) return;
    const isNew = !this.isOut || this.rises !== undefined;
    this.time = isNew && from === null ? 0 : this.tour.time(from ?? 0);
    this.isOut = true;
    if (this.props.open) this.begins(this.isFilm && !isNew ? flies.to : flies.in);
    this.wakes();
  }

  /** Puts the car where it was at a second of the drive, or takes it away. */
  seek(second: number | null): void {
    if (this.way.long === 0) return;
    if (second === null) {
      this.halts();
      return;
    }
    [this.plays, this.goes, this.isOut] = [false, 0, true];
    this.time = this.tour.time(second);
    if (this.props.open) this.begins();
    this.wakes();
  }

  /** Flies to a second of the drive. A car that drives comes up to the place, and one that stands is there. */
  go(second: number): void {
    if (this.way.long === 0) return;
    this.isOut = true;
    this.goes = 0;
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
    this.leaves();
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
    this.flight = new Flight(
      this.now(),
      this.look(this.tour.at(this.time)),
      performance.now(),
      lasts,
    );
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
    const goal = props.tilted ? 1 : 0;
    this.leans += (goal - this.leans) * (1 - Math.exp(-passed * 5));
    if (Math.abs(goal - this.leans) < 0.002) this.leans = goal;

    const shot = tour.at(this.time);
    this.car?.stands(this.seat(shot));
    this.trail.far = shot.along;
    const dp = metresOfDp(this.map, this.ground.at[1]);
    let moves = false;
    if (this.car !== undefined && this.isFilm) {
      const { posts } = this.car;
      if (this.rises === undefined) posts.shows = Math.min(posts.shows + passed * 1.6, 1);
      moves = posts.moves(shot.along, passed, dp) || posts.shows < 1;
    }
    if (this.isFilm && this.follows) this.sees(this.rises ?? this.look(shot), now);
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
    const isStill = !this.plays && this.goes === 0 && this.flight === undefined && !moves;
    this.frame = isStill && this.leans === goal ? undefined : requestAnimationFrame(this.steps);
  };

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
      padding: { top, bottom, left: 0, right: 0 },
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
  private look({ along, zoom, bearing }: Shot): Look {
    const { covered } = this.props;
    const spot = this.way.spot(along);
    const { x, y } = MercatorCoordinate.fromLngLat(new LngLat(...this.placeOf(spot.x, spot.y)));
    return {
      x,
      y,
      zoom: zoom - side.out * (1 - this.leans),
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

  private seat({ along, second }: Shot): Seat {
    const { way } = this;
    const { x, y, angle } = way.pose(along);
    const turns = way.angle(along + 3.5, 3.5) - way.angle(along - 3.5, 3.5);
    const bends = Math.atan2(Math.sin(turns), Math.cos(turns));
    const steer = Math.atan((bends * wheels.axles) / 7);
    const [was, is, becomes] = [second - 1, second, second + 1].map((at) => way.at(at));
    return {
      at: this.placeOf(x, y),
      bearing: 90 - (angle * 180) / Math.PI,
      along,
      steer: Math.min(Math.max(steer, -wheels.most), wheels.most),
      brakes: 2 * is! - was! - becomes! > braking,
    };
  }
}
