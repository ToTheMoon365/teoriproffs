// The film studio. It runs in the page of the app's own 3D world, holds its clock, moves its cameras and
// everyone in it, and writes over the picture. Nothing in the app is changed.
(() => {
  const real = window.requestAnimationFrame.bind(window);
  const clock = performance.now.bind(performance);
  const studio = (window.studio = {
    on: false,
    now: 0,
    /** The time in the film, and in the world, which may stand still or go backwards. */
    t: 0,
    w: 0,
    held: [],
    stage: null,
    shot: null,
    moves: null,
    signals: {},
    shift: [0, 0],
    disc: [0, 0],
    melt: null,
  });
  // The picture has no holes: the edges of the leaves let the page shine through a canvas with an alpha.
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function (kind, more) {
    return getContext.call(this, kind, kind === 'webgl2' ? { ...more, alpha: false } : more);
  };
  performance.now = () => (studio.on ? studio.now : clock());
  window.requestAnimationFrame = (draw) =>
    studio.on
      ? studio.held.push(draw)
      : real((now) => (studio.on ? studio.held.push(draw) : draw(now)));

  // ------------------------------------------------------------------ sums
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) =>
    Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t;
  const part = (t, from, to) => clamp((t - from) / (to - from));
  const ease = {
    in: (x) => x ** 3,
    out: (x) => 1 - (1 - x) ** 3,
    soft: (x) => x * x * (3 - 2 * x),
    both: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2),
    strong: (x) => 1 - (1 - x) ** 5,
    back: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
  };
  /** A smooth way through [time, value] or [time, [values]], which rests at both ends when `rests`. */
  const path = (keys, rests = false) => {
    const at = (i) => keys[clamp(i, 0, keys.length - 1)];
    const slope = (i, k) => {
      if (rests && (i === 0 || i === keys.length - 1)) return 0;
      const [t0, a] = at(i - 1);
      const [t1, b] = at(i + 1);
      return t1 === t0 ? 0 : ((Array.isArray(b) ? b[k] : b) - (Array.isArray(a) ? a[k] : a)) / (t1 - t0);
    };
    return (t) => {
      let i = 0;
      while (i < keys.length - 2 && t > keys[i + 1][0]) i += 1;
      const [t0, a] = keys[i];
      const [t1, b] = keys[i + 1] ?? keys[i];
      const long = t1 - t0 || 1;
      const s = clamp((t - t0) / long);
      const one = (p, q, k) => {
        const [m0, m1] = [slope(i, k) * long, slope(i + 1, k) * long];
        return (
          (2 * s ** 3 - 3 * s * s + 1) * p +
          (s ** 3 - 2 * s * s + s) * m0 +
          (3 * s * s - 2 * s ** 3) * q +
          (s ** 3 - s * s) * m1
        );
      };
      return Array.isArray(a) ? a.map((v, k) => one(v, b[k], k)) : one(a, b, 0);
    };
  };
  /** A hand that holds a camera: small, slow and never the same. */
  const hand = (t, seed = 0) =>
    0.5 * Math.sin(1.7 * t + seed) +
    0.3 * Math.sin(2.9 * t + 2.1 * seed) +
    0.2 * Math.sin(5.3 * t + 3.7 * seed);
  /** Where one is that starts at a place with a speed, and from some times on pulls or brakes. */
  const run =
    (at, speed, ...turns) =>
    (w) => {
      if (w <= 0) return at + speed * w;
      let [x, v, t, a] = [at, speed, 0, 0];
      for (const [when, pull] of [...turns, [Infinity, 0]]) {
        const during = Math.min(w, when) - t;
        const goes = a < 0 ? Math.min(during, v / -a) : during;
        x += v * goes + 0.5 * a * goes * goes;
        v = Math.max(0, v + a * goes);
        if (w <= when) break;
        [t, a] = [when, pull];
      }
      return x;
    };
  const halton = (i, base) => {
    let [f, r] = [1, 0];
    for (let n = i; n > 0; n = Math.floor(n / base)) {
      f /= base;
      r += f * (n % base);
    }
    return r;
  };
  Object.assign(studio, { clamp, mix, part, ease, path, hand, run });

  // ------------------------------------------------------------------ the world
  const found = (name) => {
    for (const module of globalThis.__r.getModules().values()) {
      if (module.verboseName?.replaceAll('\\', '/').endsWith(name)) return module.publicModule.exports;
    }
    throw new Error(`No module ${name}`);
  };
  studio.found = found;
  studio.three = () => {
    for (const module of globalThis.__r.getModules().values()) {
      if (module.isInitialized && module.verboseName?.includes('three') && module.publicModule.exports?.WebGLRenderer) return module.publicModule.exports;
    }
    throw new Error('No three');
  };
  /** Puts the lens where a shot has it, with the point of the picture and of the lens that this sample looks through. */
  studio.frame = (lens, { from, at, field, roll = 0, near = 0.12, open = 0, lift = 0 }, [wide, high]) => {
    const ahead = [0, 1, 2].map((i) => at[i] - from[i]);
    const far = Math.hypot(...ahead);
    const right = [ahead[1], -ahead[0], 0].map((v) => v / Math.hypot(ahead[0], ahead[1]));
    const up = [
      (right[1] * ahead[2]) / far,
      (-right[0] * ahead[2]) / far,
      (right[0] * ahead[1] - right[1] * ahead[0]) / far,
    ];
    const [dx, dy] = studio.disc.map((v) => v * open);
    lens.position.set(...from.map((v, i) => v + right[i] * dx + up[i] * dy));
    lens.up.set(...up.map((v, i) => v * Math.cos(roll) + right[i] * Math.sin(roll)));
    lens.near = near;
    lens.far = 2400;
    lens.fov = field;
    lens.aspect = wide / high;
    lens.setViewOffset(wide, high, studio.shift[0], lift + studio.shift[1], wide, high);
    lens.updateProjectionMatrix();
    lens.lookAt(...at);
    lens.updateMatrixWorld();
  };
  /** A place in a car: ahead, to the left and up, with how the car leans. */
  studio.inCar = (car, [ahead, left, high], lean = { pitch: 0, roll: 0 }) => {
    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    const [on, aside] = [ahead - high * lean.pitch, left - high * lean.roll];
    return [
      car.x + on * cos - aside * sin,
      car.y + on * sin + aside * cos,
      high + ahead * lean.pitch + left * lean.roll,
    ];
  };
  /** The eyes of who sits in a car. `turn` is how far the head turns to the left, and `down` how far it looks down. */
  studio.seat = (car, { turn = 0, down = 0.13, field = 70, on = [0, 0, 0] } = {}) => {
    const lean = studio.stage.byId.get('you').lean;
    const eye = [-0.12 + on[0], 0.36 + on[1], 1.2 + on[2]];
    return {
      from: studio.inCar(car, eye, lean),
      at: studio.inCar(
        car,
        [eye[0] + 6 * Math.cos(turn), eye[1] + 6 * Math.sin(turn), eye[2] - 6 * down],
        lean,
      ),
      field,
      roll: 0,
      inside: true,
      near: 0.05,
    };
  };

  studio.install = () => {
    const { Stage } = found('simulator/world/stage.ts');
    const { Camera } = found('simulator/world/camera.ts');
    const { Melt } = found('simulator/world/melt.ts');
    const { draw, play } = Stage.prototype;
    const { step } = Camera.prototype;
    const { take } = Melt.prototype;
    Stage.prototype.draw = function (seconds) {
      studio.stage = this;
      return draw.call(this, seconds);
    };
    Stage.prototype.play = function (props, task, seconds) {
      if (!studio.on || !studio.moves) return play.call(this, props, task, seconds);
      const h = 1 / 240;
      const { w } = studio;
      this.now = task.waiting.map((mover) => {
        const f = studio.moves[mover.id] ?? (() => mover.at);
        const [a, b, c] = [f(w - h), f(w), f(w + h)];
        return {
          at: b,
          speed: Math.max(0, (c - a) / (2 * h)),
          pull: clamp((a + c - 2 * b) / (h * h), -9, 9),
          signal: studio.signals[mover.id] ?? 'straight',
          gone: b > 136 || b < 4,
        };
      });
      return true;
    };
    Melt.prototype.take = function (renderer, seconds, grows) {
      return take.call(this, renderer, studio.melt ?? seconds, grows);
    };
    Camera.prototype.step = function (seconds, car, glance, size) {
      const inside = step.call(this, seconds, car, glance, size);
      if (!studio.on) return inside;
      const shot = studio.shot.camera?.(studio.t, car, this);
      const { lens } = this;
      const [wide, high] = size;
      const [jx, jy] = studio.shift;
      const covered = shot ? (shot.lift ?? 0) : (this.covered * high) / 2;
      if (shot) {
        this.crosses = false;
        const { from, at, field, roll = 0, near = 0.12, open = 0 } = shot;
        const ahead = [0, 1, 2].map((i) => at[i] - from[i]);
        const far = Math.hypot(...ahead);
        const right = [ahead[1], -ahead[0], 0].map((v) => v / Math.hypot(ahead[0], ahead[1]));
        const up = [
          (right[1] * ahead[2]) / far,
          (-right[0] * ahead[2]) / far,
          (right[0] * ahead[1] - right[1] * ahead[0]) / far,
        ];
        const [dx, dy] = studio.disc.map((v) => v * open);
        lens.position.set(...from.map((v, i) => v + right[i] * dx + up[i] * dy));
        lens.up.set(...up.map((v, i) => v * Math.cos(roll) + right[i] * Math.sin(roll)));
        lens.near = near;
        lens.fov = field;
      }
      lens.aspect = wide / high;
      lens.setViewOffset(wide, high, jx, covered + jy, wide, high);
      lens.updateProjectionMatrix();
      if (shot) {
        lens.lookAt(...shot.at);
        lens.updateMatrixWorld();
        return shot.inside === true;
      }
      return inside;
    };
  };

  /** Tells the world something, as the app does. */
  studio.tell = (change) => studio.stage.update({ ...studio.stage.props, ...change });

  // ------------------------------------------------------------------ over the picture
  const style = `
#promo { position: fixed; inset: 0; z-index: 10; pointer-events: none; overflow: hidden; font-family: 'Readex Pro', sans-serif; color: #fff; }
#promo > * { position: absolute; }
#promo .shade { inset: 0; background: radial-gradient(120% 78% at 50% 46%, transparent 52%, rgba(6, 12, 22, .42) 100%); }
#promo .veil { left: 0; right: 0; }
#promo .flash { inset: 0; background: #fff; opacity: 0; }
#promo .say { left: 26px; right: 26px; font-weight: 700; font-size: 45px; line-height: 1.08; letter-spacing: -.022em; filter: drop-shadow(0 1px 2px rgba(6, 12, 22, .35)) drop-shadow(0 4px 18px rgba(6, 12, 22, .45)); }
#promo .say.mid { text-align: center; }
#promo .say div { white-space: nowrap; }
#promo .say .w { display: inline-block; overflow: hidden; vertical-align: bottom; padding: .2em .05em .2em; margin: -.2em -.05em -.2em; }
#promo .say .w + .w { margin-left: .19em; }
#promo .say b { display: inline-block; font-weight: inherit; will-change: transform; }
#promo .say .sun { color: #ffd777; }
#promo .say .leaf { color: #6fe3b4; }
#promo .say.row { display: flex; align-items: center; justify-content: center; gap: 14px; }
#promo .say .mark { width: 62px; height: 62px; line-height: 0; }
#promo .go { left: 40px; right: 40px; top: 488px; height: 58px; border-radius: 16px; font-weight: 600; font-size: 21px; line-height: 56px; text-align: center; box-shadow: 0 10px 30px rgba(6, 12, 22, .35); }
.finger { left: 0; top: 0; }
.finger > * { position: absolute; left: -23px; top: -23px; width: 46px; height: 46px; border-radius: 50%; box-sizing: border-box; }
.finger i { background: rgba(255, 255, 255, .75); box-shadow: 0 2px 12px rgba(6, 12, 22, .4); }
.finger u { border: 3px solid #fff; }
.ui .finger i { background: rgba(147, 64, 43, .55); }
.ui .finger u { border-color: #93402b; }
body > *:not(#root):not(#promo):not(#back), #root > *:not(:has(canvas)):not(.ui) { display: none !important; }
#promo .ink { filter: none !important; }
#back { position: fixed; inset: 0; z-index: 0; background: #faf7f2; overflow: hidden; }
#back > * { position: absolute; }
#back .wave { left: -15px; bottom: -28px; }
#back .body { left: 50%; top: 50%; background: #171b22; box-shadow: inset 0 0 0 1.5px #3d4552, inset 0 0 0 4px #0c0f14; }
#back .shadow { left: 50%; top: 50%; width: 400px; height: 850px; border-radius: 70px; background: #1e2a3b; filter: blur(34px); }
.ui { position: absolute; inset: 0; z-index: 3; font-family: 'Readex Pro', sans-serif; color: #1e2a3b; }
.ui > * { position: absolute; }
.ui .status { left: 26px; right: 24px; top: 15px; display: flex; justify-content: space-between; color: #fff; font-size: 16px; }
.ui .status b { font-weight: 600; }
.ui .round, .ui .bar { background: rgba(255, 255, 255, .96); box-shadow: 0 2px 10px rgba(16, 22, 32, .3); }
.ui .round { left: 16px; top: 52px; width: 42px; height: 42px; border-radius: 21px; display: grid; place-items: center; }
.ui .bar { right: 16px; top: 88px; width: 44px; border-radius: 22px; padding: 4px; box-sizing: border-box; display: grid; gap: 8px; color: #4a5568; }
.ui .bar span { width: 36px; height: 36px; border-radius: 18px; display: grid; place-items: center; }
.ui .bar .on { background: #f8ded4; color: #93402b; }
.ui .bar hr { width: 24px; height: 1px; margin: 0 6px; border: 0; background: #e6dfd3; }
.ui .sheet { left: 0; right: 0; bottom: 0; padding: 22px 20px 34px; background: #eaf6ee; border-radius: 24px 24px 0 0; }
.ui h1 { margin: 0 0 10px; display: flex; align-items: center; gap: 10px; font-size: 20px; line-height: 27px; font-weight: 600; color: #166534; }
.ui h1 svg { width: 22px; height: 22px; }
.ui p { margin: 0; height: 36px; display: flex; align-items: center; gap: 11px; font-size: 16px; }
.ui p i { width: 26px; height: 26px; border-radius: 13px; background: #166534; color: #fff; font: 600 14px/26px 'Readex Pro'; text-align: center; }
.ui .law { margin-top: 8px; height: 48px; display: flex; align-items: center; gap: 10px; color: #93402b; }
.ui .law span { font-size: 13px; color: #4a5568; }
.ui .law b { display: block; font-size: 15px; font-weight: 600; color: #93402b; }
.ui .two { margin-top: 12px; display: flex; gap: 10px; }
.ui .two span { flex: 1; height: 50px; border-radius: 12px; background: #fff; color: #29588e; font-size: 16px; font-weight: 600; line-height: 49px; text-align: center; }
.ui .two .main { background: #29588e; color: #fff; }
.ui em { position: absolute; left: 50%; bottom: 9px; width: 134px; height: 5px; margin-left: -67px; border-radius: 3px; background: #1e2a3b; }
.ui .glare { inset: -10% -60%; background: linear-gradient(112deg, transparent 38%, rgba(255, 255, 255, .17) 44%, rgba(255, 255, 255, .05) 56%, transparent 57%); }
#promo .logo { left: 50%; top: 268px; width: 274px; }
#promo .logo svg { display: block; width: 100%; overflow: visible; }
#promo .soon { left: 50%; top: 478px; padding: 11px 24px 12px; border-radius: 24px; background: #10b07c; color: #fff; font-size: 17px; font-weight: 600; white-space: nowrap; }
canvas.film { position: absolute; inset: 0; width: 100%; height: 100%; visibility: visible !important; }
canvas.bloom { mix-blend-mode: screen; filter: blur(9px); }
`;
  studio.dress = () => {
    const sheet = document.createElement('style');
    sheet.textContent = style;
    document.head.append(sheet);
    const { canvas } = studio.stage;
    const make = (name) => {
      const it = document.createElement('canvas');
      it.className = `film ${name}`;
      return it;
    };
    const [film, bloom] = [make('sum'), make('bloom')];
    canvas.after(film, bloom);
    studio.film = film;
    studio.bloom = bloom;
    studio.pen = film.getContext('2d', { alpha: false, colorType: 'float16' });
    studio.glow = bloom.getContext('2d', { alpha: false });
    studio.layer = document.createElement('div');
    studio.layer.id = 'promo';
    document.body.append(studio.layer);
    studio.labels = document.querySelector('.labels');
    studio.labels.style.zIndex = 2;
  };
  studio.add = (name, css = '', inside = '') => {
    const it = document.createElement('div');
    it.className = name;
    it.style.cssText = css;
    it.innerHTML = inside;
    studio.layer.append(it);
    return it;
  };
  /** Words that come up out of their lines. A word may name its colour: "[sun:mörker.]" */
  studio.say = (lines, css = '', name = '') =>
    studio.add(
      `say ${name}`,
      css,
      lines
        .map(
          (line) =>
            `<div>${line
              .split(' ')
              .map((word) => {
                const [, colour, text] = /^\[(\w+):(.*)\]$/.exec(word) ?? [null, '', word];
                return `<span class="w"><b class="${colour}">${text.replaceAll('_', ' ')}</b></span>`;
              })
              .join('')}</div>`,
        )
        .join(''),
    );
  /** Lets such words come at a time and go at another. */
  studio.talk = (it, t, from, to, { each = 0.07, during = 0.5, leaves = 0.2 } = {}) => {
    it.words ??= [...it.querySelectorAll('b')];
    it.style.display = t < from - 0.01 || t > to + leaves + 0.1 ? 'none' : '';
    it.words.forEach((word, i) => {
      const come = ease.strong(part(t, from + i * each, from + i * each + during));
      const go = ease.in(part(t, to + i * 0.015, to + i * 0.015 + leaves));
      word.style.transform = `translateY(${(1 - come) * 118 - go * 118}%)`;
    });
  };
  /** One word that hits: it comes from in front of the picture. */
  studio.hit = (it, t, from, to, { size = 1.7, during = 0.2 } = {}) => {
    it.style.visibility = t < from || t > to + 0.16 ? 'hidden' : 'visible';
    const come = ease.out(part(t, from, from + during));
    const go = part(t, to, to + 0.16);
    const beat = 1 + 0.035 * Math.max(0, 1 - (t - from - during) / 0.6);
    it.style.opacity = Math.min(1, come * 1.6) * (1 - go);
    it.style.transform = `scale(${mix(size, 1, come) * beat * (1 - 0.06 * go)})`;
    it.style.filter = `blur(${(1 - come) * 7}px) drop-shadow(0 4px 18px rgba(6, 12, 22, .45))`;
  };

  // ------------------------------------------------------------------ the pictures
  const discs = Array.from({ length: 32 }, (_, i) => {
    const [r, a] = [Math.sqrt((i + 0.5) / 32), i * 2.399963];
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  /** Goes to a time without showing it, so that everything has moved as it should. */
  studio.go = (t) => {
    const { shot, stage } = studio;
    const w = shot.world ? shot.world(t) : t;
    studio.t = t;
    const by = Math.max(0, w - studio.w);
    studio.w = w;
    shot.act?.(t);
    stage.draw(by);
  };
  /** One picture of the film: the mean of several moments, places on the lens and points of a pixel. */
  studio.picture = (t, dt, many) => {
    const { shot, stage, film, pen } = studio;
    const n = many ?? shot.samples?.(t) ?? 6;
    const shutter = shot.shutter ?? 0.55;
    const { width, height } = stage.canvas;
    if (film.width !== width || film.height !== height) Object.assign(film, { width, height });
    shot.act?.(t);
    const ratio = width / stage.canvas.clientWidth;
    for (let k = 0; k < n; k += 1) {
      const last = k === n - 1;
      const at = t + dt * shutter * ((k + 1) / n - 1);
      // The last one stands in the middle, because the labels go by it.
      studio.shift = last ? [0, 0] : [(halton(k + 1, 2) - 0.5) / ratio, (halton(k + 1, 3) - 0.5) / ratio];
      studio.disc = last ? [0, 0] : discs[Math.floor((k * 32) / n)];
      const w = shot.world ? shot.world(at) : at;
      const by = Math.max(0, w - studio.w);
      studio.t = at;
      studio.w = w;
      studio.first = k === 0;
      studio.now += by * 1000;
      stage.draw(by);
      pen.globalAlpha = 1 / (k + 1);
      pen.drawImage(stage.canvas, 0, 0);
    }
    studio.t = t;
    const glows = shot.bloom?.(t) ?? 0.22;
    studio.bloom.style.opacity = glows;
    if (glows > 0) {
      const [bw, bh] = [Math.round(width / 5), Math.round(height / 5)];
      if (studio.bloom.width !== bw) Object.assign(studio.bloom, { width: bw, height: bh });
      studio.glow.filter = 'brightness(.62) contrast(3.4)';
      studio.glow.drawImage(film, 0, 0, bw, bh);
    }
    shot.over?.(t);
  };
  studio.shown = () => new Promise((next) => real(() => real(() => next(true))));
  studio.begin = async (name) => {
    const shot = (studio.shot = studio.shots[name]);
    studio.stage.renderer.setPixelRatio(studio.ratio);
    studio.stage.resize();
    studio.dress();
    studio.moves = shot.moves ?? null;
    studio.signals = shot.signals ?? {};
    await shot.start?.();
    studio.now = clock();
    studio.t = shot.from ?? 0;
    studio.w = shot.world ? shot.world(studio.t) : studio.t;
    studio.on = true;
    // What lies over the picture may change its size, so it is there before the first one.
    shot.act?.(studio.t);
    shot.over?.(studio.t);
    for (let i = 0; i < 3; i += 1) studio.stage.draw(0);
    shot.over?.(studio.t);
  };
})();
