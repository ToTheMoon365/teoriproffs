import { describe, expect, it } from 'vitest';

import {
  leftTurns,
  offRoad,
  poseOf,
  provisionsOnRoad,
  RoadDrive,
  sideRoads,
  triedOnRoad,
  type LeftTurn,
  type RoadDriver,
} from '../src/index.ts';
import { random } from '../src/random.ts';
import { helpOf, timeout } from './drives.ts';
import { must } from './must.ts';
import {
  by,
  does,
  finish,
  keeps,
  looksRound,
  mannerOf,
  mine,
  remarksOnRoad,
  saysOnRoad,
  takeRoad,
  watching,
  when,
  whoTouch,
  type OnRoad,
} from './road-drives.ts';

const { at } = sideRoads.across;
/** Those in which the learner turns, and does not drive on. */
const turned = leftTurns.filter((event) => event !== 'leftQueue');
/** How far it is from the middle of the road to the car's side towards those who come, in metres. Below zero it is in their lane. */
const toMiddle = (you: RoadDriver): number => 1.8 - you.d - you.size.half;
/** Whether the car has left the road by the side road to the left. */
const isAway = ({ turnsOff, s }: RoadDriver): boolean =>
  turnsOff !== undefined && s > must(turnsOff.across)[1];
/** The foot of somebody who wants to be so fast at a place, in km/h, and slows down for it softly. */
const comesTo = (you: RoadDriver, s: number, kmh: number): number =>
  Math.sqrt((kmh / 3.6) ** 2 + 2 * 1.7 * Math.max(0, s - you.s)) * 3.6;

describe('TC-APP-424 a left turn off the country road (3 kap. 24 and 26 §§)', { timeout }, () => {
  it('turns near the middle of the road, and on to the right half of the side road (3 kap. 26 §)', () => {
    for (const event of turned) {
      let nearest = Infinity;
      const { drive } = takeRoad(event, { seed: must(triedOnRoad(event)[0]) }, (now) => {
        const you = mine(now);
        if (you.s > at - 30 && you.s < at - 8) nearest = Math.min(nearest, toMiddle(you));
      });
      const you = mine(drive);
      expect([event, isAway(you)]).toEqual([event, true]);
      // Beside the line, and not over it.
      expect(nearest).toBeGreaterThan(0.1);
      expect(nearest).toBeLessThan(0.4);
      // The side road runs away from the road here, so its right half is beyond its middle.
      const { x, y } = poseOf(you, you.at, { aside: you.d });
      const middle = drive.road.line.at(at, 20);
      const ahead = drive.road.line.at(at).angle;
      const beyond = (x - middle.x) * Math.cos(ahead) + (y - middle.y) * Math.sin(ahead);
      expect(beyond).toBeGreaterThan(you.size.half - 0.2);
      expect(beyond + you.size.half).toBeLessThan(sideRoads.across.half);
    }
  });

  it('has only the road to follow for whoever has turned, or has driven past the crossing', () => {
    for (const [event, turns] of [
      ['leftFree', true],
      ['leftQueue', false],
    ] as const) {
      const said: string[] = [];
      takeRoad(event, { seed: 1 }, (now) => {
        const { line, speed } = now;
        const isPast = turns ? speed.most === 70 : mine(now).s > at;
        if (isPast && line.tone === 'task') said.push(line.says);
      });
      expect(new Set(said)).toEqual(new Set(['followRoad']));
    }
  });

  it('has 80 on the road, and the base speed on a side road without a sign (3 kap. 17 §)', () => {
    const limits: number[] = [];
    takeRoad('leftFree', { seed: 1 }, ({ speed: { most } }) => {
      if (limits.at(-1) !== most) limits.push(most);
    });
    expect(limits).toEqual([80, 70]);
  });

  it('lets everyone who comes towards drive by, so that nobody has to brake (3 kap. 24 §)', () => {
    for (const event of turned) {
      for (const seed of triedOnRoad(event)) {
        let brakes = 0;
        takeRoad(event, { seed }, ({ others }) => {
          for (const { lane, s, pull, gone } of others) {
            if (!gone && lane.towards === true && s > at && s < at + 200)
              brakes = Math.min(brakes, pull);
          }
        });
        expect([event, seed, brakes > -0.7]).toEqual([event, seed, true]);
      }
    }
  });

  it('slows down so softly that nobody behind has to brake hard (3 kap. 26 §)', () => {
    for (const seed of triedOnRoad('leftClose')) {
      let brakes = 0;
      const { drive } = takeRoad('leftClose', { seed }, ({ about }) => {
        brakes = Math.min(brakes, must(about[0]).pull);
      });
      expect(isAway(mine(drive))).toBe(true);
      expect(brakes).toBeGreaterThan(-3);
    }
  });

  it('drives on with a queue behind and no gap ahead, and nobody has to brake (3 kap. 16 and 26 §§)', () => {
    for (const seed of triedOnRoad('leftQueue')) {
      let [slowest, brakes] = [Infinity, 0];
      const taken = takeRoad('leftQueue', { seed }, (now) => {
        slowest = Math.min(slowest, mine(now).speed * 3.6);
        for (const { pull } of now.about) brakes = Math.min(brakes, pull);
      });
      expect(mine(taken.drive).turnsOff).toBeUndefined();
      expect(mine(taken.drive).s).toBeGreaterThan(at + 60);
      expect(slowest).toBeGreaterThan(70);
      expect(brakes).toBeGreaterThan(-1);
      expect(must(taken.remarks[0])).toEqual({ subject: 'turn', why: 'droveOn', grade: 'good' });
      expect(saysOnRoad(taken, 'goodFlow')).toBe(true);
    }
  });

  it('shows the arrow until the turn is over, and not after it (3 kap. 65 §)', () => {
    for (const event of turned) {
      let [showed, stillOn] = [true, false];
      takeRoad(event, { seed: must(triedOnRoad(event)[1]) }, (now) => {
        const { s, signal, turnsOff } = mine(now);
        if (turnsOff === undefined) return;
        const round = s - turnsOff.from;
        if (round > 0 && round < 12) showed &&= signal === 'left';
        if (round > 16) stillOn ||= signal !== 'straight';
      });
      expect([event, showed, stillOn]).toEqual([event, true, false]);
    }
  });

  it('is right about the same for whoever looks round before the arrow, and in a film (D-225)', () => {
    for (const event of leftTurns) {
      for (const seed of triedOnRoad(event)) {
        for (const looks of [{ looksFor: looksRound }, { manner: { looks: 3 } }]) {
          const taken = takeRoad(event, { seed, help: 0, ...looks });
          expect([event, seed, remarksOnRoad(taken)]).toEqual([event, seed, []]);
          expect(taken.drive.ended).toBe('out');
          expect(taken.drive.seconds).toBeLessThan(40);
        }
      }
    }
  });

  it('knows whom one has let by, and what one has looked for', () => {
    const why = Object.fromEntries(
      leftTurns.map((event) => {
        const [first] = takeRoad(event, { seed: must(triedOnRoad(event)[0]) }).remarks;
        return [event, `${must(first).subject}: ${must(first).why}`];
      }),
    );
    expect(why).toEqual({
      leftFree: 'turn: free',
      leftClose: 'turn: free',
      leftMeets: 'turn: waited',
      leftQueue: 'turn: droveOn',
      leftHidden: 'turn: looked',
      leftPassed: 'turn: letPast',
    });
  });

  it('names the provisions on the turn, on those behind and on the arrow', () => {
    for (const event of leftTurns) {
      const sections = provisionsOnRoad(event).map(({ section }) => section);
      expect(sections).toEqual(
        expect.arrayContaining(['3 kap. 24 §', '3 kap. 26 §', '3 kap. 65 §']),
      );
    }
  });

  // ------------------------------------------------------- with one's own hands

  /** The learner slows down softly for the corner, with the arrow on from `shows` metres before it. */
  const turns = (
    event: LeftTurn,
    { shows = 130, kmh = 17, seed = 1 }: { shows?: number; kmh?: number; seed?: number } = {},
  ): OnRoad => {
    let tapped = false;
    return watching(
      event,
      (you) => {
        if (!tapped && you.s > at - shows) {
          tapped = true;
          return 'left';
        }
        return keeps(you, you.s < at - 9 ? Math.min(80, comesTo(you, at - 12, kmh)) : 40);
      },
      { seed },
    );
  };

  /** Somebody who shows the arrow with a queue behind, and turns it off again when the car has come near. */
  const turnsInQueue = (help: 0 | 1 | 2): OnRoad => {
    const taps = [150, 60];
    return watching(
      'leftQueue',
      (you) => {
        const [next] = taps;
        if (next !== undefined && you.s > at - next) {
          taps.shift();
          return 'left';
        }
        return keeps(you, 74);
      },
      { help },
    );
  };

  it('turns for whoever shows the arrow and slows down, and is silent when it goes well', () => {
    const taken = turns('leftFree');
    expect(remarksOnRoad(taken)).toEqual([]);
    expect(isAway(mine(taken.drive))).toBe(true);
    expect(saysOnRoad(taken, 'goodTurn')).toBe(true);
  });

  it('drives on for whoever has no arrow on, which is no fault', () => {
    const taken = watching('leftFree', (you) => keeps(you, 78));
    expect(mine(taken.drive).turnsOff).toBeUndefined();
    expect(remarksOnRoad(taken)).toEqual(['turn: missed, help']);
    expect(saysOnRoad(taken, 'signalLeft')).toBe(true);
  });

  it('is late with an arrow just before the corner (3 kap. 65 §)', () => {
    expect(remarksOnRoad(turns('leftFree', { shows: 55 }))).toEqual(['signals: late, help']);
  });

  it('turns the arrow off for whoever comes too fast, and does not brake hard for the corner (3 kap. 15 §)', () => {
    const drive = new RoadDrive('leftFree', { seed: 1, help: 1 });
    let hardest = 0;
    let tapped = false;
    const taken = finish(
      drive,
      () => {
        does(drive, 'gas');
        if (tapped || mine(drive).s < at - 130) return;
        tapped = true;
        does(drive, 'left');
      },
      () => {
        hardest = Math.min(hardest, mine(drive).pull);
      },
    );
    expect(remarksOnRoad(taken)).toEqual(['speed: corner, miss']);
    expect(saysOnRoad(taken, 'tooFastToTurn')).toBe(true);
    expect(hardest).toBeGreaterThan(-1);
    expect(mine(drive).turnsOff).toBeUndefined();
    expect(drive.ended).toBe('out');
  });

  it('brakes before the middle of the road when somebody comes, and lets the car go on after them', () => {
    for (const [event, why] of [
      ['leftMeets', 'braked'],
      ['leftHidden', 'braked'],
      ['leftPassed', 'behind'],
    ] as const) {
      for (const seed of triedOnRoad(event)) {
        let [hit, isOver] = [undefined as string | undefined, false];
        const [mistake] =
          event === 'leftPassed' ? (['turnNow'] as const) : (['turnBefore'] as const);
        const taken = takeRoad(event, { seed, manner: mannerOf(event, mistake) }, (now) => {
          hit ??= whoTouch(now);
          const { speed, d, size, s } = mine(now);
          // Where it stands it is not in the way of those who come towards.
          if (speed < 0.1 && s < at) isOver ||= 1.8 - d - size.half < -0.5;
        });
        expect([event, seed, remarksOnRoad(taken)]).toEqual([event, seed, [`turn: ${why}, miss`]]);
        expect([event, seed, hit, isOver]).toEqual([event, seed, undefined, false]);
        expect(isAway(mine(taken.drive))).toBe(true);
      }
    }
  });

  it('sees who stops the queue behind, and helps them to drive on (3 kap. 26 §)', () => {
    for (const seed of triedOnRoad('leftQueue')) {
      const taken = takeRoad('leftQueue', { seed, manner: mannerOf('leftQueue', 'stopAndWait') });
      expect(remarksOnRoad(taken)[0]).toMatch(/^turn: queue/u);
      expect(saysOnRoad(taken, 'stopsQueue')).toBe(true);
    }
  });

  it('says what one waits for, and earlier the more help it gives', () => {
    const lines: readonly (readonly [LeftTurn, string])[] = [
      ['leftFree', 'signalLeft'],
      ['leftMeets', 'waitForMeeting'],
      ['leftHidden', 'lookBehindLorry'],
      ['leftPassed', 'waitForPasser'],
    ];
    for (const [event, word] of lines) {
      const times = ([0, 1, 2] as const).map((help) =>
        when(
          word === 'signalLeft' ? by(event, help, []) : takeRoad(event, { seed: 1, help }),
          word,
        ),
      );
      expect([word, times]).toEqual([word, [...times].sort((one, other) => other - one)]);
      expect(must(times[1])).toBeLessThan(Infinity);
    }
    // To drive on with a queue behind is a piece of advice, and nobody hears it who wants little help.
    const heard = ([0, 1, 2] as const).map((help) =>
      saysOnRoad(turnsInQueue(help), 'driveOnWithQueue'),
    );
    expect(heard).toEqual([false, true, true]);
  });

  const seedIn = (event: LeftTurn, number: number): number => {
    const seeds = triedOnRoad(event);
    return must(seeds[number % seeds.length]);
  };

  it.each(leftTurns)('hits nobody, whatever one presses in the corner: %s', (event) => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const chance = random(seed * 101 + 3);
      const drive = new RoadDrive(event, { seed: seedIn(event, seed), help: helpOf(seed) });
      const [goal, slowAt, tapAt] = [11 + chance() * 18, 330 + chance() * 90, 300 + chance() * 160];
      let [tapped, next] = [false, 0];
      let hit: string | undefined;
      finish(
        drive,
        () => {
          const you = mine(drive);
          if (!tapped && you.s > tapAt) {
            tapped = true;
            drive.tap('left');
          }
          if (you.s < at - 18) does(drive, keeps(you, you.s > slowAt ? goal : 76));
          else if (drive.seconds >= next) {
            next = drive.seconds + 0.15 + chance() * 1.3;
            const what = chance();
            does(drive, what < 0.55 ? 'gas' : what > 0.8 ? 'brake' : 'roll');
          }
        },
        (now) => {
          hit ??= whoTouch(now);
        },
      );
      expect([seed, hit, drive.ended]).toEqual([seed, undefined, 'out']);
    }
  });

  it('has asphalt under both sides of a car that turns there', () => {
    let nearest = -Infinity;
    for (const event of turned) {
      takeRoad(event, { seed: must(triedOnRoad(event)[2]) }, (now) => {
        const { road } = now;
        const you = mine(now);
        if (you.turnsOff === undefined || you.s < you.turnsOff.from) return;
        const here = road.line.at(at);
        for (const side of [-you.size.half, you.size.half]) {
          const { x, y } = poseOf(you, you.at, { aside: you.d + side });
          const [east, north] = [x - here.x, y - here.y];
          const [cos, sin] = [Math.cos(here.angle), Math.sin(here.angle)];
          nearest = Math.max(
            nearest,
            offRoad(road, at + east * cos + north * sin, north * cos - east * sin),
          );
        }
      });
    }
    expect(nearest).toBeLessThan(0);
  });
});
