// The page of the sketch: the replay of a turn, and then the same turn driven
// with one's own head before the camera, or with buttons. The words are those
// of the app, so that the page and the app always say the same.
import {
  chainLinks,
  chapters,
  resultOf,
  type LinkState,
  type ReplayOrders,
  type ReplayState,
} from '../../../../../apps/learner/src/driving/chapters';
import type { LookTarget } from '@teoriproffs/simulator';

import { driving as words } from '../../../../../apps/learner/src/i18n/texts/sv.json';

import { Head, turns } from './head';
import { scene } from './scene';
import { Sounds } from './sounds';

type Link = (typeof chainLinks)[number];
/**
 * The replay plays, the camera opens, the head finds straight ahead, the
 * learner tries each look while the car stands, everyone looks ahead before it
 * sets off, the car drives, and the turn is over.
 */
type Mode = 'story' | 'opens' | 'straight' | 'learns' | 'sets' | 'drives' | 'over';

const at = <T extends Element>(id: string): T => document.getElementById(id) as unknown as T;
const stageOf = at<HTMLElement>('stage');
const canvas = at<HTMLCanvasElement>('world');
const face = at<HTMLCanvasElement>('face');
const caption = at<HTMLElement>('caption');
const chainOf = at<HTMLElement>('chain');
const choices = at<HTMLElement>('choices');
const sounds = new Sounds();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const { mirror, side, blind, cyclist } = words.names;
const names = { mirror, side, blind, cyclist };
const looks: Readonly<Record<Exclude<Link, 'signal'>, LookTarget>> = {
  mirror: 'mirror',
  side: 'sideRight',
  blind: 'blindRight',
};
/** How long the eyes stay where a press sends them, and how long each step lasts, in milliseconds. */
const glance = 950;
const setsOff = 1_700;

/** What the page says while it gets to know the learner's head. */
const own = {
  opens: ['Säg ja till kameran', 'Bilden räknas om till punkter här på din enhet. Den sparas inte.'],
  straight: ['Titta rakt fram', 'Sitt som i bilen och håll huvudet stilla ett ögonblick.'],
  mirror: ['Backspegeln', 'Vrid huvudet lite åt höger.'],
  side: ['Höger spegel', 'Vrid lite längre åt höger.'],
  blind: ['Döda vinkeln', 'Vrid huvudet ända över höger axel.'],
  signal: ['Blinkersen kommer sist', 'Tryck på mellanslag, eller på pilen.'],
  sets: ['Titta fram igen', 'Nu kör bilen. Du svänger höger i korsningen.'],
  drives: ['Snart svänger du höger', 'Titta i tur och ordning, och blinka sist.'],
  lost: ['Jag ser dig inte', 'Sätt dig framför kameran, så går det vidare.'],
} as const;

let mode: Mode = 'story';
let head: Head | undefined;
let run = 1;
let orders: ReplayOrders = {
  kind: 'story',
  run,
  plays: !calm,
  jumps: 0,
  chapter: 0,
  names,
};
let state: ReplayState | undefined;
/** The looks that the learner has tried while the car stands. */
let tried = new Set<Link>();
let pressed: LookTarget | undefined;
let back: ReturnType<typeof setTimeout> | undefined;
let trouble: readonly [string, string] | undefined;
let came = 0;

/** The scene, once it stands. */
let world: Awaited<ReturnType<typeof scene>> | undefined;

/** Gives the scene its orders, with the part of it that the words cover. */
function tell(more: Partial<ReplayOrders>): void {
  orders = { ...orders, ...more } as ReplayOrders;
  void world?.update(orders, caption.offsetHeight - 40);
}

function follow(told: ReplayState): void {
  if (told.kind !== orders.kind || (told.kind === 'try' && told.run !== run)) return;
  const before = state?.kind === told.kind ? state.chain : undefined;
  state = told;
  if (told.kind === 'try' && mode === 'drives') {
    chainLinks.forEach((link, index) => {
      if (told.chain[index] === 'done' && before?.[index] !== 'done') sounds.link(link);
    });
    if (told.ended !== undefined) {
      mode = 'over';
      sounds.signal(false);
      if (resultOf(told) === 'whole') sounds.whole();
      else sounds.missed();
    }
  }
  draw();
}

/** The next look to try while the car stands. */
const wanted = (): Link | undefined => chainLinks.find((link) => !tried.has(link));

function said(): readonly [string, string] {
  if (trouble !== undefined) return trouble;
  if (mode === 'story') {
    const { title, line } =
      words.story[chapters[state?.kind === 'story' ? state.chapter : 0]?.id ?? 'yours'];
    return [title, line];
  }
  if (head !== undefined && head.gone > 4 && mode !== 'over') return own.lost;
  if (mode === 'learns') return own[wanted() ?? 'sets'];
  if (mode === 'over') {
    if (state?.kind !== 'try' || !state.over) return ['', ''];
    const { title, line } = words.try[resultOf(state) ?? 'ask'];
    return [title, line];
  }
  if (mode === 'drives' && head === undefined) return [own.drives[0], words.try.ask.line];
  if (mode === 'opens' && came > 0) {
    return ['Lär sig se ditt huvud', `${String(Math.round(came * 100))} % av 18 MB`];
  }
  return own[mode];
}

function chainNow(): readonly LinkState[] {
  if (mode === 'learns') return chainLinks.map((link) => (tried.has(link) ? 'done' : 'waits'));
  if (mode === 'story' || mode === 'drives' || mode === 'over') {
    return state?.chain ?? chainLinks.map(() => 'waits');
  }
  return chainLinks.map(() => 'waits');
}

const icons: Readonly<Record<Link, string>> = {
  mirror:
    'M12 7V3.5M5.3 7.3c4.400-.5 9-.5 13.400 0 1.500.2 2.500 1.400 2.300 2.900l-.5 3.500c-.2 1.300-1.100 2.200-2.400 2.300-4 .4-8.200.4-12.200 0-1.300-.1-2.200-1-2.400-2.300L3 10.200c-.2-1.500.8-2.700 2.300-2.900z',
  side: 'M3 15.500l4.500-1.700M10.500 5.500H17c2.200 0 3.700 1.500 3.700 3.700v4.300c0 2.200-1.500 3.700-3.700 3.700h-5.800c-2.200 0-3.700-1.500-3.700-3.700V8.500c0-1.700 1.300-3 3-3z',
  blind:
    'M9 11.200a3.600 3.600 0 1 0 0-7.200 3.600 3.600 0 0 0 0 7.200zM2.500 20c.3-3.300 3-5.600 6.500-5.600 1.900 0 3.500.6 4.700 1.700M15.500 5.200c3.600.4 5.700 3 5.400 6.600M18.300 9.600l2.600 2.300 2.200-2.700',
  signal: 'M3.500 9.300h7.700V5.100L20.500 12l-9.300 6.900v-4.200H3.500z',
};
for (const link of chainLinks) {
  const button = document.createElement('button');
  button.id = `link-${link}`;
  button.innerHTML = `<i><svg viewBox="0 0 24 24"><path d="${icons[link]}"/></svg></i>${words.links[link]}`;
  button.addEventListener('pointerdown', () => {
    press(link);
  });
  // A screen reader or a keyboard presses without a pointer.
  button.addEventListener('click', (event) => {
    if (event.detail === 0) press(link);
  });
  chainOf.append(button);
}

interface Choice {
  readonly says: string;
  readonly does: () => void;
  readonly quiet?: boolean;
}
function choicesNow(): readonly Choice[] {
  const buttons = { says: 'Kör med knappar', does: withButtons, quiet: true };
  if (trouble !== undefined) return [{ says: 'Försök igen', does: withHead }, buttons];
  if (mode === 'opens' || mode === 'straight' || mode === 'learns') return [buttons];
  if (mode === 'drives' && orders.kind === 'try' && !orders.plays) {
    return [{ says: words.go, does: setOff }];
  }
  if (mode === 'over' && state?.kind === 'try' && state.over) {
    return [
      { says: words.driveIt, does: head === undefined ? withButtons : again },
      { says: 'Se exemplet igen', does: story, quiet: true },
    ];
  }
  if (mode === 'story' && state?.kind === 'story' && (state.over || !orders.plays)) {
    return [{ says: state.over ? words.again : 'Spela', does: story, quiet: true }];
  }
  return [];
}

let shown = '';
/** Writes what the page says now, when it is something new. */
function draw(): void {
  const [title, line] = said();
  const chain = chainNow();
  const next = mode === 'learns' ? wanted() : undefined;
  const lit = pressed ?? (mode === 'story' ? undefined : head?.look);
  const now = choicesNow();
  const key = JSON.stringify([mode, title, line, chain, next, lit, now.map(({ says }) => says)]);
  if (key === shown) return;
  shown = key;
  document.body.dataset.mode = mode;
  at('title').textContent = title;
  at('line').textContent = line;
  at('law').textContent =
    mode === 'story' && state?.kind === 'story' && state.chapter === 4 ? words.story.teacher.law : '';
  const can = mode === 'learns' || mode === 'drives';
  chainLinks.forEach((link, index) => {
    const button = at<HTMLButtonElement>(`link-${link}`);
    const is = chain[index] ?? 'waits';
    // The labels of the scene have classes of their own, such as `waits`.
    button.dataset.is = is;
    button.toggleAttribute('data-lit', link !== 'signal' && looks[link] === lit);
    button.toggleAttribute('data-next', link === next);
    button.disabled = !can;
    button.setAttribute('aria-label', `${words.links[link]}, ${words.states[is]}`);
  });
  choices.replaceChildren(
    ...now.map(({ says, does, quiet }) => {
      const button = document.createElement('button');
      button.textContent = says;
      button.className = quiet === true ? 'quiet' : 'main';
      button.addEventListener('click', does);
      return button;
    }),
  );
  at('steps').replaceChildren(
    ...chapters.map((_, index) => {
      const step = document.createElement('i');
      if (state?.kind === 'story' && index <= state.chapter) step.className = 'gone';
      return step;
    }),
  );
}

function press(link: Link): void {
  sounds.wake();
  if (link === 'signal') {
    if (mode === 'learns') tries('signal');
    else if (mode === 'drives' && orders.kind === 'try' && orders.plays && !orders.signals) {
      tell({ signals: true });
      sounds.signal(true);
    }
    return;
  }
  clearTimeout(back);
  pressed = looks[link];
  back = setTimeout(() => {
    pressed = undefined;
    draw();
  }, glance);
  draw();
}

function tries(link: Link): void {
  if (tried.has(link)) return;
  tried.add(link);
  sounds.link(link);
  if (wanted() === undefined) sets();
  draw();
}

function begin(kind: 'story' | 'try'): void {
  run += 1;
  state = undefined;
  trouble = undefined;
  pressed = undefined;
  sounds.signal(false);
  orders =
    kind === 'story'
      ? { kind, run, plays: true, jumps: 0, chapter: 0, names }
      : { kind, run, plays: false, look: 'ahead', signals: false, names };
}

function story(): void {
  begin('story');
  mode = 'story';
  closeHead();
  draw();
  tell({});
}

/** The car stands before the turn, and each look lights what it would show. */
function again(): void {
  begin('try');
  sets();
}
function sets(): void {
  mode = 'sets';
  draw();
  tell({});
  setTimeout(() => {
    if (mode === 'sets') setOff();
  }, setsOff);
}
function setOff(): void {
  sounds.wake();
  mode = 'drives';
  tell({ plays: true });
  draw();
}

function withButtons(): void {
  sounds.wake();
  closeHead();
  begin('try');
  mode = 'drives';
  draw();
  tell({});
  reveal();
}

async function withHead(): Promise<void> {
  sounds.wake();
  closeHead();
  begin('try');
  mode = 'opens';
  tried = new Set();
  came = 0;
  draw();
  tell({});
  reveal();
  const mine = run;
  try {
    const opened = await Head.open('./face', (share) => {
      came = share;
      draw();
    });
    if (mine !== run) {
      opened.close();
      return;
    }
    head = opened;
    mode = 'straight';
    stageOf.classList.add('seen');
    draw();
    // Its height has changed with its words.
    tell({});
  } catch (error) {
    if (mine !== run) return;
    const kind = error instanceof DOMException ? error.name : '';
    trouble =
      kind === 'NotAllowedError'
        ? ['Kameran är stängd här', 'Säg ja till kameran i webbläsaren och försök igen, eller kör med knappar.']
        : kind === 'NotFoundError' || kind === 'NotReadableError'
          ? ['Ingen kamera svarar', 'Den kan saknas eller vara upptagen av ett annat program.']
          : ['Det gick inte att läsa huvudet här', 'Sidan kunde inte starta det som räknar. Kör med knappar i stället.'];
    if (kind === '') console.warn(error);
    draw();
  }
}
function closeHead(): void {
  head?.close();
  head = undefined;
  stageOf.classList.remove('seen');
}

/** Brings the scene into view on a small screen. */
function reveal(): void {
  const { top, bottom } = stageOf.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) {
    stageOf.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
  }
}

/** The ring round the face: how far each look goes on it, in degrees from straight ahead. */
const ring = { mirror: [24, 53], side: [56, 84], blind: [87, 140] } as const;
/** Where a turn of the head stands on the ring. */
function onRing(yaw: number): number {
  const size = Math.abs(yaw);
  const steps: readonly (readonly [number, number])[] = [
    [0, 0],
    [turns.mirror, ring.mirror[0]],
    [turns.side, ring.side[0]],
    [turns.blind, ring.blind[0]],
    [60, ring.blind[1]],
  ];
  const next = steps.findIndex(([from]) => from > size);
  if (next < 0) return Math.sign(yaw) * ring.blind[1];
  const [a, from] = steps[next - 1] ?? [0, 0];
  const [b, to] = steps[next] ?? [1, 1];
  return Math.sign(yaw) * (from + ((size - a) / (b - a)) * (to - from));
}
const colours = { idle: 'rgba(255,255,255,.2)', lit: '#ffd27a', next: '#ffffff', face: '#ffe6ad' };

/** Draws the learner's head as the page sees it, in points and lines, as in a mirror. */
function drawFace(now: number, seen: Head): void {
  const pen = face.getContext('2d');
  if (pen === null) return;
  const sharp = Math.min(2, devicePixelRatio);
  const size = face.clientWidth;
  if (face.width !== size * sharp) face.width = face.height = size * sharp;
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  pen.clearRect(0, 0, size, size);
  const middle = size / 2;
  const arc = (from: number, to: number, colour: string, wide: number) => {
    pen.beginPath();
    pen.arc(middle, middle, middle - 7, ((from - 90) * Math.PI) / 180, ((to - 90) * Math.PI) / 180);
    pen.strokeStyle = colour;
    pen.lineWidth = wide;
    pen.lineCap = 'round';
    pen.stroke();
  };
  arc(-20, 20, seen.look === 'ahead' ? colours.lit : colours.idle, 5);
  const next = mode === 'learns' ? wanted() : undefined;
  for (const link of ['mirror', 'side', 'blind'] as const) {
    const [from, to] = ring[link];
    const beats = 0.55 + 0.45 * Math.sin(now / 160);
    const lit = seen.look === looks[link];
    pen.globalAlpha = !lit && link === next && !calm ? beats : 1;
    arc(from, to, lit ? colours.lit : link === next ? colours.next : colours.idle, 7);
    pen.globalAlpha = 1;
  }
  const { points } = seen;
  if (points.length > 0) {
    const mouth = points[152];
    const brow = points[10];
    const nose = points[6];
    if (mouth === undefined || brow === undefined || nose === undefined) return;
    const high = Math.max(0.08, Math.hypot(mouth.y - brow.y, (mouth.x - brow.x) * 1.33));
    const scale = (size * 0.52) / high;
    pen.beginPath();
    for (const [from, to] of seen.lines) {
      const [a, b] = [points[from], points[to]];
      if (a === undefined || b === undefined) continue;
      pen.moveTo(middle - (a.x - nose.x) * 1.33 * scale, middle + (a.y - nose.y) * scale - size * 0.05);
      pen.lineTo(middle - (b.x - nose.x) * 1.33 * scale, middle + (b.y - nose.y) * scale - size * 0.05);
    }
    pen.strokeStyle = colours.face;
    pen.globalAlpha = seen.gone > 0 ? 0.15 : 0.42;
    pen.lineWidth = 0.7;
    pen.stroke();
    pen.globalAlpha = 1;
  }
  const angle = ((onRing(seen.gone > 0 && seen.look === 'blindRight' ? 60 : seen.yaw) - 90) * Math.PI) / 180;
  pen.beginPath();
  pen.arc(middle + Math.cos(angle) * (middle - 7), middle + Math.sin(angle) * (middle - 7), 6, 0, 7);
  pen.fillStyle = '#fff';
  pen.fill();
}

/** Each picture of the page: reads the head, and lets the scene follow its looks. */
function each(now: number): void {
  requestAnimationFrame(each);
  head?.read(now);
  if (head !== undefined) drawFace(now, head);
  if (mode === 'straight' && head?.straight() === true) mode = 'learns';
  const look = pressed ?? head?.look ?? 'ahead';
  if (orders.kind === 'try' && mode !== 'over' && orders.look !== look) tell({ look });
  if (mode === 'learns') {
    const link = wanted();
    if (link !== undefined && link !== 'signal' && looks[link] === look) tries(link);
  }
  if (mode !== 'story') draw();
}
requestAnimationFrame(each);

addEventListener('keydown', (event) => {
  if (event.key !== ' ' && event.key !== 'ArrowRight') return;
  if (mode !== 'learns' && !(mode === 'drives' && orders.plays)) return;
  event.preventDefault();
  press('signal');
});
// A copy of the page without what finds the face has only the buttons.
void fetch('./face/vision_bundle.mjs', { method: 'HEAD' })
  .then(({ ok }) => ok)
  .catch(() => false)
  .then((sees) => {
    document.body.classList.toggle('blind', !sees);
  });
at('with-head').addEventListener('click', () => void withHead());
at('with-buttons').addEventListener('click', withButtons);
at('sound').addEventListener('click', () => {
  sounds.on = !sounds.on;
  at('sound').setAttribute('aria-pressed', String(!sounds.on));
  at('sound').textContent = sounds.on ? 'Ljud på' : 'Ljud av';
});
new ResizeObserver(() => {
  dispatchEvent(new Event('resize'));
  tell({});
}).observe(stageOf);
draw();
world = await scene(canvas, at('over'), orders, follow);
stageOf.classList.add('ready');
tell({});
Object.assign(window, {
  page: () => ({ mode, orders, state, tried: [...tried], yaw: head?.yaw, look: head?.look, said: said() }),
});
