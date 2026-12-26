// The long way of the promo film: from the crossing of the app through a town, a roundabout, the country and
// onto a motorway. It is built of the app's own ground, houses, trees and vehicles, in the page of its 3D world.
// Everything goes by one line: `s` is how far along it, and `d` how far to the left of it, in metres.
(() => {
  const S = globalThis.studio;
  const { clamp, mix, part, ease } = S;
  const J = (S.J = {});
  /** Soft steps between [x, value], which rest at each of them. */
  const glide =
    (...keys) =>
    (x) => {
      if (x <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i += 1) {
        const [b, q] = keys[i];
        if (x <= b) {
          const [a, p] = keys[i - 1];
          return p + (q - p) * ease.soft((x - a) / (b - a));
        }
      }
      return keys[keys.length - 1][1];
    };
  const soft = (a, b, x) => ease.soft(part(x, a, b));
  Object.assign(J, { glide, soft });

  // ------------------------------------------------------------------ the line
  /** The middle of the roundabout, where the ramp has come to the motorway, and how far all of it goes. */
  const [R, M, LONG] = [150, 512, 1180];
  const STEP = 0.5;
  const bendAt = glide([200, 0], [220, -1 / 150], [262, -1 / 150], [296, 1 / 140], [352, 1 / 140], [380, 0], [391, 0], [395, -1 / 220], [508, -1 / 220], [513, 0], [560, 0], [640, 1 / 900], [LONG, 1 / 900]);
  const high = glide([196, 0], [236, 1.5], [275, 1], [330, 3.6], [385, 3.2], [450, 0.6], [520, 0]);
  const count = LONG / STEP + 1;
  const line = { x: new Float64Array(count), y: new Float64Array(count), a: new Float64Array(count), m: new Float64Array(count) };
  {
    let [x, y, a] = [0, 0, Math.PI / 2];
    for (let i = 0; i < count; i += 1) {
      [line.x[i], line.y[i], line.a[i]] = [x, y, a];
      a += bendAt((i + 0.5) * STEP) * STEP;
      x += Math.cos(a) * STEP;
      y += Math.sin(a) * STEP;
    }
    // The motorway goes straight while the ramp turns, so it comes from the left.
    let [m, w] = [3.6, 0];
    for (let i = count - 1; i >= 0; i -= 1) {
      const s = i * STEP;
      if (s < M) {
        w += STEP * bendAt(s);
        m -= STEP * w;
      }
      line.m[i] = s < 197 ? 999 : m;
    }
  }
  const on = (list, s) => {
    const q = clamp(s / STEP, 0, count - 1.001);
    const i = Math.floor(q);
    return list[i] + (list[i + 1] - list[i]) * (q - i);
  };
  /** The place at `s` and `d`, and the way that the line goes there. */
  const place = (s, d = 0) => {
    if (s < 0) return [-d, s, Math.PI / 2];
    const a = on(line.a, s);
    return [on(line.x, s) - Math.sin(a) * d, on(line.y, s) + Math.cos(a) * d, a];
  };
  /** How far to the left the right lane of the motorway is. */
  const motorway = (s) => on(line.m, s);
  const leftOf = glide([64, 3.3], [68, 5.65], [98, 5.65], [103, 3.55], [196, 3.55], [204, 3.6], [376, 3.6], [398, 2.1]);
  const rightOf = glide([64, 3.3], [68, 5.65], [98, 5.65], [103, 3.55], [196, 3.55], [204, 3.6], [376, 3.6], [398, 2.3], [640, 2.3], [690, 0.7]);
  const band = (d, a, b) => Math.max(a - d, d - b);
  const inRing = (s) => Math.abs(s - R) < 45;
  /** How far from the asphalt, below zero on it. */
  const offAt = (s, d) => {
    if (inRing(s)) return J.ring.road(clamp(-d, -59, 59), s - R);
    const m = motorway(s);
    return Math.min(band(d, -rightOf(s), leftOf(s)), band(d, m - 4.3, m + 6.3), band(d, m + 9.3, m + 20));
  };

  // ------------------------------------------------------------------ the land
  const hash = (x, y) => {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const soften = (f) => f * f * (3 - 2 * f);
  const bumps = (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [soften(x - i), soften(y - j)];
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
  };
  const country = (s) => soft(197, 216, s);
  const hills = (x, y) => soft(190, 290, y) * (7.5 * bumps(x / 88 + 3.3, y / 88) + 3 * bumps(x / 31 + 9, y / 31) - 2);
  const water = 2.35;
  const lakeAt = (s, d) => 1 - soft(0.72, 1, ((s - 327) / 43) ** 2 + ((d - 32.5) / 18.5) ** 2 + 0.3 * (bumps(s / 8, d / 8) - 0.5));
  /** The field of yellow flowers to the right. */
  const fieldAt = (s, d) => Math.min(part(s, 291, 293), part(432 - s, 0, 2), part(-d, 7.1, 7.7), part(62 + d, 0, 2));
  /** Where the forest stands, from 0 to 1. */
  const woodsAt = (s, d) => {
    const m = motorway(s);
    if (s < 205) return 0;
    if (s < 293) return 1;
    if (d < 0) return s < 432 ? (d < -65 ? 1 : 0) : d < -14 - 3 * bumps(s / 14, 2) ? 1 : 0;
    if (d > m + 27 + 5 * bumps(s / 17, 5)) return 1;
    return s < 372 && d > 53 && d < m - 9 ? 1 : 0;
  };
  const landAt = (s, d) => {
    const off = offAt(s, d);
    if (s < 197) {
      const far = Math.hypot(d, s - R);
      return 0.12 + 0.75 * soft(6.6, 2.4, far);
    }
    const [x, y] = place(s, d);
    const road = high(s);
    const c = country(s);
    let z = mix(road, hills(x, y), c * soft(5, 42, off));
    z -= c * 0.5 * Math.exp(-(((off - 3) / 1.3) ** 2)) * (1 - fieldAt(s, d));
    const lake = lakeAt(s, d);
    if (s > 268 && s < 388 && d > 7 && d < 72) z = Math.max(z, water + 0.3);
    z = mix(z, water - 1.4, lake);
    return z + 0.72 * fieldAt(s, d) + 0.12 * (1 - soft(196, 202, s)) + 0.02;
  };
  Object.assign(J, { R, M, place, high, motorway, offAt, landAt, leftOf, rightOf, bumps, hills, water, inRing, lakeAt, fieldAt, woodsAt });

  // ------------------------------------------------------------------ all of it, once
  J.build = async () => {
    if (J.group) return;
    const { stage } = S;
    const from = (name) => S.found(`simulator/world/${name}.ts`);
    const THREE = (J.THREE = S.three());
    const { shared } = from('shared');
    const { patterned, pictures } = from('surfaces');
    const { Pile, casterOf, solidMesh, looks } = from('solid');
    const { groundMaterial, fieldMap, paintMap, kerbs } = from('ground');
    const { Town } = from('town');
    const { Greenery } = from('green');
    const { Vehicle } = from('vehicles');
    const { taxiSign, drawing } = from('signs');
    const { throwsShadow } = from('shared');
    const { random } = from('random');
    const { noise } = from('noise');
    const { rest } = from('rest');
    J.from = from;
    const group = (J.group = new THREE.Group());
    const { ring } = J;

    // ---------------------------------------------------------------- the ground
    let [lx, ly] = [0, 0];
    const field = await fieldMap({
      road: (x, y) => ring.road(((lx = x), x), ((ly = y), y)),
      worn: ring.worn,
      pavement: (off) => ring.pavement(off, lx, ly),
    });
    const maps = { field: { value: field }, paint: { value: await paintMap(ring) } };
    const columns = [-110, -95, -80, -68, -62.4, -61.4, -59, -50, -40, -32, -26, -21, -17.5, -15, -13, -11.5, -10, -9, -8.3, -7.7, -7.4, -7, -6.4, -5.8, -5.2, -4.6, -4, -3.4, -2.6, -1.6, -0.7, 0, 0.8, 1.6, 2.4, 3.2, 3.7, 4.3, 5, 5.7, 6.5, 7.4, 8.4, 9.6, 11, 12.6, 14.5, 16.5, 18.5, 20.5, 22.5, 24.5, 27, 30, 33, 36, 40, 44, 48, 53, 58, 64, 70, 76, 82, 90, 100, 110];
    const rows = Array.from({ length: LONG - 56 + 1 }, (_, i) => 56 + i);
    const sheet = (heightAt, wayAt) => {
      const wide = columns.length;
      const total = rows.length * wide;
      const [at, way, more] = [new Float32Array(total * 3), new Float32Array(total * 4), new Float32Array(total * 4)];
      let p = 0;
      for (const s of rows) {
        const [left, right, m] = [leftOf(s), rightOf(s), motorway(s)];
        for (const d of columns) {
          const [x, y] = place(s, d);
          at.set([x, y, heightAt(s, d)], p * 3);
          way.set([s, d, left, right], p * 4);
          more.set(wayAt(s, d, m), p * 4);
          p += 1;
        }
      }
      const index = new Uint32Array((rows.length - 1) * (wide - 1) * 6);
      let k = 0;
      for (let r = 0; r < rows.length - 1; r += 1) {
        for (let c = 0; c < wide - 1; c += 1) {
          const a = r * wide + c;
          index.set([a, a + wide, a + 1, a + 1, a + wide, a + wide + 1], k);
          k += 6;
        }
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.BufferAttribute(at, 3));
      shape.setAttribute('way', new THREE.BufferAttribute(way, 4));
      shape.setAttribute('more', new THREE.BufferAttribute(more, 4));
      shape.setIndex(new THREE.BufferAttribute(index, 1));
      shape.computeVertexNormals();
      return shape;
    };
    const maps120 = '/ 120.0 + 0.5';
    const words = `varying vec4 vWay, vMore; varying vec3 vUp;
float band(float d, float a, float b) { return max(a - d, d - b); }
float motor(float d, float m) { return min(band(d, m - 4.3, m + 6.3), band(d, m + 9.3, m + 20.0)); }
float rut(float d) { return exp(-pow((abs(d) - 0.78) / 0.3, 2.0)); }
float ringed(float s) { return step(abs(s - ${R.toFixed(1)}), 45.0); }`;
    const gmap = `vec4 gmap(vec2 p) {
  float s = vWay.x, d = vWay.y, m = vMore.x;
  vec4 r = texture2D(groundTex, vec2(-d, s - ${R.toFixed(1)}) ${maps120});
  float square = smoothstep(${(R + 12).toFixed(1)}, ${(R + 6).toFixed(1)}, s) * smoothstep(0.1, 0.4, r.r) * smoothstep(9.0, 9.5, length(vec2(d, s - ${R.toFixed(1)})));
  r.b = max(r.b, square);
  float off = min(band(d, -vWay.w, vWay.z), motor(d, m));
  float n = d > m + 7.8 ? 2.0 * (m + 7.8) - d : d;
  float lane = s < 390.0 ? rut(abs(d) - 1.7) : max(rut(d) * step(s, 640.0), max(rut(n - m), rut(n - m - 3.6)));
  float walk = clamp(min(off + 1.0, 18.0 - off) + 0.5, 0.0, 1.0) * step(s, 110.0);
  return mix(vec4(off, lane, walk, 0.0), r, ringed(s));
}`;
    const paintOf = `float dashed(float s, float every, float on, float from) { float q = mod(s - from + (every - on) * 0.5, every) - (every - on) * 0.5; return max(-q, q - on); }
float paintOf(vec2 p) {
  float s = vWay.x, d = vWay.y, m = vMore.x, pd = 1.0;
  float r = (texture2D(paintTex, vec2(-d, s - ${R.toFixed(1)}) ${maps120}).r * 255.0 - 128.0) / 127.0 * 0.25;
  if (s < 200.0) {
    pd = max(abs(d) - 0.06, dashed(s, 4.0, 1.0, s < 64.0 ? 2.4 : 3.7));
    if (s > 68.5 && s < 97.5) pd = min(pd, max(abs(abs(d) - 3.5) - 0.05, dashed(s, 2.0, 1.0, 0.0)));
    float z = band(s, 60.4, 63.4);
    if (z < 0.4) pd = max(z, 0.25 - abs(fract(d) - 0.5));
  } else {
    if (s < 380.0) {
      pd = max(abs(d) - 0.06, dashed(s, 4.0, 3.0, 0.0));
      pd = min(pd, max(abs(abs(d) - 3.3) - 0.05, dashed(s, 3.0, 1.0, 0.0)));
    } else if (s < 505.0) pd = abs(abs(d + 0.05) - 1.85) - 0.06;
    else if (s < 640.0) pd = min(abs(d + 1.9) - 0.08, max(abs(d - 1.8) - 0.12, dashed(s, 4.0, 1.0, 0.0)));
    float n = d > m + 7.8 ? 2.0 * (m + 7.8) - d : d;
    pd = min(pd, max(abs(n - m - 1.8) - 0.07, dashed(s, 12.0, 3.0, 0.0)));
    pd = min(pd, abs(n - m - 5.6) - 0.1);
    if (s < 498.0 || s > 640.0 || d > m + 7.8) pd = min(pd, abs(n - m + 1.95) - 0.12);
  }
  return mix(pd, r, ringed(s));
}`;
    const ground = (land) => {
      const material = groundMaterial(maps, land);
      const before = material.onBeforeCompile;
      material.onBeforeCompile = (shader) => {
        before(shader);
        const swap = (kind, old, next) => {
          if (!shader[kind].includes(old)) throw new Error(`Not in the ground: ${old.slice(0, 60)}`);
          shader[kind] = shader[kind].replace(old, () => next);
        };
        swap('vertexShader', 'varying vec3 vWorld;', 'varying vec3 vWorld; attribute vec4 way, more; varying vec4 vWay, vMore; varying vec3 vUp;');
        swap('vertexShader', 'vWorld = (modelMatrix * vec4(position, 1.0)).xyz;', 'vWorld = (modelMatrix * vec4(position, 1.0)).xyz; vWay = way; vMore = more; vUp = normal;');
        swap('fragmentShader', 'vec4 gmap(vec2 p) { return texture2D(groundTex, p / 120.0 + 0.5); }', `${words}\n${gmap}`);
        swap('fragmentShader', 'float paintOf(vec2 p) { return (texture2D(paintTex, p / 120.0 + 0.5).r * 255.0 - 128.0) / 127.0 * 0.25; }', paintOf);
        swap('fragmentShader', 'normalize(gNorm)', 'normalize(vec3(gNorm.xy / max(gNorm.z, 0.2) + vUp.xy / max(vUp.z, 0.2), 1.0))');
        if (land) {
          swap(
            'fragmentShader',
            'gRough = mix(gRough, 0.72, cover); diffuseColor.rgb = col;',
            `gRough = mix(gRough, 0.72, cover);
float bare = 1.0 - cover, wood = vMore.z * (0.75 + 0.5 * b.r);
col = mix(col, col * vec3(0.62, 0.60, 0.50), clamp(wood, 0.0, 1.0) * bare * (1.0 - walk));
vec3 bloom = mix(vec3(0.20, 0.27, 0.03), vec3(0.83, 0.60, 0.015), smoothstep(0.22, 0.55, e.a * 0.6 + c.a * 0.4)) * (0.85 + 0.3 * a.r);
float rowed = smoothstep(0.5, 0.0, abs(fract(vWay.y / 14.0) - 0.5) * 14.0 - 0.1);
col = mix(col, mix(bloom, vec3(0.12, 0.17, 0.03), rowed * 0.55), vMore.y * bare);
diffuseColor.rgb = col;`,
          );
        }
      };
      material.customProgramCacheKey = () => (land ? 'journey land' : 'journey road');
      return material;
    };
    const [roadStuff, landStuff] = [ground(false), ground(true)];
    const land = new THREE.Mesh(
      sheet(landAt, (s, d, m) => [m, fieldAt(s, d), woodsAt(s, d) * soft(4, 9, offAt(s, d)), 0]),
      landStuff,
    );
    const road = new THREE.Mesh(
      sheet((s, d) => (s < 197 ? 0 : high(s) - 1.6 * soft(0.8, 2.6, offAt(s, d))), (s, d, m) => [m, 0, 0, 0]),
      roadStuff,
    );
    {
      // The road is flat across. Only what is hidden under the land goes down.
      const normal = road.geometry.getAttribute('normal');
      let p = 0;
      for (const s of rows) {
        const [, , a] = place(s);
        const slope = s < 197 ? 0 : (high(s + 0.5) - high(s - 0.5)) / 1;
        for (let c = 0; c < columns.length; c += 1) {
          normal.setXYZ(p, -Math.cos(a) * slope, -Math.sin(a) * slope, 1);
          p += 1;
        }
      }
    }
    // What is farther away than the line's own land.
    const cells = { x0: -560, y0: 56, wide: 13, columns: 92, rows: 100 };
    const farShape = new THREE.BufferGeometry();
    {
      const { x0, y0, wide, columns: cols, rows: many } = cells;
      const [at, index] = [[], []];
      for (let r = 0; r <= many; r += 1) {
        for (let c = 0; c <= cols; c += 1) {
          const [x, y] = [x0 + c * wide, y0 + r * wide];
          let near = Infinity;
          for (let i = 112; i < count; i += 12) near = Math.min(near, Math.hypot(line.x[i] - x, line.y[i] - y));
          const beside = Math.abs(x) < 110 ? Math.max(56 - y, 0) : Math.abs(x) - 110;
          const inside = Math.min(near - 98, y < 196 ? beside - 2 : Infinity);
          const z = hills(x, y) + 15 * soft(170, 460, near) * bumps(x / 140, y / 140 + 4) + 0.1;
          at.push(x, y, inside < 0 ? z - 16 : z);
          if (r > 0 && c > 0) {
            const k = r * (cols + 1) + c;
            index.push(k - cols - 2, k - cols - 1, k - 1, k - 1, k - cols - 1, k);
          }
        }
      }
      farShape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      farShape.setIndex(index);
      farShape.computeVertexNormals();
      const points = at.length / 3;
      farShape.setAttribute('way', new THREE.Float32BufferAttribute(Array.from({ length: points }, () => [-999, 0, -50, -50]).flat(), 4));
      farShape.setAttribute('more', new THREE.Float32BufferAttribute(Array.from({ length: points }, () => [999, 0, 1, 0]).flat(), 4));
    }
    // A point there is no pavement, though the town's part of the line has one.
    farShape.getAttribute('way').array.forEach((v, i, all) => {
      if (i % 4 === 0) all[i] = 1500;
    });
    const farLand = new THREE.Mesh(farShape, landStuff);
    for (const mesh of [land, road, farLand]) {
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    land.renderOrder = farLand.renderOrder = 2;
    road.renderOrder = 3;

    // The kerbs of the street, and those of the roundabout.
    {
      const section = [[0, -0.02, -1, 0], [0, 0.096, -1, 0.1], [0.012, 0.113, -0.75, 0.65], [0.035, 0.124, -0.15, 1], [0.165, 0.124, 0, 1], [0.165, 0.09, 1, 0]];
      const pieces = [1, -1].map((side) => {
        const [places, ways, spots, corners] = [[], [], [], []];
        for (let s = 45.8; s <= 105.2; s += 0.6) {
          const edge = side > 0 ? leftOf(s) : rightOf(s);
          const first = places.length / 3;
          for (const [out, up, aside, above] of section) {
            const [x, y] = place(s, side * (edge + out));
            places.push(x, y, up);
            ways.push(-side * aside, 0, above);
            spots.push(s, out, 0);
          }
          if (first === 0) continue;
          for (let k = 0; k < section.length - 1; k += 1) {
            const [b, a] = [first + k, first + k - section.length];
            corners.push(...(side < 0 ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b]));
          }
        }
        return { surface: { kind: 'kerb', colour: '#c9c4b9' }, places, ways, spots, corners };
      });
      const round = kerbs(ring);
      round.position.y = R;
      group.add(throwsShadow(patterned(pieces)), throwsShadow(round));
    }

    // ---------------------------------------------------------------- the town
    const white = { colour: '#eceae4', rough: 0.62, bare: true };
    const metal = { colour: '#5c6166', rough: 0.45, metal: 0.7, bare: true };
    const rail = { colour: '#b9bec3', rough: 0.42, metal: 0.75, bare: true };
    const lampMetal = { colour: '#3d4247', rough: 0.5, metal: 0.55, bare: true };
    const lampHead = { colour: '#f3f4f2', rough: 0.4, bare: true, pattern: 'lamp' };
    const panes = { kind: 'pane', colour: '#59616a' };
    const stone = { kind: 'plaster', colour: '#8f8c85' };
    const chimney = { kind: 'bricks', colour: '#8b5a46' };
    const signsOnWalls = [];
    class City extends Town {
      base = 0;
      stand(x, y, z, turn) {
        super.stand(x, y, z + this.base, turn);
      }
      /** A house of stone in a row. Its front faces -y before it is turned. */
      block({ x, y, turn, wide, deep = 11, floors, colour, roof, shop, seed, name }) {
        const chance = random(seed * 97 + 5);
        const [w, d] = [wide / 2, deep / 2];
        const wall = { kind: 'plaster', colour };
        const cover = { kind: 'tiles', colour: roof };
        const shopWall = { kind: 'plaster', colour: shop };
        const [ground, storey] = [3.9, 3.15];
        const top = ground + storey * (floors - 1) + 0.55;
        this.stand(x, y, 0.1, turn);
        this.box(wall, [-w, -d, ground], [w, d, top], 'ud');
        this.box(shopWall, [-w, -d, 0], [w, d, ground], 'ud');
        this.box(stone, [-w - 0.03, -d - 0.06, 0], [w + 0.03, d + 0.03, 0.55], 'd');
        this.box(white, [-w, -d - 0.14, ground - 0.02], [w, -d + 0.02, ground + 0.2], 'n');
        for (const half of [0, 1]) {
          this.to(0, 0, 0, half * Math.PI);
          this.box(white, [-w - 0.05, -d - 0.2, top - 0.42], [w + 0.05, -d + 0.02, top - 0.22], 'n');
          this.box(white, [-w - 0.08, -d - 0.42, top - 0.22], [w + 0.08, -d + 0.02, top + 0.12], 'n');
          // A roof that is steep below and flat above.
          const [o, i, r] = [-d - 0.36, -d + 1.5, 0];
          const [a, b, c] = [top + 0.12, top + 3, top + 4.2];
          this.quad(cover, [-w, o, a], [w, o, a], [w, i, b], [-w, i, b], [0, 0, wide, 3.4]);
          this.quad(cover, [-w, i, b], [w, i, b], [w, r, c], [-w, r, c], [0, 3.4, wide, 7.6]);
          const count = Math.max(2, Math.round(wide / 2.75));
          const pitch = wide / count;
          for (let bay = 0; bay < count; bay += 1) {
            const at = -w + (bay + 0.5) * pitch;
            for (let floor = 1; floor < floors; floor += 1) {
              const middle = ground + storey * (floor - 1) + 1.75;
              this.window([at, -d, middle], [1.12, 1.72], chance() < 0.5 ? 0 : 1);
              if (half === 0 && floor === 1) this.box(white, [at - 0.78, -d - 0.16, middle + 1.06], [at + 0.78, -d + 0.02, middle + 1.17], 'n');
            }
            if (bay % 2 === 1 - (count % 2) || count < 4) {
              // A window in the roof.
              this.box(wall, [at - 0.72, -d + 0.05, top + 0.5], [at + 0.72, -d + 1.5, top + 2.35], 'dn');
              this.window([at, -d + 0.05, top + 1.42], [0.9, 1.25], chance() < 0.5 ? 0 : 1);
              this.box(metal, [at - 0.86, -d - 0.12, top + 2.33], [at + 0.86, -d + 1.6, top + 2.45], 'd');
            }
          }
        }
        // The shops: large windows with a door between them.
        this.to(0, 0, 0, 0);
        const door = Math.floor(chance() * 3) - 1;
        const count = Math.max(3, Math.round(wide / 3.4));
        const pitch = wide / count;
        const wood = { colour: ['#2f4a46', '#28415c', '#5a2f2a', '#3d3a35'][Math.floor(chance() * 4)], rough: 0.5, bare: true };
        for (let bay = 0; bay < count; bay += 1) {
          const at = -w + (bay + 0.5) * pitch;
          const isDoor = bay === Math.floor(count / 2) + door;
          const [half, low, up] = isDoor ? [0.55, 0.14, 2.75] : [pitch / 2 - 0.42, 0.62, 2.95];
          this.box(wood, [at - half - 0.12, -d - 0.07, low - 0.1], [at + half + 0.12, -d + 0.02, up + 0.14], 'n');
          this.quad(panes, [at - half, -d - 0.085, low], [at + half, -d - 0.085, low], [at + half, -d - 0.085, up], [at - half, -d - 0.085, up], [bay % 2 ? 0.51 : 0.01, 0.02, bay % 2 ? 0.99 : 0.49, 0.98]);
          this.box(wood, [at - 0.03, -d - 0.11, low], [at + 0.03, -d - 0.08, up], 'nud');
          this.box(wood, [at - half, -d - 0.11, up - 0.62], [at + half, -d - 0.08, up - 0.56], 'n');
          if (!isDoor && name && chance() < 0.85) {
            // An awning in two colours.
            const [z0, z1, out] = [3.32, 2.62, 1.15];
            const strips = Math.max(4, Math.round((2 * half + 0.3) / 0.34));
            const step = (2 * half + 0.3) / strips;
            for (let k = 0; k < strips; k += 1) {
              const [x0, x1] = [at - half - 0.15 + k * step, at - half - 0.15 + (k + 1) * step];
              const cloth = { colour: k % 2 ? '#f1ece0' : name[1], rough: 0.85, bare: true };
              this.quad(cloth, [x0, -d - out, z1], [x1, -d - out, z1], [x1, -d - 0.02, z0], [x0, -d - 0.02, z0]);
              this.quad(cloth, [x0, -d - 0.02, z0 - 0.02], [x1, -d - 0.02, z0 - 0.02], [x1, -d - out, z1 - 0.02], [x0, -d - out, z1 - 0.02]);
              this.quad(cloth, [x0, -d - out, z1 - 0.2], [x1, -d - out, z1 - 0.2], [x1, -d - out, z1], [x0, -d - out, z1]);
            }
          }
        }
        if (name) {
          this.box({ colour: name[1], rough: 0.5, bare: true }, [-2.6, -d - 0.12, 3.36], [2.6, -d, 3.84], 'n');
          signsOnWalls.push({ text: name[0], matrix: this.here.clone().multiply(new THREE.Matrix4().makeTranslation(0, -d - 0.13, 3.6)) });
        }
        for (const side of [-0.3, 0.28]) this.box(chimney, [w * side * 2 - 0.45, 0.4, top + 2.6], [w * side * 2 + 0.45, 1.2, top + 5.1], 'd');
        this.pipe(metal, [[w - 0.1, -d - 0.12, top - 0.3], [w - 0.1, -d - 0.12, 0.2]], 0.05);
        // The ends, where the house beside is lower.
        for (const way of [1, -1]) {
          this.to(0, 0, 0, (way * Math.PI) / 2);
          this.flat(wall, [[-d - 0.36, -w, top + 0.12], [d + 0.36, -w, top + 0.12], [d - 1.5, -w, top + 3], [0, -w, top + 4.2], [-d + 1.5, -w, top + 3]], [[0, 0], [11.7, 0], [9.8, 3], [5.8, 4.2], [1.9, 3]]);
        }
      }
    }
    const town = new City(Infinity);
    const quarter = Math.PI / 2;
    const walls = ['#d8a557', '#c9785a', '#e3d3b0', '#b9695a', '#d9c08a', '#a9b59a', '#e2b98c', '#c7a06a', '#d7cbb8'];
    const roofs = ['#8a3f2c', '#3b3735', '#7c3a2a', '#43403f'];
    const names = [['Kafé', '#b5452f'], ['Bageri', '#2f6f5e'], ['Böcker', '#2f4f7a'], null, ['Blommor', '#7a3f6a'], ['Frisör', '#3a3f47'], null, ['Glass', '#c2872c'], ['Cyklar', '#2f6f5e'], ['Optiker', '#2f4f7a']];
    let number = 0;
    const row = (at, step, wides, turn) => {
      let [x, y] = at;
      for (const wide of wides) {
        const [mx, my] = [x + (step[0] * wide) / 2, y + (step[1] * wide) / 2];
        const n = number;
        town.block({ x: mx, y: my, turn, wide, floors: [4, 5, 4, 3, 5, 4, 5, 3][n % 8], colour: walls[(n * 4) % 9], roof: roofs[(n * 3) % 4], shop: ['#b8ad9a', '#8d8478', '#cfc5b2', '#9a7f6a'][n % 4], seed: n + 1, name: names[n % 10] });
        number += 1;
        [x, y] = [x + step[0] * wide, y + step[1] * wide];
      }
    };
    const front = 10.1 + 5.5;
    row([front, 63], [0, 1], [14, 16.5, 12.5, 15], -quarter);
    row([-front, 63], [0, 1], [16, 12.5, 15.5, 14], quarter);
    // Round the square, along the roads to the east and to the west.
    row([front + 6.4, R - 17.5], [1, 0], [14, 16, 13, 15, 14], Math.PI);
    row([-front - 6.4, R - 17.5], [-1, 0], [15, 13, 16, 14, 15], Math.PI);
    row([31, R + 17.5], [1, 0], [14, 15, 13, 16], 0);
    row([-31, R + 17.5], [-1, 0], [15, 14, 16, 13], 0);
    await rest();
    const lamps = (J.lamps = []);
    for (const [x, y, turn] of [[6.4, 57, Math.PI], [-7.2, 72, 0], [7.2, 84, Math.PI], [-7.2, 96, 0], [8.4, R - 27, Math.PI], [-8.4, R + 27, 0], [27, R - 8.2, quarter], [-27, R + 8.2, -quarter], [8.2, R + 40, Math.PI]]) {
      lamps.push(town.lamp(x, y, turn));
    }
    // Tables under parasols on the square.
    for (const [x, y, colour] of [[18.6, R - 19.4, '#b5452f'], [22.4, R - 19.6, '#f1ece0'], [-19, R - 19.4, '#2f6f5e'], [-23, R - 19.8, '#f1ece0']]) {
      town.stand(x, y, 0.12, x);
      town.shape({ colour, rough: 0.85, bare: true }, new THREE.ConeGeometry(1.5, 0.55, 8).rotateX(quarter).translate(0, 0, 2.55));
      town.pipe(metal, [[0, 0, 0], [0, 0, 2.6]], 0.03);
      town.shape(white, new THREE.CylinderGeometry(0.45, 0.45, 0.04, 16).rotateX(quarter).translate(0, 0, 0.74));
      for (const k of [0, 1, 2]) town.box({ colour: '#6a4a33', rough: 0.7, bare: true }, [Math.cos(k * 2.1) * 0.85 - 0.2, Math.sin(k * 2.1) * 0.85 - 0.2, 0], [Math.cos(k * 2.1) * 0.85 + 0.2, Math.sin(k * 2.1) * 0.85 + 0.2, 0.46], 'd');
    }

    // ---------------------------------------------------------------- the country and the motorway
    const standAt = (s, d, turn = 0, lift = 0) => {
      const [x, y, a] = place(s, d);
      town.stand(x, y, landAt(s, d) + lift, a + turn);
      return [x, y, a];
    };
    const farm = (s, d, turn, look) => {
      const [x, y, a] = place(s, d);
      town.base = landAt(s, d) - 0.15;
      town.house(look, x, y, a + turn);
      town.base = 0;
    };
    farm(404, -52, quarter, { colour: '#8c2b20', roof: '#3b3735', seed: 3 });
    farm(420, -44, 0.3, { colour: '#7f281e', roof: '#7c3a2a', seed: 4, wide: 12 });
    farm(300, 40, -2, { colour: '#8c2b20', roof: '#8a3f2c', seed: 6 });
    // A jetty on the lake.
    standAt(301.5, 27, 0.35);
    town.stand(...place(306, 27).slice(0, 2), water, place(306, 27)[2] + 0.2);
    town.box({ colour: '#7b6a55', rough: 0.9, bare: true }, [-5, -0.7, 0.22], [6, 0.7, 0.3]);
    for (const k of [-4, -1, 2, 5]) for (const side of [-0.7, 0.7]) town.box({ colour: '#5f5143', rough: 0.9, bare: true }, [k, side - 0.06, -1.5], [k + 0.14, side + 0.06, 0.5]);
    // Posts along the road, with reflectors.
    for (let s = 206; s < 392; s += 24) {
      for (const side of [1, -1]) {
        standAt(s, side * 4.5, 0);
        town.box({ colour: '#f2f2ee', rough: 0.6, bare: true }, [-0.03, -0.06, -0.3], [0.03, 0.06, 0.95]);
        town.box({ colour: '#17181a', rough: 0.6, bare: true }, [-0.034, -0.064, 0.68], [0.034, 0.064, 0.86]);
        town.box({ colour: side > 0 ? '#f0f0f0' : '#ffb45a', rough: 0.3, bare: true, glow: 0.5 }, [-0.038, -0.03, 0.72], [0.038, 0.03, 0.82]);
      }
    }
    // The rails between the ways of the motorway and to its right, and its lamps.
    const rails = (from_, to, aside) => {
      for (let s = from_; s < to; s += 4) {
        const [d0, d1] = [aside(s), aside(s + 4)];
        const [[x0, y0], [x1, y1]] = [place(s, d0), place(s + 4, d1)];
        const long = Math.hypot(x1 - x0, y1 - y0);
        town.stand(x0, y0, high(s), Math.atan2(y1 - y0, x1 - x0));
        town.box(rail, [0, -0.05, 0.46], [long, 0.02, 0.56], '');
        town.box(rail, [0, -0.02, 0.56], [long, 0.02, 0.66], '');
        town.box(rail, [0, -0.05, 0.66], [long, 0.02, 0.76], '');
        town.box(metal, [0, 0.02, -0.2], [0.1, 0.1, 0.74], '');
      }
    };
    rails(384, 1130, (s) => motorway(s) + 7.3);
    rails(384, 1130, (s) => motorway(s) + 8.3);
    rails(560, 1130, (s) => -rightOf(s) - 0.75);
    J.motorLamps = [];
    for (let s = 396; s < 1130; s += 38) {
      const d = motorway(s) + 7.8;
      const [x, y, a] = place(s, d);
      const z = high(s);
      town.stand(x, y, z, a);
      town.pipe(lampMetal, [[0, 0, 0], [0, 0, 4], [0, 0, 9.4]], 0.075, 10);
      for (const side of [1, -1]) {
        town.pipe(lampMetal, [[0, 0, 9.1], [0, side * 0.7, 9.55], [0, side * 2, 9.7]], 0.045, 8);
        town.box(lampMetal, [-0.17, side * 2 - 0.35, 9.66], [0.17, side * 2 + 0.5, 9.78]);
        town.box(lampHead, [-0.13, side * 2 - 0.3, 9.62], [0.13, side * 2 + 0.45, 9.665]);
        const [lx1, ly1] = place(s, d + side * 2.1);
        J.motorLamps.push({ s, spot: [lx1, ly1, z + 7.2], head: [lx1, ly1, z + 9.6] });
      }
    }
    // The gate over the motorway that says where the road goes.
    const gate = 700;
    {
      const m = motorway(gate);
      const [d0, d1] = [-2.4, m + 7.8];
      for (const d of [d0, d1]) {
        standAt(gate, d);
        town.box(rail, [-0.16, -0.16, -0.3], [0.16, 0.16, 8], '');
      }
      standAt(gate, d0);
      const wide = d1 - d0;
      for (const z of [6.1, 7.4]) town.box(rail, [-0.12, 0, z - 0.07], [0.12, wide, z + 0.07], '');
      for (let k = 0; k <= 8; k += 1) town.box(rail, [-0.05, (k * wide) / 8 - 0.05, 6.1], [0.05, (k * wide) / 8 + 0.05, 7.4], 'ud');
      const [context, texture] = drawing(2048, 640);
      context.fillStyle = '#f4f7f4';
      context.beginPath();
      context.roundRect(0, 0, 2048, 640, 70);
      context.fill();
      context.fillStyle = '#0b7a43';
      context.beginPath();
      context.roundRect(16, 16, 2016, 608, 58);
      context.fill();
      context.fillStyle = context.strokeStyle = '#f7faf7';
      context.lineWidth = 12;
      context.beginPath();
      context.roundRect(96, 96, 300, 190, 28);
      context.stroke();
      context.textBaseline = 'middle';
      context.font = "700 150px 'Readex Pro', Arial";
      context.textAlign = 'center';
      context.fillText('E4', 246, 198);
      context.textAlign = 'left';
      context.font = "700 232px 'Readex Pro', Arial";
      context.fillText('Körkort', 480, 196);
      context.font = "700 128px 'Readex Pro', Arial";
      context.fillText('Kunskapsprovet', 480, 454);
      const arrow = (x, y, k) => {
        context.save();
        context.translate(x, y);
        context.scale(k, k);
        context.beginPath();
        for (const [px, py] of [[0, -100], [70, -20], [24, -28], [24, 100], [-24, 100], [-24, -28], [-70, -20]]) context.lineTo(px, py);
        context.fill();
        context.restore();
      };
      arrow(246, 452, 1.15);
      arrow(1800, 320, 2.1);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.69), new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: '#ffffff', emissiveIntensity: 0, transparent: true, roughness: 0.5 }));
      const [x, y, a] = place(gate, m + 1.75);
      board.rotation.set(quarter, 0, 0);
      const turned = new THREE.Group();
      turned.position.set(x - Math.cos(a) * 0.3, y - Math.sin(a) * 0.3, high(gate) + 6.85);
      turned.rotation.z = a - quarter;
      turned.add(board);
      J.board = board;
      group.add(turned);
    }
    group.add(town.object());
    await rest();

    // The names over the shops.
    {
      const [context, texture] = drawing(1024, 1024);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = '#fbf6ea';
      context.font = "700 84px 'Readex Pro', Arial";
      const all = [...new Set(signsOnWalls.map(({ text }) => text))];
      all.forEach((text, i) => context.fillText(text, 512, 64 + i * 128));
      const shapes = signsOnWalls.map(({ text, matrix }) => {
        const shape = new THREE.PlaneGeometry(4, 0.5).rotateX(quarter);
        const i = all.indexOf(text);
        const uv = shape.getAttribute('uv');
        for (let k = 0; k < 4; k += 1) uv.setXY(k, 0.5 + (uv.getX(k) - 0.5), 1 - (i + 1 - uv.getY(k)) / 8);
        return shape.applyMatrix4(matrix);
      });
      const stuff = new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6, depthWrite: false });
      for (const shape of shapes) group.add(new THREE.Mesh(shape, stuff));
    }

    // ---------------------------------------------------------------- the signs
    {
      const speed = (n) =>
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" fill="#c4161c"/><circle cx="100" cy="100" r="74" fill="#ffd200"/><text x="100" y="${n > 99 ? 127 : 133}" font-family="Arial" font-weight="700" font-size="${n > 99 ? 74 : 92}" text-anchor="middle" fill="#111" ${n > 99 ? 'textLength="112" lengthAdjust="spacingAndGlyphs"' : ''}>${n}</text></svg>`;
      const pictures_ = { ...J.signPictures, 80: speed(80), 110: speed(110), 50: speed(50) };
      const codes = Object.keys(pictures_);
      const cell = 384;
      const [context, texture] = drawing(cell * codes.length, cell * 2);
      const shapes = {};
      for (const [i, code] of codes.entries()) {
        const text = pictures_[code];
        const [, w, h] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(text).map(Number);
        const scale = (cell - 16) / Math.max(w, h);
        const image = new Image(Math.round(w * scale), Math.round(h * scale));
        image.src = `data:image/svg+xml,${encodeURIComponent(text.replace('<svg ', `<svg width="${image.width}" height="${image.height}" `))}`;
        await image.decode();
        const left = i * cell + 8;
        context.drawImage(image, left, 8, image.width, image.height);
        context.drawImage(image, left, cell + 8, image.width, image.height);
        shapes[code] = { ratio: h / w, uv: [left, 8, image.width, image.height] };
      }
      context.globalCompositeOperation = 'source-in';
      const grey = document.createElement('canvas');
      Object.assign(grey, { width: context.canvas.width, height: cell });
      const pen = grey.getContext('2d');
      pen.drawImage(context.canvas, 0, cell, grey.width, cell, 0, 0, grey.width, cell);
      pen.globalCompositeOperation = 'source-in';
      pen.fillStyle = '#8b9095';
      pen.fillRect(0, 0, grey.width, cell);
      context.globalCompositeOperation = 'source-over';
      context.clearRect(0, cell, grey.width, cell);
      context.drawImage(grey, 0, cell);
      const poles = new Pile();
      const [at, uv, ways, index] = [[], [], [], []];
      const pole = { colour: '#8d9398', metal: 0.65, rough: 0.42, bare: true };
      const put = (x, y, z, angle, low, plates) => {
        let from_ = low;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        for (const { code, wide } of [...plates].reverse()) {
          const { ratio, uv: [px, py, pw, ph] } = shapes[code];
          const tall = wide * ratio;
          for (const back of [0, 1]) {
            const first = at.length / 3;
            const off = back ? -0.038 : -0.05;
            for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
              const side = (i * wide) / 2;
              at.push(x + cos * off + sin * side, y + sin * off - cos * side, z + from_ + j * tall);
              ways.push(back ? cos : -cos, back ? sin : -sin, 0.0001);
              uv.push((px + ((i + 1) / 2) * pw) / (cell * codes.length), 1 - (py + (1 - j) * ph + back * cell) / (cell * 2));
            }
            index.push(...(back ? [first, first + 2, first + 1, first, first + 3, first + 2] : [first, first + 1, first + 2, first, first + 2, first + 3]));
          }
          from_ += tall + 0.06;
        }
        poles.add(new THREE.CylinderGeometry(0.03, 0.03, from_ + 0.3, 10).rotateX(quarter).translate(x, y, z + from_ / 2 - 0.15), pole);
      };
      for (const { signs: plates, low, at: [x, y], angle } of ring.posts) put(x, y + R, 0.1, angle, low, plates);
      const beside = (s, code, wide) => {
        const [x, y, a] = place(s, -rightOf(s) - 1.7);
        put(x, y, landAt(s, -rightOf(s) - 1.7), a, 1.9, [{ code, wide }]);
      };
      beside(207, '80', 0.75);
      beside(234, 'A19', 0.9);
      beside(396, 'E1', 1);
      beside(533, '110', 0.9);
      const posts = poles.mesh();
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      shape.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3));
      shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      shape.setIndex(index);
      const faces = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.4, emissiveMap: texture, emissive: '#ffffff', emissiveIntensity: 0.06 }));
      J.faces = faces;
      group.add(posts, casterOf([posts.geometry, shape], Infinity, true), faces);
    }

    // ---------------------------------------------------------------- the trees
    const probe = new Greenery(0);
    probe.tree({ kind: 'broad', seed: 1, x: 0, y: 0, size: 1 });
    const Cards = probe.area('x').constructor;
    const Wood = [...probe.grown.values()][0].wood.constructor;
    if (!J.lifted) {
      J.lifted = true;
      const [plantCards, plantWood] = [Cards.prototype.plant, Wood.prototype.plant];
      Cards.prototype.plant = function (tree, at) {
        const first = this.count;
        plantCards.call(this, tree, at);
        if (at.z) for (let p = first * 4; p < this.count * 4; p += 1) this.places[p * 3 + 2] += at.z;
      };
      Wood.prototype.plant = function (at) {
        const pieces = plantWood.call(this, at);
        if (at.z) for (const { places } of pieces) for (let i = 2; i < places.length; i += 3) places[i] += at.z;
        return pieces;
      };
    }
    const grown = new Map();
    class Grove extends Greenery {
      constructor() {
        super(Infinity);
        this.grown = grown;
      }
      area(name) {
        return super.area(name.endsWith('shades') ? 'near shades' : 'far');
      }
    }
    const groves = new Map();
    const grove = (key) => {
      if (!groves.has(key)) groves.set(key, new Grove());
      return groves.get(key);
    };
    const vector = (x, y, z) => new THREE.Vector3(x, y, z);
    const chance = random(77);
    const treeAt = (s, d, kind, seed, size, far, sink = 0.15) => {
      const [x, y] = place(s, d);
      grove(`${Math.floor(s / 55)} ${d < 0 ? 'r' : 'l'}`).tree({ kind, seed, x, y, z: landAt(s, d) - 0.1 - sink, size, turn: chance() * 6.28 }, far);
    };
    // In the town and on the square.
    for (const [s, d, kind, seed, size] of [[69, 7.5, 'broad', 1, 0.62], [81.5, 7.5, 'broad', 2, 0.66], [92, 7.5, 'broad', 3, 0.6], [70, -7.5, 'broad', 2, 0.62], [83, -7.5, 'broad', 3, 0.64], [95, -7.5, 'broad', 1, 0.58], [R - 23, 13.5, 'broad', 2, 0.72], [R - 25, -14, 'broad', 3, 0.7], [R - 22, 21.5, 'broad', 1, 0.66], [R + 21, 14, 'birch', 1, 0.9], [R + 24, -14, 'birch', 2, 0.95], [R + 32, 11, 'broad', 2, 0.85], [R + 35, -11.5, 'broad', 1, 0.9], [R + 41, 13, 'birch', 3, 1], [R + 43, -14, 'spruce', 2, 0.9]]) treeAt(s, d, kind, seed, size, false);
    for (const [x, y, kind, seed, size] of [[-1.6, 1.4, 'birch', 1, 0.82], [2, 0.6, 'birch', 2, 0.74], [-0.2, -2.2, 'birch', 3, 0.66]]) treeAt(R + y, x, kind, seed, size, false);
    for (let k = 0; k < 13; k += 1) treeAt(R + Math.sin(k * 0.483) * 4.7, Math.cos(k * 0.483) * 4.7, 'bush', 1 + (k % 3), 0.5 + 0.12 * (k % 3), false, 0);
    // The gardens where the town ends.
    for (let k = 0; k < 90; k += 1) {
      const [s, d] = [R + 26 + chance() * 32, (chance() < 0.5 ? 1 : -1) * (15 + chance() * 90)];
      if (Math.abs(d) > 28 && s < R + 27) continue;
      treeAt(s, d, ['birch', 'broad', 'spruce', 'broad'][k % 4], 1 + (k % 3), 0.8 + chance() * 0.4, Math.abs(d) > 24);
    }
    await rest();
    // The forest.
    const moose = (J.mooseAt = [281, -5.6]);
    for (let s = 206; s < 1150; s += 4.9) {
      for (let d = -106; d < 107; d += 4.9) {
        const [a, b] = [s + (chance() - 0.5) * 3.6, d + (chance() - 0.5) * 3.6];
        const off = offAt(a, b);
        const wood = woodsAt(a, b);
        const [pick, seed, size] = [chance(), 1 + Math.floor(chance() * 3), 0.78 + chance() * 0.5];
        if (off < 6.2 + 1.6 * chance() || lakeAt(a, b) > 0.02 || fieldAt(a, b) > 0) continue;
        if (Math.hypot(a - moose[0], b - moose[1]) < 9 && b > -13) continue;
        if (wood < 0.5) {
          // Single trees on the shore, and between the ways.
          const shore = a > 285 && a < 372 && b > 8 && b < 52;
          if (!shore || chance() > 0.13 || (a > 306 && a < 352 && b < 15)) continue;
          treeAt(a, b, chance() < 0.75 ? 'birch' : 'broad', seed, size * 0.9, false);
          continue;
        }
        if (a > 520 && Math.abs(b - 10) > 62 && chance() < 0.5) continue;
        const kind = a < 293 ? (pick < 0.66 ? 'spruce' : pick < 0.9 ? 'birch' : 'broad') : pick < 0.55 ? 'spruce' : pick < 0.8 ? 'birch' : 'broad';
        treeAt(a, b, kind, seed, size, off > 17);
      }
      if (Math.round(s) % 40 === 0) await rest();
    }
    // The forest farther away.
    for (let k = 0; k < 2600; k += 1) {
      const [s, side, far] = [70 + chance() * 1060, chance() < 0.5 ? 1 : -1, 113 + chance() * 150];
      const [x, y] = place(s, side * far);
      if (y < 60 || (y < 190 && Math.abs(y - R) < 12)) continue;
      let near = Infinity;
      for (let i = 112; i < count; i += 16) near = Math.min(near, Math.hypot(line.x[i] - x, line.y[i] - y));
      if (near < 108) continue;
      const pick = chance();
      const z = hills(x, y) + 15 * soft(170, 460, near) * bumps(x / 140, y / 140 + 4);
      grove(`far ${Math.floor(s / 110)} ${side}`).tree({ kind: pick < 0.6 ? 'spruce' : pick < 0.8 ? 'birch' : 'broad', seed: 1 + Math.floor(chance() * 3), x, y, z: z - 0.4, size: 0.9 + chance() * 0.5, turn: chance() * 6 }, true);
    }
    // Grass beside the road, high and wild.
    const tuft = (s, d, wide, tall, tint, z = landAt(s, d)) => {
      const [x, y] = place(s, d);
      const cards = grove(`${Math.floor(s / 55)} ${d < 0 ? 'r' : 'l'}`).area('grass');
      const turn = chance() * 3.14;
      for (const angle of [turn, turn + 1.57]) {
        cards.add({ middle: vector(x, y, z + tall * 0.86), across: vector(Math.cos(angle) * wide, Math.sin(angle) * wide, 0), along: vector((chance() - 0.5) * 0.12, (chance() - 0.5) * 0.12, tall), facing: vector(0, 0, 1), open: 0.86, tint, tile: 'grass', sway: 0.9 });
      }
    };
    for (let k = 0; k < 30000; k += 1) {
      const s = 199 + chance() * (k % 5 ? 235 : 420);
      const side = chance() < 0.5 ? 1 : -1;
      const edge = side > 0 ? leftOf(s) : rightOf(s);
      const d = side * (edge + 0.35 + chance() ** 1.7 * 8.5);
      if (offAt(s, d) < 0.3 || lakeAt(s, d) > 0.3 || fieldAt(s, d) > 0) continue;
      const bright = 0.7 + chance() * 0.55;
      const tall = 0.1 + chance() * 0.2 + 0.12 * soft(0.8, 3, Math.abs(d) - edge);
      tuft(s, d, 0.16 + chance() * 0.16, tall, [bright, bright, 0.75 * bright]);
    }
    for (let k = 0; k < 900; k += 1) {
      const [a, r] = [chance() * 6.28, Math.sqrt(chance()) * 6.2];
      const bright = 0.8 + chance() * 0.4;
      tuft(R + Math.sin(a) * r, Math.cos(a) * r, 0.12, 0.09, [bright, bright, 0.8 * bright]);
    }
    for (const each of groves.values()) {
      group.add(await each.object());
      await rest();
    }

    // ---------------------------------------------------------------- the yellow flowers, and others on the island
    {
      const [context, texture] = drawing(256, 512);
      const dice = random(4);
      context.lineCap = 'round';
      for (let k = 0; k < 9; k += 1) {
        const x = 128 + (dice() - 0.5) * 150;
        context.strokeStyle = `hsl(${86 + dice() * 14}, 42%, ${24 + dice() * 12}%)`;
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(128 + (x - 128) * 0.35, 512);
        context.quadraticCurveTo(x, 330, x, 90 + dice() * 90);
        context.stroke();
      }
      for (let k = 0; k < 46; k += 1) {
        context.fillStyle = `hsl(${84 + dice() * 18}, 40%, ${20 + dice() * 16}%)`;
        context.beginPath();
        context.ellipse(128 + (dice() - 0.5) * 190, 300 + dice() * 200, 8 + dice() * 9, 26 + dice() * 20, dice() * 3, 0, 7);
        context.fill();
      }
      for (let k = 0; k < 330; k += 1) {
        const [x, y] = [128 + (dice() - 0.5) * 215, 20 + dice() ** 1.25 * 205];
        context.fillStyle = `hsl(${49 + dice() * 7}, 100%, ${46 + dice() * 15}%)`;
        context.beginPath();
        context.arc(x, y, 5 + dice() * 6, 0, 7);
        context.fill();
      }
      const quad = new THREE.PlaneGeometry(0.62, 1.12).rotateX(quarter).translate(0, 0, 0.5);
      const other = quad.clone().rotateZ(quarter);
      const cross = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['uv', 2]]) cross.setAttribute(name, new THREE.Float32BufferAttribute([...quad.getAttribute(name).array, ...other.getAttribute(name).array], size));
      cross.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 0, 1]).flat(), 3));
      cross.setIndex([...quad.getIndex().array, ...Array.from(other.getIndex().array, (i) => i + 4)]);
      const stuff = new THREE.MeshStandardMaterial({ roughness: 1, map: texture, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide });
      stuff.onBeforeCompile = (shader) => {
        shader.uniforms.clock = shared.clock;
        shader.uniforms.sunColour = shared.sunColour;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float clock;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 seat = vec2(instanceMatrix[3]); transformed.xy += position.z * position.z * 0.07 * vec2(sin(clock * 1.6 + seat.x * 0.4 + seat.y * 0.2), cos(clock * 1.3 + seat.y * 0.5));');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec3 sunColour;')
          .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * sunColour * 0.16 * smoothstep(0.35, 0.8, vMapUv.y);\n#include <opaque_fragment>');
      };
      const spots = [];
      for (let k = 0; k < 46000; k += 1) {
        const s = 292.5 + chance() * 138;
        const d = -7.6 - chance() ** 1.8 * 17;
        spots.push([s, d]);
      }
      const flowers = (J.flowers = new THREE.InstancedMesh(cross, stuff, spots.length));
      const [matrix, size] = [new THREE.Matrix4(), new THREE.Matrix4()];
      spots.forEach(([s, d], i) => {
        const [x, y] = place(s, d);
        const k = 0.8 + chance() * 0.45;
        matrix.makeRotationZ(chance() * 6.28).setPosition(x, y, landAt(s, d) - 0.62);
        flowers.setMatrixAt(i, matrix.multiply(size.makeScale(k, k, k)));
        flowers.setColorAt(i, new THREE.Color().setHSL(0.13, 0.2, 0.86 + chance() * 0.14));
      });
      flowers.receiveShadow = true;
      flowers.frustumCulled = false;
      group.add(flowers);
    }

    // ---------------------------------------------------------------- the lake
    {
      const stuff = new THREE.MeshStandardMaterial({ color: '#1d3038', roughness: 0.05, metalness: 0.02, envMapIntensity: 1.1 });
      stuff.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { noiseTex: noise, clock: shared.clock, snow: shared.snow });
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D noiseTex; uniform float clock, snow; varying vec3 vAt;')
          .replace(
            '#include <normal_fragment_maps>',
            `vec2 r = texture2D(noiseTex, vAt.xy * 0.11 + clock * vec2(0.012, 0.007)).gb + texture2D(noiseTex, vAt.yx * 0.047 - clock * vec2(0.006, 0.009)).gb - 1.0;
normal = normalize((viewMatrix * vec4(r * 0.075, 1.0, 0.0)).xyz);`,
          );
      };
      const [x, y, a] = place(327, 32);
      const lake = new THREE.Mesh(new THREE.PlaneGeometry(108, 58), stuff);
      lake.position.set(x, y, water);
      lake.rotation.z = a;
      lake.renderOrder = 3;
      group.add(lake);
    }

    // ---------------------------------------------------------------- the moose
    {
      const bytes = Uint8Array.from(atob(J.mooseFile), (c) => c.charCodeAt(0)).buffer;
      const long = new DataView(bytes).getUint32(0, true);
      const head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, long)));
      const own = { fur: { colour: '#4a382b', rough: 0.95 }, leg: { colour: '#9a8f80', rough: 0.9 }, horn: { colour: '#b79f7d', rough: 0.7 }, eye: { colour: '#120d0a', rough: 0.2 } };
      const pile = new Pile();
      for (const { n, i, p, na, ix, wide, material } of head.parts) {
        const geometry = new THREE.BufferGeometry();
        const lit = new THREE.InterleavedBuffer(new Int8Array(bytes, 4 + long + na, n * 4), 4);
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes, 4 + long + p, n * 3), 3));
        geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(lit, 3, 0, true));
        geometry.setAttribute('open', new THREE.InterleavedBufferAttribute(lit, 1, 3, true));
        geometry.setIndex(new THREE.BufferAttribute(wide ? new Uint32Array(bytes, 4 + long + ix, i) : new Uint16Array(bytes, 4 + long + ix, i), 1));
        pile.add(geometry, own[material]);
      }
      const beast = (J.moose = throwsShadow(pile.mesh()));
      const [s, d] = moose;
      const [x, y, a] = place(s, d);
      beast.position.set(x, y, landAt(s, d) + 0.05);
      beast.rotation.z = a + 2.2;
      beast.scale.setScalar(1.12);
      group.add(beast);
    }

    // ---------------------------------------------------------------- everyone else
    const { models } = stage.actors;
    const seats = { car: [-0.13, 0.36, 0.43], taxi: [-0.13, 0.36, 0.43], bus: [4.62, 0.6, 1.02], truck: [2.98, 0.62, 1.42] };
    J.vehicle = (kind, colour) => {
      const shape = kind === 'bus' || kind === 'truck' ? kind : 'car';
      const vehicle = new Vehicle({
        near: models[shape],
        far: models[`${shape}Far`],
        driver: { near: models.driver, far: models.driverFar },
        seat: seats[kind],
        colour,
        ...(kind === 'bus' && { second: '#2f7f79' }),
        ...(kind === 'taxi' && { roof: taxiSign() }),
      });
      group.add(vehicle.object);
      return vehicle;
    };
    const people = J.people({ THREE, throwsShadow, drawing, Pile, looks, solidMesh });
    J.walker = (jacket, trousers, hat) => {
      const body = people({ jacket, vest: jacket, trousers, helmet: hat })(models.rider);
      group.add(body.object);
      const { thigh, shin } = models.rider.meta;
      const v = () => new THREE.Vector3();
      const posture = { hips: v(), lean: 0.06, feet: [v(), v()], pitch: [0, 0], hands: [v(), v()] };
      body.walk = (metres) => {
        const p = metres / 1.42;
        [0, 1].forEach((i) => {
          const phase = (((p + i * 0.5) % 1) + 1) % 1;
          const side = i ? -1 : 1;
          const q = part(phase, 0.58, 1);
          const x = phase < 0.58 ? mix(0.36, -0.36, phase / 0.58) : mix(-0.36, 0.36, ease.soft(q));
          posture.feet[i].set(x, side * 0.09, 0.08 + 0.1 * Math.sin(Math.PI * q));
          posture.pitch[i] = phase < 0.58 ? 0 : 0.5 * Math.sin(Math.PI * q) * (q < 0.5 ? 1 : -0.4);
          posture.hands[i].set(0.05 - 0.75 * x * 0.6, side * 0.27, 0.9 + 0.05 * Math.abs(x));
        });
        posture.hips.set(0, 0, thigh + shin + 0.03 + 0.018 * Math.cos(4 * Math.PI * p));
        body.pose(posture);
      };
      return body;
    };
    S.stage.scene.add(group);
    J.own();
  };

  /** What the crossing of the app has to the north makes room for all of this, and comes back. */
  J.own = () => {
    const { stage } = S;
    const { place: here } = stage;
    const { THREE } = J;
    here.surround();
    const [road, , , forest] = here.object.children;
    const { Greenery } = J.from('green');
    const { random } = J.from('random');
    const at = road.geometry.getAttribute('position');
    const [before, cut] = [at.array.slice(), at.array.slice()];
    for (let i = 1; i < cut.length; i += 3) cut[i] = Math.min(cut[i], 56);
    // The same trees as in the app, but for those that would stand in the town.
    const green = new Greenery(0);
    const chance = random(21);
    const { crossing } = stage.task;
    for (let index = 0; index < 130; index += 1) {
      const angle = chance() * 6.283;
      const far = 60 + chance() * 80;
      const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
      if (crossing.road(clamp(x, -59, 59), clamp(y, -59, 59)) < 7) continue;
      const kind = chance();
      const tree = { kind: kind < 0.5 ? 'spruce' : kind < 0.78 ? 'birch' : 'broad', seed: 1 + (index % 2), x, y, size: 0.85 + chance() * 0.5, turn: chance() * 6 };
      if (y > 52 && Math.abs(x) < 24) continue;
      if (Math.abs(y - 150) < 32) continue;
      green.tree(tree, true);
    }
    const ready = green.object().then((object) => {
      J.woods = object;
      stage.scene.add(object);
      J.enter();
    });
    J.enter = () => {
      at.array.set(cut);
      at.needsUpdate = true;
      forest.visible = false;
      here.edge.visible = false;
      J.woods.visible = J.group.visible = true;
    };
    J.leave = () => {
      at.array.set(before);
      at.needsUpdate = true;
      forest.visible = true;
      here.edge.visible = true;
      J.woods.visible = J.group.visible = false;
    };
    J.ready = ready;
  };
})();
