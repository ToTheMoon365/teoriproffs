// The drive of the promo film: where the car and everyone else is at each moment, the one camera that follows
// without a cut, and the light and the weather that change on the way. All of it goes by the time of the film alone,
// so that any part of it can be filmed by itself. The world goes at 1.6 times its own pace.
(() => {
  const S = globalThis.studio;
  const { clamp, mix, part, ease, path, hand } = S;
  const J = S.J;
  const { glide, soft, place, high, motorway, landAt, R } = J;
  const PACE = 1.6;

  // ------------------------------------------------------------------ the way of the car
  const speedAt = glide([10.4, 0], [13, 22], [16.9, 22], [18.5, 9], [19, 9.5], [22, 11], [24.6, 33], [25.6, 33], [26.25, 17], [26.7, 17], [28.2, 34], [30, 35], [33, 47], [39, 48]);
  const gone = [0];
  const T0 = 10;
  for (let i = 1; i <= 240 * 31; i += 1) gone.push(gone[i - 1] + speedAt(T0 + (i - 0.5) / 240) / 240);
  const goneAt = (t) => {
    const q = clamp((t - T0) * 240, 0, gone.length - 1.001);
    const i = Math.floor(q);
    return mix(gone[i], gone[i + 1], q - i);
  };
  const lane = glide([58, -1.65], [68, -1.7], [372, -1.7], [402, 0], [520, 0], [576, 3.6], [594, 3.6], [648, 7.2]);
  J.lay = () => {
    const points = [];
    for (let s = -90; s < R - 44.6; s += 0.5) points.push([...place(s, lane(s)).slice(0, 2), s]);
    const { way } = J.ring.route('south', 'north');
    const [from, to] = [way.near(1.7, -44.5).at, way.near(1.7, 44.5).at];
    for (let a = from; a <= to; a += 0.5) {
      const { x, y } = way.at(a);
      points.push([x, y + R, y + R]);
    }
    for (let s = R + 45; s < 1160; s += 0.5) points.push([...place(s, lane(s)).slice(0, 2), s]);
    for (let round = 0; round < 10; round += 1) {
      const old = points.map((p) => [...p]);
      for (let i = 1; i < points.length - 1; i += 1) for (const k of [0, 1]) points[i][k] = old[i][k] / 2 + (old[i - 1][k] + old[i + 1][k]) / 4;
    }
    const far = [0];
    for (let i = 1; i < points.length; i += 1) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const find = (a) => {
      let [low, top] = [0, far.length - 2];
      while (low < top) {
        const middle = (low + top + 1) >> 1;
        if (far[middle] <= a) low = middle;
        else top = middle - 1;
      }
      return low;
    };
    const spot = (a) => {
      const i = find(a);
      const f = clamp((a - far[i]) / (far[i + 1] - far[i]));
      return [0, 1, 2].map((k) => mix(points[i][k], points[i + 1][k], f));
    };
    const angleAt = (a) => {
      const [p, q] = [spot(a - 0.8), spot(a + 0.8)];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    };
    const start = far[points.findIndex(([, , s]) => s >= -7.4)];
    /** Where one is that has come `a` metres past the line of the crossing. */
    J.onWay = (a) => {
      const at = start + a;
      const [x, y, s] = spot(at);
      const [before, angle, after] = [angleAt(at - 1.5), angleAt(at), angleAt(at + 1.5)];
      const bend = Math.atan2(Math.sin(after - before), Math.cos(after - before)) / 3;
      return { x, y, s, angle, bend, z: high(s), slope: s < 196 ? 0 : high(s + 0.5) - high(s - 0.5) };
    };
  };
  const leaned = (t) => {
    // The body gives way a little after the car pulls away, brakes or turns.
    let [pitch, roll, sum] = [0, 0, 0];
    for (let k = 0; k < 8; k += 1) {
      const [at, weight] = [t - 0.04 - 0.05 * k, Math.exp(-k * 0.35)];
      const pull = (speedAt(at + 0.03) - speedAt(at - 0.03)) / 0.06 / PACE ** 2;
      const v = speedAt(at) / PACE;
      const { bend } = J.onWay(goneAt(at));
      pitch += weight * clamp(pull, -6, 6) * 0.011;
      roll += weight * clamp(v * v * bend, -4.5, 4.5) * 0.012;
      sum += weight;
    }
    return { pitch: pitch / sum, roll: roll / sum };
  };
  J.car = (t) => {
    const a = goneAt(t);
    return { ...J.onWay(a), gone: a, speed: speedAt(t), pull: (speedAt(t + 0.03) - speedAt(t - 0.03)) / 0.06 };
  };

  // ------------------------------------------------------------------ everyone else
  const onLine = (s, d, way = 1) => {
    const [x, y, a] = place(s, d);
    const slope = s < 197 ? 0 : high(s + 0.5) - high(s - 0.5);
    return { x, y, z: high(s), s, angle: a + (way > 0 ? 0 : Math.PI), slope: way * slope, bend: 0, gone: way * s };
  };
  J.cast = () => {
    const { ring } = J;
    const all = (J.others = []);
    const add = (kind, colour, from, to, at, more = {}) => all.push({ kind, from, to, at, vehicle: J.vehicle(kind, colour), ...more });
    // Those that are parked in the town.
    for (const [s, side, colour] of [[71.6, -1, '#7d2f2a'], [77.5, -1, '#cfd3d6'], [89, -1, '#2f5d50'], [94.8, -1, '#d8c9a8'], [73, 1, '#3a4654'], [84.6, 1, '#e4e2dc'], [90.5, 1, '#a8552f']]) {
      const pose = onLine(s, side * 4.62, side > 0 ? -1 : 1);
      add('car', colour, 9, 24, () => pose, { still: true });
    }
    // One that follows, and two that come towards us from the roundabout.
    add('car', '#dfe2e4', 12.2, 27, (t) => J.onWay(goneAt(t) - glide([12, 62], [14.4, 29], [22.5, 27], [26, 75])(t)));
    add('car', '#46655a', 13.6, 22.5, (t) => onLine(95 - 21 * (t - 16.35), 1.68, -1));
    add('car', '#c9b48a', 14.6, 23.5, (t) => onLine(95 - 21 * (t - 17.35), 1.68, -1));
    // In the roundabout: a bus before us, one that waits for us from the right, and one from ahead.
    const through = (from, to) => {
      const route = ring.route(from, to);
      return (a) => {
        const { x, y, angle, bend } = route.way.at(a);
        return { x, y: y + R, z: 0, s: R + y, angle, slope: 0, bend, gone: a };
      };
    };
    const [west, east, north] = [through('west', 'east'), through('east', 'west'), through('north', 'south')];
    const passes = ring.route('west', 'east').way.near(0, -ring.driven).at;
    add('bus', '#f1efe8', 13, 23.5, (t) => west(passes + 9.6 * (t - 17)));
    const waits = (route, line, starts) => (t) => {
      const w = Math.max(0, t - starts);
      return route(line - 4.6 - 11 * Math.max(0, 1 - part(t, 16.2, 18.4)) ** 2 + Math.min(2.2 * w * w, 9 * w - 9.2 + 9.2 * Math.exp(-w)));
    };
    add('car', '#b3362c', 14, 27, waits(east, ring.route('east', 'west').line, 21.1));
    add('taxi', '#f0b61a', 14, 26.5, waits(north, ring.route('north', 'south').line, 22.35));
    // The country.
    add('truck', '#3f6d8f', 23.2, 27, (t) => onLine(247 - 31 * (t - 25.5), 1.75, -1));
    add('car', '#8f2f2a', 27.4, 31, (t) => onLine(352 - 33 * (t - 29.35), 1.75, -1));
    // The motorway: with us, and towards us.
    add('truck', '#c4502f', 30, 39.1, (t) => onLine(618 + 34.5 * (t - 35.05), motorway(618 + 34.5 * (t - 35.05))));
    for (const [s0, off, v, kind, colour] of [[652, 0, 42, 'car', '#e4e2dc'], [668, 3.6, 47.5, 'car', '#2f3b46'], [470, 3.6, 45, 'car', '#8f2f2a'], [528, 3.6, 49, 'taxi', '#f0b61a'], [560, 0, 41, 'car', '#46655a']]) {
      add(kind, colour, 30, 39.1, (t) => {
        const s = s0 + v * (t - 35);
        return onLine(s, motorway(s) + off);
      });
    }
    [[402, 12, 'car'], [455, 15.7, 'truck'], [520, 12, 'car'], [566, 15.7, 'car'], [640, 12, 'taxi'], [690, 15.7, 'bus'], [742, 12, 'car'], [800, 15.7, 'car'], [858, 15.7, 'truck'], [905, 12, 'car'], [968, 15.7, 'car'], [1040, 12, 'car'], [1090, 15.7, 'car']].forEach(([s0, off, kind], i) =>
      add(kind, kind === 'taxi' ? '#f0b61a' : kind === 'truck' ? '#d9d4c6' : kind === 'bus' ? '#f1efe8' : ['#dfe2e4', '#3a4654', '#7d2f2a', '#cfd3d6'][i % 4], 30, 39.1, (t) => {
        const s = s0 - 46 * (t - 34);
        return onLine(s, motorway(s) + off, -1);
      }),
    );
    // Those who walk.
    J.walkers = [
      [-7.1, 66, 1, '#b5452f', '#2f3b4c', '#d9c08a'],
      [-8.2, 86, -1, '#3f6d8f', '#4a4038', '#5a3a2a'],
      [-7.4, 101, -1, '#d9a441', '#33415a', '#22252a'],
      [7.3, 74, -1, '#2f6f5e', '#23262b', '#c9b48a'],
      [8.3, 91, 1, '#7a3f6a', '#5a5148', '#8c2b20'],
      [7.2, 107, -1, '#e4e2dc', '#33415a', '#4a3223'],
      [17, 128.6, 1, '#8c2b20', '#2b2f36', '#d9c08a'],
      [-16.4, 126.2, 1, '#46655a', '#3b3f4a', '#5a3a2a'],
      [-10.6, 172, 1, '#d8f03a', '#23262b', '#e9eef2'],
    ].map(([d, s, way, ...colours], i) => ({ body: J.walker(...colours), d, s, way, off: i * 0.37, v: (1.35 + 0.08 * (i % 4)) * PACE }));
  };

  /** Where the lamps of each kind are, as the app has them. */
  const spots = { car: { front: [2.12, 0.73, 0.69], back: [-2.24, 0.66, 0.93], side: [0.76, 1.14, 1.07] }, bus: { front: [5.9, 1.05, 0.74], back: [-6.02, 1.1, 1.1], side: [4, 1.33, 1] }, truck: { front: [4.32, 1.02, 0.74], back: [-4.38, 1.02, 0.62], side: [3.9, 1.32, 1] } };
  spots.taxi = spots.car;

  // ------------------------------------------------------------------ the light and the weather
  const skiesOf = () => {
    const { THREE } = J;
    const { skies } = J.from('sky');
    const [V, C] = [(x, y, z) => new THREE.Vector3(x, y, z).normalize(), (c) => new THREE.Color(c)];
    const low = V(-0.76, 0.63, 0.128);
    return {
      day: { ...skies.day, cloud: 0.62, env: 1.15, exposure: 0.88, fog: [70, 620], night: 0, grey: 0 },
      grey: { ...skies.grey, sunPower: 0.7, exposure: 1.12, fog: [28, 250], night: 0, cloud: 0.5, grey: 1 },
      mist: { sun: V(-0.76, 0.62, 0.3), sunColour: C('#ffe6c4'), sunPower: 0.75, zenith: C('#aab6bf'), horizon: C('#ddd9cd'), ground: C('#8f9187'), haze: C('#d3d2c9'), cloud: 0.3, env: 1.12, exposure: 0.9, fog: [3, 74], night: 0, grey: 1 },
      gold: { sun: low, sunColour: C('#ffae66'), sunPower: 4.2, zenith: C('#3a70b8'), horizon: C('#ffce94'), ground: C('#6e6a58'), haze: C('#edc49c'), cloud: 0.72, env: 1.02, exposure: 0.92, fog: [40, 520], night: 0, grey: 0 },
      blue: { sun: V(-0.76, 0.64, 0.12), sunColour: C('#ff9468'), sunPower: 0.7, zenith: C('#1a2f6a'), horizon: C('#a088b0'), ground: C('#2d3342'), haze: C('#69688a'), cloud: 0.6, env: 1.0, exposure: 1.02, fog: [40, 400], night: 0.7, grey: 0 },
      night: { sun: V(-0.42, 0.5, 0.76), sunColour: C('#a9c0ee'), sunPower: 0.32, zenith: C('#050b1c'), horizon: C('#1a2947'), ground: C('#10151f'), haze: C('#17213a'), cloud: 0.3, env: 1.0, exposure: 1.2, fog: [30, 300], night: 1, grey: 0 },
      winter: { sun: V(-0.42, 0.5, 0.76), sunColour: C('#b4c8f2'), sunPower: 0.42, zenith: C('#060d20'), horizon: C('#1d2e50'), ground: C('#20293a'), haze: C('#1c2946'), cloud: 0.2, env: 1.05, exposure: 1.12, fog: [26, 260], night: 1, grey: 0 },
    };
  };
  const skyKeys = [[6, 'day'], [15.2, 'day'], [17.6, 'grey'], [23, 'grey'], [24.8, 'mist'], [26.5, 'mist'], [28.3, 'gold'], [30.2, 'gold'], [31.7, 'blue'], [33.4, 'night'], [35, 'night'], [36.4, 'winter'], [40, 'winter']];
  const skyAt = (t) => {
    let i = 0;
    while (i < skyKeys.length - 2 && t > skyKeys[i + 1][0]) i += 1;
    const [[a, from], [b, to]] = [skyKeys[i], skyKeys[i + 1]];
    const [p, q, k] = [J.skies[from], J.skies[to], ease.soft(part(t, a, b))];
    const sky = {};
    for (const name of ['sunColour', 'zenith', 'horizon', 'ground', 'haze']) sky[name] = p[name].clone().lerp(q[name], k);
    sky.sun = p.sun.clone().lerp(q.sun, k).normalize();
    for (const name of ['sunPower', 'cloud', 'env', 'exposure', 'night', 'grey']) sky[name] = mix(p[name], q[name], k);
    // Far away counts by how thick the air is.
    sky.fog = [mix(p.fog[0], q.fog[0], k), 1 / mix(1 / p.fog[1], 1 / q.fog[1], k)];
    return sky;
  };
  const rainAt = glide([16.1, 0], [17.5, 1], [22.8, 1], [24.3, 0]);
  const wetAt = glide([16.3, 0], [17.9, 1], [24.5, 1], [28, 0.3], [31, 0.12], [33, 0]);
  const fallsAt = glide([32.3, 0], [33.8, 1], [36.2, 1], [38, 0.55]);
  const snowAt = glide([32.9, 0], [35.8, 1]);
  const northern = glide([34.6, 0], [36.6, 1]);
  /** How strongly the lamps of the vehicles are seen. They are always lit in Sweden. */
  const lampsAt = glide([15.5, 0.12], [17.5, 0.5], [24, 0.6], [25, 1], [27, 1], [28.4, 0.45], [31, 1]);

  const domeOf = () => {
    const { THREE } = J;
    const u = Object.fromEntries(['sun', 'sunColour', 'zenith', 'horizon', 'ground', 'haze', 'cloud', 'grey', 'night', 'north', 'mist', 'time', 'snow'].map((name) => [name, { value: 0 }]));
    const stuff = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 sun, sunColour, zenith, horizon, ground, haze; uniform float cloud, grey, night, north, mist, time, snow;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 11.0; a *= 0.5; } return s; }
float puff(vec2 p) { vec2 w = vec2(fb(p * 0.9 + 3.1), fb(p * 0.9 + 9.7)); return fb(p + 0.9 * w); }
float ridge(float a, float k, float seed) { return n2(vec2(a * k, seed)) * 0.6 + n2(vec2(a * k * 2.7, seed + 5.0)) * 0.28 + n2(vec2(a * k * 7.0, seed + 9.0)) * 0.12; }
void main() {
  vec3 v = normalize(d);
  float up = max(v.z, 0.0), s = max(dot(v, sun), 0.0);
  vec3 c = mix(zenith, horizon, pow(1.0 - up, 3.4));
  // Near a low sun the sky is warm. It is mixed and not added, since orange and blue would be grey.
  float low = smoothstep(0.55, 0.15, sun.z) * (1.0 - grey) * (1.0 - 0.8 * smoothstep(0.75, 1.0, night));
  c = mix(c, mix(sunColour, horizon, 0.35), low * (0.75 * pow(s, 7.0) + 0.25 * pow(s, 2.0)) * pow(1.0 - up, 2.0));
  c += sunColour * (0.16 * pow(s, 24.0) + 0.9 * pow(s, 160.0) + 5.0 * pow(s, 1200.0)) * (1.0 - 0.7 * grey) * (1.0 - smoothstep(0.7, 1.0, night));
  float clear = 1.0;
  // Stars, and the northern lights: curtains of light, summed up along the way that one looks.
  if (night > 0.2) {
    vec2 q = vec2(atan(v.y, v.x) * 95.0, v.z * 150.0), cell = floor(q);
    float star = h2(cell), size = 0.10 + 0.16 * h2(cell + 7.0);
    float lit = smoothstep(size, 0.0, length(fract(q) - 0.5 - 0.3 * (vec2(h2(cell + 3.0), h2(cell + 5.0)) - 0.5))) * step(0.955, star);
    c += vec3(0.8, 0.88, 1.0) * lit * 0.8 * smoothstep(0.5, 1.0, night) * smoothstep(0.05, 0.25, v.z);
    if (north > 0.0 && v.z > 0.02) {
      vec3 glow = vec3(0.0);
      for (int i = 0; i < 34; i++) {
        float h = float(i) / 34.0;
        vec2 p = v.xy / (v.z + 0.16) * (1.0 + 0.85 * h);
        p += 0.55 * vec2(n2(p * 0.8 + time * 0.10), n2(p * 0.8 + 17.0 - time * 0.08));
        float band = abs(2.0 * n2(vec2(p.x * 0.85 + p.y * 0.35, p.y * 0.30 + 4.0 + time * 0.05)) - 1.0);
        float curtain = pow(1.0 - band, 16.0) * (0.45 + 0.75 * n2(vec2(p.x * 9.0 - p.y * 5.0, time * 0.9)));
        glow += curtain * mix(vec3(0.10, 1.0, 0.45), vec3(0.45, 0.22, 0.95), smoothstep(0.10, 0.85, h)) * exp(-3.0 * h) * smoothstep(0.0, 0.06, h);
      }
      c += glow * 0.24 * north * smoothstep(0.03, 0.22, v.z);
    }
  }
  // Clouds, lit from the side where the sun is.
  if (v.z > 0.005) {
    vec2 p = v.xy / (v.z + 0.13) * 0.82 + time * vec2(0.012, 0.005);
    float n = puff(p), toSun = puff(p + normalize(sun.xy + 1e-4) * 0.16);
    float least = mix(0.80, 0.44, cloud), k = smoothstep(least, least + 0.20, n);
    float side = clamp(0.62 + (n - toSun) * 3.4, 0.0, 1.0);
    vec3 shade = mix(zenith, horizon, mix(0.55, 0.4, low)) * mix(0.82, 0.95, low), bright = mix(vec3(0.98), sunColour, 0.45) * mix(1.12, 0.10, night);
    vec3 body = mix(shade, bright, side) + sunColour * 0.55 * pow(s, 10.0) * (1.0 - k * 0.6) * (1.0 - night);
    clear = 1.0 - k * smoothstep(0.02, 0.2, v.z);
    c = mix(c, body, (1.0 - clear) * 0.94 * (1.0 - grey) * mix(1.0, 0.55, night));
    vec3 lid = mix(horizon, zenith, 0.62) * (0.70 + 0.62 * n);
    c = mix(c, lid, grey * smoothstep(0.03, 0.3, v.z) * 0.85);
  }
  c += sunColour * smoothstep(0.99935, 0.99975, s) * 26.0 * (1.0 - grey) * (1.0 - smoothstep(0.75, 1.0, night)) * clear;
  // Hills with forest far away, one behind the other in the haze.
  float a = atan(v.y, v.x);
  for (int i = 0; i < 3; i++) {
    float f = float(i), high = (0.050 - 0.011 * f) * (0.35 + 1.2 * ridge(a, 3.0 + 1.6 * f, 3.0 + 13.0 * f)) + 0.0022 * n2(vec2(a * (330.0 + 90.0 * f), f));
    vec3 forest = mix(horizon * vec3(0.20, 0.29, 0.25), vec3(0.55, 0.62, 0.72) * horizon, snow * 0.6);
    vec3 body = mix(haze, forest, 0.30 + 0.24 * f) + sunColour * 0.08 * pow(s, 12.0) * (1.0 - night);
    c = mix(c, body, smoothstep(0.0008, -0.0008, v.z - high));
  }
  c = mix(c, haze + sunColour * 0.10 * pow(s, 5.0) * (1.0 - night), max(mist * (1.0 - smoothstep(0.12, 0.62, v.z)), sqrt(mist) * (1.0 - smoothstep(0.02, 0.22, v.z))));
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), stuff);
    mesh.scale.setScalar(1500);
    mesh.renderOrder = 4;
    mesh.frustumCulled = false;
    return mesh;
  };

  // ------------------------------------------------------------------ the camera
  const polar = (t, degrees, far, up) => [t, [far * Math.cos((degrees * Math.PI) / 180), far * Math.sin((degrees * Math.PI) / 180), up]];
  /** The camera beside the car: ahead of its middle, to the left and up. Until it starts this is the crossing. */
  const eyes = path([
    [6, [-36.9, 9.15, 53.6]], [8.9, [-32.2, 7.85, 48]], [9.5, [-21.5, 6.2, 25]], [10, [-12, 4.2, 8.4]], [10.5, [-8.2, 2.5, 3]], [11.2, [-7, 1.2, 1.8]], [12, [-6.7, 1, 1.5]],
    polar(12.9, 148, 6.5, 1.05), polar(13.7, 113, 6.4, 0.85), polar(14.5, 74, 6.4, 0.95), polar(15.3, 32, 7.4, 1.7), polar(16, -3, 9.6, 4.2), polar(16.6, -26, 8, 8.6), polar(17.2, -72, 6.2, 14.5), polar(17.75, -122, 8, 20), polar(18.35, -154, 15.5, 26),
    polar(19.2, -167, 25, 31.5), polar(20.4, -172, 24, 33), polar(21.5, -176, 18, 21), polar(22.5, -179, 11, 7.6), polar(23.3, -180, 7.4, 3.1),
    [24, [-5.1, 0.02, 1.62]], [24.35, [-3.3, 0.01, 1.3]], [24.7, [-1.4, 0.01, 1.24]], [25, [-0.3, 0.24, 1.22]], [25.25, [-0.12, 0.36, 1.2]], [26.95, [-0.12, 0.36, 1.2]],
    [27.25, [0.7, 0.2, 1.36]], [27.55, [2.9, -1, 2.4]], [27.85, [2, -4.6, 2.8]], [28.3, [-1.4, -7.5, 2.3]], [29.1, [-4.3, -7.9, 1.95]], [30, [-8.4, -4.6, 3]], [31, [-11, -0.8, 5.4]], [32, [-10.4, 0.3, 4.8]], [33, [-8.2, 0.6, 2.7]], [34, [-6.7, 0.9, 1.55]], [35, [-6.3, 0.7, 1.3]], [35.8, [-7.6, 0.2, 2.2]], [36.8, [-13, -0.5, 7.6]], [38, [-21, -1.4, 14.5]], [39, [-26, -2, 18]],
  ]);
  const goals = path([
    [6, [7.4, 1.65, 0]], [8.9, [7.6, 1.65, 0]], [9.5, [6.6, 0.9, 0.3]], [10, [4.6, 0.3, 1]], [10.5, [4, 0.1, 1.25]], [11.2, [4.4, 0, 1.15]], [12, [4, 0, 1.1]], [12.9, [1.2, 0, 1.25]], [13.7, [0.3, 0, 1.45]], [14.5, [0.1, 0, 1.45]], [15.3, [0, 0, 1.15]], [16, [-0.3, 0, 0.6]], [16.6, [0, 0, 0.5]], [17.2, [0.4, 0.4, 0]], [17.75, [1.6, 0.4, 0]], [18.35, [2.6, 0, 0]], [19.2, [1.6, 0, 0]], [20.4, [2.4, 0, 0]], [21.5, [4.4, 0, 0.4]], [22.5, [5.4, 0, 0.8]], [23.3, [6.5, 0, 1.1]],
    [24, [6.9, 0.1, 1.05]], [24.5, [6.6, 0.2, 0.85]], [24.9, [5.9, 0.36, 0.46]], [25.2, [5.88, 0.36, 0.42]], [25.9, [5.85, -0.2, 0.44]], [26.5, [5.3, -2.5, 0.62]], [26.95, [5.7, -1.2, 0.6]], [27.25, [8.5, -0.2, 1.1]], [27.55, [11, 0.6, 0.9]], [27.85, [6.4, 1.4, 0.9]], [28.3, [0.7, 0.2, 1.1]], [29.1, [-0.2, 0, 1.2]], [30, [2.6, 0.5, 0.9]], [31, [8, 1.8, 0.1]], [32, [11, 1.8, -0.2]], [33, [9, 1, 0.5]], [34, [8, 0.3, 1]], [35, [8, 0, 1.15]], [35.8, [12, 0, 2.2]], [36.8, [24, 0.3, 4.6]], [38, [30, 0.3, 4]], [39, [32, 0.3, 4.6]],
  ]);
  const fields = path([[6, 44], [8.9, 44], [10, 58], [11.2, 66], [12, 67], [12.9, 72], [13.7, 74], [14.5, 73], [15.3, 65], [16.1, 60], [18.3, 61], [20.4, 62], [22.5, 60], [23.3, 63], [24.5, 71], [25.2, 73], [26.95, 73], [27.65, 70], [28.75, 60], [30.15, 60], [32, 60], [34, 68], [35, 70], [36.8, 63], [38, 60], [39, 60]]);
  const overRing = glide([17, 0], [19.1, 1], [20.7, 1], [22.8, 0]);
  const inBody = glide([23.7, 0], [24.4, 1], [27.15, 1], [27.75, 0]);
  J.inside = (t) => t > 24.56 && t < 27.29;
  J.camera = (t) => {
    const car = J.car(t);
    let [cos, sin] = [0, 0];
    for (let k = 0; k <= 8; k += 1) {
      const { angle } = J.onWay(goneAt(t - 0.5 + 0.1 * k));
      cos += Math.cos(angle);
      sin += Math.sin(angle);
    }
    const w = overRing(t);
    let turn = Math.atan2(sin, cos);
    turn += w * Math.atan2(Math.sin(Math.PI / 2 - turn), Math.cos(Math.PI / 2 - turn));
    const middle = [mix(car.x, 0, 0.78 * w), mix(car.y, R, 0.78 * w), car.z];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const outside = ([ahead, left, up]) => [middle[0] + ahead * c - left * s, middle[1] + ahead * s + left * c, middle[2] + up];
    const b = inBody(t);
    const { body } = J.you;
    const put = (p) => {
      const from = outside(p);
      if (b === 0) return from;
      const { x, y, z } = body.localToWorld(new J.THREE.Vector3(...p));
      return mix(from, [x, y, z], b);
    };
    const [eye, goal] = [eyes(t), goals(t)];
    // A hand holds it, but not when it sits in the car.
    const shakes = (1 - b) * 0.02 * Math.min(1, speedAt(t) / 20) * (t < 10.5 ? 0 : 1);
    const from = put([eye[0], eye[1] + shakes * hand(2.1 * t, 1), eye[2] + shakes * hand(2.6 * t, 4)]);
    const { bend, speed } = car;
    return {
      from,
      at: put(goal),
      field: fields(t),
      roll: (1 - b) * (1 - w) * clamp(-bend * speed * 0.055, -0.045, 0.045),
      near: J.inside(t) ? 0.05 : 0.14,
      open: 0.006 * (1 - w) * (1 - b),
      inside: J.inside(t),
      lift: 0,
    };
  };

  // ------------------------------------------------------------------ one picture
  J.dress = async () => {
    const { stage } = S;
    await J.build();
    await J.ready;
    const { THREE } = J;
    J.lay();
    J.skies = skiesOf();
    J.dome = domeOf();
    J.group.add(J.dome);
    J.you = stage.byId.get('you').figure.vehicle;
    J.cast();
    const Glow = stage.actors.glow.constructor;
    J.glow = new Glow(520);
    J.group.add(J.glow.points);
    stage.actors.glow.points.visible = false;
    // Shadows as far as the film sees.
    const { sun } = stage.daylight;
    const size = 4096;
    const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    J.shadows = { map: new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: depth }), size, reach: 56 };
    J.skyScene = new THREE.Scene();
    const { skyDome, skies } = J.from('sky');
    J.skyRoom = skyDome({ ...skies.day });
    J.skyRoom.material.uniforms.disc.value = 0;
    J.skyRoom.scale.setScalar(50);
    J.skyScene.add(J.skyRoom);
    J.lit = null;
    stage.cockpit.limit = 50;
    const { cockpit } = stage;
    const { drawGauge } = Object.getPrototypeOf(cockpit);
    cockpit.drawGauge = function (speed, signal) {
      drawGauge.call(this, speed, signal);
      const [context, texture] = this.gauge;
      for (const [radius, colour] of [[44, '#c8202a'], [34, '#f7d21c']]) {
        context.beginPath();
        context.arc(600, 92, radius, 0, 7);
        context.fillStyle = colour;
        context.fill();
      }
      context.font = '700 40px Arial, sans-serif';
      context.fillStyle = '#111111';
      context.fillText(String(J.limit ?? 50), 600, 95);
      texture.needsUpdate = true;
    };
    void sun;
  };
  const grey = (c, k) => {
    const y = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
    return c.clone().lerp(new J.THREE.Color(y, y, y), k);
  };
  const light = (t, focus, lens) => {
    const { stage } = S;
    const { renderer, scene, daylight } = stage;
    const { shared } = J.from('shared');
    const { THREE } = J;
    const sky = skyAt(t);
    const { sun } = daylight;
    for (const dome of daylight.domes.values()) dome.visible = false;
    const u = J.dome.material.uniforms;
    for (const name of ['sun', 'sunColour', 'zenith', 'horizon', 'ground', 'haze', 'cloud', 'grey', 'night']) u[name].value = sky[name];
    u.time.value = t;
    u.north.value = northern(t);
    u.snow.value = snowAt(t);
    u.mist.value = clamp(1 - (sky.fog[1] / 260) ** 2);
    J.dome.position.copy(lens.position);
    if (J.lit === null || Math.abs(J.lit - t) > 0.04) {
      // The light that comes from all of the sky.
      const { uniforms } = J.skyRoom.material;
      uniforms.sun.value = sky.sun;
      uniforms.sunColour.value = sky.sunColour;
      uniforms.zenith.value = grey(sky.zenith, 0.42);
      uniforms.horizon.value = grey(sky.horizon, 0.3);
      uniforms.ground.value = sky.ground;
      uniforms.cloud.value = sky.cloud * (1 - sky.grey);
      const room = daylight.skyLight.maker.fromScene(J.skyScene, 0, 0.1, 100);
      scene.environment = room.texture;
      J.room?.dispose();
      J.room = room;
      J.lit = t;
    }
    scene.environmentIntensity = sky.env;
    // The shadows go with the car, in steps of their own points, so that their edges stand still.
    const { reach, size, map } = J.shadows;
    if (sun.shadow.map !== map) {
      J.shadows.old = sun.shadow.map;
      sun.shadow.map = map;
      sun.shadow.mapSize.set(size, size);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    const way = sky.sun.clone().setZ(Math.max(sky.sun.z, 0.12)).normalize();
    const right = new THREE.Vector3(0, 0, 1).cross(way).normalize();
    const above = way.clone().cross(right);
    const texel = (2 * reach) / size;
    const at = new THREE.Vector3(...focus);
    for (const axis of [right, above]) {
      const on = at.dot(axis);
      at.addScaledVector(axis, Math.round(on / texel) * texel - on);
    }
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(way, 130);
    sun.target.updateMatrixWorld();
    sun.color.copy(sky.sunColour);
    sun.intensity = sky.sunPower;
    renderer.shadowMap.needsUpdate = true;
    shared.sunWay.value.copy(sky.sun);
    shared.sunColour.value.copy(sky.sunColour).multiplyScalar(sky.sunPower / 3.6);
    shared.dark.value = sky.night;
    shared.above.value.copy(sky.horizon);
    shared.below.value.copy(sky.ground).multiplyScalar(0.45).lerp(new THREE.Color('#8f8a80'), 0.3 * sky.night);
    shared.wet.value = wetAt(t);
    shared.rain.value = rainAt(t);
    shared.snow.value = snowAt(t);
    const { falling } = daylight;
    const [rains, falls] = [rainAt(t), fallsAt(t)];
    falling.rain.visible = rains > 0.01;
    falling.snow.visible = falls > 0.01;
    falling.rain.geometry.setDrawRange(0, 2 * Math.round(2600 * rains));
    falling.snow.geometry.setDrawRange(0, Math.round(3200 * falls));
    falling.tint.value.set('#d6dee7');
    falling.eye.value.copy(lens.position);
    falling.high.value = renderer.domElement.height;
    renderer.toneMappingExposure = sky.exposure;
    [scene.fog.near, scene.fog.far] = sky.fog;
    scene.fog.color.copy(sky.haze);
    J.flowers.visible = t < 32;
    J.board.material.emissiveIntensity = 0.55 * sky.night;
    J.faces.material.emissiveIntensity = 0.06 + 0.3 * sky.night;
    return sky;
  };

  const lampsOf = (kind, { x, y, z, angle, slope }, lean, { signal, brakes, strong, dark }) => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const { front, back, side } = spots[kind];
    const put = ([ahead, aside, up], way, wide, colour, strength) =>
      J.glow.put(x + ahead * cos - aside * way * sin, y + ahead * sin + aside * way * cos, z + up + ahead * (lean.pitch + slope) + aside * way * lean.roll, wide, colour, strength);
    const [amber, red, white] = J.tones;
    if (signal) {
      put(front, signal, 0.62, amber, 1);
      put(back, signal, 0.68, amber, 1);
      put(side, signal, 0.34, amber, 1);
    }
    for (const way of [1, -1]) {
      put(back, way, brakes ? 0.68 : 0.55, red, brakes ? 0.95 : 0.42 * Math.max(strong - 0.15, 0));
      put(front, way, mix(0.55, 1, dark), white, mix(0.55, 0.9, dark) * strong);
    }
  };
  const flat = { pitch: 0, roll: 0 };
  const stand = (object, { x, y, z, angle, slope }) => {
    object.position.set(x, y, z);
    object.rotation.set(0, -Math.atan(slope), angle, 'ZYX');
    object.updateMatrixWorld(true);
  };
  /** The signal of the car: to the right out of the roundabout, and to the left onto the motorway. */
  const signalAt = (t) => ((t > 20.7 && t < 22.5 ? -1 : (t > 32.1 && t < 34.5) || (t > 34.75 && t < 36) ? 1 : 0) * ((t * 1.45) % 1 < 0.52 ? 1 : 0));

  J.draw = () => {
    const { stage, t } = S;
    const { renderer, scene, camera, cockpit, glass, byId, size } = stage;
    const { shared } = J.from('shared');
    const { shine, hang } = J.from('lamps');
    const { poseOf } = S.found('simulator/src/traffic.ts');
    J.tones ??= ['#ff9a1f', '#ff1c12', '#fff3d6'].map((c) => new J.THREE.Color(c).toArray());
    shared.clock.value = t;
    const inside = J.inside(t);
    const you = J.car(t);
    const lean = leaned(t);
    stand(J.you.object, you);
    J.you.lean(lean);
    J.you.roll(you.gone, Math.atan(2.7 * you.bend));
    J.you.body.updateMatrixWorld(true);
    J.you.detail(0, inside);
    const { lens } = camera;
    const shot = J.camera(t);
    S.frame(lens, shot, size);
    const eye = lens.position;

    // The truck and the taxi of the crossing drive as the learner said.
    const crossing = [
      ['truck', S.run(60.5, 0, [9.05, 6.4], [11.4, 1])(t)],
      ['taxi', S.run(62.6, 0, [12.3, 6], [14.6, 0])(t)],
    ];
    const night = shared.dark.value;
    const strong = lampsAt(t);
    const beams = [];
    for (const [id, at] of crossing) {
      const { mover, figure } = byId.get(id);
      const pose = { ...poseOf(mover, at), z: 0, slope: 0 };
      figure.object.visible = Math.hypot(pose.x, pose.y) < 130 && t < 24;
      if (!figure.object.visible) continue;
      stand(figure.object, pose);
      figure.vehicle.roll(at, pose.steer);
      figure.vehicle.lean(flat);
      figure.vehicle.detail(Math.hypot(pose.x - eye.x, pose.y - eye.y, eye.z) * 0.55, false);
      lampsOf(mover.kind, pose, flat, { signal: 0, brakes: id === 'truck' ? t < 9.05 : t < 12.3, strong, dark: 0 });
    }
    for (const { kind, from, to, at, vehicle, still } of J.others) {
      const pose = t >= from && t <= to ? at(t) : null;
      const away = pose ? Math.hypot(pose.x - eye.x, pose.y - eye.y, pose.z - eye.z) : 999;
      vehicle.object.visible = pose !== null && away < 420 && pose.s < 1150;
      if (!vehicle.object.visible) continue;
      stand(vehicle.object, pose);
      vehicle.roll(pose.gone, Math.atan(2.7 * (pose.bend ?? 0)));
      vehicle.detail(away * 0.55, false);
      if (still) continue;
      lampsOf(kind, pose, flat, { signal: 0, brakes: false, strong, dark: night });
      if (night > 0) beams.push([away, pose, spots[kind].front[0]]);
    }
    lampsOf('car', you, lean, { signal: inside ? 0 : signalAt(t), brakes: you.pull < -2 || t < 10.4, strong: inside ? 0 : strong, dark: night });
    if (night > 0.02) for (const { head } of J.motorLamps) J.glow.put(...head, 1.9, J.tones[2], 0.6 * night);
    J.glow.done();
    for (const { body, d, s, way, off, v } of J.walkers) {
      const seen = t > 9 && t < 26;
      body.object.visible = seen;
      if (!seen) continue;
      const gone = off + v * (t - 14);
      const [x, y, a] = place(s + way * v * (t - 14), d);
      body.object.position.set(x, y, 0.13);
      body.object.rotation.z = a + (way > 0 ? 0 : Math.PI);
      body.walk(gone);
    }
    J.moose.visible = t > 23 && t < 29;

    const w = overRing(t);
    const [cos, sin] = [Math.cos(you.angle), Math.sin(you.angle)];
    const ahead = 14 * (1 - w);
    light(t, [mix(you.x + cos * ahead, 0, w), mix(you.y + sin * ahead, R, w), you.z], lens);
    if (night > 0) {
      beams.sort(([a], [b]) => a - b);
      const beam = ({ x, y, z, angle }, on) => [x + Math.cos(angle) * on, y + Math.sin(angle) * on, 0.68 + z, 1, angle];
      shine(night, [beam(you, 2.12), ...beams.slice(0, 4).map(([, pose, on]) => beam(pose, on))], snowAt(t) > 0.5 ? [0.62, 0.6] : [1, 0.95]);
      const near = [...J.motorLamps].sort((a, b) => Math.abs(a.s - you.s - 26) - Math.abs(b.s - you.s - 26)).slice(0, 8);
      hang(near.map(({ spot }) => spot));
    } else shine(0, [], [1, 1]);

    cockpit.object.visible = inside;
    stage.marks.visible = false;
    glass.object.visible = inside;
    if (inside) {
      glass.move(t);
      J.limit = you.s > 207 ? 80 : 50;
      const metres = you.gone;
      cockpit.show({ pose: { ...you, steer: Math.atan(2.7 * you.bend) }, speed: (you.speed * 3.6) / PACE, signal: 'straight', way: { length: metres + 140, at: (a) => J.onWay(a) }, at: metres });
      if (S.first) cockpit.mirror(renderer, scene, J.you);
    }
    renderer.render(scene, lens);
    if (t < 9.7) {
      const { labelsOver } = J.from('over');
      const { props, task } = stage;
      stage.stands ??= labelsOver(props, task, undefined);
      stage.labels.show(stage.stands, { camera: lens, view: 'above', size, bar: props.bar, actors: byId, words: props.words, right: props.phase === 'drive' });
    }
  };
})();
/** The world of the app comes back as it was. */
studio.J.undo = () => {
  const { J, stage } = studio;
  delete stage.draw;
  J.leave();
  stage.actors.glow.points.visible = true;
  const { sun, domes } = stage.daylight;
  sun.shadow.map = J.shadows.old;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -28.5, right: 28.5, top: 28.5, bottom: -28.5, near: 1, far: 160 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(0, 0, 0);
  sun.target.updateMatrixWorld();
  for (const dome of domes.values()) dome.visible = false;
  stage.daylight.set('day', 'dry');
  for (const { figure } of stage.actors.list) figure.object.rotation.set(0, 0, 0, 'XYZ');
};
