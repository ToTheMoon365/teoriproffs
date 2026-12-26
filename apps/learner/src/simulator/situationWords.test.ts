// What the app says of who drives first: whole sentences in every language, for
// everyone who can meet in a crossing (SWR-APP-365, SWR-APP-367, SWR-APP-368).
import { describe, expect, it } from '@jest/globals';
import {
  learner,
  RightOfWay,
  roads,
  type PrioritySign,
  type Road,
  type RoadUser,
  type RoadUserKind,
  type Signs,
} from '@teoriproffs/simulator';

import { createI18n } from '../i18n/i18n';
import { languages } from '../i18n/languages';

import { sectionsText, SituationWords, sourcesOf } from './situationWords';

const others = ['taxi', 'bus', 'truck', 'bike'] as const;

const comes = (kind: RoadUserKind, from: Road, to: Road): RoadUser => ({
  id: kind === 'car' ? learner : kind,
  kind,
  from,
  to,
});
const signs = (own: PrioritySign, other: PrioritySign): Signs => ({
  south: own,
  north: own,
  east: other,
  west: other,
});

function crossing(roadUsers: readonly RoadUser[], place: Signs = {}) {
  return new RightOfWay({ place: { signs: place, turned: 0 }, roadUsers });
}

/** The Swedish sentence of the only duty between two. */
function mistake(task: RightOfWay): string {
  const [duty] = task.duties;
  if (duty === undefined) throw new Error('Nobody yields in the crossing.');
  return new SituationWords(createI18n('sv').t, task).mistake(duty);
}

const you = comes('car', 'south', 'north');
const youLeft = comes('car', 'south', 'west');

describe('TC-APP-290 why someone had to wait', () => {
  it.each([
    [
      'the learner, for a vehicle from the right',
      crossing([you, comes('taxi', 'east', 'west')]),
      'Taxin kommer från höger. Du väjer för den.',
    ],
    [
      'the learner, for a cyclist from the right',
      crossing([you, comes('bike', 'east', 'west')]),
      'Cyklisten kommer från höger. Du väjer för cyklisten.',
    ],
    [
      'a vehicle, for the learner',
      crossing([you, comes('truck', 'west', 'east')]),
      'Du kommer från höger om lastbilen. Den väjer för dig.',
    ],
    [
      'a cyclist, for the learner',
      crossing([you, comes('bike', 'west', 'east')]),
      'Du kommer från höger om cyklisten. Cyklisten väjer för dig.',
    ],
    [
      'the learner, who turns left',
      crossing([youLeft, comes('bus', 'north', 'south')]),
      'Du svänger till vänster. Då väntar du på bussen, som kommer emot.',
    ],
    [
      'the learner, at the sign of a road that yields',
      crossing([you, comes('bus', 'east', 'west')], signs('B1', 'B4')),
      'Du har väjningsplikt. Bussen är på huvudled och kör först.',
    ],
    [
      'the learner, at a stop sign',
      crossing([you, comes('bus', 'east', 'west')], signs('B2', 'B4')),
      'Du har stopplikt. Bussen är på huvudled och kör först.',
    ],
    [
      'someone at a stop sign, for the learner on the main road',
      crossing([you, comes('taxi', 'east', 'west')], signs('B4', 'B2')),
      'Taxin har stopplikt. Du är på huvudled och kör först.',
    ],
  ])('says it of %s', (_, task, sentence) => {
    expect(mistake(task)).toBe(sentence);
  });
});

describe('TC-APP-291 what the page says of a right order', () => {
  const { t } = createI18n('sv');

  it('gives the reason of each place', () => {
    const task = crossing(
      [youLeft, comes('truck', 'north', 'south'), comes('taxi', 'east', 'west')],
      signs('B4', 'B2'),
    );
    const order = task.order ?? [];
    const words = new SituationWords(t, task);
    expect(order.map((id) => words.reason(id, order))).toEqual([
      'Lastbilen är på huvudled.',
      'Du svänger över mötande körfält.',
      'Taxin har stopplikt.',
    ]);
  });

  it('names the provisions in the order of the statute, each once', () => {
    const sources = sourcesOf(['leftTurn', 'rightHand', 'leftTurn']);
    expect(sources.map(({ section }) => section)).toEqual(['3 kap. 18 §', '3 kap. 24 §']);
    expect(
      sectionsText(
        sources.map(({ section }) => section),
        t('simulator.and'),
      ),
    ).toBe('3 kap. 18 § och 24 §');
    expect(sectionsText(['2 kap. 5 §', '3 kap. 18 §'], 'och')).toBe('2 kap. 5 § och 3 kap. 18 §');
  });
});

describe('SWR-APP-059 every sentence of the situations in every language', () => {
  const patterns: readonly Signs[] = [
    {},
    signs('B1', 'B4'),
    signs('B2', 'B4'),
    signs('B4', 'B1'),
    signs('B4', 'B2'),
  ];
  /** Everyone from another road than the learner, on every way out. */
  const comers = others.flatMap((kind) =>
    roads
      .filter((from) => from !== 'south')
      .flatMap((from) => roads.filter((to) => to !== from).map((to) => comes(kind, from, to))),
  );
  /** The learner meets each of them, and each of them meets the cyclist and the truck. */
  const scenes = patterns.flatMap((place) =>
    (['north', 'east', 'west'] as const).flatMap((to) =>
      comers.map((one) => {
        const second = one.kind === 'bike' ? 'truck' : 'bike';
        const from = roads.find((road) => road !== 'south' && road !== one.from) ?? 'north';
        const out = roads.find((road) => road !== from && road !== one.to) ?? 'south';
        return crossing([comes('car', 'south', to), one, comes(second, from, out)], place);
      }),
    ),
  );

  it.each(languages)('has no gap and no raw key in %s', (language) => {
    const { t } = createI18n(language);
    const said = new Set<string>();
    for (const task of scenes) {
      const words = new SituationWords(t, task);
      said.add(words.clue());
      for (const { user, id } of task.waiting) said.add(words.way(user)).add(words.name(id));
      for (const duty of task.duties) said.add(words.mistake(duty));
      const { order } = task;
      if (order !== undefined) for (const id of order) said.add(words.reason(id, order));
      const both = words.atOnce();
      if (both !== undefined) said.add(both);
      for (const duty of [undefined, ...task.duties]) {
        const { you: own, names, first, youWait, waits } = words.labels(duty);
        for (const word of [own, youWait, waits, ...Object.values(names), ...Object.values(first)])
          said.add(word);
      }
    }
    expect(said.size).toBeGreaterThan(80);
    expect(
      [...said].filter((text) => text.trim() === '' || /[{}]|simulator\./u.test(text)),
    ).toEqual([]);
  });
});
