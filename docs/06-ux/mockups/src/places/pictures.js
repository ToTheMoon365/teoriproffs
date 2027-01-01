// The pictures of the places of a drive, seen straight from above as on the map. Each is drawn
// from the measures of a real road (7 units are a metre), and its cars drive by themselves:
// they brake for a stop, slow down for a bend and wait for whoever goes first.
(() => {
  const { sin, cos, PI, sqrt, min, max, abs, hypot, floor, ceil, round } = Math;
  const rad = (d) => (d * PI) / 180;
  const n1 = (v) => round(v * 10) / 10;
  const colour = {
    grass: '#cde4b3', light: '#d8ebc1', deep: '#bedaa0', walk: '#ebe5da', kerb: '#fdfbf6', road: '#5c6672', yard: '#6b7581',
    line: '#ffffff', way: '#3e8ef0', paving: '#c3a992', rail: '#aab3bd',
  };
  const paints = { me: ['#5a9ce4', '#83bbf3'], yellow: ['#f0b92f', '#f8d163'], white: ['#e9ecf0', '#ffffff'], red: ['#d5493d', '#e76f62'], grey: ['#8894a2', '#a7b1bd'], green: ['#4f9b76', '#74b795'], navy: ['#3a5478', '#56739b'] };

  // ---- Ways: a line of points with even steps, so that a car can be anywhere on it.
  const line = (p, q) => [p, q];
  const cubic = (a, b, c, d, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
  const turned = ([x, y], degrees) => { const a = rad(degrees); return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; };
  function way(...parts) {
    const all = parts.flat().filter((p, i, a) => i === 0 || hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.01);
    const far = [0]; for (let i = 1; i < all.length; i += 1) far.push(far[i - 1] + hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
    const long = far.at(-1), n = ceil(long / 3), points = []; let k = 0;
    for (let i = 0; i <= n; i += 1) { const s = (long * i) / n; while (k < far.length - 2 && far[k + 1] < s) k += 1; const f = (s - far[k]) / (far[k + 1] - far[k]); points.push([all[k][0] + (all[k + 1][0] - all[k][0]) * f, all[k][1] + (all[k + 1][1] - all[k][1]) * f]); }
    return { long, n, points, d: `M${points.map((p) => p.map(n1)).join('L')}` };
  }
  function on({ long, n, points }, s) { const u = (s / long) * n, i = min(max(floor(u), 0), n - 1), f = u - i; return [points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f]; }
  /** Where a car is: between its two axles, so that it swings through a bend as a car does. */
  function pose(w, s, half = 9) { const [a, b] = [on(w, s + half), on(w, s - half)]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / PI]; }
  const nearest = ({ points, long, n }, x, y) => { let best = 0, d = 1e9; points.forEach((p, i) => { const e = hypot(p[0] - x, p[1] - y); if (e < d) { d = e; best = i; } }); return (best / n) * long; };

  /** How far each driver has come at every sixtieth of a second. */
  function drives(car, time) {
    const { on: w, speed = 60, from = -24, first = speed, stops = [], late = 0 } = car, brake = 24, pull = car.pull ?? 17, side = car.side ?? 26;
    const s = new Float32Array(time * 60 + 2), slows = new Uint8Array(time * 60 + 2);
    const bend = (at) => { const [a, b, c] = [on(w, at - 12), on(w, at), on(w, at + 12)]; let t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); if (t > PI) t -= 2 * PI; if (t < -PI) t += 2 * PI; return abs(t) / 12; };
    let [at, v] = [from, first];
    for (let k = 0; k < s.length; k += 1) {
      s[k] = at; const t = k / 60; if (t < late) continue;
      let want = speed;
      for (let d = 0; d <= 80; d += 10) { const b = bend(at + d); if (b > 1e-4) want = min(want, sqrt(side / b + 2 * brake * d)); }
      for (const z of car.zones ?? []) { const d = z.from - at; if (at < z.to && d < 90) want = min(want, sqrt(z.speed * z.speed + 2 * brake * max(d, 0))); }
      for (const stop of stops) { const d = stop.at - at; if (t < stop.until && d > -4) want = min(want, d < 0.8 ? 0 : sqrt(2 * brake * d) * 0.96); }
      const a = min(max((want - v) * 7, -brake * 1.6), pull);
      slows[k] = a < -7 || v < 3 ? 1 : 0; v = max(0, v + a / 60); at += v / 60;
    }
    return { s, slows };
  }

  // ---- What stands on the ground.
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blob = (x, y, r, lobes, deep) => { const turn = rnd() * 6; const p = Array.from({ length: lobes * 2 }, (_, i) => { const a = turn + (i * PI) / lobes, q = r * (i % 2 ? 1 - deep : 1) * (0.94 + rnd() * 0.12); return [x + cos(a) * q, y + sin(a) * q]; }); return `M${p.map((q, i) => { const o = p[(i + 1) % p.length]; return `${i ? '' : `${n1((p.at(-1)[0] + q[0]) / 2)} ${n1((p.at(-1)[1] + q[1]) / 2)}`}Q${n1(q[0])} ${n1(q[1])} ${n1((q[0] + o[0]) / 2)} ${n1((q[1] + o[1]) / 2)}`; }).join('')}Z`; };
  const greens = [['#6fae62', '#8cc47b', '#a9d797'], ['#5f9f63', '#7bb77b', '#9ace95'], ['#83b45c', '#9fc977', '#bcdc95'], ['#4f8f6a', '#69a983', '#8bc4a0']];
  const shade = (d, x = 5, y = 7) => `<path d="${d}" transform="translate(${x} ${y})" fill="#1e2a3b" opacity=".16"/>`;
  function tree(x, y, r) { const [a, b, c] = greens[floor(rnd() * greens.length)], outer = blob(x, y, r, 8, 0.2); return `${shade(outer, r * 0.32, r * 0.42)}<path d="${outer}" fill="${a}"/><path d="${blob(x - r * 0.13, y - r * 0.15, r * 0.7, 7, 0.22)}" fill="${b}"/><path d="${blob(x - r * 0.24, y - r * 0.28, r * 0.38, 6, 0.2)}" fill="${c}"/>`; }
  const bush = (x, y, r) => { const [a, b] = greens[floor(rnd() * greens.length)], d = blob(x, y, r, 6, 0.2); return `${shade(d, 2, 3)}<path d="${d}" fill="${a}"/><path d="${blob(x - r * 0.2, y - r * 0.25, r * 0.55, 5, 0.2)}" fill="${b}"/>`; };
  const roofs = [['#c9604c', '#b14f3e'], ['#5f6b7a', '#4f5a68'], ['#a9674a', '#93573e'], ['#7d8794', '#6a7480']];
  function house(x, y, w, h, angle, kind) { const [a, b] = roofs[kind % roofs.length]; return `<g transform="translate(${x} ${y}) rotate(${angle})"><rect x="${-w / 2 + 7}" y="${-h / 2 + 10}" width="${w}" height="${h}" rx="3" fill="#1e2a3b" opacity=".17"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="${b}"/><path d="M${-w / 2 + 3} ${-h / 2}h${w - 6}a3 3 0 0 1 3 3V0H${-w / 2}V${-h / 2 + 3}a3 3 0 0 1 3-3z" fill="${a}"/><path d="M${-w / 2} 0h${w}" stroke="#fff" stroke-opacity=".28" stroke-width="1.6"/><rect x="${w * 0.2}" y="${-h * 0.32}" width="7" height="8" rx="1.4" fill="#4b5563"/></g>`; }
  function ground([x0, y0, x1, y1]) { let out = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${colour.grass}"/>`; const count = ((x1 - x0) * (y1 - y0)) / 16000; for (let i = 0; i < count; i += 1) out += `<path d="${blob(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 34 + rnd() * 46, 5, 0.18)}" fill="${i % 2 ? colour.light : colour.deep}" opacity=".6"/>`; return out; }
  /** Trees and bushes where nothing else is. */
  function grove([x0, y0, x1, y1], isFree, trees, bushes) { const at = [], out = []; for (let i = 0; i < 900 && at.length < trees + bushes; i += 1) { const [x, y] = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)], big = at.length < trees, r = big ? 13 + rnd() * 10 : 5 + rnd() * 4; if (!isFree(x, y, r + 5) || at.some((o) => hypot(o[0] - x, o[1] - y) < (o[2] + r) * 0.86)) continue; at.push([x, y, r]); } at.sort((a, b) => a[2] - b[2]).forEach(([x, y, r]) => out.push(r < 12 ? bush(x, y, r) : tree(x, y, r))); return out.join(''); }

  // ---- The road and what is painted on it.
  const road = (d, walk = 17) => `${walk ? `<path d="${d}" fill="${colour.walk}" stroke="${colour.walk}" stroke-width="${walk * 2}" stroke-linejoin="round"/>` : ''}<path d="${d}" fill="${colour.kerb}" stroke="${colour.kerb}" stroke-width="5" stroke-linejoin="round"/><path d="${d}" fill="${colour.road}"/>`;
  const dashes = (d, pattern = '14 16', wide = 2) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${wide}" stroke-dasharray="${pattern}"/>`;
  const whole = (d, wide = 2) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${wide}"/>`;
  /** Drawn for whoever comes from below, and turned for the others. */
  const forArm = (arm, what) => `<g transform="rotate(${{ S: 0, W: 90, N: 180, E: 270 }[arm]})">${what}</g>`;
  const teeth = (x0, x1, y) => { const n = round((x1 - x0) / 7.2), step = (x1 - x0) / n; return `<path d="${Array.from({ length: n }, (_, i) => `M${n1(x0 + i * step + 0.9)} ${y}h${n1(step - 1.8)}l${n1(-(step - 1.8) / 2)} 9.5z`).join('')}" fill="#fff"/>`; };
  const zebra = (x0, x1, y, high = 20) => { const n = round((x1 - x0) / 8.4), step = (x1 - x0) / n; return `<path d="${Array.from({ length: n }, (_, i) => `M${n1(x0 + i * step + step * 0.24)} ${y}h${n1(step * 0.52)}v${high}h${n1(-step * 0.52)}z`).join('')}" fill="#fff"/>`; };
  const squares = (x0, x1, y) => `<path d="${[0, 13].flatMap((up) => Array.from({ length: 6 }, (_, i) => `M${n1(x0 + 2 + (i * (x1 - x0)) / 6)} ${y + up}h4.6v4.6h-4.6z`)).join('')}" fill="#fff"/>`;
  function crossPath(arms, h, r, far = 340) {
    const all = ['N', 'E', 'S', 'W'].filter((a) => arms.includes(a)), to = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }; let d = '';
    all.forEach((a, i) => {
      const [A, B] = [to[a], to[all[(i + 1) % all.length]]], [p, q] = [[-A[1], A[0]], [-B[1], B[0]]];
      d += `${i ? 'L' : 'M'}${A[0] * far + p[0] * h} ${A[1] * far + p[1] * h}`;
      if (A[0] * B[1] - A[1] * B[0] > 0.5) { const c = [p[0] * h - q[0] * h, p[1] * h - q[1] * h]; d += `L${c[0] + A[0] * r} ${c[1] + A[1] * r}C${c[0] + A[0] * r * 0.42} ${c[1] + A[1] * r * 0.42} ${c[0] + B[0] * r * 0.42} ${c[1] + B[1] * r * 0.42} ${c[0] + B[0] * r} ${c[1] + B[1] * r}`; }
      d += `L${B[0] * far - q[0] * h} ${B[1] * far - q[1] * h}`;
    });
    return `${d}Z`;
  }
  const H = 25, L = 12.5, FAR = 330, corner = 34;
  /** A way through a crossing: from one arm to another, in the right lane. */
  function through(from, to) {
    const order = ['S', 'W', 'N', 'E'], turn = (order.indexOf(to) - order.indexOf(from) + 4) % 4, back = { S: 0, W: 90, N: 180, E: 270 }[from];
    const own = turn === 2 ? [line([L, FAR], [L, -FAR])] : turn === 3 ? [line([L, FAR], [L, L + 34]), cubic([L, L + 34], [L, L + 14], [L + 14, L], [L + 36, L]), line([L + 36, L], [FAR, L])] : [line([L, FAR], [L, 24]), cubic([L, 24], [L, -4], [2, -L], [-26, -L]), line([-26, -L], [-FAR, -L])];
    return way(...own.map((part) => part.map((p) => turned(p, back))));
  }

  // ---- The scenes. `still` is the moment that says the most, for a picture that stands still.
  const box = [-330, -330, 330, 330];
  const freeOf = (arms, wide) => (x, y, r) => !((abs(x) < wide + r && ((y < 0 && arms.includes('N')) || (y >= 0 && arms.includes('S')) || abs(y) < wide + r)) || (abs(y) < wide + r && ((x < 0 && arms.includes('W')) || (x >= 0 && arms.includes('E')) || abs(x) < wide + r)));
  function crossing({ arms = 'NESW', marks = '', houses = [], number = 3, off = () => false, ...rest }) {
    seed = number; const open = freeOf(arms, 46), free = (x, y, r) => open(x, y, r) && !off(x, y, r), stands = houses.map(([x, y, w, h, a, k]) => [x, y, max(w, h) * 0.62, house(x, y, w, h, a, k)]);
    return { box, ground: () => { seed = number; return ground(box) + road(crossPath(arms, H, corner)) + marks + stands.map((s) => s[3]).join('') + grove(box, (x, y, r) => free(x, y, r) && !stands.some((s) => hypot(s[0] - x, s[1] - y) < s[2] + r), 46, 60); }, ...rest };
  }
  const middle = (arms, from = 62) => [...arms].map((a) => forArm(a, dashes(`M0 ${from}V340`))).join('');
  const homes = [[-98, -92, 62, 44, 0, 0], [100, -96, 46, 56, 0, 1], [-100, 98, 50, 60, 0, 2], [106, 96, 62, 44, 0, 3], [-210, -96, 60, 52, 0, 1], [212, 98, 56, 60, 0, 0]];
  const stopAt = (w, x, y) => nearest(w, x, y);
  /** Just outside a picture that shows 262 units, and so many units further away. */
  const out = (more = 0) => FAR - 166 - more;

  function ring(two, small = false) {
    const [Ro, Ri, island, h] = two ? [138, 78, 72, 56] : small ? [76, 27, 24, 29] : [108, 66, 57, 31];
    /** The middle of each lane, where a car drives: how far out it goes around, how far from the middle of its road it lies there, first and beside the island in the road, and how many degrees from that road the two meet. */
    const lanes = two ? [[93.5, 16, 16, 36], [123.5, 42.5, 42.5, 38]] : small ? [[51.5, 15.5, 17, 54]] : [[87, 16.5, 18, 38]];
    // One sees farther in the picture of the large one, so its roads and its land are longer.
    const far = two ? 480 : 340, more = far - 340, land = two ? [box[0], box[1], box[2], far - 10] : box;
    const x = h + 28, y = sqrt(Ro * Ro - x * x) - 5, arm = `M${-h} ${-far}L${-h} ${-(Ro + 58)}Q${-h} ${-(Ro + 12)} ${-x} ${-y}L${x} ${-y}Q${h} ${-(Ro + 12)} ${h} ${-(Ro + 58)}L${h} ${-far}Z`;
    const turns = [0, 90, 180, 270], circle = `M${-Ro} 0A${Ro} ${Ro} 0 1 1 ${Ro} 0A${Ro} ${Ro} 0 1 1 ${-Ro} 0Z`;
    const all = (style) => `<path d="${circle}" ${style}/>${turns.map((t) => `<path d="${arm}" transform="rotate(${t})" ${style}/>`).join('')}`;
    const refuge = `<g fill="${colour.walk}" stroke="${colour.kerb}" stroke-width="2.4" stroke-linejoin="round"><path d="M${two ? -8 : -9} ${-(Ro + 10)}Q0 ${-(Ro + 5)} ${two ? 8 : 9} ${-(Ro + 10)}L${two ? 5 : 5.5} ${-(Ro + 45)}H${two ? -5 : -5.5}Z"/><path d="M-5 ${-(Ro + 71)}H5L2.4 ${-(Ro + 108)}Q0 ${-(Ro + 112)} -2.4 ${-(Ro + 108)}Z"/></g>`;
    const armMarks = `${zebra(-h + 1, h - 1, -(Ro + 68), 20)}${refuge}<g transform="rotate(180)">${teeth(7, h + (two ? 6 : 5), Ro + 2.5)}${two ? dashes(`M29 ${Ro + 52}V${far}M-29 ${Ro + 52}V${far}`, '12 12') : ''}</g>${dashes(`M0 ${-(Ro + 124)}V${-far}`)}`;
    /** From arm to arm in lane `n`, counted from the middle, and out in the lane that lies beside it. */
    const through = (from, to, n = 0) => {
      const [R, first, lane, a] = lanes[n], deg = { N: 0, E: 90, S: 180, W: 270 }, k = R * 0.3;
      const [away0, away1] = [Ro + 60, Ro + 112], P = [-R * sin(rad(a)), -R * cos(rad(a))], g = [-cos(rad(a)), sin(rad(a))];
      const into = [line([-first, -FAR - more], [-first, -away1]), cubic([-first, -away1], [-first, -away1 + 20], [-lane, -away0 - 20], [-lane, -away0]), cubic([-lane, -away0], [-lane, -away0 + 44], [P[0] - g[0] * k, P[1] - g[1] * k], P)];
      /** The way out is the way in, seen in a mirror and driven the other way. */
      const away = into.map((part) => part.map(([px, py]) => [-px, py]).reverse()).reverse().map((part) => part.map((p) => turned(p, deg[to])));
      let [phi, end] = [deg[from] - a, deg[to] + a]; while (end > phi) end -= 360; if (phi - end < 1) end -= 360;
      const round1 = Array.from({ length: 61 }, (_, i) => turned([0, -R], phi + ((end - phi) * i) / 60));
      return way(...into.map((part) => part.map((p) => turned(p, deg[from]))), round1, ...away);
    };
    const [me, other] = two ? [through('S', 'N', 1), through('S', 'N', 0)] : [through('S', 'N'), through('W', 'E')];
    const wait = nearest(me, two ? 40 : 18, Ro + 26);
    const free = (px, py, r) => hypot(px, py) > Ro + 30 + r && !((abs(px) < h + 30 + r) || (abs(py) < h + 30 + r));
    const third = two ? through('N', 'S', 0) : through('N', 'W');
    return {
      box, through, time: two ? 11 : 11.5, still: two ? 5.6 : 3.1, span: two ? 390 : small ? 250 : 300, wide: two ? 430 : 393,
      ground: () => { seed = two ? 11 : 5; return ground(land) + all(`fill="${colour.walk}" stroke="${colour.walk}" stroke-width="34" stroke-linejoin="round"`) + all(`fill="${colour.kerb}" stroke="${colour.kerb}" stroke-width="5"`) + all(`fill="${colour.road}"`) + `${small ? `<circle r="${Ri}" fill="#fff"/><circle r="${island}" fill="${colour.paving}"/>` : `<circle r="${Ri}" fill="${colour.paving}" stroke="${colour.kerb}" stroke-width="2.5"/><circle r="${island}" fill="${colour.light}" stroke="${colour.kerb}" stroke-width="2"/>`}${two ? dashes(`M-108 0A108 108 0 1 1 108 0A108 108 0 1 1 -108 0`.replaceAll('108', '109'), '13 12') : ''}` + turns.map((t) => `<g transform="rotate(${t})">${armMarks}</g>`).join('') + grove([-island, -island, island, island], (px, py, r) => hypot(px, py) < island - r - 3, 4, 14) + grove(land, free, two ? 32 : 26, two ? 36 : 30); },
      me: { on: me, speed: 62, from: two ? 96 + more : 140, stops: two ? [{ at: wait, until: 2.4 }] : [{ at: wait, until: 4.3 }], signals: [['right', nearest(me, ...(two ? [116, -30] : [84, -26])), nearest(me, lanes.at(-1)[1], -(Ro + 60))]] },
      cars: two ? [{ on: other, paint: 'yellow', speed: 62, from: more, stops: [{ at: nearest(other, 17, Ro + 26), until: 2.5 }] }, { on: third, paint: 'white', speed: 60, from: 90 + more, first: 50 }] : [{ on: other, paint: 'yellow', speed: 58, from: 150, first: 50 }, { on: third, paint: 'red', speed: 58, late: 4.6, stops: [{ at: nearest(third, -18, -(Ro + 26)), until: 7.4 }] }],
      signs: [['d3+b1', two ? 94 : 68, Ro + 58, 32]],
    };
  }

  /** A motorway from below and up, with the lanes of a slip road beside it. A take drives `far`: a road and a lane beside it as long as in reality. */
  function motorway(kind, far = false) {
    const plain = kind === 'motorway', joins = kind === 'joins', LW = 24.5, x = [-LW / 2, LW / 2, LW * 1.5], tall = far ? 4000 : 1700, top = far ? -1900 : -1050, own = [-190, top, far ? 470 : 230, top + tall], f = joins ? 1 : -1;
    // `y` grows against the drive. For an exit the slip road is the same, turned round.
    const nose = 120 * f, ends = (far ? (joins ? -1000 : -700) : -230) * f, comes = far ? [line([x[2] + 266, 730 * f], [x[2] + 150, 470 * f])] : [], slip = [...comes, cubic([x[2] + 150, 470 * f], [x[2] + 92, 340 * f], [x[2], 270 * f], [x[2], 150 * f], 60), line([x[2], 150 * f], [x[2], ends + 60 * f])];
    const slipWay = way(...slip), offset = (d) => slipWay.points.map((p, i) => { const q = slipWay.points[min(i + 1, slipWay.n)], o = slipWay.points[max(i - 1, 0)], l = hypot(q[0] - o[0], q[1] - o[1]); return [p[0] - ((q[1] - o[1]) / l) * d * f, p[1] + ((q[0] - o[0]) / l) * d * f]; });
    const path = (points) => `M${points.map((p) => p.map(n1)).join('L')}`, R = LW, edge = R + 17;
    const lane = `M${R - 2} ${nose}L${LW * 2 + 5} ${nose}L${LW * 2 + 5} ${ends + 60 * f}Q${LW * 2 + 4} ${ends + 10 * f} ${edge} ${ends - 40 * f}L${R - 2} ${ends - 40 * f}Z`;
    const chevrons = Array.from({ length: 7 }, (_, i) => { const y = nose + (14 + i * 15) * f, at = slipWay.points.reduce((b, p) => (abs(p[1] - y) < abs(b[1] - y) ? p : b))[0] - LW / 2 - 3, l = R + 4; return at - l < 5 ? '' : `M${l} ${y + 6 * f}L${n1((l + at) / 2)} ${y - 5 * f}L${n1(at)} ${y + 6 * f}`; }).join('');
    const long = (px, a = top, b = top + tall) => `M${px} ${b}V${a}`;
    const strip = (a, b, fill) => `<rect x="${a}" y="${top}" width="${b - a}" height="${tall}" fill="${fill}"/>`;
    const rail = (px) => `<path d="${long(px)}" stroke="#1e2a3b" stroke-opacity=".16" stroke-width="4" transform="translate(3 3)"/><path d="${long(px)}" stroke="${colour.rail}" stroke-width="3.4"/><path d="${long(px)}" stroke="#eef1f4" stroke-width="1.2"/>`;
    const over = (a, b, y) => cubic([a, y], [a, y - 130], [b, y - 220], [b, y - 350]);
    const out = [cubic([x[2], -150], [x[2], -270], [x[2] + 92, -340], [x[2] + 150, -470], 60), line([x[2] + 150, -470], [x[2] + 200, -590])];
    const me = far ? way(...(plain ? [line([x[1], 1080], [x[1], -20]), over(x[1], x[0], -20), line([x[0], -370], [x[0], top])] : joins ? [...comes, cubic([x[2] + 150, 470], [x[2] + 92, 340], [x[2], 270], [x[2], 150], 60), line([x[2], 150], [x[2], -450]), over(x[2], x[1], -450), line([x[1], -800], [x[1], top])] : [line([x[1], 2100], [x[1], 720]), over(x[1], x[2], 720), line([x[2], 370], [x[2], -150]), ...out])) : joins ? way(cubic([x[2] + 150, 470], [x[2] + 92, 340], [x[2], 270], [x[2], 150], 60), line([x[2], 150], [x[2], -10]), cubic([x[2], -10], [x[2], -90], [x[1], -120], [x[1], -210]), line([x[1], -210], [x[1], top])) : way(line([x[1], 640], [x[1], 170]), cubic([x[1], 170], [x[1], 100], [x[2], 70], [x[2], 0]), line([x[2], 0], [x[2], -150]), ...out);
    const free = (px, py, r) => { if (plain) return px > edge + 8 + r || px < -150 - r; const s = slipWay.points.reduce((b, p) => (abs(p[1] - py) < abs(b[1] - py) ? p : b)); const till = far ? 740 : 480, beside = py * f > 120 && py * f < till; return px > edge + 22 + r || px < -170 - r ? !(beside && abs(px - s[0]) < 34 + r) && !(py * f >= till && px > 60) : false; };
    return {
      box: own, time: joins ? 7.6 : 7.4, still: joins ? 2.3 : 3.75, span: 232, wide: 300, follow: joins ? 40 : 26,
      ground: () => {
        seed = joins ? 21 : 8;
        return ground(own) + strip(-134, edge + 3, colour.kerb) + strip(-132, -60, colour.road) + strip(-LW - 8, edge, colour.road) + strip(-60, -LW - 8, colour.light) +
          (plain ? '' : `<path d="${path(slipWay.points.filter((p) => p[1] * f > 118))}" fill="none" stroke="${colour.kerb}" stroke-width="38"/><path d="${lane}" fill="${colour.road}" stroke="${colour.kerb}" stroke-width="4"/><path d="${path(slipWay.points.filter((p) => p[1] * f > 100))}" fill="none" stroke="${colour.road}" stroke-width="33"/><path d="${lane}" fill="${colour.road}"/>`) + strip(-LW - 8, R + 3, colour.road) +
          whole(long(-LW - 1.5), 2.2) + dashes(long(0), '21 63', 2) + whole(long(-61 - 5), 2.2) + dashes(long(-92), '21 63', 2) + whole(long(-61 - 56), 2.2) +
          (plain ? whole(long(R + 1.5), 2.2) : joins ? whole(long(R + 1.5, nose), 2.2) + whole(long(R + 1.5, top, ends - 40), 2.2) + dashes(`M${R} ${nose}V${ends + 10}`, '14 14', 3.6) : whole(long(R + 1.5, top, nose), 2.2) + whole(`M${R + 1.5} ${top + tall}V${ends + 40}`, 2.2) + dashes(`M${R} ${ends - 10}V${nose}`, '14 14', 3.6)) +
          (plain ? '' : whole(path(offset(-LW / 2 - 1).filter((p) => p[1] * f > 118)), 2.2) + whole(`${path(offset(LW / 2).filter((p) => p[1] * f > ends * f + 60))}Q${x[2] + 10} ${ends + 10 * f} ${R + 1.5} ${ends - 40 * f}`, 2.2) + `<path d="${chevrons}" fill="none" stroke="#fff" stroke-width="3"/>`) +
          rail(-LW - 14) + rail(-54) + grove(own, free, far ? 170 : 74, far ? 200 : 90);
      },
      ...(plain ? { time: 7, still: 2.2, follow: 30 } : {}),
      me: plain ? { on: far ? me : way(line([x[1], 660], [x[1], top])), speed: 200, from: 60, first: 200 } : joins ? { on: me, speed: 208, from: 40, first: 118, pull: 26, side: 90, signals: [['left', nearest(me, x[2], 110), nearest(me, x[1], -200)]] } : { on: me, speed: 196, from: 10, first: 196, side: 60, pull: 20, signals: [['right', nearest(me, x[1], 330), nearest(me, x[2], -10)]] },
      cars: plain ? [{ on: way(line([x[0], 660], [x[0], top])), paint: 'yellow', speed: 232, from: -20, first: 232 }, { on: way(line([x[1], 660], [x[1], top])), paint: 'white', truck: true, speed: 192, from: 260, first: 192 }, { on: way(line([-79, top], [-79, 660])), paint: 'red', speed: 214, from: 160 }, { on: way(line([-104, top], [-104, 660])), paint: 'grey', speed: 190, from: 40 }] : joins ? [{ on: way(line([x[1], 660], [x[1], top])), paint: 'yellow', speed: 206, from: 150, first: 206 }, { on: way(line([x[1], 660], [x[1], top])), paint: 'white', truck: true, speed: 176, from: -240, first: 176 }, { on: way(line([-79, top], [-79, 660])), paint: 'red', speed: 214, from: 160 }, { on: way(line([-104, top], [-104, 660])), paint: 'grey', speed: 190, from: 40 }] : [{ on: way(line([x[1], 660], [x[1], top])), paint: 'yellow', speed: 196, from: 230, first: 196 }, { on: way(line([x[0], 660], [x[0], top])), paint: 'white', speed: 224, from: -60, first: 224 }, { on: way(line([-104, top], [-104, 660])), paint: 'grey', speed: 190, from: 300 }],
      signs: plain ? [['e1', edge + 26, 128, 40]] : joins ? [['e1', x[2] + 56, 236, 40]] : [['f7', x[2] + 26, -118, 46]],
    };
  }

  /**
   * Where a motorway ends: its two roadways go together to a road with one lane for each way and nothing between them.
   * The lane at the left ends, and those who come the other way lie close beside. In a take, `far`, the road is as long
   * as in reality, and a small road crosses it after the end.
   */
  function motorwayEnds(far = false) {
    const LW = 24.5, R = LW, y = (v) => (far ? v : v * 0.26 + 88), top = far ? -1900 : -700, foot = far ? 2100 : 660, own = [-190, top, far ? 330 : 230, foot], cross = far ? -880 : -520;
    const path = (...parts) => parts.join(''), lane = [LW / 2, -LW / 2];
    // My roadway, then the one of the others, and the road that both become. The left lane ends first, and the others come beside it after that.
    const mine = path(`M${-LW - 8} ${foot}V${y(330)}C${-LW - 8} ${y(190)} -3 ${y(150)} -3 ${y(-40)}V${top}H${R + 6}V${y(-220)}C${R + 6} ${y(-120)} ${R + 17} ${y(-80)} ${R + 17} ${y(40)}V${foot}Z`);
    const theirs = path(`M-132 ${foot}V${y(-60)}C-132 ${y(-330)} ${-R - 6} ${y(-330)} ${-R - 6} ${y(-600)}V${top}H3V${y(-420)}C3 ${y(-260)} -60 ${y(-210)} -60 ${y(40)}V${foot}Z`);
    const inner = path(`M-60 ${foot}V${y(40)}C-60 ${y(-210)} 0 ${y(-260)} 0 ${y(-420)}`), left = path(`M${-LW - 1.5} ${foot}V${y(330)}C${-LW - 1.5} ${y(190)} 0 ${y(150)} 0 ${y(-40)}V${y(-420)}`), outer = path(`M-126 ${foot}V${y(-60)}C-126 ${y(-330)} ${-R} ${y(-330)} ${-R} ${y(-600)}V`), right = path(`M${R + 1.5} ${foot}V`);
    const rail = (px, to) => `<path d="M${px} ${foot}V${to}" stroke="#1e2a3b" stroke-opacity=".16" stroke-width="4" transform="translate(3 3)"/><path d="M${px} ${foot}V${to}" stroke="${colour.rail}" stroke-width="3.4" stroke-linecap="round"/><path d="M${px} ${foot}V${to}" stroke="#eef1f4" stroke-width="1.2" stroke-linecap="round"/>`;
    const others = way(line([lane[1], top], [lane[1], y(-640)]), cubic([lane[1], y(-640)], [lane[1], y(-380)], [-101, y(-330)], [-101, y(-60)], 60), line([-101, y(-60)], [-101, foot]));
    const free = (px, py, r) => { const open = py < y(-300) ? R + 14 : R + 25; const beside = py < y(-600) ? -R - 14 : py < y(-60) ? -60 - 76 * ((py - y(-600)) / (y(-60) - y(-600))) - 12 : -146; return (px > open + r || px < beside - r) && abs(py - cross) > H + 14 + r; };
    const over = `<rect x="${own[0]}" y="${cross - 15}" width="${own[2] - own[0]}" height="30" fill="${colour.road}"/>`;
    const teethAt = `<g transform="translate(0 ${cross})"><g transform="rotate(-90)">${teeth(2.5, 13.5, R + 8)}</g><g transform="rotate(90)">${teeth(2.5, 13.5, R + 8)}</g></g>`;
    return {
      box: own, time: 8.4, still: 3.8, span: 232, wide: 300, follow: 4,
      ground: () => {
        seed = 15;
        return ground(own) + `<g fill="${colour.kerb}" stroke="${colour.kerb}" stroke-width="5" stroke-linejoin="round"><path d="${mine}"/><path d="${theirs}"/><rect x="${own[0]}" y="${cross - 15}" width="${own[2] - own[0]}" height="30"/></g><path d="${mine}" fill="${colour.road}"/><path d="${theirs}" fill="${colour.road}"/>${over}` +
          `<path d="${left}M${right.slice(1)}${cross + 24}M${R + 1.5} ${cross - 24}V${top}M${outer.slice(1)}${cross + 24}M${-R} ${cross - 24}V${top}" fill="none" stroke="#fff" stroke-width="2.2"/><path d="${inner}" fill="none" stroke="#fff" stroke-width="2.2"/>` +
          dashes(`M0 ${foot}V${y(300)}`, far ? '21 63' : '14 28', 2) + dashes(`M-92 ${foot}V${y(-40)}`, far ? '21 63' : '14 28', 2) + `<path d="M0 ${y(-420)}V${cross + 24}M0 ${cross - 24}V${top}" stroke="${colour.road}" stroke-width="5"/>` + dashes(`M0 ${y(-420)}V${cross + 24}M0 ${cross - 24}V${top}`, '14 14', 2.2) +
          teethAt + rail(-LW - 14, y(360)) + rail(-54, y(90)) + grove(own, free, far ? 170 : 70, far ? 200 : 84);
      },
      cross, others,
      me: { on: way(line([lane[0], foot], [lane[0], top])), speed: far ? 188 : 150, from: 60, first: far ? 188 : 176, side: 90, zones: [{ from: foot - y(200), to: 9e3, speed: far ? 118 : 92 }] },
      cars: [{ on: others, paint: 'yellow', speed: far ? 130 : 96, from: far ? 0 : 297, first: far ? 130 : 96 }],
      signs: [['e2', R + 44, y(130), 40]],
    };
  }

  const street = { arms: 'NS' };
  const scenes = {
    motorwayEnds: () => motorwayEnds(),
    joins: () => motorway('joins'),
    leaves: () => motorway('leaves'),
    ring: () => ring(false),
    ringTwo: () => ring(true),
    ringSmall: () => ring(false, true),
    motorway: () => motorway('motorway'),
    // The car is on its way over to the left lane.
    changesLane: () => {
      const base = motorway('motorway'), on = way(line([12.25, 660], [12.25, 120]), cubic([12.25, 120], [12.25, 40], [-12.25, -40], [-12.25, -120]), line([-12.25, -120], [-12.25, -1050]));
      return { ...base, signs: [], still: 3, me: { on, speed: 200, from: 60, first: 200, side: 90, signals: [['left', 440, 790]] }, cars: base.cars.slice(2) };
    },
    // Nobody has a sign, and the one from the right goes first.
    rightHand: () => { const me = through('S', 'N'), from = through('E', 'W'); return crossing({ houses: homes, number: 4, time: 9.5, still: 3.6, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 50), until: 4.2 }] }, cars: [{ on: from, paint: 'yellow', speed: 52, from: out(), first: 52 }], signs: [] }); },
    // The same rule where one road ends: many forget it there.
    tRight: () => { const me = through('S', 'N'), from = through('E', 'S'); return crossing({ arms: 'NES', houses: [homes[1], homes[3], [-122, -60, 64, 84, 0, 0], [-124, 112, 60, 66, 0, 2]], number: 9, time: 9.5, still: 3.5, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 54), until: 4.6 }] }, cars: [{ on: from, paint: 'yellow', speed: 50, from: out(), first: 50, signals: [['left', 110, 352]] }], signs: [] }); },
    giveWay: () => { const me = through('S', 'E'), [a, b] = [through('W', 'E'), through('E', 'W')]; return crossing({ arms: 'ESW', marks: forArm('S', teeth(2.5, H - 1, 41) + dashes('M0 62V340')) + forArm('W', dashes('M0 44V340')) + forArm('E', dashes('M0 44V340')), houses: [homes[2], homes[3], [-90, -104, 82, 50, 0, 0], [108, -106, 62, 58, 0, 1]], number: 12, time: 10.5, still: 3, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 66), until: 5.6 }], signals: [['right', 120, 330]] }, cars: [{ on: a, paint: 'yellow', speed: 62, from: out(20) }, { on: b, paint: 'white', speed: 62, from: out() }, { on: a, paint: 'red', speed: 62, from: out(165) }], signs: [['b1', 54, 92, 36]] }); },
    stop: () => { const me = through('S', 'N'), [a, b] = [through('W', 'E'), through('E', 'W')]; return crossing({ marks: forArm('S', `<path d="M2 41H${H - 1}v5.5H2z" fill="#fff"/>${dashes('M0 62V340')}`) + forArm('N', `<path d="M2 41H${H - 1}v5.5H2z" fill="#fff"/>${dashes('M0 62V340')}`) + forArm('W', dashes('M0 44V340')) + forArm('E', dashes('M0 44V340')), houses: homes, number: 17, time: 10.5, still: 3.05, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 65), until: 5 }] }, cars: [{ on: a, paint: 'white', truck: true, speed: 58, from: out(24) }, { on: b, paint: 'yellow', speed: 60, from: out(80) }], signs: [['b2', 54, 92, 36]] }); },
    mainRoad: () => { const me = through('S', 'N'), [a, b] = [through('W', 'E'), through('E', 'W')]; return crossing({ marks: middle('NS', 44) + forArm('W', teeth(2.5, H - 1, 41) + dashes('M0 62V340')) + forArm('E', teeth(2.5, H - 1, 41) + dashes('M0 62V340')), houses: homes, number: 23, time: 8.5, still: 2.15, span: 262, me: { on: me, speed: 66, from: out() }, cars: [{ on: b, paint: 'yellow', speed: 52, from: out(), first: 50, stops: [{ at: stopAt(b, 66, -L), until: 3.6 }] }, { on: a, paint: 'white', speed: 52, from: out(14), first: 50, stops: [{ at: stopAt(a, -66, L), until: 4.1 }] }], signs: [['b4', 54, 96, 36]] }); },
    signals: () => { const me = through('S', 'N'), [a, b] = [through('W', 'E'), through('E', 'W')]; const lines = `${zebra(-H + 1, H - 1, 46, 18)}<path d="M2 72H${H - 1}v4.5H2z" fill="#fff"/>${dashes('M0 90V340')}`; return crossing({ marks: [...'NESW'].map((arm) => forArm(arm, lines)).join(''), houses: homes, number: 31, time: 11.6, still: 2.75, span: 262, me: { on: me, speed: 56, from: out(), stops: [{ at: stopAt(me, L, 92), until: 6.4 }] }, cars: [{ on: a, paint: 'yellow', speed: 60, from: out() }, { on: b, paint: 'white', speed: 60, from: out(30) }, { on: a, paint: 'red', speed: 60, from: out(120) }], signs: [], light: { x: 52, y: 88, phases: [[0, 'r'], [5.4, 'ry'], [6.3, 'g'], [11, 'y']] } }); },
    right: () => { const me = through('S', 'E'); return crossing({ marks: middle('NSW', 56) + forArm('E', zebra(-H + 1, H - 1, 48, 19) + dashes('M0 76V340')), houses: homes, number: 37, time: 11, still: 3.6, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, 27, 13), until: 6.2 }], signals: [['right', 110, 330]] }, cars: [{ on: through('N', 'S'), paint: 'yellow', speed: 58, from: out(40) }], people: [{ on: way(line([57, -92], [57, 100])), speed: 11.5, from: 48, coat: '#d9534a' }], signs: [] }); },
    left: () => { const me = through('S', 'W'); return crossing({ marks: middle('NESW', 56), houses: homes, number: 41, time: 10.5, still: 3.3, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 22), until: 5.1 }], signals: [['left', 110, 372]] }, cars: [{ on: through('N', 'S'), paint: 'yellow', speed: 58, from: out(14) }, { on: through('N', 'S'), paint: 'white', speed: 58, from: out(88) }], signs: [] }); },
    walkers: () => { const me = through('S', 'N'); return crossing({ ...street, marks: zebra(-H + 1, H - 1, -10, 24) + dashes('M0 44V340M0 -40V-340'), houses: homes, number: 43, time: 11, still: 3.5, span: 250, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 40), until: 5.6 }] }, cars: [{ on: through('N', 'S'), paint: 'yellow', speed: 54, from: out(20), stops: [{ at: FAR - 38, until: 6.4 }] }], people: [{ on: way(line([60, 1], [-90, 1])), speed: 12, from: 18, coat: '#d9534a' }, { on: way(line([78, 6], [-90, 6])), speed: 12, from: 16, coat: '#3f7fb8' }], signs: [['b3', 40, 44, 34]] }); },
    cyclists: () => { const me = through('S', 'N'); return crossing({ ...street, marks: `<path d="M-330 -8H-${H}V14H-330zM${H} -8H330V14H${H}z" fill="#8d97a3"/><path d="M-330 3H-40M40 3H330" stroke="#fff" stroke-width="1.8" stroke-dasharray="9 9"/>${squares(-H, H, -8)}${dashes('M0 44V340M0 -40V-340')}`, houses: homes.map(([x, y, ...o]) => [x, y + (y > 0 ? 10 : -6), ...o]), number: 47, time: 9.5, still: 3.7, span: 250, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 40), until: 4.7 }] }, cars: [], people: [{ on: way(line([240, -2], [-330, -2])), bike: true, speed: 44, from: 40, coat: '#e0a12d' }], signs: [] }); },
    // Out of a car park, over the pavement: no crossing, and whoever comes out lets everybody go first.
    exit: () => {
      const me = through('S', 'E'); const base = crossing({ arms: 'EW', marks: dashes('M-340 0H340'), number: 53, time: 11.5, still: 3.6, span: 262, me: { on: me, speed: 44, from: 90, first: 30, stops: [{ at: stopAt(me, L, 62), until: 5.4 }], signals: [['right', 180, 360]] }, cars: [{ on: through('W', 'E'), paint: 'yellow', speed: 60, from: 40 }, { on: through('E', 'W'), paint: 'white', speed: 60, from: 60 }], people: [{ on: way(line([-60, 34], [110, 34])), speed: 12, from: 34, coat: '#4f9b76' }], signs: [['e19', 62, 116, 32]] });
      const draw = base.ground, parked = [['white', -76, 104, 0], ['navy', -76, 132, 0], ['red', -76, 188, 0], ['grey', 96, 160, 180], ['green', 96, 216, 180], ['white', 96, 132, 180]];
      return { ...base, ground: () => `${draw()}<path d="M-112 76Q-112 62 -98 62H-26Q-14 62 -14 50V40H40V50Q40 62 52 62H118Q132 62 132 76V340H-112Z" fill="${colour.yard}" stroke="${colour.kerb}" stroke-width="4"/><path d="M-16 25H42V45H-16z" fill="${colour.walk}"/><path d="${[90, 118, 146, 174, 202, 230, 258].map((y) => `M-110 ${y}h52M130 ${y}h-52`).join('')}" stroke="#fff" stroke-width="2"/>${parked.map(([p, x, y, a]) => `<g transform="translate(${x + 3} ${y + 4}) rotate(${a})"><rect x="-15" y="-7.5" width="30" height="15" rx="5" fill="#1e2a3b" opacity=".18"/></g><g transform="translate(${x} ${y}) rotate(${a})">${carOf(p)}</g>`).join('')}` };
    },
    // A bus blinks to leave its stop.
    busStop: () => { const me = through('S', 'N'), bay = way(line([42, 60], [42, 20]), cubic([42, 20], [42, -40], [L, -50], [L, -120]), line([L, -120], [L, -FAR])); return crossing({ ...street, marks: `<path d="M${H - 2} 120Q${H + 2} 96 ${H + 34} 88V-24Q${H + 2} -34 ${H - 2} -62Z" fill="${colour.road}" stroke="${colour.kerb}" stroke-width="3"/><path d="M${H - 3} 122V-64" stroke="${colour.road}" stroke-width="7"/>${dashes('M25 110V-52', '7 7')}${dashes('M0 -340V340')}`, houses: homes.filter((_, i) => i !== 1 && i !== 3), number: 59, time: 11, still: 3.5, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 104), until: 5 }] }, cars: [{ on: bay, paint: 'navy', bus: true, speed: 46, from: 24, first: 0, late: 1.8, signals: [['left', -10, 150]], pull: 12 }], signs: [['e22', 76, 66, 40]] }); },
    hump: () => { const me = through('S', 'N'); return crossing({ ...street, marks: `<rect x="${-H}" y="-16" width="${2 * H}" height="32" fill="#8a5a4c"/><path d="${[-19, -7, 5, 17].map((x) => `M${x - 3} 16l5 -11l5 11zM${x - 3} -16l5 11l5 -11z`).join('')}" fill="#fff"/>${dashes('M0 40V340M0 -40V-340')}`, houses: homes, number: 61, time: 9.5, still: 3.6, span: 250, me: { on: me, speed: 54, from: out(), zones: [{ from: FAR - 34, to: FAR + 24, speed: 22 }] }, cars: [{ on: through('N', 'S'), paint: 'yellow', speed: 54, from: out(120), zones: [{ from: FAR - 34, to: FAR + 24, speed: 22 }] }], signs: [['a9', 52, 70, 36]] }); },
    // The bars are down: the car waits before the line until the train has gone and they are up again.
    rail: () => { const me = through('S', 'N'), over = way(line([-620, -14], [900, -14])); return crossing({ ...street, marks: `<rect x="-340" y="-34" width="680" height="40" fill="#b3a998"/><path d="${Array.from({ length: 62 }, (_, i) => `M${-338 + i * 11} -28v28`).join('')}" stroke="#806f5e" stroke-width="4"/><rect x="${-H - 2}" y="-35" width="${2 * H + 4}" height="42" fill="#7b8590"/><path d="M-340 -21H340M-340 -7H340" stroke="#5d6671" stroke-width="3.6"/><path d="M-340 -21H340M-340 -7H340" stroke="#dfe4ea" stroke-width="1.4"/><path d="M2 50H${H - 1}v5.5H2z" fill="#fff"/><path d="M-2 -78H${-H + 1}v-5.5H-2z" fill="#fff"/>${dashes('M0 68V340M0 -96V-340')}`, off: (x, y, r) => abs(y + 14) < 26 + r, houses: homes.map(([x, y, ...o]) => [x, y + (y > 0 ? 26 : -46), ...o]), number: 67, time: 11.5, still: 3.1, span: 262, me: { on: me, speed: 54, from: out(), stops: [{ at: stopAt(me, L, 75), until: 7.4 }] }, cars: [{ on: over, train: true, speed: 170, from: 60, first: 170 }], bars: { at: [[H + 7, 34, 180], [-H - 7, -62, 0]], up: 6.2 }, signs: [] }); },
    // A camera on its post beside the road, and what it sees.
    camera: () => { const me = through('S', 'N'); return crossing({ ...street, marks: `${dashes('M0 -340V340', '21 21')}<path d="M40 -36L2 92H26z" fill="#ffe27a" opacity=".38"/><g transform="translate(42 -40)"><ellipse cx="6" cy="5" rx="10" ry="5" fill="#1e2a3b" opacity=".2"/><rect x="-10" y="-8" width="20" height="16" rx="4.5" fill="#2f68b3"/><rect x="-7" y="-5.5" width="14" height="9" rx="2.5" fill="#e4eaf1"/><circle cy="7.5" r="3.6" fill="#1d232c"/></g>`, houses: homes.filter((_, i) => i !== 1), number: 71, time: 8.5, still: 2.5, span: 250, me: { on: me, speed: 62, from: out() }, cars: [{ on: through('N', 'S'), paint: 'yellow', speed: 62, from: out(110) }], signs: [['e24', 52, 104, 36]] }); },
  };

  // ---- Whoever moves.
  function carOf(paint) {
    const [body, roof] = paints[paint];
    return `<path d="M-15 -5.2C-15 -7 -13.4 -7.4 -11.4 -7.5L8.6 -7.2C13 -7 15.2 -4.6 15.2 0C15.2 4.6 13 7 8.6 7.2L-11.4 7.5C-13.4 7.4 -15 7 -15 5.2Z" fill="${body}"/><path d="M8.4 -5.8C11.6 -5.3 13.4 -3.4 13.4 0C13.4 3.4 11.6 5.3 8.4 5.8C9.4 2 9.4 -2 8.4 -5.8Z" fill="${roof}" opacity=".7"/><ellipse cx="3.6" cy="-8" rx="1.7" ry="1" fill="${body}"/><ellipse cx="3.6" cy="8" rx="1.7" ry="1" fill="${body}"/><path d="M-10.8 -6.1H4.4C7.4 -4.6 7.4 4.6 4.4 6.1H-10.8C-12.2 4 -12.2 -4 -10.8 -6.1Z" fill="#22303f"/><path d="M-8 -5.1H1.8C3 -3 3 3 1.8 5.1H-8C-8.8 3 -8.8 -3 -8 -5.1Z" fill="${roof}"/><path d="M12.6 -5.6L14.4 -3.6M12.6 5.6L14.4 3.6" stroke="#fffbe8" stroke-width="1.7" stroke-linecap="round"/>`;
  }
  const truckOf = () => `<rect x="-34" y="-9" width="48" height="18" rx="2" fill="#f2f4f6"/><path d="M-34 -3H14M-34 3H14" stroke="#dde2e8" stroke-width="1"/><path d="M16 -8.6H26C30 -8.4 31.4 -5 31.4 0C31.4 5 30 8.4 26 8.6H16Z" fill="#d5493d"/><path d="M26 -6.8C28.6 -4 28.6 4 26 6.8L23 6.2V-6.2Z" fill="#22303f"/>`;
  // The town bus of the theory book: white, with red and a yellow line lowest down and behind.
  const busOf = () => `<rect x="-38" y="-9.4" width="76" height="18.8" rx="4.5" fill="#dd2a2e"/><path d="M-33.5 -8.3H33.4C35.9 -8.3 36.9 -5.5 36.9 0C36.9 5.5 35.9 8.3 33.4 8.3H-33.5C-30.4 3.4 -30.4 -3.4 -33.5 -8.3Z" fill="#fff" stroke="#ffb81f" stroke-width="1.2"/><rect x="-26" y="-4.4" width="17" height="8.8" rx="1.8" fill="#39434f"/><rect x="-5" y="-4.9" width="24" height="9.8" rx="2.2" fill="#e3e8ec"/><path d="M33.2 -7.2C36.2 -4 36.2 4 33.2 7.2Z" fill="#22303f"/>`;
  const trainOf = () => [-300, -196, -92, 12].map((x, i) => `<rect x="${x}" y="-11" width="100" height="22" rx="${i === 3 ? 9 : 4}" fill="#8f2f2a"/><rect x="${x + 5}" y="-7.5" width="${i === 3 ? 78 : 90}" height="15" rx="3" fill="#b6463d"/><path d="M${x + 14} 0h${i === 3 ? 58 : 72}" stroke="#d9d3cd" stroke-width="2.4"/>`).join('') + `<path d="M104 -8C109 -4 109 4 104 8L98 7V-7z" fill="#22303f"/>`;
  function mover(car) {
    const [back, front, side] = car.train ? [-300, 110, 11] : car.bus ? [-38, 36, 9] : car.truck ? [-34, 30, 8.6] : [-14.4, 13.6, 6.6];
    const lamp = (y) => `<circle cx="${front}" cy="${y}" r="2.1"/><circle cx="${back}" cy="${y}" r="2.1"/>`;
    const length = front - back;
    return `<g class="shadow"><rect x="${back}" y="${-side - 0.6}" width="${length}" height="${side * 2 + 1.2}" rx="5" fill="#1e2a3b" opacity=".2"/></g><g class="car">${car.train ? trainOf() : car.bus ? busOf() : car.truck ? truckOf() : carOf(car.paint ?? 'me')}<g class="stops" fill="#ff4b3a" opacity="0"><rect x="${back - 0.6}" y="${-side}" width="2.6" height="4.4" rx="1.2"/><rect x="${back - 0.6}" y="${side - 4.4}" width="2.6" height="4.4" rx="1.2"/></g><g class="left" fill="#ffae1a" opacity="0">${lamp(-side)}</g><g class="right" fill="#ffae1a" opacity="0">${lamp(side)}</g></g>`;
  }
  const person = ({ coat, bike }) => (bike ? `<g><path d="M-11 0H11" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/><path d="M6 -5V5" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round"/><path d="M5 -4.4L-1 -3.4M5 4.4L-1 3.4" stroke="#f0c9a4" stroke-width="2" stroke-linecap="round"/><ellipse cx="-2" rx="3.6" ry="5.4" fill="${coat}"/><circle cx="1" r="3.1" fill="#f6f7f9" stroke="#c9d2dc" stroke-width=".8"/></g>` : `<g><ellipse class="foot" cy="-2.3" rx="3.4" ry="1.5" fill="#2c3646"/><ellipse class="foot" cy="2.3" rx="3.4" ry="1.5" fill="#2c3646"/><ellipse rx="3.1" ry="5.3" fill="${coat}"/><circle cx=".5" r="2.8" fill="#6b4a33"/></g>`);
  const lightOf = ({ x, y }) => `<g transform="translate(${x} ${y})"><ellipse cx="4" cy="2" rx="7" ry="3" fill="#1e2a3b" opacity=".2"/><path d="M0 0V-24" stroke="#6b7480" stroke-width="3"/><g transform="translate(0 -46)"><rect x="-11" y="-29" width="22" height="58" rx="8" fill="#fff"/><rect x="-9" y="-27" width="18" height="54" rx="6.5" fill="#1d232c"/><circle class="r" cy="-17" r="6.2" fill="#ff4033"/><circle class="y" r="6.2" fill="#ffc31f"/><circle class="g" cy="17" r="6.2" fill="#2fd16b"/></g></g>`;
  const signOf = ([names, x, y, size]) => `<g transform="translate(${x} ${y})"><ellipse cx="4" cy="2" rx="7" ry="3" fill="#1e2a3b" opacity=".2"/><path d="M0 0V${-size * 0.62}" stroke="#7a838f" stroke-width="3"/>${names.split('+').reverse().map((name, i) => `<image href="signs/${name}.svg" x="${-size / 2}" y="${-size * (1.5 + i * 0.98)}" width="${size}" height="${size}" preserveAspectRatio="xMidYMax meet"/>`).join('')}</g>`;

  // ---- One picture in the page, and the clock that they share.
  const made = new Map(); const sceneOf = (id) => { if (!made.has(id)) { const s = scenes[id](), all = [s.me, ...(s.cars ?? [])]; s.svg = s.ground();
    // Everybody drives on until the picture is empty, and then it begins again.
    s.rolls = all.map((c) => drives(c, 24)); s.walks = (s.people ?? []).map((p) => drives({ ...p, pull: 60 }, 24));
    if (s.follow === undefined) { let end = 0; all.forEach((c, n) => { for (let k = s.rolls[n].s.length - 1; k > 0; k -= 6) { const [x, y] = pose(c.on, s.rolls[n].s[k]); if (hypot(x, y) < s.span / 2 + (c.train ? 300 : c.bus || c.truck ? 40 : 18)) { end = max(end, k / 60); break; } } }); s.time = end + 0.4; }
    made.set(id, s); } return made.get(id); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const running = new Set();
  const seen = new IntersectionObserver((all) => { for (const { target, isIntersecting } of all) { const p = target.picture; if (!p) continue; if (isIntersecting && p.moves) running.add(p); else running.delete(p); } }, { rootMargin: '40px' });
  let last = performance.now();
  function tick(now) { const dt = min((now - last) / 1000, 0.05); last = now; if (!window.held) for (const p of running) p.go(dt); requestAnimationFrame(tick); }
  requestAnimationFrame(tick);

  /** Draws a place into an element: `span` is how many units its width shows. */
  window.place = (element, id, { moves = true, signs = true, span, up = 0, at } = {}) => {
    const s = sceneOf(id), { box: [x0, y0, x1, y1] } = s, wide = element.clientWidth || element.offsetWidth, high = element.clientHeight || element.offsetHeight;
    const k = wide / (span ?? s.span), [W, Hh] = [x1 - x0, y1 - y0], size = `width="${W}" height="${Hh}" viewBox="${x0} ${y0} ${W} ${Hh}"`;
    element.innerHTML = `<div class="world" style="position:absolute;left:0;top:0;width:${W}px;height:${Hh}px;transform-origin:0 0${moves ? ';will-change:transform' : ''}"><svg ${size} style="position:absolute;inset:0">${s.svg}</svg><svg ${size} style="position:absolute;inset:0"><path class="ahead" d="${s.me.on.d}" fill="none" stroke="${colour.way}" stroke-width="13" stroke-linecap="round" opacity=".34"/><path class="driven" d="${s.me.on.d}" fill="none" stroke="${colour.way}" stroke-width="13" stroke-linecap="round" opacity=".95"/>${(s.people ?? []).map((p) => `<g class="person">${person(p)}</g>`).join('')}${[...(s.cars ?? []), s.me].map(mover).join('')}${signs ? s.signs.map(signOf).join('') : ''}${s.bars ? s.bars.at.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><g class="bar"><path d="M2 5H62" stroke="#1e2a3b" stroke-opacity=".2" stroke-width="5"/><path d="M0 0H62" stroke="#fff" stroke-width="5.5"/><path d="M4 0H62" stroke="#e4352f" stroke-width="5.5" stroke-dasharray="9 9"/></g><circle r="6" fill="#59636f"/><circle r="3.4" fill="#8b95a1"/></g>`).join('') : ''}${s.light ? lightOf(s.light) : ''}</svg></div>`;
    const world = element.firstChild, q = (c) => [...world.querySelectorAll(c)], [shadows, bodies, people] = [q('.shadow'), q('.car'), q('.person')], [driven, ahead] = [q('.driven')[0], q('.ahead')[0]], bars = q('.bar'), lamps = s.light && ['r', 'y', 'g'].map((c) => world.querySelector(`.${c}`));
    const order = [...(s.cars ?? []).map((c, i) => [c, s.rolls[i + 1]]), [s.me, s.rolls[0]]], long = s.me.on.long;
    const picture = {
      moves: moves && !still, t: at ?? s.still,
      go(dt) { this.t = (this.t + dt) % s.time; this.draw(); },
      draw() {
        const { t } = this, i = t * 60, a = floor(i), f = i - a, of = (list) => list[a] + (list[min(a + 1, list.length - 1)] - list[a]) * f; let mine = 0, place = [0, 0];
        order.forEach(([car, roll], n) => {
          const far = of(roll.s), [x, y, angle] = pose(car.on, far, car.train ? 60 : car.bus || car.truck ? 20 : 9), isIn = far > -60 && far < car.on.long + 60;
          bodies[n].style.display = shadows[n].style.display = isIn ? '' : 'none'; if (!isIn) return;
          bodies[n].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`); shadows[n].setAttribute('transform', `translate(${(x + 3).toFixed(2)} ${(y + 4).toFixed(2)}) rotate(${angle.toFixed(2)})`);
          const [stops, left, right] = bodies[n].lastElementChild.previousElementSibling.previousElementSibling.classList.contains('stops') ? [bodies[n].children[bodies[n].children.length - 3], bodies[n].children[bodies[n].children.length - 2], bodies[n].lastElementChild] : [];
          stops.setAttribute('opacity', roll.slows[a] ? 1 : 0); const on1 = (t * 1.5) % 1 < 0.55, signal = (car.signals ?? []).find(([, from, to]) => far > from && far < to)?.[0];
          left.setAttribute('opacity', signal === 'left' && on1 ? 1 : 0); right.setAttribute('opacity', signal === 'right' && on1 ? 1 : 0);
          if (n === order.length - 1) { mine = far; place = [x, y]; }
        });
        (s.people ?? []).forEach((p, n) => { const far = of(s.walks[n].s), [x, y, angle] = pose(p.on, far, 2); people[n].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)})`); const feet = people[n].querySelectorAll('.foot'); feet.forEach((e, j) => e.setAttribute('cx', (sin(far * 0.62 + j * PI) * 3.4).toFixed(2))); });
        const fade = min(t / 0.4, (s.time - t) / 0.5, 1); people.forEach((e) => e.setAttribute('opacity', fade.toFixed(2))); const done = min(max(mine, 0), long); driven.setAttribute('stroke-dasharray', `${done.toFixed(1)} 9999`); driven.setAttribute('opacity', (0.95 * fade).toFixed(2)); ahead.setAttribute('opacity', (0.34 * fade).toFixed(2));
        bodies.forEach((e, n) => { const o = min(t / 0.35, 1).toFixed(2); e.setAttribute('opacity', o); shadows[n].setAttribute('opacity', o); }); if (s.follow !== undefined) world.style.opacity = max(0, min(t / 0.3, (s.time - t) / 0.3, 1)).toFixed(2);
        if (s.bars) { const u = min(max((t - s.bars.up) / 1.1, 0), 1), open = u * u * (3 - 2 * u); bars.forEach((e) => e.setAttribute('transform', `scale(${(1 - 0.84 * open).toFixed(3)} 1)`)); }
        if (lamps) { const now = s.light.phases.filter(([from]) => from <= t).at(-1)[1]; lamps.forEach((e, n) => e.setAttribute('opacity', now.includes('ryg'[n]) ? 1 : 0.16)); }
        const [cx, cy] = s.follow === undefined ? [0, 0] : [s.follow, place[1] - 26]; if (!this.set || s.follow !== undefined) { world.style.transform = `translate3d(${(wide / 2 - (cx - x0) * k).toFixed(2)}px,${(high / 2 - up - (cy - y0) * k).toFixed(2)}px,0) scale(${k})`; this.set = true; }
      },
    };
    if (element.picture) { running.delete(element.picture); seen.unobserve(element); }
    element.picture = picture; picture.draw(); seen.observe(element); return picture;
  };
  window.places = Object.keys(scenes);
  window.placeTest = { sceneOf, pose };
  window.kit = { scenes, colour, paints, line, cubic, way, on, pose, nearest, drives, through, crossing, ring, motorway, motorwayEnds, forArm, teeth, zebra, squares, dashes, whole, middle, homes, stopAt, H, L, FAR, carOf, truckOf, busOf, trainOf, person, lightOf, signOf, house, out, box };
})();
