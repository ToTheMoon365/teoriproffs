// The shots of the promo film. render.mjs reads the scenes, and the page of the world runs the rest (studio.js).
// The film goes at 120 beats a minute, so a beat is half a second and a bar two seconds.
export const shots = (() => {
  const S = globalThis.studio;
  const user = (id, kind, from, to) => ({ id, kind, from, to });
  /** No signs: who has nobody to the right drives first, and that is the truck. */
  const hero = {
    place: { signs: {}, turned: 0 },
    light: 'day',
    weather: 'dry',
    roadUsers: [
      user('you', 'car', 'south', 'north'),
      user('truck', 'truck', 'east', 'west'),
      user('taxi', 'taxi', 'west', 'east'),
    ],
  };
  const order = ['truck', 'you', 'taxi'];
  /** Where everyone waits at the line, along their ways. */
  const line = { you: 62.6, truck: 60.5, taxi: 62.6 };
  const waits = { you: () => line.you, truck: () => line.truck, taxi: () => line.taxi };
  /** Where the app has its camera that looks from above, on a screen of 9 by 16. */
  const above = { from: [-7.5, -44.3, 53.6], at: [0, 0, 0], field: 44 };

  // ---------------------------------------------------------------- 0 to 6 s: the hook
  // Everyone comes at speed. Just before they touch the time stands still, the camera leaves the car and
  // goes round it, and then everything goes back to the line while the camera rises.
  const meet = 3.2;
  const hook = {
    scene: hero,
    from: 0,
    to: 6,
    samples: () => 8,
    world: (t) => {
      const { ease, part } = S;
      const near = 2.72;
      if (t < near) return t;
      // Bullet time: hardly anything moves any more.
      return near + (meet - near) * ease.out(part(t, near, 3.7)) * 0.96 + 0.02 * part(t, 3.7, 5);
    },
    moves: S && {
      you: (w) =>
        S.back > 0 ? S.mix(66.8, line.you, S.back) : S.run(66.8 - 34.5, 11, [2.75, -7])(w),
      truck: (w) => (S.back > 0 ? S.mix(63.7, line.truck, S.back) : S.run(63.7 - 32, 10)(w)),
      taxi: () => line.taxi,
    },
    start: () => {
      S.back = 0;
      S.labels.style.visibility = 'hidden';
      S.tell({ covered: 0, view: 'seat' });
      S.add('shade');
      S.q1 = S.say(['Ingen skylt.', 'Vem ska vänta?'], 'top: 92px; font-size: 38px');
      S.you = S.say(['Du.'], 'top: 62px; font-size: 104px', 'mid');
      S.luck = S.say(['Tur att det är', 'en simulator.'], 'top: 84px; font-size: 42px', 'mid');
      S.again = S.say(['En gång till.'], 'top: 96px; font-size: 42px', 'mid');
      S.flash = S.add('flash');
    },
    act: (t) => {
      S.back = S.ease.both(S.part(t, 5, 5.95));
    },
    camera: (t, car) => {
      const { ease, part, mix, hand, path } = S;
      if (t < 3.02) {
        // The head turns to the truck when it comes out from behind the hedge.
        const turn = -0.52 * ease.soft(part(t, 1.75, 2.6)) + 0.012 * hand(t * 1.6, 1);
        return S.seat(car, {
          turn,
          down: 0.12 + 0.01 * hand(t * 2, 5),
          field: mix(72, 64, ease.soft(part(t, 2.2, 3))),
        });
      }
      const at = path([
        [3.02, [0.5, -1.7, 1.3]],
        [3.32, [-0.75, -3.1, 0.82]],
        [4.2, [-2.1, -3.9, 1.35]],
        [5, [-3.9, -5.6, 4.2]],
        [5.45, [-6.2, -17, 16]],
        [6, above.from],
      ]);
      const to = path([
        [3.02, [3.4, 1.4, 1.9]],
        [3.32, [3.1, 1.2, 1.75]],
        [4.2, [2.6, 0.5, 1.25]],
        [5, [2.1, -0.4, 0.6]],
        [5.45, [0.8, 0, 0.3]],
        [6, above.at],
      ]);
      const field = path([
        [3.02, 92],
        [3.36, 74],
        [5, 62],
        [5.5, 50],
        [6, above.field],
      ]);
      return {
        from: at(t),
        at: to(t),
        field: field(t),
        near: 0.1,
        open: 0.012 * (1 - part(t, 5, 5.3)),
      };
    },
    over: (t) => {
      const { part, ease } = S;
      S.talk(S.q1, t, 0.35, 2.55);
      S.hit(S.you, t, 3.04, 3.72);
      S.talk(S.luck, t, 3.86, 4.86, { each: 0.05, during: 0.4 });
      S.talk(S.again, t, 5.16, 5.9, { each: 0.06, during: 0.3, leaves: 0.12 });
      S.flash.style.opacity = t < 3.02 ? 0 : 0.85 * (1 - ease.out(part(t, 3.02, 3.3)));
    },
  };

  const check =
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#16a34a"/><path d="M7.2 12.4l3.2 3.2 6.4-6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const [small, large] = ['top: 82px; font-size: 27px; font-weight: 600; letter-spacing: -.01em', (size) => `top: 112px; font-size: ${size}px`];
  const said = [
    [11.15, 12.15, ['Häng med.'], 'top: 92px; font-size: 56px'],
    [12.55, 16.1, ['I stan, i'], small],
    [12.7, 16.1, ['[sun:sol.]'], large(70)],
    [16.8, 19.05, ['I rondellen, i'], small],
    [16.95, 19.05, ['regn.'], large(70)],
    [19.35, 21.7, ['Se det', 'uppifrån.'], 'top: 82px; font-size: 52px'],
    [22.3, 24.1, ['Bakifrån.'], 'top: 92px; font-size: 56px'],
    [24.55, 25.65, ['Från', 'förarplatsen.'], 'top: 84px; font-size: 46px'],
    [25.9, 30.2, ['På landsvägen, i'], small],
    [26, 27.2, ['dimma.'], large(68)],
    [27.45, 30.2, ['[sun:låg_sol.]'], large(68)],
    [30.6, 35.9, ['På motorvägen, i'], small],
    [30.75, 33.45, ['mörker.'], large(66)],
    [33.75, 35.9, ['snö.'], large(70)],
    [36.25, 38.02, ['Förstå trafiken', 'med egna ögon.'], 'top: 88px; font-size: 40px', { each: 0.12, during: 0.6 }],
  ];

  // ---------------------------------------------------------------- 6 to 38 s: the question, and the journey without a cut
  const taps = [
    [7, 'truck'],
    [7.5, 'you'],
    [8, 'taxi'],
  ];
  const ask = {
    scene: hero,
    from: 6,
    to: 38,
    // It is one take, and all of it goes by the time alone.
    free: true,
    journey: true,
    samples: (t) => (t < 9 ? 6 : t > 24.6 && t < 27.3 ? 8 : 10),
    bloom: (t) => S.J.glide([6, 0.12], [16, 0.16], [18, 0.12], [24, 0.14], [26.4, 0.2], [28.4, 0.42], [30.4, 0.42], [33, 0.56])(t),
    moves: S && waits,
    start: async () => {
      S.tell({ covered: 0, view: 'above', order: [] });
      await S.J.dress();
      S.stage.draw = () => S.J.draw();
      S.add('shade');
      S.add('veil', 'top: 0; height: 200px; background: linear-gradient(rgba(6, 12, 22, .5), transparent)');
      S.q = S.say(['Vem kör först?'], 'top: 74px; font-size: 43px', 'mid');
      S.hint = S.say(['Tryck i rätt ordning.'], 'top: 130px; font-size: 21px; font-weight: 600; letter-spacing: 0', 'mid');
      S.go_ = S.add('go', '', 'Kör');
      S.fingers = [...taps, [9, 'go']].map(() => S.add('finger', '', '<i></i><u></u>'));
      S.veil = S.layer.querySelector('.veil');
      S.right = S.say(['Rätt!'], 'top: 84px; font-size: 82px', 'mid row');
      S.right.insertAdjacentHTML('afterbegin', `<div class="mark">${check}</div>`);
      S.said = said.map(([from, to, lines, css, how]) => [S.say(lines, css), from, to, how]);
      S.flash = S.add('flash');
    },
    act: (t) => {
      const given = taps.filter(([at]) => t >= at + 0.04).map(([, id]) => id);
      if (S.stage.props.order.length !== given.length) S.tell({ order: given });
      const drives = t >= 9.05;
      if (drives && S.stage.props.phase === 'ask') S.tell({ phase: 'drive', run: 1 });
    },
    over: (t) => {
      const { ease, part, mix, clamp } = S;
      S.talk(S.q, t, 6.02, 9.05, { during: 0.4 });
      S.talk(S.hint, t, 6.3, 9.05, { each: 0.04, during: 0.4 });
      S.labels.style.opacity = part(t, 6, 6.15) * (1 - part(t, 9.35, 9.55));
      const on = ease.back(part(t, 6.5, 6.9));
      const gone = ease.in(part(t, 9.2, 9.45));
      const ready = part(t, 8.04, 8.2);
      const pressed = t < 9 ? part(t, 8.92, 9) : 1 - ease.back(part(t, 9.02, 9.25));
      Object.assign(S.go_.style, {
        opacity: clamp(on * 2),
        transform: `translateY(${(1 - on) * 70 + gone * 190}px) scale(${(1 + 0.05 * Math.sin(Math.PI * part(t, 8.04, 8.4))) * (1 - 0.06 * pressed)})`,
        background: `color-mix(in srgb, #29588e ${ready * 100}%, #e6dfd3)`,
        color: `color-mix(in srgb, #ffffff ${ready * 100}%, #4a5568)`,
      });
      const where = (id) => {
        if (id === 'go') return [180, 517];
        const spot = S.stage.labels.spots.get(id);
        return spot ? [spot.x, spot.y + 9] : [-99, -99];
      };
      [...taps, [9, 'go']].forEach(([at, id], i) => {
        const finger = S.fingers[i];
        const before = part(t, at - 0.26, at);
        const after = part(t, at, at + 0.45);
        finger.style.display = before <= 0 || after >= 1 ? 'none' : '';
        const [x, y] = where(id);
        finger.style.transform = `translate(${x}px, ${y}px)`;
        const [dot, ring] = finger.children;
        dot.style.transform = `scale(${mix(1.7, 1, ease.out(before))})`;
        dot.style.opacity = 0.8 * before * (1 - after);
        ring.style.transform = `scale(${1 + 1.9 * ease.out(after)})`;
        ring.style.opacity = t < at ? 0 : 1 - after;
      });
      S.hit(S.right, t, 10.02, 10.92);
      S.right.firstChild.style.transform = `scale(${ease.back(part(t, 10.12, 10.42))})`;
      for (const [it, from, to, how] of S.said) S.talk(it, t, from, to, { each: 0.06, during: 0.4, leaves: 0.16, ...how });
      S.flash.style.opacity = 0.3 * [10, 30].reduce((sum, at) => sum + (t >= at ? clamp(1 - (t - at) / 0.18) : 0), 0);
    },
  };

  // ---------------------------------------------------------------- 38 to 46 s: the phone, and the logo. In here it begins at 24.
  const icons = {
    above:
      '<path d="M3.5 7.5v-4h4M20.5 7.5v-4h-4M3.5 16.5v4h4M20.5 16.5v4h-4"/><path d="M11.1 6.4h1.8a2.7 2.7 0 0 1 2.7 2.7v5.8a2.7 2.7 0 0 1-2.7 2.7h-1.8a2.7 2.7 0 0 1-2.7-2.7V9.1a2.7 2.7 0 0 1 2.7-2.7zM8.8 10.2h6.4M8.8 14.6h6.4"/>',
    behind:
      '<path d="M4 11.8l2.2-5.6a2 2 0 0 1 1.9-1.3h7.8a2 2 0 0 1 1.9 1.3l2.2 5.6v5.4H4zM4.2 11.6h15.6M7 14.4h1.8M15.2 14.4H17M6 17.4v1.9M18 17.4v1.9"/>',
    seat: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2.2"/><path d="M3.7 10.6h6.2M14.1 10.6h6.2M12 14.2v6.2"/>',
    air: '<path d="M9 3.2v1.4M3.6 8.6H5M5.1 4.7l1 1M12.9 4.7l-1 1M6.2 11.4a3.6 3.6 0 1 1 5.8-4"/><path d="M8.4 19.4a3.4 3.4 0 0 1-.2-6.8 4.7 4.7 0 0 1 9-.6 3.7 3.7 0 0 1 .4 7.4z"/>',
    voice: '<path d="M4.2 9.6v4.8h3.2l4.4 3.7V5.9L7.4 9.6zM15.2 9.3a3.9 3.9 0 0 1 0 5.4M17.7 6.9a7.3 7.3 0 0 1 0 10.2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    law: '<path d="M12 3v18M7 21h10M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>',
  };
  const icon = (name, size = 24, line = 1.9) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  const reasons = ['Lastbilen har ingen till höger.', 'Du har lastbilen till höger.', 'Taxin har dig till höger.'];
  const phone = {
    scene: hero,
    from: 24,
    to: 32,
    // The world is not seen any more when the logo is drawn.
    samples: (t) => (t < 28.1 ? 5 : 1),
    bloom: () => 0,
    journey: true,
    free: true,
    moves: S && waits,
    start: async () => {
      S.tell({ covered: 0, view: 'above', order, phase: 'ask' });
      S.tell({ phase: 'solved' });
      if (S.begins < 38.5) {
        // The motorway goes on in the phone, until the crossing comes back.
        await S.J.dress();
        S.stage.draw = () => S.J.draw();
        S.said = [said.at(-1)].map(([from, to, lines, css, how]) => [S.say(lines, css), from, to, how]);
      }
      const back = (S.back_ = document.createElement('div'));
      back.id = 'back';
      const { wave, contours } = S.brand;
      back.innerHTML = `<div class="wave"><svg viewBox="0 0 390 330" width="390" height="330"><clipPath id="w"><path d="${wave}"/></clipPath><path d="${wave}" fill="#8db3de"/><g clip-path="url(#w)"><path d="${contours}" fill="none" stroke="#a9c7e8" stroke-width="1.3"/></g></svg></div><div class="shadow"></div>${'<div class="body"></div>'.repeat(9)}`;
      document.body.prepend(back);
      S.root = document.querySelector('#root');
      const ui = (S.ui = document.createElement('div'));
      ui.className = 'ui';
      ui.innerHTML = `<div class="status"><b>14:32</b><svg viewBox="0 0 40 14" width="50" height="17" fill="#fff"><path d="M8 2.2c2.6 0 5 1 6.8 2.7L8 12.4 1.2 4.900A9.700 9.700 0 0 1 8 2.200Z"/><rect x="25" y="1.500" width="8" height="12" rx="1.800"/><rect x="27.400" y="0" width="3.200" height="2" rx=".8"/></svg></div>
<div class="round close">${icon('close', 22, 2.2)}</div>
<div class="bar"><span class="on">${icon('above')}</span><span>${icon('behind')}</span><span>${icon('seat')}</span><hr><span>${icon('air')}</span><span>${icon('voice')}</span></div>
<div class="sheet"><h1>${check}Rätt</h1>${reasons.map((text, i) => `<p><i>${i + 1}</i>${text}</p>`).join('')}<div class="law">${icon('law', 20, 1.9)}<span>Trafikförordningen<b>3 kap. 18 §</b></span></div><div class="two"><span>Se igen</span><span class="main">Nästa</span></div><em></em></div>
<div class="glare"></div><div class="finger"><i></i><u></u></div>`;
      S.root.append(ui);
      S.why = S.say(['Du ser varför.'], 'top: 66px; font-size: 42px; color: #1e2a3b', 'mid ink');
      S.pocket = S.say(['Direkt i mobilen.'], 'top: 66px; font-size: 38px; color: #1e2a3b', 'mid ink');
      S.logo = S.add('logo');
      S.line = S.say(['Appen som hjälper dig att klara', 'kunskapsprovet'], 'top: 402px; font-size: 18px; line-height: 1.4; font-weight: 600; letter-spacing: 0; color: #1e2a3b', 'mid ink');
      S.soon = S.add('soon', '', 'Kommer snart');
    },
    camera: () => null,
    // A tap on the wheel in the bar, and the app's own camera flies into the car.
    act: (t) => {
      if (S.said && t >= 24.5 && !S.ghost) {
        // The last picture of the motorway fades over the crossing.
        S.ghost = S.last ?? document.createElement('canvas');
        S.ghost.className = 'film';
        S.ghost.style.objectFit = 'cover';
        S.bloom.after(S.ghost);
        S.J.undo();
      }
      if (S.ghost) S.ghost.style.opacity = 1 - S.ease.soft(S.part(t, 24.5, 24.82));
      if (t >= 26.04 && S.stage.props.view !== 'seat') S.tell({ view: 'seat' });
    },
    over: (t) => {
      const { part, ease, mix, clamp, root } = S;
      if (S.said && t < 24.5) {
        S.last ??= document.createElement('canvas');
        Object.assign(S.last, { width: S.film.width, height: S.film.height });
        S.last.getContext('2d').drawImage(S.film, 0, 0);
      }
      const { style } = root;
      const p = ease.both(part(t, 24, 24.95));
      const off = ease.in(part(t, 27.68, 28.08));
      const [wide, high] = [393, mix((393 * 640) / 360, 852, p)];
      const scale = mix(360 / 393, 0.535, p) * (1 - 0.12 * off);
      const turnY = -24 * Math.sin(Math.PI * part(t, 24.1, 26)) * (1 - 0.35 * p) + 13 * ease.soft(part(t, 25.7, 27.6)) - 30 * off;
      const turnX = 7 * p * Math.sin(1.1 * (t - 24)) * 0.7 + 14 * off;
      const down = mix(0, 66, p) + 5 * p * Math.sin(1.7 * (t - 24)) + 640 * off;
      const place = (deep) =>
        `translate(-50%, -50%) perspective(1300px) translate3d(0, ${down}px, 0) rotateX(${turnX}deg) rotateY(${turnY}deg) scale(${scale}) translateZ(${-deep}px)`;
      style.cssText = `position: absolute; left: 50%; top: 50%; z-index: 1; width: ${wide}px; height: ${high}px; overflow: hidden; border-radius: ${50 * p}px; transform: ${place(0)}; visibility: ${t < 28.1 ? 'visible' : 'hidden'}`;
      const bodies = S.back_.querySelectorAll('.body');
      bodies.forEach((body, i) => {
        const edge = 11 * p;
        body.style.cssText = `width: ${wide + 2 * edge}px; height: ${high + 2 * edge}px; border-radius: ${(50 + 11) * p}px; transform: ${place(1 + 2.6 * (bodies.length - 1 - i))}; opacity: ${p > 0.02 && t < 28.1 ? 1 : 0}`;
      });
      const shadow = S.back_.querySelector('.shadow');
      shadow.style.transform = `translate(-50%, -50%) translate(${-turnY * 0.9}px, ${down + 34}px) scale(${scale})`;
      shadow.style.opacity = 0.42 * p * (1 - off);
      S.back_.querySelector('.wave').style.transform = `translateY(${mix(340, 0, ease.out(part(t, 24.3, 25.3))) + 340 * ease.in(part(t, 27.7, 28.2))}px) scale(-1, -1)`;
      S.stage.resize();
      // The sheet of the app comes up, and says why one reason at a time.
      const up = ease.strong(part(t, 24.75, 25.25));
      const [status, close, bar, sheet, glare, finger] = S.ui.children;
      bar.children[0].classList.toggle('on', t < 26.04);
      bar.children[2].classList.toggle('on', t >= 26.04);
      const [before, after] = [part(t, 25.74, 26), part(t, 26, 26.45)];
      finger.style.display = before <= 0 || after >= 1 ? 'none' : '';
      finger.style.transform = 'translate(355px, 198px)';
      finger.children[0].style.cssText = `transform: scale(${mix(1.7, 1, ease.out(before))}); opacity: ${0.85 * before * (1 - after)}`;
      finger.children[1].style.cssText = `transform: scale(${1 + 1.9 * ease.out(after)}); opacity: ${t < 26 ? 0 : 1 - after}`;
      sheet.style.transform = `translateY(${(1 - up) * 105}%)`;
      for (const each of [status, close, bar]) each.style.opacity = part(t, 24.45, 24.8);
      const covered = 330 * up;
      if (S.covered !== covered) {
        S.covered = covered;
        S.stage.props = { ...S.stage.props, covered };
        S.stage.camera.covered = covered / high;
      }
      sheet.querySelectorAll('p').forEach((row, i) => {
        const come = part(t, 25 + 0.25 * i, 25.25 + 0.25 * i);
        row.style.opacity = come;
        row.firstChild.style.transform = `scale(${ease.back(come)})`;
        row.style.transform = `translateX(${(1 - ease.out(come)) * 26}px)`;
      });
      const law = part(t, 25.72, 26);
      sheet.querySelector('.law').style.opacity = law;
      sheet.querySelector('.law').style.transform = `translateY(${(1 - ease.out(law)) * 14}px)`;
      glare.style.transform = `translateX(${-turnY * 7}px)`;
      glare.style.opacity = p;
      S.labels.style.opacity = part(t, 24.6, 24.9);
      for (const [it, from, to, how] of S.said ?? []) S.talk(it, t + 14, from, to, { each: 0.06, during: 0.4, leaves: 0.16, ...how });
      S.talk(S.why, t, 24.95, 26.1, { during: 0.4 });
      S.talk(S.pocket, t, 26.24, 27.7, { during: 0.4 });

      // The logo is drawn as on the launch screen of the app.
      const at = (t - 27.95) * 1000 * 1.12;
      S.logo.style.display = t < 27.95 ? 'none' : '';
      if (t >= 27.95) {
        S.logo.innerHTML = S.brand.draw(at);
        S.logo.style.transform = `translate(-50%, -50%) scale(${1 + 0.06 * (1 - ease.out(part(at, 250, 2300))) + 0.012 * part(t, 30, 32)})`;
      }
      S.talk(S.line, t, 29.75, 33, { each: 0.035, during: 0.45 });
      const soon = ease.back(part(t, 30.45, 30.85));
      S.soon.style.opacity = clamp(soon * 1.5);
      S.soon.style.transform = `translateX(-50%) scale(${0.7 + 0.3 * soon})`;
    },
  };

  /** The same shot some seconds later. */
  const later = (shot, by) => ({
    ...shot,
    from: shot.from + by,
    to: shot.to + by,
    ...Object.fromEntries(['samples', 'camera', 'act', 'over'].map((name) => [name, (t, ...more) => shot[name](t - by, ...more)])),
  });
  return { hook, tour: ask, phone: later(phone, 14) };
})();
