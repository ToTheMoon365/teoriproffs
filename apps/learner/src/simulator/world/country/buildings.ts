// The buildings that only the country road has: a church, a barn, a silo and
// the platform of a station. They are built with what the houses of the town
// are built with (town.ts), and stand on the ground at z = 0.
import type { Point } from '@teoriproffs/simulator';
import * as THREE from 'three';

import type { Look } from '../solid';
import type { Surface } from '../surfaces';
import { metal, stone, Town, white, type Corner } from '../town';

const plaster: Surface = { kind: 'plaster', colour: '#f1eee5' };
const slate: Surface = { kind: 'tiles', colour: '#33373b' };
const sheet: Surface = { kind: 'tiles', colour: '#4a4d50' };
const red: Surface = { kind: 'boards', colour: '#8a2c20' };
const door: Look = { colour: '#5e1f17', rough: 0.8, bare: true };
const oak: Look = { colour: '#5a3b24', rough: 0.75, bare: true };
const glass: Look = { colour: '#26313a', rough: 0.14, coat: true, bare: true };
const louvre: Look = { colour: '#2b2f33', rough: 0.9, bare: true };
const copper: Look = { colour: '#6f9c8b', rough: 0.7, metal: 0.15, bare: true };
const gold: Look = { colour: '#d9a72e', rough: 0.3, metal: 0.8, bare: true };
const steel: Look = { colour: '#b7bdc0', rough: 0.5, metal: 0.45, bare: true };
const ribs: Look = { colour: '#979da1', rough: 0.55, metal: 0.45, bare: true };
const concrete: Surface = { kind: 'plaster', colour: '#a9a69d' };
const warning: Look = { colour: '#f1f0ea', rough: 0.7, bare: true };

/** How far the roofs go out over the walls, in metres. */
const eave = 0.5;

/** A long house with a ridge: half its length and its depth, how high its foot and its walls go, and how steep its roof is. */
interface Long {
  readonly w: number;
  readonly d: number;
  readonly foot: number;
  readonly top: number;
  readonly pitch: number;
}

export class Buildings extends Town {
  /** The walls, the gables and the roof of a long house, with its ridge along x. */
  private long({ w, d, foot, top, pitch }: Long, wall: Surface, roof: Surface): void {
    const rise = d * Math.tan(pitch);
    this.to(0, 0, 0, 0);
    this.box(stone, [-w - 0.06, -d - 0.06, -0.1], [w + 0.06, d + 0.06, foot], 'd');
    for (const half of [0, 1]) {
      this.to(0, 0, 0, half * Math.PI);
      this.quad(wall, [-w, -d, foot], [w, -d, foot], [w, -d, top], [-w, -d, top]);
      const [out, eaves, ridge] = [
        -d - eave,
        top - eave * Math.tan(pitch) + 0.12,
        top + rise + 0.12,
      ];
      const [wide, up] = [w + eave, Math.hypot(d + eave, ridge - eaves)];
      this.quad(
        roof,
        [-wide, out, eaves],
        [wide, out, eaves],
        [wide, 0, ridge],
        [-wide, 0, ridge],
        [0, 0, 2 * wide, up],
      );
      // Its thickness, and its lower side.
      this.quad(
        white,
        [-wide, out, eaves - 0.18],
        [wide, out, eaves - 0.18],
        [wide, out, eaves],
        [-wide, out, eaves],
      );
      this.quad(
        white,
        [-wide, 0, ridge - 0.18],
        [wide, 0, ridge - 0.18],
        [wide, out, eaves - 0.18],
        [-wide, out, eaves - 0.18],
      );
      for (const way of [-1, 1]) {
        const x = way * wide;
        const end: [Corner, Corner, Corner, Corner] = [
          [x, out, eaves - 0.18],
          [x, 0, ridge - 0.18],
          [x, 0, ridge + 0.01],
          [x, out, eaves + 0.01],
        ];
        if (way < 0) end.reverse();
        this.quad(white, ...end);
      }
      this.to(0, 0, 0, (half + 0.5) * Math.PI);
      this.quad(wall, [-d, -w, foot], [d, -w, foot], [d, -w, top], [-d, -w, top]);
      this.flat(
        wall,
        [
          [-d, -w, top],
          [d, -w, top],
          [0, -w, top + rise],
        ],
        [
          [0, top - foot],
          [2 * d, top - foot],
          [d, top - foot + rise],
        ],
      );
    }
  }

  /** A pair of large doors on a wall that faces -y, with white boards round it and across it. */
  private barnDoors(x: number, y: number, foot: number, wide: number, high: number): void {
    const half = wide / 2;
    this.box(
      white,
      [x - half - 0.14, y - 0.06, foot],
      [x + half + 0.14, y + 0.02, foot + high + 0.14],
      'n',
    );
    for (const way of [-1, 1]) {
      const [from, to] = way < 0 ? [x - half, x - 0.02] : [x + 0.02, x + half];
      this.box(door, [from, y - 0.09, foot + 0.02], [to, y, foot + high], 'n');
      const [low, top] = [foot + 0.12, foot + high - 0.12];
      const [a, b] = way < 0 ? [from + 0.08, to - 0.08] : [to - 0.08, from + 0.08];
      const line = (z0: number, z1: number): void => {
        const wideLine = 0.13;
        const points: [Corner, Corner, Corner, Corner] = [
          [a, y - 0.1, z0],
          [b, y - 0.1, z1],
          [b, y - 0.1, z1 + wideLine],
          [a, y - 0.1, z0 + wideLine],
        ];
        if (a > b) points.reverse();
        this.quad(white, ...points);
      };
      line(low, low);
      line(top, top);
      line(low, top);
    }
  }

  /** A red barn with a grey roof, whose doors face -y. */
  barn(x: number, y: number, turn: number, long = 26, deep = 11): void {
    const size: Long = { w: long / 2, d: deep / 2, foot: 0.45, top: 4.5, pitch: 0.6 };
    const { w, d, foot, top } = size;
    this.stand(x, y, 0, turn);
    this.long(size, red, sheet);
    for (const half of [0, 1]) {
      this.to(0, 0, 0, half * Math.PI);
      for (const end of [-w, w - 0.16]) {
        this.box(white, [end, -d - 0.035, foot], [end + 0.16, -d + 0.01, top], 'n');
      }
      for (const at of half === 0 ? [-0.72, 0.18, 0.5, 0.82] : [-0.8, -0.5, -0.2, 0.2, 0.5, 0.8]) {
        this.window([at * w, -d, foot + 1.75], [0.95, 0.7], 0);
      }
      this.to(0, 0, 0, (half + 0.5) * Math.PI);
      this.barnDoors(0, -w, foot - 0.3, 3.6, 3.5);
      this.window([0, -w, top + 1.5], [0.9, 0.9], 0);
    }
    this.to(0, 0, 0, 0);
    this.barnDoors(-w * 0.27, -d, foot - 0.3, 4.2, 3.7);
  }

  /** A silo of steel. */
  silo(x: number, y: number, high = 11.5, radius = 2.1): void {
    this.stand(x, y, 0, 0);
    this.pipe(
      steel,
      [
        [0, 0, 0],
        [0, 0, high],
      ],
      radius,
      28,
    );
    for (let ring = 1.4; ring < high; ring += 1.4) {
      this.pipe(
        ribs,
        [
          [0, 0, ring],
          [0, 0, ring + 0.09],
        ],
        radius + 0.03,
        28,
      );
    }
    this.shape(
      steel,
      new THREE.ConeGeometry(radius + 0.12, 1.25, 28)
        .rotateX(Math.PI / 2)
        .translate(0, 0, high + 0.6),
    );
    this.box(ribs, [-0.25, -radius - 0.28, 0], [0.25, -radius + 0.05, high + 0.35], 'd');
  }

  /** A window or a door with a round top on a wall that faces -y: the middle of its lower edge, and its size with its top. */
  private arched(
    stuff: Look,
    [x, y, z]: Corner,
    [wide, high]: readonly [wide: number, high: number],
  ): void {
    const half = wide / 2;
    const arc = Array.from({ length: 9 }, (_, step): Point => {
      const angle = (Math.PI * step) / 8;
      return [x + half * Math.cos(angle), z + high - half + half * Math.sin(angle)];
    });
    const line: Point[] = [[x - half, z], [x + half, z], ...arc];
    this.flat(
      stuff,
      line.map(([along, up]): Corner => [along, y, up]),
      line,
    );
  }

  /** A white church, with its tower at its -x end and the door in it. */
  church(x: number, y: number, turn: number): void {
    const size: Long = { w: 11.5, d: 5.6, foot: 0.5, top: 7, pitch: 0.86 };
    const { w, d, foot } = size;
    this.stand(x, y, 0, turn);
    this.long(size, plaster, slate);
    for (const half of [0, 1]) {
      this.to(0, 0, 0, half * Math.PI);
      for (const at of [-0.62, -0.21, 0.2, 0.61]) {
        this.arched(white, [at * w, -d - 0.02, foot + 1.5], [1.75, 4.25]);
        this.arched(glass, [at * w, -d - 0.04, foot + 1.68], [1.4, 3.9]);
        this.box(
          white,
          [at * w - 0.035, -d - 0.07, foot + 1.68],
          [at * w + 0.035, -d - 0.03, foot + 5.5],
          'n',
        );
        for (const bar of [2.7, 3.7, 4.7]) {
          this.box(
            white,
            [at * w - 0.68, -d - 0.07, foot + bar],
            [at * w + 0.68, -d - 0.03, foot + bar + 0.06],
            'n',
          );
        }
      }
    }
    this.tower(-w - 2.9, 3.4, 18);
  }

  private tower(x: number, half: number, high: number): void {
    this.to(x, 0, 0, 0);
    this.box(stone, [-half - 0.1, -half - 0.1, -0.1], [half + 0.1, half + 0.1, 0.6], 'd');
    this.box(plaster, [-half, -half, 0.6], [half, half, high], 'ud');
    for (const [out, low, up] of [
      [0.16, 11, 11.3],
      [0.3, high - 0.3, high + 0.12],
    ] as const) {
      this.box(white, [-half - out, -half - out, low], [half + out, half + out, up]);
    }
    for (let side = 0; side < 4; side += 1) {
      this.turned(x, side);
      this.arched(white, [0, -half - 0.02, 12.4], [2.2, 3.9]);
      this.arched(louvre, [0, -half - 0.04, 12.6], [1.8, 3.5]);
      for (let slat = 13; slat < 15.4; slat += 0.42) {
        this.box(white, [-0.88, -half - 0.09, slat], [0.88, -half - 0.03, slat + 0.09], 'n');
      }
      this.clock(half);
      // The spire: steep at the top, and out over the walls at its foot.
      const foot = half + 0.45;
      const [low, knee, tip] = [high + 0.12, high + 2.4, high + 15];
      const waist = 1.95;
      this.flat(
        copper,
        [
          [-foot, -foot, low],
          [foot, -foot, low],
          [waist, -waist, knee],
          [-waist, -waist, knee],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
      this.flat(
        copper,
        [
          [-waist, -waist, knee],
          [waist, -waist, knee],
          [0, 0, tip],
        ],
        [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
      );
    }
    this.to(x, 0, 0, 0);
    const tip = high + 14.7;
    this.shape(gold, new THREE.SphereGeometry(0.34, 14, 10).translate(0, 0, tip + 0.35));
    this.box(gold, [-0.06, -0.06, tip + 0.6], [0.06, 0.06, tip + 2.3]);
    this.box(gold, [-0.05, -0.55, tip + 1.55], [0.05, 0.55, tip + 1.67]);
    // The door, towards those who come.
    this.turned(x, 3);
    this.arched(white, [0, -half - 0.03, 0.35], [2.7, 3.9]);
    this.arched(oak, [0, -half - 0.06, 0.4], [2.2, 3.5]);
    this.box(oak, [-0.03, -half - 0.09, 0.4], [0.03, -half - 0.05, 3.7], 'n');
    this.box(concrete, [-2, -half - 1.5, -0.1], [2, -half, 0.35], 'nd');
    this.arched(glass, [0, -half - 0.04, 5.6], [1.2, 2.9]);
  }

  /** Goes to one of the four sides of the tower, so that it faces -y. */
  private turned(x: number, side: number): void {
    this.to(x, 0, 0, (side * Math.PI) / 2);
  }

  private clock(half: number): void {
    const disc = (radius: number, out: number, stuff: Look): void => {
      const line = Array.from({ length: 24 }, (_, step): Point => {
        const angle = (2 * Math.PI * step) / 24;
        return [radius * Math.cos(angle), 9.4 + radius * Math.sin(angle)];
      });
      this.flat(
        stuff,
        line.map(([along, up]): Corner => [along, -half - out, up]),
        line,
      );
    };
    disc(1.08, 0.03, louvre);
    disc(0.96, 0.05, white);
    // Ten past ten, as a clock on a picture shows.
    for (const [angle, long, wide] of [
      [Math.PI * 0.82, 0.55, 0.1],
      [Math.PI * 0.16, 0.82, 0.07],
    ] as const) {
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const corner = (along: number, aside: number): Corner => [
        cos * along - sin * aside * wide,
        -half - 0.07,
        9.4 + sin * along + cos * aside * wide,
      ];
      const hand = [corner(-0.12, -0.5), corner(long, -0.5), corner(long, 0.5), corner(-0.12, 0.5)];
      this.flat(
        louvre,
        hand,
        hand.map(([along, , up]): Point => [along, up]),
      );
    }
  }

  /** A platform along x from one end to the other, whose edge at the rails is on its -y side, with its shelter and its lamps. Gives where the lamps hang. */
  platform(x: number, y: number, turn: number, long: number, deep: number): Corner[] {
    const high = 0.55;
    this.stand(x, y, 0, turn);
    this.box(concrete, [-long / 2, 0, -0.1], [long / 2, deep, high], 'd');
    this.box(warning, [-long / 2, 0.5, high], [long / 2, 0.62, high + 0.008], 'd');
    // The shelter, with glass on three sides.
    const [from, to, back, front] = [-3, 3, deep - 0.4, deep - 1.9];
    for (const post of [from, to]) {
      for (const side of [front, back]) {
        this.box(
          metal,
          [post - 0.04, side - 0.04, high],
          [post + 0.04, side + 0.04, high + 2.4],
          'd',
        );
      }
    }
    this.box(metal, [from - 0.3, front - 0.3, high + 2.4], [to + 0.3, back + 0.2, high + 2.52]);
    this.box(glass, [from, back - 0.02, high + 0.2], [to, back + 0.02, high + 2.2]);
    this.box(oak, [from + 0.8, back - 0.5, high + 0.42], [to - 0.8, back - 0.1, high + 0.49]);
    return [-long * 0.32, long * 0.32].map((along) => {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const aside = deep - 0.35;
      return this.lamp(
        x + cos * along - sin * aside,
        y + sin * along + cos * aside,
        turn - Math.PI / 2,
      );
    });
  }

  /** A low wall of stones along points. */
  wall(points: readonly Point[], high = 0.9): void {
    for (const [index, [x, y]] of points.slice(1).entries()) {
      const [x0, y0] = points[index]!;
      this.stand(x0, y0, 0, Math.atan2(y - y0, x - x0));
      const long = Math.hypot(x - x0, y - y0);
      this.box(stone, [-0.25, -0.3, -0.1], [long + 0.25, 0.3, high], 'd');
      this.box(concrete, [-0.32, -0.36, high], [long + 0.32, 0.36, high + 0.1], 'd');
    }
  }
}
