// The camera test: does a phone in its holder see where a driver looks? The
// voice says a place, somebody in the driver's seat of a parked car looks
// there, and the phone notes how the head and the eyes turn. Every picture is
// gone at once. The numbers go to the computer that shows the page, and
// nowhere else. camera-test-sums.ts works out what the phone saw.
import {
  type Asked,
  type By,
  columns,
  gainOf,
  isOverShoulder,
  type Known,
  knownFrom,
  looksIn,
  type Place,
  places,
  type Row,
  type Span,
  tableOf,
  waysOf,
} from './camera-test-sums';
import { type Finder, finderOf, type Found, type Lines, type Point } from './head';

type Kind = 'natural' | 'still';
interface Part {
  readonly kind: Kind;
  /** Whether the phone learns from it where the places are, or is tested. */
  readonly learns: boolean;
  readonly asks: readonly Place[];
}

const id = <Kind extends HTMLElement>(name: string): Kind => {
  const found = document.getElementById(name);
  if (found === null) throw new Error(`No ${name} on the page.`);
  return found as Kind;
};
const pause = (milliseconds: number) =>
  new Promise<void>((done) => {
    setTimeout(done, milliseconds);
  });
const degrees = 180 / Math.PI;

const says: Readonly<Record<Place, string>> = {
  ahead: 'Vägen',
  mirror: 'Backspegeln',
  sideLeft: 'Vänster spegel',
  sideRight: 'Höger spegel',
  blindLeft: 'Över vänster axel',
  blindRight: 'Över höger axel',
};
const names: Readonly<Record<Place, string>> = { ...says, ahead: 'Bara vägen' };
/** How long one has for a look after the voice, in milliseconds. */
const time: Readonly<Record<Place, number>> = {
  ahead: 1500,
  mirror: 1700,
  sideLeft: 1700,
  sideRight: 1700,
  blindLeft: 2100,
  blindRight: 2100,
};

/** How often each place comes: as one looks when one drives, and with the head still when the test has that. */
interface Plan {
  readonly learns: number;
  readonly natural: Readonly<Record<Place, number>>;
  readonly still?: Readonly<Record<Place, number>>;
  readonly parts: number;
  /** For how long one only looks at the road, in seconds. */
  readonly road: number;
}
/** The test in a parked car: only the shoulders and the mirrors, in five minutes. */
const inCar: Plan = {
  learns: 2,
  natural: { ahead: 0, mirror: 6, sideLeft: 6, sideRight: 6, blindLeft: 10, blindRight: 10 },
  parts: 1,
  road: 60,
};
/** The whole test, for whoever opens the page with ?whole. */
const whole: Plan = {
  learns: 2,
  natural: { ahead: 14, mirror: 10, sideLeft: 10, sideRight: 10, blindLeft: 20, blindRight: 20 },
  still: { ahead: 6, mirror: 10, sideLeft: 10, sideRight: 10, blindLeft: 0, blindRight: 0 },
  parts: 3,
  road: 120,
};
const short: Plan = {
  learns: 1,
  natural: { ahead: 0, mirror: 1, sideLeft: 1, sideRight: 1, blindLeft: 1, blindRight: 1 },
  parts: 1,
  road: 15,
};

/** The places in an order that nobody can guess, with never three of the same after one another. */
function mixed(counts: Readonly<Record<Place, number>>): readonly Place[] {
  const all = places.flatMap((place) => Array.from({ length: counts[place] }, () => place));
  for (let tries = 0; tries < 200; tries += 1) {
    for (let last = all.length - 1; last > 0; last -= 1) {
      const other = Math.floor(Math.random() * (last + 1));
      [all[last], all[other]] = [all[other] ?? 'ahead', all[last] ?? 'ahead'];
    }
    if (!all.some((place, index) => place === all[index + 1] && place === all[index + 2])) break;
  }
  return all;
}

function partsOf({ learns, natural, still, parts }: Plan): readonly Part[] {
  const asks = mixed(natural);
  const size = Math.ceil(asks.length / parts);
  return [
    {
      kind: 'natural',
      learns: true,
      asks: Array.from({ length: learns }, () => places.filter((place) => place !== 'ahead')).flat(),
    },
    ...(still ? [{ kind: 'still', learns: true, asks: ['mirror', 'sideLeft', 'sideRight'] } as const] : []),
    ...Array.from({ length: parts }, (_, index) => ({
      kind: 'natural' as const,
      learns: false,
      asks: asks.slice(index * size, (index + 1) * size),
    })),
    ...(still ? [{ kind: 'still', learns: false, asks: mixed(still) } as const] : []),
  ];
}

/** Reads a face as numbers: how the head and the eyes are turned. */
function rowOf(at: number, found: Found): Row {
  const matrix = found.facialTransformationMatrixes?.[0]?.data;
  const points = found.faceLandmarks[0];
  if (matrix === undefined || points === undefined) return [Math.round(at)];
  const part = (index: number) => matrix[index] ?? 0;
  const size = Math.hypot(part(8), part(9), part(10)) || 1;
  const scores = new Map(
    found.faceBlendshapes?.[0]?.categories.map(({ categoryName, score }) => [categoryName, score]),
  );
  const eye = (side: 'Left' | 'Right') =>
    ['eyeLookOut', 'eyeLookIn', 'eyeLookUp', 'eyeLookDown', 'eyeBlink'].map(
      (name) => scores.get(name + side) ?? 0,
    );
  /** Where the iris is between two corners of an eye, both from the head's right to its left. */
  const iris = (middle: number, right: number, left: number): readonly number[] => {
    const [at0, a, b] = [points[middle], points[right], points[left]];
    if (at0 === undefined || a === undefined || b === undefined) return [0, 0];
    const high = video.videoHeight / Math.max(1, video.videoWidth);
    const [wide, tall] = [b.x - a.x, (b.y - a.y) * high];
    const [x, y] = [at0.x - a.x, (at0.y - a.y) * high];
    const long = wide * wide + tall * tall || 1;
    return [0.5 - (x * wide + y * tall) / long, (x * tall - y * wide) / long];
  };
  const numbers = [
    Math.atan2(-part(8), part(10)) * degrees,
    Math.asin(part(9) / size) * degrees,
    Math.atan2(part(1), part(0)) * degrees,
    part(12),
    part(13),
    part(14),
    ...eye('Right'),
    ...eye('Left'),
    ...iris(468, 33, 133),
    ...iris(473, 362, 263),
  ];
  return [Math.round(at), ...numbers.map((one, index) => Number(one.toFixed(index < 6 ? 1 : 3)))];
}

const video = document.createElement('video');
video.muted = true;
video.playsInline = true;
// Some phones play only what is on the page. It is too small to see, and nobody is shown.
video.className = 'camera';
video.ariaHidden = 'true';
document.body.append(video);
const face = id<HTMLCanvasElement>('face');
let finder: Finder | undefined;
let lines: Lines = [];
let points: readonly Point[] = [];
let rows: Row[] = [];
let light: (readonly [number, number])[] = [];
let shows = false;
const clock = () => performance.now();

async function openCamera(): Promise<void> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: 'user',
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30 },
    },
  });
  video.srcObject = stream;
  await video.play();
}
const isOpen = () =>
  (video.srcObject as MediaStream | null)?.getVideoTracks()[0]?.readyState === 'live';

const small = new OffscreenCanvas(16, 12).getContext('2d', { willReadFrequently: true });
/** How light the picture is, from 0 to 255. */
function lightNow(): number {
  if (small === null) return 0;
  small.drawImage(video, 0, 0, 16, 12);
  const { data } = small.getImageData(0, 0, 16, 12);
  let sum = 0;
  for (let at = 0; at < data.length; at += 4) sum += ((data[at] ?? 0) + (data[at + 1] ?? 0) + (data[at + 2] ?? 0)) / 3;
  return Math.round(sum / (data.length / 4));
}

let read = 0;
function onPicture(): void {
  video.requestVideoFrameCallback(onPicture);
  if (finder === undefined || video.readyState < 2) return;
  const at = clock();
  // The library asks for a time that only goes forward.
  if (at <= read) return;
  read = at;
  const found = finder.detectForVideo(video, at);
  rows.push(rowOf(at, found));
  points = found.faceLandmarks[0] ?? [];
  if (at - (light.at(-1)?.[0] ?? 0) > 1000) light.push([Math.round(at), lightNow()]);
  if (shows) drawFace();
}

/** Draws the face as the phone has it, in lines and as in a mirror. No picture of anybody is shown. */
function drawFace(): void {
  const pen = face.getContext('2d');
  const size = face.width;
  if (pen === null) return;
  pen.clearRect(0, 0, size, size);
  const { videoWidth: wide, videoHeight: high } = video;
  const scale = size / Math.min(wide, high);
  const x = (point: Point) => size / 2 - (point.x - 0.5) * wide * scale;
  const y = (point: Point) => size / 2 + (point.y - 0.5) * high * scale;
  pen.strokeStyle = '#8fc1ff';
  pen.lineWidth = 1.5;
  pen.beginPath();
  for (const [from, to] of lines) {
    const [one, other] = [points[from], points[to]];
    if (one === undefined || other === undefined) continue;
    pen.moveTo(x(one), y(one));
    pen.lineTo(x(other), y(other));
  }
  pen.stroke();
  const latest = rows.slice(-60);
  const there = latest.filter((row) => row.length > 1).length / Math.max(1, latest.length);
  id('sees').textContent =
    there > 0.95
      ? 'Jag ser dig. Sitt som när du kör.'
      : there > 0.3
        ? 'Jag tappar bort dig ibland. Vrid mobilen lite mot dig.'
        : 'Jag ser inget ansikte. Vrid mobilen mot dig.';
}

let speaks: SpeechSynthesisUtterance | undefined;
/** Says something aloud, and tells from when to when. A phone without the voice goes on by itself. */
async function say(words: string): Promise<Span> {
  const said = new SpeechSynthesisUtterance(words);
  said.lang = 'sv-SE';
  const voice = speechSynthesis.getVoices().find(({ lang }) => lang.toLowerCase().startsWith('sv'));
  if (voice !== undefined) said.voice = voice;
  // The browser forgets a voice that nobody holds on to, and then never says that it is done.
  speaks = said;
  let from = clock();
  await new Promise<void>((done) => {
    const late = setTimeout(done, 1000 + words.length * 95);
    said.onstart = () => {
      from = clock();
    };
    said.onend = said.onerror = () => {
      clearTimeout(late);
      done();
    };
    speechSynthesis.speak(said);
  });
  return { from, until: clock() };
}

const show = (name: string) => {
  for (const page of document.querySelectorAll<HTMLElement>('main > section')) page.hidden = page.id !== name;
  document.body.dataset['page'] = name;
};
const pressed = (name: string) =>
  new Promise<void>((done) => {
    id(name).addEventListener('click', () => { done(); }, { once: true });
  });

let awake: WakeLockSentinel | undefined;
async function stayAwake(): Promise<void> {
  awake = await navigator.wakeLock.request('screen').catch(() => undefined);
}
let away = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    away = true;
    return;
  }
  if (awake !== undefined) void stayAwake();
  // A phone that was locked on the way to the car has closed the camera.
  if (finder !== undefined && document.body.dataset['page'] === 'ready') {
    void (isOpen() ? video.play() : openCamera());
  }
});

const learned: Asked[] = [];
const asked: Asked[] = [];
let road: Span | undefined;

/** Asks for one look. When the camera or the page was away meanwhile, it asks again after a press. */
async function ask(place: Place, { kind, learns }: Part): Promise<void> {
  for (;;) {
    await pause(250 + Math.random() * 500);
    away = false;
    const still = kind === 'still';
    document.dispatchEvent(new CustomEvent('asked', { detail: { place, still } }));
    const { from } = await say(says[place]);
    await pause(time[place]);
    const until = clock();
    const pictures = rows.filter(([at = 0]) => at > from && at < until).length;
    if (!away && isOpen() && pictures > 12) {
      (learns ? learned : asked).push({ place, still, from: Math.round(from), until: Math.round(until) });
      // The practice says where one looks between two words. In the test it stands on the screen.
      if (learns && !still) await say('Och på vägen igen.');
      return;
    }
    await rest('Kameran var borta en stund. Fortsätt när du är redo.');
  }
}

async function rest(words: string): Promise<void> {
  id('rest-words').textContent = words;
  show('rest');
  await pressed('go-on');
  if (!isOpen()) await openCamera();
  await stayAwake();
  show('runs');
}

/** What the phone saw, by the head alone and by the head with the eyes. */
function sums() {
  const by = (way: By) => {
    const gain = way === 'head' ? 1 : gainOf(rows, learned);
    const ways = waysOf(rows, way, gain);
    const known: Known = knownFrom(ways, way === 'head' ? learned.filter(({ still }) => !still) : learned);
    const [natural, still] = [asked.filter((one) => !one.still), asked.filter((one) => one.still)];
    return {
      gain,
      known,
      natural: tableOf(ways, natural, known),
      still: tableOf(ways, still, known),
      never: road === undefined ? [] : looksIn(ways, road, known),
    };
  };
  return { head: by('head'), eyes: by('eyes') };
}

/** How many looks to a place one simple rule had right: over a shoulder, or not. */
const simple = (place: Place): number =>
  asked.filter((one) => one.place === place && !one.still && isOverShoulder(rows, one) === place.startsWith('blind')).length;

const made = new Date().toISOString();
let isShort = false;
const numbers = (sum?: ReturnType<typeof sums>) =>
  JSON.stringify({
    made,
    short: isShort,
    device: navigator.userAgent,
    camera: { wide: video.videoWidth, high: video.videoHeight },
    columns,
    learned,
    asked,
    road,
    sums: sum,
    light,
    rows,
  });

/** Sends the numbers to the computer that shows the page. */
const send = async (text: string): Promise<boolean> =>
  fetch('numbers', { method: 'POST', body: text })
    .then(({ ok }) => ok)
    .catch(() => false);

async function run(plan: Plan): Promise<void> {
  isShort = plan === short;
  shows = false;
  rows = [];
  light = [];
  await document.documentElement.requestFullscreen().catch(() => undefined);
  await stayAwake();
  show('runs');
  const parts = partsOf(plan);
  await say('Vi övar först. Jag säger ett ställe. Titta dit som när du kör, och sedan på vägen igen.');
  const still = 'Nu ska du bara titta med ögonen. Håll huvudet så stilla du kan.';
  const first = parts.findIndex(({ learns }) => !learns);
  for (const [index, part] of parts.entries()) {
    if (index > 0 && index < first) await say(still);
    if (index === first) {
      await say('Bra. Nu börjar testet. Titta som när du kör, och alltid på vägen tills jag säger ett nytt ställe.');
    }
    if (index > first) {
      const next = part.kind === 'still' ? still : '';
      void say(`Paus. Tryck på skärmen när du vill fortsätta. ${next}`);
      await rest(next === '' ? 'Nästa del är likadan.' : next);
      speechSynthesis.cancel();
      await pause(600);
    }
    for (const place of part.asks) await ask(place, part);
    void send(numbers());
  }
  const long = plan === short ? 'en stund' : plan === whole ? 'i två minuter' : 'i en minut';
  await say(`Sista delen. Titta nu bara på vägen ${long}, som när du kör rakt fram.`);
  await pause(1000);
  const from = Math.round(clock());
  document.dispatchEvent(new CustomEvent('asked', { detail: { place: 'ahead', still: false } }));
  await pause(plan.road * 1000);
  road = { from, until: Math.round(clock()) };
  void say('Klart. Tack.');
  await awake?.release().catch(() => undefined);
  awake = undefined;
  await document.exitFullscreen().catch(() => undefined);
  await finish();
}

async function finish(): Promise<void> {
  const sum = sums();
  const { natural, never } = sum.eyes;
  const cell = (words: string, kind = 'td') => {
    const made = document.createElement(kind);
    made.textContent = words;
    return made;
  };
  const all = (place: Place) => Object.values(natural[place]).reduce((total, count) => total + count, 0);
  id('table').replaceChildren(
    ...places.filter((place) => all(place) > 0).map((place) => {
      const line = document.createElement('tr');
      const right = (count: number) => `${String(count)} av ${String(all(place))}`;
      line.append(cell(names[place], 'th'), cell(right(natural[place][place])), cell(right(simple(place))));
      return line;
    }),
  );
  id('never').textContent =
    never.length === 0
      ? 'Medan du bara tittade på vägen trodde mobilen aldrig att du tittade bort.'
      : `Medan du bara tittade på vägen trodde mobilen ${String(never.length)} ${never.length === 1 ? 'gång' : 'gånger'} att du tittade bort.`;
  show('done');
  const text = numbers(sum);
  id('sent').textContent = 'Skickar siffrorna till datorn …';
  id('copy').onclick = () => {
    void navigator.clipboard.writeText(JSON.stringify(sum));
    id('copy').textContent = 'Kopierat';
  };
  while (!(await send(text))) {
    id('sent').textContent =
      'Datorn svarar inte. Låt sidan vara öppen, så skickas siffrorna när mobilen är på hemmanätet igen.';
    await pause(4000);
  }
  id('sent').textContent = 'Siffrorna är framme på datorn. Du kan stänga sidan.';
  document.body.dataset['sent'] = 'yes';
}

id('open').addEventListener('click', () => {
  const button = id<HTMLButtonElement>('open');
  button.disabled = true;
  // The first word has to come from a press, or the browser keeps the voice silent.
  speechSynthesis.getVoices();
  void (async () => {
    try {
      await openCamera();
      const seen = await finderOf('face', (share) => {
        button.textContent = `Hämtar … ${String(Math.round(share * 100))} %`;
      }, true);
      ({ finder, lines } = seen);
      shows = true;
      video.requestVideoFrameCallback(onPicture);
      show('ready');
    } catch (error) {
      const name = error instanceof DOMException ? error.name : '';
      id('trouble').textContent =
        name === 'NotAllowedError'
          ? 'Kameran är inte tillåten för den här sidan. Tillåt den i webbläsaren och försök igen.'
          : `Det gick inte att starta: ${String(error)}`;
      button.disabled = false;
      button.textContent = 'Försök igen';
    }
  })();
});
id('hear').addEventListener('click', () => {
  void say('Så här låter jag. Höj ljudet om du hör mig dåligt.');
});
id('try').addEventListener('click', () => { void run(short); });
const plan = new URLSearchParams(location.search).has('whole') ? whole : inCar;
if (plan === whole) id('long').textContent = 'tio minuter, med pauser';
id('start').addEventListener('click', () => { void run(plan); });
id('again').addEventListener('click', () => { location.reload(); });
if (!window.isSecureContext) id('trouble').textContent = 'Öppna sidan med https, annars får den inte använda kameran.';
show('first');
document.body.classList.add('ready');
