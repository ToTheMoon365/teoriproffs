// The places as living pictures: one take of a drive through each of them at real speed, with where the
// driver looks, when the indicator blinks and whom the learner has to mind. `films` holds the take of each,
// `filmOf` works out where everybody is at every moment, and `stage` shows it through a round lens.
(() => {
  const K = window.kit, { line, cubic, way, on, pose, nearest, drives, through, scenes, colour } = K;
  const { sin, cos, PI, min, max, floor, hypot, abs } = Math, rad = (d) => (d * PI) / 180;

  /** Where the driver looks: the direction from the car, half the angle, how far and from where, in units. */
  const looks = {
    rear: { turn: 180, half: 11, far: 118, from: [-9, 0] }, rightMirror: { turn: 161, half: 9, far: 112, from: [4, 8] }, leftMirror: { turn: -161, half: 9, far: 112, from: [4, -8] },
    rightBlind: { turn: 118, half: 25, far: 66, from: [0, 5] }, leftBlind: { turn: -118, half: 25, far: 66, from: [0, -5] },
    left: { turn: -58, half: 24, far: 150, from: [5, -2] }, right: { turn: 58, half: 24, far: 150, from: [5, 2] }, ahead: { turn: 0, half: 15, far: 120, from: [12, 0] }, both: undefined,
  };
  const cone = ({ turn, half, far, from: [x, y] }) => { const p = (a) => [x + cos(rad(a)) * far, y + sin(rad(a)) * far].map((v) => v.toFixed(1)).join(' '); return `M${x} ${y}L${p(turn - half)}A${far} ${far} 0 0 1 ${p(turn + half)}Z`; };

  /** A take from the movement of a still scene, in which everybody comes so many seconds later: the looks need that time before the signal (D-225). */
  const later = (id, seconds, more) => () => {
    const { span, time, me, cars = [], people = [] } = scenes[id]();
    const stops = (one) => (one.stops ?? []).map((stop) => ({ ...stop, until: stop.until + seconds }));
    const comes = (one) => ({ ...one, stops: stops(one), ...(one.late === undefined ? { from: (one.from ?? 0) - one.speed * seconds } : { late: one.late + seconds }) });
    const base = { base: id, span, time: time + seconds, me: comes(me), cars: cars.map(comes), people: people.map(comes) };
    return { ...base, ...more(base) };
  };
  /** A road from below and up, and the other way, for whoever drives on a motorway from the moment when they are at `y`. */
  const along = (x, y, t, speed, up = true) => ({ on: way(line([x, up ? 2100 : -1890], [x, up ? -1890 : 2100])), speed, first: speed, from: (up ? 2100 - y : y + 1890) - speed * t });
  /** The looks before a turn, each for most of a second: the rear mirror, and the mirror and the blind spot of that side. */
  const before = (side, from = 0.4) => ['rear', `${side}Mirror`, `${side}Blind`].map((look, i) => [look, from + 0.85 * i, from + 0.85 * (i + 1)]);

  const films = {
    ringTwo: later('ringTwo', 2.7, ({ me, cars }) => {
      const { through } = scenes.ringTwo();
      const passes = (on, x, y, t, paint) => ({ on, paint, speed: 60, first: 60, from: nearest(on, x, y) - 57 * t });
      return {
        time: 16.5, me: { ...me, stops: [{ ...me.stops[0], until: 7 }] },
        cars: [{ ...cars[0], stops: [{ ...cars[0].stops[0], until: 7.1 }] }, passes(through('N', 'E', 0), 0, 92, 4.2, 'white'), passes(through('W', 'E', 1), 0, 120, 6, 'red')],
        steps: [['ringLane', 0], ['ringWaitTwo', 3], ['changesLane', 7.2], ['ringOut', 10.4], ['ringLeave', 13.8]],
        looks: [['left', 2.8, 6.9], ['rear', 7.6, 8.4], ['leftMirror', 8.4, 9.2], ['leftBlind', 9.2, 10], ['rear', 10.8, 11.6], ['rightMirror', 11.6, 12.4], ['ahead', 14, 16]],
        marks: [['sign', 94, 133, 0.6, 2.6], ['car', 1, 2.8, 4.8], ['car', 2, 4.8, 6.8], ['car', 0, 7.6, 10.2]],
      };
    }),
    ringSmall: later('ringSmall', 2.7, () => ({
      time: 15.8,
      steps: [['ringSlow', 0], ['ringSame', 3], ['ringSoon', 7.8], ['ringLeave', 11.8]],
      looks: [['left', 2.8, 7.4], ['rear', 9.6, 10.4], ['rightMirror', 10.4, 11.2], ['ahead', 12, 14]],
      marks: [['sign', 68, 71, 1.7, 3.1], ['car', 0, 3.2, 7.6]],
    })),
    joins: () => {
      const scene = K.motorway('joins', true);
      return {
        scene, span: 290, leans: 1, time: 11.4,
        me: { ...scene.me, from: 250, first: 118, speed: 190, pull: 10, signals: [['left', 1045, 1580]] },
        cars: [{ ...along(12.25, 310, 1.6, 204), paint: 'yellow' }, { ...along(-12.25, -760, 8.4, 204), paint: 'white' }, { ...along(-79, -100, 4.4, 200, false), paint: 'red' }, { ...along(-104, -1000, 9.4, 180, false), paint: 'grey' }],
        steps: [['joinSpeed', 0], ['looksLeft', 2.7], ['joinIn', 5.9], ['distance', 8.6]],
        looks: [...before('left', 2.8), ['ahead', 8.7, 11]],
        marks: [['car', 0, 0.6, 3.4]],
      };
    },
    leaves: () => {
      const scene = K.motorway('leaves', true);
      return {
        scene, span: 290, leans: 1, time: 13.6,
        me: { ...scene.me, from: 182, first: 190, speed: 190, zones: [[1700, 168], [1900, 148], [2100, 130]].map(([from, speed]) => ({ from, to: 9e3, speed })), signals: [['right', 1230, 1730]] },
        cars: [{ ...along(-12.25, 900, 5.2, 204), paint: 'yellow' }, { ...along(-79, 1500, 2, 200, false), paint: 'red' }, { ...along(-104, 300, 8.6, 180, false), paint: 'grey' }],
        steps: [['leaveLane', 0], ['looksRight', 2.7], ['leaveIn', 5.9], ['leaveSlow', 8.6]],
        looks: [['ahead', 0.5, 2.4], ...before('right', 2.8), ['ahead', 6, 8]],
        marks: [],
      };
    },
    motorway: () => {
      const scene = K.motorway('motorway', true);
      return {
        scene, span: 290, leans: 1, time: 12.4,
        me: { ...scene.me, from: 0, first: 188, speed: 188, side: 90, signals: [['left', 990, 1440]] },
        cars: [{ ...along(12.25, 1080 - 425, 0, 150), paint: 'white', truck: true }, { ...along(-79, 516, 3, 200, false), paint: 'red' }, { ...along(-104, -330, 7.5, 180, false), paint: 'grey' }],
        steps: [['laneRight', 0], ['changesLane', 2.7], ['neverStop', 7], ['most110', 9.8]],
        looks: [...before('left', 2.8), ['ahead', 7.9, 10.6]],
        marks: [['car', 0, 8.6, 11.8]],
      };
    },
    // The left lane and the middle between the roadways end. After that somebody comes close by the other way, and others wait where a small road crosses.
    motorwayEnds: () => {
      const scene = K.motorwayEnds(true), { cross, others } = scene, at = (y) => 2100 - y, meets = (y, t) => ({ on: others, speed: 128, first: 128, from: y + 1900 - 128 * t });
      const right = way(line([330, cross - 7.5], [-190, cross - 7.5])), left = way(line([-190, cross + 8], [330, cross + 8]));
      return {
        scene, span: 290, leans: 1, time: 12.2,
        me: { ...scene.me, from: at(560), first: 188, speed: 188, zones: [[90, 170], [-80, 150], [-250, 132], [-430, 116]].map(([y, speed]) => ({ from: at(y), to: 9e3, speed })) },
        cars: [{ ...meets(-690, 8.4), paint: 'yellow' }, { ...meets(-800, 9.3), paint: 'white' }, { on: right, paint: 'red', speed: 46, from: 60, first: 30, late: 3.4, stops: [{ at: 330 - 61, until: 99 }] }],
        people: [{ on: left, bike: true, speed: 34, from: 40, late: 4.4, stops: [{ at: 190 - 53, until: 99 }], coat: '#e0a12d' }],
        steps: [['endSign', 0], ['endSlow', 2.5], ['leaveSlow', 5], ['endMeet', 7.5]],
        looks: [['ahead', 0.5, 2.3], ['rear', 2.4, 3.3], ['ahead', 3.6, 7], ['right', 8.2, 9.3], ['left', 9.3, 10.2]],
        marks: [['sign', 68.5, 100, 0.8, 2.4], ['car', 0, 7.3, 8.6], ['car', 2, 8.4, 9.6], ['person', 0, 9.3, 10.4]],
      };
    },
    // Out to overtake and back again. Somebody drives past in the lane beside first, so the learner looks once more before the car goes over.
    changesLane: () => {
      const [right, left] = [12.25, -12.25], over = (a, b, y) => cubic([a, y], [a, y - 130], [b, y - 220], [b, y - 350]);
      const on = way(line([right, 1300], [right, 455]), over(right, left, 455), line([left, 105], [left, -935]), over(left, right, -935), line([right, -1285], [right, -1890]));
      const [out, back] = [nearest(on, right, 455), nearest(on, left, -935)];
      return {
        scene: K.motorway('motorway', true), signs: [], span: 290, leans: 1, time: 18.8,
        me: { on, from: 0, first: 130, speed: 152, pull: 12, side: 90, zones: [{ from: 0, to: 760, speed: 130 }], signals: [['left', 0, out + 350, 4.9], ['right', out + 400, back + 350, 14.9]] },
        cars: [{ ...along(left, 689, 4.7, 200), paint: 'yellow' }, { ...along(right, 1300 - 520, 0, 95), paint: 'white', truck: true }, { ...along(-79, 700, 3, 190, false), paint: 'red' }, { ...along(-104, -700, 9, 170, false), paint: 'grey' }],
        steps: [['laneLine', 0], ['looksLeft', 2.2], ['laneFree', 4.9], ['laneOff', 9], ['laneBack', 12.2]],
        looks: [...before('left', 2.3), ['leftBlind', 5.5, 6.3], ...before('right', 12.3)],
        marks: [['sign', 0, 1060, 0.5, 2.1], ['car', 0, 3.2, 5.6], ['car', 1, 12.9, 15]],
      };
    },
    // Out of a car park: the car stands at the road and blinks before it drives out.
    park: later('exit', 2.7, ({ me, cars }) => ({
      time: 16, me: { ...me, from: 80, first: 40, stops: [{ ...me.stops[0], until: 11.2 }], signals: [['right', 0, 360, 10.1]] },
      cars: [{ ...cars[0], from: 127 }, { ...cars[1], from: 53 }],
      steps: [['parkWait', 0], ['parkWalk', 4.7], ['parkLook', 7.4]],
      looks: [['left', 1.6, 3.4], ['right', 3.4, 4.6], ...before('right', 7.5), ['left', 10.2, 11.4]],
      marks: [['car', 0, 2, 4.2], ['person', 0, 4.8, 7.4]],
    })),
    // The bars come down before the train, and go up when it has gone.
    rail: later('rail', 2.7, ({ me, cars }) => ({
      time: 15.6, me: { ...me, stops: [{ ...me.stops[0], until: 11.3 }] }, cars: [{ ...cars[0], from: cars[0].from - 170 * 1.5 }],
      bars: { at: [2600, 4200, 9900, 11000], open: [1, 0, 0, 1] },
      steps: [['railSlow', 0], ['railStop', 3], ['railFree', 9.8]],
      looks: [['left', 0.5, 1.6], ['right', 1.6, 2.7], ['ahead', 9.9, 12.8]],
      marks: [['sign', 12, 34, 2.9, 5.4]],
    })),
    // The light turns yellow and red before the learner, who then turns right. When the learner has green, those from the sides have red, and one of them stands there.
    signals: () => {
      const me = through('S', 'E'), across = through('W', 'E'), lane = nearest(me, 12.5, 92), arm = nearest(me, 27, 13), line2 = nearest(across, -92, 12.5);
      const sides = [[0, 'r'], [4.9, 'ry'], [5.9, 'g'], [7.2, 'y'], [11, 'r']];
      return {
        base: 'signals', span: 262, time: 20.6,
        me: { on: me, speed: 56, from: 40, first: 56, stops: [{ at: lane, until: 15.2 }], signals: [['right', 0, arm + 60, 7.6]] },
        cars: [{ on: across, paint: 'yellow', speed: 60, from: line2 - 60 * 6.3 }, { on: through('E', 'W'), paint: 'white', speed: 60, from: line2 - 60 * 6.9 }, { on: across, paint: 'red', speed: 56, from: line2 - 56 * 9.6, stops: [{ at: line2, until: 99 }] }, { on: through('E', 'W'), paint: 'grey', speed: 56, from: line2 - 56 * 10.4, stops: [{ at: line2, until: 99 }] }],
        people: [{ on: way(line([-60, 55], [70, 55])), speed: 10, from: 28, late: 7.2, coat: '#4f9b76' }, { on: way(line([52, 70], [52, -14]), cubic([52, -14], [52, -26], [58, -27], [70, -27]), line([70, -27], [200, -27])), speed: 12, from: 0, late: 8.6, coat: '#d9534a' }, { on: way(line([59, -70], [59, 90])), speed: 12, from: 43, late: 12, coat: '#2f68b3' }],
        // The lights of those from the left and from the right are turned towards them.
        lights: [
          { x: 52, y: 88, size: 1, turn: 0, phases: [[0, 'g'], [0.7, 'y'], [4.7, 'r'], [11, 'ry'], [12.1, 'g']] },
          { x: -88, y: 47, size: 0.75, turn: 90, phases: sides },
          { x: 88, y: -39, size: 0.75, turn: -90, phases: sides },
        ],
        steps: [['yellow', 0], ['red', 3.6], ['green', 11], ['lightsTurn', 14]],
        looks: [['ahead', 0.5, 2.6], ...before('right', 5), ['left', 11.2, 13.4], ['right', 13.8, 16.4]],
        marks: [['sign', 52, 42, 0.6, 3], ['car', 2, 11.6, 13.4], ['person', 1, 14, 16.2], ['person', 2, 14.6, 16.6]],
      };
    },
    // The car keeps near the right edge, and waits there before the turn until whoever walks has come over. So it blocks nobody, and nobody has a car close by.
    right: later('right', 2.7, ({ me }) => {
      const on = way(line([12.5, 330], [12.5, 250]), cubic([12.5, 250], [12.5, 215], [16, 215], [16, 180]), line([16, 180], [16, 47]), cubic([16, 47], [16, 27], [29, 12.5], [50, 12.5]), line([50, 12.5], [330, 12.5]));
      return {
        time: 14.4, me: { ...me, on, stops: [{ at: nearest(on, 16, 50), until: 9.2 }], signals: [['right', 184, 345]] },
        steps: [['looksRight', 0], ['rightEdge', 3.1], ['waitBefore', 5.6], ['intoStreet', 9], ['signalOff', 11.6]],
        looks: [...before('right'), ['right', 4.6, 9], ['ahead', 9.2, 11]],
        marks: [['person', 0, 5, 9]],
      };
    }),
    // The car keeps near the middle of its road, and waits there before the crossing until those who meet it have gone by. So those from the sides can drive on.
    left: later('left', 2.7, ({ me, cars }) => {
      const on = way(
        line([12.5, 330], [12.5, 250]),
        cubic([12.5, 250], [12.5, 215], [8.5, 215], [8.5, 180]),
        line([8.5, 180], [8.5, 20]),
        cubic([8.5, 20], [8.5, -2], [0, -12.5], [-22, -12.5]),
        line([-22, -12.5], [-330, -12.5]),
      );
      return {
        time: 16.6, me: { ...me, on, stops: [{ at: nearest(on, 8.5, 47), until: 10.3 }], signals: [['left', 184, 372]] },
        cars: [...cars, { ...cars[1], paint: 'grey', from: cars[1].from - 122 }],
        steps: [['looksLeft', 0], ['leftMiddle', 3.1], ['waitLeft', 5.4], ['leftWait', 8], ['intoStreet', 10.6]],
        looks: [...before('left'), ['ahead', 4.2, 9.8], ['left', 9.9, 11.6]],
        marks: [['car', 0, 4.2, 6.2], ['car', 1, 6.2, 7.8], ['car', 2, 8, 10]],
      };
    }),
    rightHand: later('rightHand', 2.7, () => ({
      steps: [['noSign', 0], ['crossSlow', 2.6], ['showsIt', 5], ['crossClear', 7.4]],
      looks: [['right', 2.8, 6.9], ['left', 6.9, 7.9]],
      marks: [['car', 0, 3.2, 6.7]],
    })),
    tRight: later('tRight', 2.7, () => ({
      steps: [['teeBoth', 0], ['teeEnds', 3], ['teeYard', 5.6], ['showsIt', 8.2]],
      looks: [['right', 2.8, 7.2]],
      marks: [['car', 0, 3.2, 7]],
    })),
    giveWay: later('giveWay', 2.7, ({ me }) => ({
      me: { ...me, signals: [['right', 184, 345]] },
      steps: [['waySlow', 0], ['wayLook', 2.9], ['wayStop', 5.2], ['wayGo', 8.2]],
      looks: [...before('right'), ['left', 3.4, 5.4], ['right', 5.4, 6.4], ['left', 6.4, 9]],
      marks: [['sign', 54, 54, 0.6, 2.6], ['car', 0, 3.6, 5.2], ['car', 1, 5.4, 6.4], ['car', 2, 6.4, 8.2]],
    })),
    stop: later('stop', 2.7, () => ({
      steps: [['stopLine', 0], ['stopNoLine', 4.4], ['stopGo', 7.4]],
      looks: [['left', 4.6, 5.8], ['right', 5.8, 6.8], ['left', 6.8, 7.7]],
      marks: [['sign', 54, 54, 0.6, 2.8], ['car', 0, 4.4, 5.8], ['car', 1, 5.8, 7.2]],
    })),
    walkers: later('walkers', 2.7, ({ me, time }) => ({
      // Nobody is left on the crossing when the learner drives on.
      time: time + 0.9, me: { ...me, stops: [{ ...me.stops[0], until: 9.7 }] },
      steps: [['walkSlow', 0], ['walkWait', 3.4], ['walkPass', 7], ['walkFree', 10.2]],
      looks: [['ahead', 2.6, 9.6]],
      marks: [['sign', 40, 8, 0.6, 2.4], ['person', 0, 3, 8.2], ['person', 1, 3, 9.6]],
    })),
    cyclists: later('cyclists', 2.7, () => ({
      steps: [['bikeWhich', 0], ['bikePass', 3], ['bikeOver', 5.6], ['bikeTurn', 8.4]],
      looks: [['right', 2.6, 6.4], ['left', 6.4, 7.4]],
      marks: [['person', 0, 2.8, 6.8]],
    })),
    mainRoad: later('mainRoad', 2.4, () => ({
      time: 10,
      steps: [['mainFirst', 0], ['mainCare', 2.6], ['mainPark', 4.9], ['mainEnds', 7.4]],
      looks: [['right', 2.4, 3.4], ['left', 3.4, 4.4], ['ahead', 4.4, 6]],
      marks: [['sign', 54, 58, 0.6, 2.4], ['car', 0, 2.6, 5.2], ['car', 1, 2.6, 5.2]],
    })),
    hump: later('hump', 2.4, () => ({
      steps: [['humpSlow', 0], ['calmBrake', 3.2], ['humpOver', 5.6]],
      looks: [['rear', 2, 3], ['ahead', 3, 6]],
      marks: [['sign', 52, 34, 0.6, 2.4]],
    })),
    camera: later('camera', 2.4, () => ({
      time: 10.3,
      steps: [['cameraAll', 0], ['calmBrake', 3.4], ['cameraSign', 6.8]],
      looks: [['ahead', 0.6, 3], ['rear', 3.6, 4.6]],
      marks: [['sign', 52, 66, 0.6, 2.6]],
    })),
    busStop: later('busStop', 2.4, () => ({
      steps: [['busOut', 0], ['busStands', 5], ['busFree', 9]],
      looks: [['ahead', 1.8, 7.4]],
      marks: [['sign', 76, 34, 0.4, 1.8], ['car', 0, 2, 7]],
    })),
    ring: () => {
      const base = K.ring(false), me = base.me.on, other = base.cars[0].on;
      const entry = nearest(me, 18, 134), zebra = nearest(me, 17, -140);
      return {
        base: 'ring', span: 262, time: 21.4,
        me: { on: me, speed: 62, from: 52, first: 62, stops: [{ at: entry, until: 7.6 }, { at: zebra, until: 18.1 }], signals: [['right', nearest(me, 80, -35), nearest(me, 17, -190)]] },
        cars: [{ on: other, paint: 'yellow', speed: 56, from: 60, first: 50 }, { on: other, paint: 'white', speed: 56, from: 2, first: 50 }],
        people: [{ on: way(line([90, -166], [-90, -166])), speed: 12, from: -118, coat: '#d9534a' }],
        steps: [['ringSlow', 0], ['ringWait', 3.2], ['ringOut', 8.8], ['ringLeave', 14.3]],
        looks: [['left', 2.7, 7.7], ['rear', 10.9, 11.9], ['rightMirror', 11.9, 12.9], ['ahead', 14.2, 18]],
        marks: [['sign', 68, 103, 0.9, 2.9], ['car', 0, 3.5, 5.9], ['car', 1, 5.9, 7.7], ['person', 0, 14.6, 18]],
      };
    },
  };
  const made = new Map();
  function filmOf(id) {
    if (made.has(id)) return made.get(id);
    const f = films[id](), rolls = [f.me, ...(f.cars ?? [])].map((c) => drives(c, ceilTime(f.time))), walks = (f.people ?? []).map((p) => drives({ pull: 60, ...p }, ceilTime(f.time)));
    const film = { ...f, scene: f.scene ?? scenes[f.base](), rolls, walks }; made.set(id, film); return film;
  }
  const ceilTime = (t) => Math.ceil(t) + 2;
  const at = (list, t) => { const i = min(max(t * 60, 0), list.length - 2), a = floor(i); return list[a] + (list[a + 1] - list[a]) * (i - a); };
  // ---- The stage: the place through a round lens, `size` wide, at the moment `t`.
  const mix = (a, b, k) => a + (b - a) * k, soft = (k) => { const u = min(max(k, 0), 1); return u * u * (3 - 2 * u); };
  const during = (t, from, to, rise = 0.28) => min(soft((t - from) / rise), soft((to - t) / rise));
  /** The camera leans after the car, softly: a spring that never swings over. */
  function cameraOf(f) {
    if (f.camera) return f.camera; const n = f.rolls[0].s.length, out = new Float32Array(n * 2), share = 0.56; let [x, y, vx, vy] = [0, 0, 0, 0];
    // On a motorway it stays over the car, and leans only a little to the side of the road.
    if (f.leans) { for (let k = 0; k < n; k += 1) { const [a, b] = pose(f.me.on, f.rolls[0].s[k]); out[2 * k] = a - 24 * Math.tanh((0.4 * a) / 24); out[2 * k + 1] = b - 12; } f.camera = out; return out; }
    for (let k = 0; k < n; k += 1) { const [a, b] = pose(f.me.on, f.rolls[0].s[k]), [tx, ty] = [a * share * 0.62, b * share]; if (k === 0) { x = tx; y = ty; } const w = 2.2, dt = 1 / 60; vx += (w * w * (tx - x) - 2 * w * vx) * dt; vy += (w * w * (ty - y) - 2 * w * vy) * dt; x += vx * dt; y += vy * dt; out[2 * k] = x; out[2 * k + 1] = y; }
    f.camera = out; return out;
  }
  function stage(element, id, size) {
    const f = filmOf(id), s = f.scene, k = size / f.span, camera = cameraOf(f), [x0, y0, x1, y1] = s.box, ground = s.ground();
    const all = [...(f.cars ?? []).map((c, i) => [c, f.rolls[i + 1]]), [f.me, f.rolls[0]]];
    element.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;border-radius:50%"><defs><radialGradient id="see" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="150"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".55" stop-color="#fffbe8" stop-opacity=".62"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient></defs><g class="world"><g>${ground}</g><path d="${f.me.on.d}" fill="none" stroke="${colour.way}" stroke-width="13" stroke-linecap="round" opacity=".34"/><g class="cones"></g>${all.map(() => `<g class="shade"><rect x="-14.4" y="-7.2" width="28" height="14.4" rx="5" fill="#1e2a3b" opacity=".2"/></g>`).join('')}${all.map(([c]) => `<g class="body">${c.train ? K.trainOf() : c.bus ? K.busOf() : c.truck ? K.truckOf() : K.carOf(c.paint ?? 'me')}<g class="brake" fill="#ff4b3a"><rect x="-15" y="-6.6" width="2.6" height="4.4" rx="1.2"/><rect x="-15" y="2.2" width="2.6" height="4.4" rx="1.2"/></g><g class="lamps left" fill="#ffae1a"><circle cx="13.6" cy="-6.6" r="2.6"/><circle cx="-14.4" cy="-6.6" r="2.6"/></g><g class="lamps right" fill="#ffae1a"><circle cx="13.6" cy="6.6" r="2.6"/><circle cx="-14.4" cy="6.6" r="2.6"/></g></g>`).join('')}${(f.people ?? []).map((p) => `<g class="who">${K.person(p)}</g>`).join('')}${(f.signs ?? s.signs ?? []).map(K.signOf).join('')}<g class="marks"></g></g></svg>`;
    const q = (c) => [...element.querySelectorAll(c)], world = q('.world')[0], [bodies, shades, people] = [q('.body'), q('.shade'), q('.who')], cones = q('.cones')[0], marks = q('.marks')[0];
    return (t) => {
      const i = min(floor(t * 60), camera.length / 2 - 2), g = t * 60 - i, cx = mix(camera[2 * i], camera[2 * i + 2], g), cy = mix(camera[2 * i + 1], camera[2 * i + 3], g);
      world.setAttribute('transform', `translate(${(size / 2 - cx * k).toFixed(2)} ${(size / 2 - cy * k).toFixed(2)}) scale(${k})`);
      const places = all.map(([c, roll], n) => {
        const far = at(roll.s, t), p = pose(c.on, far); bodies[n].setAttribute('transform', `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${p[2].toFixed(2)})`); shades[n].setAttribute('transform', `translate(${(p[0] + 3).toFixed(2)} ${(p[1] + 4).toFixed(2)}) rotate(${p[2].toFixed(2)})`);
        const signal = (c.signals ?? []).find(([, from, to, since = 0]) => far > from && far < to && t >= since)?.[0], isOn = (t * 1.5) % 1 < 0.55; const [brake, left, right] = ['.brake', '.left', '.right'].map((c2) => bodies[n].querySelector(c2));
        brake.setAttribute('opacity', roll.slows[floor(t * 60)] ? 1 : 0); left.setAttribute('opacity', signal === 'left' && isOn ? 1 : 0); right.setAttribute('opacity', signal === 'right' && isOn ? 1 : 0); return p;
      });
      const walkers = (f.people ?? []).map((p, n) => { const far = at(f.walks[n].s, t), w = pose(p.on, far, 2); people[n].setAttribute('transform', `translate(${w[0].toFixed(2)} ${w[1].toFixed(2)}) rotate(${w[2].toFixed(1)})`); people[n].querySelectorAll('.foot').forEach((e, j) => e.setAttribute('cx', (sin(far * 0.62 + j * PI) * 3.4).toFixed(2))); return w; });
      const mine = places.at(-1);
      cones.innerHTML = (f.looks ?? []).map(([to, from, until]) => { const o = during(t, from, until); return o <= 0 ? '' : `<path d="${cone(looks[to])}" transform="translate(${mine[0].toFixed(2)} ${mine[1].toFixed(2)}) rotate(${mine[2].toFixed(2)})" fill="url(#see)" opacity="${o.toFixed(2)}"/>`; }).join('');
      marks.innerHTML = (f.marks ?? []).map((m) => { const [kind, a, b, c, d] = m, [x, y, from, until, r] = kind === 'sign' ? [a, b, c, d, 23] : kind === 'car' ? [places[a][0], places[a][1], b, c, 25] : [walkers[a][0], walkers[a][1], b, c, 15]; const o = during(t, from, until); if (o <= 0) return ''; const beat = 1 + 0.06 * sin(t * 5); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(r * beat * (1.25 - 0.25 * o)).toFixed(2)}" fill="none" stroke="#fff" stroke-width="3" opacity="${o.toFixed(2)}"/>`; }).join('');
    };
  }
  window.films = { stage, cameraOf, films, filmOf, looks, cone, at };
})();
