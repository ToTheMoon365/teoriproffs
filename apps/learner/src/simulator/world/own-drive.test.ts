// What the learner sees from the driver's seat in a drive of their own: the
// head turns softly, nothing shakes when the pictures come as unevenly as they
// do on a phone, and the picture goes on without a break (SWR-APP-479).
import { describe, expect, it, jest } from '@jest/globals';
import {
  poseOf,
  type Drive,
  type Road,
  type RoadDrive,
  type WalkedWay,
} from '@teoriproffs/simulator';
import { Quaternion } from 'three';

import type { RideTask } from '../ride';

import type { Act } from './act';
import { Camera } from './camera';
import { RingAct, type DriveParts } from './drive';
import { haveJumped, type Standing } from './jumps';
import { RoadAct } from './road-drive';
import type { DriveOrders, StageProps } from './stage';

/** How long after each other the pictures come: evenly as on a computer, and as on a phone, in seconds. */
const evenly = [1 / 60];
const unevenly = [1 / 60, 1 / 120, 1 / 40, 1 / 60, 1 / 30, 1 / 60, 1 / 60, 1 / 40, 1 / 120, 1 / 30];

const inRing = (to: Road, walks?: WalkedWay): RideTask => ({
  place: { kind: 'roundabout', turned: 0 },
  to,
  traffic: 'busy',
  walks,
});
const past: RideTask = { place: { kind: 'motorway' }, event: 'pass' };
const off: RideTask = { place: { kind: 'countryRoad' }, event: 'leftFree' };

/** A drive in the scene, in which somebody drives as the learner does when all goes well. */
function drives(task: RideTask): RingAct | RoadAct {
  const orders: DriveOrders = {
    run: 1,
    task,
    seed: 1,
    help: 1,
    pressed: true,
    brakes: false,
    taps: [],
    list: false,
    sounds: false,
  };
  const props: StageProps = {
    scene: { place: task.place, light: 'day', weather: 'dry', roadUsers: [] },
    light: 'day',
    weather: 'dry',
    view: 'seat',
    phase: 'ask',
    order: [],
    run: 0,
    covered: 0,
    floor: 0,
    bar: { side: 'right', wide: 60, from: 0, to: 0 },
    words: {
      you: '',
      names: {},
      first: {
        rightHand: '',
        leftTurn: '',
        giveWay: '',
        stop: '',
        roundabout: '',
        walker: '',
        cyclist: '',
      },
      youWait: '',
      waits: '',
    },
    holds: false,
    still: false,
    sleeps: false,
    drive: orders,
  };
  const parts = { sound: { horn: jest.fn(), tick: jest.fn() }, tell: jest.fn(), onEnd: jest.fn() };
  const act = new ('event' in task ? RoadAct : RingAct)(
    props,
    orders,
    parts as unknown as DriveParts,
  );
  driveOf(act).letDrive({});
  return act;
}

/** The drive that the scene shows, which it keeps to itself. */
const driveOf = (act: RingAct | RoadAct): Drive | RoadDrive =>
  (act as unknown as { readonly drive: Drive | RoadDrive }).drive;

/** Plays a drive to its end, picture by picture. */
function toTheEnd(act: RingAct | RoadAct, gaps: readonly number[], each: (gap: number) => void) {
  for (let picture = 0; driveOf(act).ended === undefined; picture += 1) {
    if (picture > 6000) throw new Error('The drive has no end.');
    const gap = gaps[picture % gaps.length] ?? 0;
    act.play(gap);
    each(gap);
  }
}

/** The most that the turning of the picture changes in a drive from the seat, in degrees a second in a second. */
function changesIn(task: RideTask, gaps: readonly number[]): number {
  const act = drives(task);
  const camera = new Camera();
  camera.look('seat', true);
  const last = new Quaternion();
  let [most, before, known] = [0, 0, 0];
  toTheEnd(act, gaps, (gap) => {
    const [you, moment] = [act.cast[0], act.now[0]];
    if (you === undefined || moment === undefined) throw new Error('Nobody drives.');
    const { way = you.way }: Act = act;
    const car = poseOf({ ...you, way }, moment.at, moment);
    const steer = (act instanceof RoadAct ? act.steer() : undefined) ?? car.steer;
    camera.shows = act.part;
    camera.step(gap, { ...car, steer }, act.glance(), [393, 852]);
    const speed = (last.angleTo(camera.lens.quaternion) * 180) / Math.PI / gap;
    last.copy(camera.lens.quaternion);
    known += 1;
    if (known > 2) most = Math.max(most, Math.abs(speed - before) / gap);
    before = speed;
  });
  return most;
}

describe('the picture from the seat', () => {
  it.each([
    ['in a roundabout', inRing('north')],
    ['where somebody walks over the road', inRing('north', 'both')],
    ['past a lorry on a motorway', past],
    ['round the corner to a side road', off],
  ] as const)('TC-APP-366 turns softly %s, however unevenly the pictures come', (_, task) => {
    // The head sets off softly: at once it changed by more than 1,200.
    expect(changesIn(task, evenly)).toBeLessThan(300);
    // What is worked out from two pictures shook here by more than 4,000. A look over the shoulder in a bend comes to 510.
    expect(changesIn(task, unevenly)).toBeLessThan(550);
  });
});

describe('those who walk over the road ahead', () => {
  it('TC-APP-394 have the eyes of the learner until they have gone past the car', () => {
    const act = drives(inRing('north', 'both')) as RingAct;
    const drive = driveOf(act) as Drive;
    const sides: number[] = [];
    let after: number | undefined;
    toTheEnd(act, evenly, () => {
      const [eyes, last] = [act.glance(), sides.at(-1)];
      if (drive.walksOver === undefined) expect(eyes).toBe(0);
      // Nothing else turns the head then.
      else expect(act.facing()).toBeUndefined();
      if ((act.now[0]?.speed ?? 0) > 0.05 || drive.walksOver === undefined) return;
      // While the car stands they walk from one side to the other, and then the eyes are on the road.
      if (eyes === 0) after ??= sides.length;
      else if (last !== undefined) expect(Math.abs(eyes - last)).toBeLessThan(0.2);
      sides.push(eyes);
    });
    expect(Math.max(...sides) - Math.min(...sides)).toBeGreaterThan(0.2);
    expect(after).toBeGreaterThan(0);
  });

  it('TC-APP-394 have the mark of the teacher over the one that it braked for', () => {
    const act = drives(inRing('east', 'out')) as RingAct;
    const drive = driveOf(act) as Drive;
    drive.letDrive({ hurries: true });
    toTheEnd(act, evenly, () => undefined);
    expect(drive.ended).toBe('stopped');
    act.play(1 / 60);
    const walks = act.walked[act.walkers.findIndex(({ id }) => id === drive.marks)];
    expect(act.labels()).toEqual([{ of: [walks?.x, walks?.y, expect.any(Number)], look: 'mark' }]);
  });
});

describe('whether somebody has jumped', () => {
  const standing = ({ now, way }: Act): Standing => ({ now, way });

  it.each(['west', 'north', 'east', 'south'] as const)(
    'TC-APP-367 goes on without a break when the car takes another way in the ring to the %s',
    (to) => {
      const act = drives(inRing(to));
      const begins = standing(act);
      let [before, ways] = [begins, 0];
      toTheEnd(act, unevenly, (gap) => {
        const now = standing(act);
        expect(haveJumped(now, before, 0, gap)).toBe(false);
        if (now.way !== before.way) ways += 1;
        before = now;
      });
      expect(ways).toBeGreaterThan(0);
      // Back at the line everyone has.
      expect(haveJumped(begins, before, 0, 1 / 60)).toBe(true);
    },
  );
});
