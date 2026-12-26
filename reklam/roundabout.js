// The roundabout of the film: roundaboutOf, Way and what they need, from packages/simulator/src on the branch
// feat/WP-103-roundabouts, without their types. When that work is merged, take it from the engine instead: read the
// same files in render.mjs, as it reads people.ts, and remove this one.
globalThis.studio.J.ring = (() => {
  // The numbers and the flat shapes that the places are made of, in metres.

  /** A point on the ground: metres to the east and to the north. */

  /** `value`, or the nearer of the two limits when it lies outside them. */
  function clamp(value, least, most) {
    return Math.min(Math.max(value, least), most);
  }

  /** The number that lies `part` of the way from `from` to `to`. */
  function mix(from, to, part) {
    return from + (to - from) * part;
  }

  /** From 0 at `from` to 1 at `to`, slow at both ends. */
  function smooth(from, to, value) {
    const part = clamp((value - from) / (to - from), 0, 1);
    return part * part * (3 - 2 * part);
  }

  /** A shape on the ground, such as a line of paint. */

  /** A straight line of paint from one point to another. */
  function bar([x0, y0], [x1, y1], width) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
    return {
      box: [
        Math.min(x0, x1) - width,
        Math.min(y0, y1) - width,
        Math.max(x0, x1) + width,
        Math.max(y0, y1) + width,
      ],
      distance: (x, y) => {
        const along = Math.abs((x - cx) * ux + (y - cy) * uy) - length / 2;
        const across = Math.abs((y - cy) * ux - (x - cx) * uy) - width / 2;
        return (
          Math.hypot(Math.max(along, 0), Math.max(across, 0)) + Math.min(Math.max(along, across), 0)
        );
      },
    };
  }

  /** A line of paint that follows a circle round the middle of a place, between two angles. */
  function arc(radius, width, from, to) {
    const middle = (from + to) / 2;
    const half = Math.abs(to - from) / 2;
    const reach = radius + width;
    return {
      box: [-reach, -reach, reach, reach],
      distance: (x, y) => {
        const out = Math.hypot(x, y);
        const angle = Math.atan2(y, x) - middle;
        const off = Math.abs(angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI)));
        const along = (off - half) * out;
        const across = Math.abs(out - radius) - width / 2;
        return (
          Math.hypot(Math.max(along, 0), Math.max(across, 0)) + Math.min(Math.max(along, across), 0)
        );
      },
    };
  }

  /** The smaller of two distances, with a soft corner where the two shapes meet, `room` metres wide. */
  function softly(one, other, room) {
    const part = Math.max(room - Math.abs(one - other), 0) / room;
    return Math.min(one, other) - (part * part * room) / 4;
  }

  /** A shape with straight sides and no corner that points inwards. */
  function wedge(corners) {
    const next = (index) => corners[(index + 1) % corners.length];
    const area = corners.reduce(
      (sum, [x, y], index) => sum + x * next(index)[1] - next(index)[0] * y,
      0,
    );
    const sides = corners.map(([x, y], index) => {
      const [nx, ny] = next(index);
      // Outwards is to the right of a side when the corners go against the clock.
      const length = Math.hypot(nx - x, ny - y) * Math.sign(area);
      return { x, y, dx: (nx - x) / length, dy: (ny - y) / length };
    });
    const xs = corners.map(([x]) => x);
    const ys = corners.map(([, y]) => y);
    return {
      box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      distance: (x, y) =>
        Math.max(...sides.map((side) => side.dy * (x - side.x) - side.dx * (y - side.y))),
    };
  }

  // A traffic situation as a description. The content holds it, and the content
  // build, the app and the drawing all work from it (ADR-013).

  /** The four roads that meet in a crossing. The learner comes from the south, which is lowest in the picture. */
  const roads = ['south', 'east', 'north', 'west'];

  /** Who can meet in a crossing. */
  const roadUserKinds = ['car', 'taxi', 'bus', 'truck', 'bike'];

  /** The signs that decide who drives first, by their codes in Vägmärkesförordningen. */
  const prioritySigns = ['B1', 'B2', 'B4'];

  const lights = ['day', 'dusk', 'night'];

  /** The colours of the cars that the learner meets when it drives. The texts call each one by its colour. */
  const colours = ['red', 'white', 'silver', 'dark', 'green', 'sand', 'brown'];

  /**
   * The traffic that the learner meets when it drives:
   * - `none`: nobody comes in the ring before the learner has driven in;
   * - `leaving`: the first one turns out just before it reaches the learner;
   * - `row`: many come close behind each other, and then there is room;
   * - `busy`: a few come at a time, in all kinds of vehicles.
   */
  const traffics = ['none', 'leaving', 'row', 'busy'];

  const weathers = ['dry', 'rain', 'snow', 'fog'];

  /** The ID of the learner's own car in every situation. */
  const learner = 'you';

  /** Someone who comes to the place on one road and leaves it by another. */

  /** The sign at the crossing on each road that has one. */

  /** A crossing of two roads. */

  /** A roundabout with one lane where four roads meet. */

  /** Whether a place is a roundabout, and not a crossing. */
  const isRoundabout = (place) => place.kind === 'roundabout';

  /** Everything that a scene is built from. */

  /** Which way each road leads out of the crossing, in radians from the east and against the clock. */
  const outwards = {
    south: -Math.PI / 2,
    east: 0,
    north: Math.PI / 2,
    west: Math.PI,
  };

  /** How many quarters against the clock it is from one road to another: 1 is to the right of who comes in on the first. */
  function quarters(from, to) {
    return (roads.indexOf(to) - roads.indexOf(from) + 4) % 4;
  }

  /** Which way someone turns in the crossing. */
  function turnOf({ from, to }) {
    const way = quarters(from, to);
    return way === 1 ? 'right' : way === 3 ? 'left' : 'straight';
  }

  /** A place on a way: where it is, which way it goes there in radians, and how much it bends, in 1/m. */

  /** Where a way passes a point. */

  /** The least turn from one angle to another, between minus pi and pi. */
  function turnTo(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  /** Moves each number towards its neighbours, so that a line through them has no corners. */
  function soften(values) {
    let before = values[0];
    for (let index = 1; index < values.length - 1; index += 1) {
      const now = values[index];
      values[index] = now / 2 + (before + values[index + 1]) / 4;
      before = now;
    }
  }

  /**
   * The way of someone who drives: a soft line through points, by its length.
   * Before its start and after its end it goes straight on.
   *
   * It keeps its points as two lists of numbers, because a phone reads those
   * many times faster than pairs, and a drive asks for thousands of places.
   */
  class Way {
    /** How long the way is, in metres. */
    length;
    /** How far it is between two of its points, in metres. */
    step;
    /** How much the way bends at each of its points, in 1/m. */
    bends;
    xs;
    ys;
    angles;

    constructor(through, step = 0.25) {
      const corners = through.filter(
        ([x, y], index) =>
          index === 0 || Math.hypot(x - through[index - 1][0], y - through[index - 1][1]) > 1e-6,
      );
      const far = [0];
      for (let index = 1; index < corners.length; index += 1) {
        const [[x0, y0], [x1, y1]] = [corners[index - 1], corners[index]];
        far.push(far[index - 1] + Math.hypot(x1 - x0, y1 - y0));
      }
      this.length = far.at(-1);
      const last = Math.max(2, Math.round(this.length / step));
      this.step = this.length / last;

      const xs = [];
      const ys = [];
      let corner = 0;
      for (let index = 0; index <= last; index += 1) {
        const at = index * this.step;
        while (corner < corners.length - 2 && far[corner + 1] < at) corner += 1;
        const part = clamp((at - far[corner]) / (far[corner + 1] - far[corner]), 0, 1);
        const [[x0, y0], [x1, y1]] = [corners[corner], corners[corner + 1]];
        xs.push(mix(x0, x1, part));
        ys.push(mix(y0, y1, part));
      }
      for (let round = 0; round < 14; round += 1) {
        soften(xs);
        soften(ys);
      }
      this.xs = xs;
      this.ys = ys;

      let angle = 0;
      this.angles = xs.map((_, index) => {
        const before = Math.max(0, index - 1);
        const after = Math.min(last, index + 1);
        const now = Math.atan2(ys[after] - ys[before], xs[after] - xs[before]);
        // The angle goes on past pi, so that the difference between two points is the turn.
        angle = index === 0 ? now : angle + turnTo(angle, now);
        return angle;
      });
      this.bends = this.angles.map((_, index) => {
        const from = Math.max(0, index - 3);
        const to = Math.min(last, index + 3);
        return (this.angles[to] - this.angles[from]) / ((to - from) * this.step);
      });
    }

    /** The place that lies `metres` along the way. */
    at(metres) {
      const { xs, ys, angles, bends } = this;
      const last = xs.length - 1;
      if (metres < 0 || metres > this.length) {
        const end = metres < 0 ? 0 : last;
        const angle = angles[end];
        const on = metres - end * this.step;
        return {
          x: xs[end] + Math.cos(angle) * on,
          y: ys[end] + Math.sin(angle) * on,
          angle,
          bend: 0,
        };
      }
      const index = clamp(Math.floor(metres / this.step), 0, last - 1);
      const part = metres / this.step - index;
      return {
        x: mix(xs[index], xs[index + 1], part),
        y: mix(ys[index], ys[index + 1], part),
        angle: mix(angles[index], angles[index + 1], part),
        bend: mix(bends[index], bends[index + 1], part),
      };
    }

    /** Where the way passes nearest to a point. */
    near(x, y) {
      const { xs, ys, angles } = this;
      let nearest = 0;
      let least = Infinity;
      const look = (from, to, by) => {
        for (let index = from; index < to; index += by) {
          const east = xs[index] - x;
          const north = ys[index] - y;
          const square = east * east + north * north;
          if (square < least) {
            least = square;
            nearest = index;
          }
        }
      };
      // The nearest of every eighth point, and then of those round it.
      const count = xs.length;
      look(0, count, 8);
      look(Math.max(0, nearest - 7), Math.min(count, nearest + 8), 1);

      let passing = { at: nearest * this.step, off: Math.sqrt(least) };
      for (let end = 0; end < count; end += count - 1) {
        const east = x - xs[end];
        const north = y - ys[end];
        const cos = Math.cos(angles[end]);
        const sin = Math.sin(angles[end]);
        const on = east * cos + north * sin;
        const off = Math.abs(north * cos - east * sin);
        const outside = end === 0 ? on < 0 : on > 0;
        if (outside && off < passing.off) passing = { at: end * this.step + on, off };
      }
      return passing;
    }
  }

  /** How far to the left of a way a point is, below zero to its right, in metres. */
  function asideOf(way, x, y) {
    const { x: east, y: north, angle } = way.at(way.near(x, y).at);
    return (y - north) * Math.cos(angle) - (x - east) * Math.sin(angle);
  }

  /**
   * A way that lies so many metres to the left of another one up to a place on
   * it, and then comes over to it `within` some metres. It is as a car drives that
   * goes on along another way than before.
   */
  function comingOver(way, aside, from, within) {
    const count = Math.round(way.length / way.step);
    return new Way(
      Array.from({ length: count + 1 }, (_, index) => {
        const at = index * way.step;
        const { x, y, angle } = way.at(at);
        const off = aside * (1 - smooth(from, from + within, at));
        return [x - Math.sin(angle) * off, y + Math.cos(angle) * off];
      }),
      way.step,
    );
  }

  /** The points of a soft curve from a point with its direction to another. */
  function curve(from, outwards, to, onwards, pieces = 30) {
    const pull = Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.12;
    return Array.from({ length: pieces + 1 }, (_, index) => {
      const t = index / pieces;
      const [t2, t3] = [t * t, t * t * t];
      const on = (axis) =>
        (2 * t3 - 3 * t2 + 1) * from[axis] +
        (t3 - 2 * t2 + t) * outwards[axis] * pull +
        (3 * t2 - 2 * t3) * to[axis] +
        (t3 - t2) * onwards[axis] * pull;
      return [on(0), on(1)];
    });
  }

  /** The island in the middle, the ring of stone round it that a long vehicle may use, and the lane, in metres. */
  const island = 7;
  const apron = 1.5;
  const width = 5.2;
  /** Where the ring begins and ends, from the middle. */
  const inner = island + apron;
  const outer = inner + width;
  /** Where one drives in the ring: a little nearer to the middle than to the edge. */
  const driven = inner + width / 2 - 0.15;

  /** The width of a lane on the roads, and of the islands between their two ways, and how long those are. */
  const lane = 3.4;
  const between = 2.4;
  const tail = 15;
  /** The crossing for those who walk over a road: where it begins and ends, from the middle. */
  const crossing = { from: outer + 5.2, to: outer + 8.2 };
  /** How far out each way starts and ends. */
  const wayStart = 70;
  /** Where the bends into and out of the ring meet the roads. */
  const bend = outer + 1.8;
  /** How far round it is from the middle of a road to where one has come into the ring, or begins to leave it, in radians. */
  const mouth = 9.2 / driven;

  const whole = 2 * Math.PI;
  /** The turn against the clock from one angle to another, from 0 up to a whole turn. */
  const round = (from, to) => (((to - from) % whole) + whole) % whole;

  /** A way through a roundabout with what one passes on it, in metres along the way. */

  /** One slows down before the crossing and the line, to 22 km/h. */
  const slowlyIn = ({ crossingIn, line }) => ({
    from: crossingIn - 6,
    to: line + 1,
    most: 6.2,
  });

  /**
   * Where someone shows to the right that they turn out, in metres along the way:
   * in good time, but not so early that others take it for the road before
   * (trafikförordningen 3 kap. 65 §).
   */
  function turnsOutAt(ring, { from, to, line, enters, leaves, crossingOut }) {
    const first = ring.exits(from)[0] === to;
    return { from: first ? line - 26 : Math.max(leaves - 10.5, enters), to: crossingOut + 1 };
  }

  /** A post with its signs. */

  /** A roundabout with one lane where four roads meet. Everyone drives round it against the clock. */

  /** A point on a road: `out` metres from the middle, and `aside` metres to the right of who drives in. */
  function on(road, out, aside) {
    const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
    return [cos * out - sin * aside, sin * out + cos * aside];
  }

  /** Half the island between the two ways of a road, where it is still that wide. */
  const parted = (out) => (between / 2) * smooth(outer + tail + 13, outer + tail - 1, out);

  /** The middle of the lane that leads in, from the middle of the road. */
  const aside = (out) => parted(out) + lane / 2;

  /** Half the width of a road, with the island between its two ways. */
  const halfOf = (out) => parted(out) + lane + 0.15;

  /** How far a point is from the island between the two ways of a road, which the crossing cuts in two. */
  function fromIsland(out, off) {
    const begins = outer + 0.9;
    const half = mix(between / 2 - 0.1, 0.42, clamp((out - begins) / (tail - 1), 0, 1));
    const either = (one, other, room) => -softly(-one, -other, room);
    const body = either(either(off - half, begins - out, 0.8), out - outer - tail, 0.7);
    const cut = Math.max(crossing.from - 0.1 - out, out - crossing.to - 0.1);
    return either(body, -cut, 0.25);
  }

  /** The paint of a road: the triangles at the ring, the crossing, and the lines in the middle. */
  function paintOf(road) {
    const paint = [];
    const edge = between / 2;
    // The triangles follow the ring, and point at who comes.
    const across = lane - 0.2;
    const count = Math.round(across / 0.62);
    const triangle = across / count;
    const tooth = (part, out) => {
      const off = edge + 0.15 + part * triangle;
      return on(road, Math.sqrt((outer + 0.35) ** 2 - off * off) + out + 0.18, off);
    };
    for (let index = 0; index < count; index += 1) {
      paint.push(wedge([tooth(index + 0.14, 0), tooth(index + 0.86, 0), tooth(index + 0.5, 0.62)]));
    }
    const stripes = Math.round(lane);
    for (const side of [1, -1]) {
      for (let index = 0; index < stripes; index += 1) {
        const off = side * (edge + 0.1 + ((index + 0.5) * lane) / stripes);
        paint.push(bar(on(road, crossing.from, off), on(road, crossing.to, off), 0.5));
      }
    }
    for (let out = outer + tail + 0.6; out < 58; out += 4) {
      const half = parted(out);
      if (half < 0.35) {
        paint.push(bar(on(road, out, 0), on(road, out + 1, 0), 0.12));
        continue;
      }
      // Where the ways part, a line runs on each side of what lies between them.
      for (const side of [1, -1]) {
        paint.push(
          bar(on(road, out, side * half), on(road, out + 4, side * parted(out + 4)), 0.12),
        );
      }
    }
    return paint;
  }

  /** What a road has of signs: two for who comes in, one for who turns out, and one on the island ahead. */
  function postsOf(road) {
    const [out, seen] = [outwards[road], outwards[road] + 0.42];
    const walk = { signs: [{ code: 'B3', wide: 0.6 }], low: 2.1 };
    return [
      {
        signs: [
          { code: 'B1', wide: 0.8 },
          { code: 'D3', wide: 0.6 },
        ],
        low: 2.1,
        at: on(road, outer + 1.8, halfOf(outer + 2) + 2),
        angle: out + Math.PI,
      },
      {
        ...walk,
        at: on(road, crossing.to + 0.35, halfOf(outer + 9) + 0.75),
        angle: out + Math.PI,
      },
      { ...walk, at: on(road, crossing.from - 0.35, -halfOf(outer + 5) - 0.85), angle: out },
      {
        signs: [{ code: 'X1', wide: 1.5 }],
        low: 0.55,
        at: [Math.cos(seen) * (island - 0.35), Math.sin(seen) * (island - 0.35)],
        angle: seen + Math.PI - 0.25,
      },
    ];
  }

  /** Out of the ring at an angle and away on a road. */
  function away(points, at, to) {
    const onRing = [Math.cos(at) * driven, Math.sin(at) * driven];
    const angle = outwards[to];
    const lead = (out) => on(to, out, -aside(out));
    points.push(
      ...curve(
        onRing,
        [-Math.sin(at), Math.cos(at)],
        lead(bend),
        [Math.cos(angle), Math.sin(angle)],
        24,
      ),
    );
    for (let out = bend + 1; out <= wayStart; out += 1) points.push(lead(out));
  }

  /** Round the ring from one angle to another, without its two ends. */
  function along(points, from, to) {
    const pieces = Math.max(1, Math.round((to - from) / 0.05));
    for (let index = 1; index < pieces; index += 1) {
      const at = mix(from, to, index / pieces);
      points.push([Math.cos(at) * driven, Math.sin(at) * driven]);
    }
  }

  /** Where a way passes nearest to a point, in metres along it. */
  const past = (way, [x, y]) => way.near(x, y).at;
  const ringPoint = (at) => [Math.cos(at) * driven, Math.sin(at) * driven];

  /** What everyone passes on the way out. */
  function leaving(way, at, to) {
    const stop = crossing.from - 0.6;
    return { leaves: past(way, ringPoint(at)), crossingOut: past(way, on(to, stop, -aside(stop))) };
  }

  function route(from, to) {
    const [own, out] = [outwards[from], outwards[to]];
    let enters = own + mouth;
    let leaves = enters + round(enters, out - mouth);
    // The first road out comes so soon that one is in the ring only for a moment.
    if (leaves - enters > whole - 0.35) enters = leaves = own + round(own, out) / 2;
    const lead = (far) => on(from, far, aside(far));
    const points = [];
    for (let far = wayStart; far > bend + 0.5; far -= 1) points.push(lead(far));
    points.push(
      ...curve(
        lead(bend),
        [-Math.cos(own), -Math.sin(own)],
        ringPoint(enters),
        [-Math.sin(enters), Math.cos(enters)],
        24,
      ),
    );
    along(points, enters, leaves);
    away(points, leaves, to);
    const way = new Way(points);
    const stop = crossing.to + 0.9;
    return {
      way,
      from,
      to,
      crossingIn: past(way, lead(stop)),
      line: past(way, lead(outer + 1)),
      enters: past(way, ringPoint(enters)),
      ...leaving(way, leaves, to),
    };
  }

  const ahead = (at, to) => round(at, outwards[to] - mouth);

  function onwards(from, at, to) {
    const back = at - 8 / driven;
    const leaves = at + ahead(at, to);
    const points = [ringPoint(back)];
    along(points, back, leaves);
    away(points, leaves, to);
    const way = new Way(points);
    // Everything on the way in lies behind, before the start of this way.
    return { way, from, to, crossingIn: -99, line: -99, enters: 0, ...leaving(way, leaves, to) };
  }

  function exits(from) {
    const far = (road) => (road === from ? whole : round(outwards[from], outwards[road]));
    return [...roads].sort((one, other) => far(one) - far(other));
  }

  /** How far out along a road a point lies, and how far from the middle of it. */
  function beside(road, x, y) {
    const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
    return [x * cos + y * sin, y * cos - x * sin];
  }

  /** Works out a roundabout with one lane. */
  function roundaboutOf({ turned }) {
    const near = (value, middle, wide) => Math.exp(-(((value - middle) / wide) ** 2));
    const ruts = [-0.78, 0.78];
    return {
      turned,
      island,
      inner,
      outer,
      driven,
      crossing,
      route,
      onwards,
      ahead,
      exits,
      on,
      posts: roads.flatMap(postsOf),
      road: (x, y) => {
        const far = Math.hypot(x, y);
        let off = far - outer;
        let parts = Infinity;
        for (const road of roads) {
          const [out, side] = beside(road, x, y);
          if (out <= -2) continue;
          off = softly(off, Math.max(Math.abs(side) - halfOf(out), 2 - out), 7.5);
          if (out > outer - 1 && out < outer + tail + 2) {
            parts = Math.min(parts, fromIsland(out, Math.abs(side)));
          }
        }
        return Math.max(off, inner - far, -parts);
      },
      paint: [
        ...roads.flatMap(paintOf),
        // The edge of the lane at the stone in the middle.
        ...Array.from({ length: 72 }, (_, index) =>
          arc(inner + 0.22, 0.1, (Math.PI * index) / 36, (Math.PI * (index + 1.02)) / 36),
        ),
      ],
      worn: (x, y) => {
        const far = Math.hypot(x, y);
        const inRing = smooth(outer + 0.4, outer - 0.4, far);
        let most = Math.max(...ruts.map((rut) => near(far, driven + rut, 0.32))) * inRing;
        for (const road of roads) {
          const [out, side] = beside(road, x, y);
          if (out <= outer - 2) continue;
          const onRoad = smooth(outer - 1.5, outer + 1.5, out);
          for (const rut of ruts) {
            most = Math.max(most, near(Math.abs(side), aside(out) + rut, 0.3) * onRoad);
          }
        }
        return most;
      },
      pavement: (distance, x, y) => {
        const far = Math.hypot(x, y);
        if (far < inner + 0.5) return far - island + 0.5;
        // A strip of grass lies between the road and the pavement.
        let paved = Math.min(distance - 1.6, 4.3 - distance) + 0.5;
        for (const road of roads) {
          const [out, off] = beside(road, x, y);
          const side = Math.abs(off);
          if (out > outer - 1 && out < outer + tail + 2 && side < between / 2 + 0.6) return 1;
          if (out > 0 && side < parted(out) + lane + 3.15) {
            paved = Math.max(paved, Math.min(out - crossing.from, crossing.to - out) + 0.6);
          }
        }
        return paved;
      },
    };
  }

  return roundaboutOf({ turned: 0 });
})();
