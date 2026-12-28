import { describe, expect, it } from 'vitest';

import { changed, inAllLanguages, removed } from './fixtures.ts';
import { formatProblem, validateContent } from './index.ts';

const definition = {
  kind: 'package',
  id: 'se-b',
  country: 'SE',
  licenceCategory: 'B',
  contentLanguages: ['sv', 'en', 'ar', 'so'],
  testAreas: [
    { id: 'area-1', name: inAllLanguages('Area 1') },
    { id: 'area-2', name: inAllLanguages('Area 2') },
  ],
  roadSignCategories: [
    {
      id: 'warning',
      name: inAllLanguages('Warning signs'),
      about: inAllLanguages('A triangle with a red border'),
      moment: 'moment-1',
      sign: 'sign-1',
    },
    {
      id: 'prohibitory',
      name: inAllLanguages('Prohibitory signs'),
      about: inAllLanguages('A circle with a red border'),
      sign: 'sign-2',
    },
  ],
  simulatorPlaces: [
    {
      id: 'crossings',
      name: inAllLanguages('Junctions'),
      about: inAllLanguages('With signs and without'),
      exercises: [
        { id: 'no-signs', name: inAllLanguages('No signs') },
        { id: 'left-turn', name: inAllLanguages('Left turn') },
      ],
    },
    { id: 'roundabouts', name: inAllLanguages('Roundabouts') },
  ],
  accidents: {
    year: 2025,
    source: {
      name: 'The authority',
      work: 'Road traffic injuries 2025',
      part: 'table 2.3',
      address: 'https://example.com/injuries',
      checkedOn: '2026-12-27',
    },
    places: [
      {
        place: 'crossings',
        where: inAllLanguages('at junctions'),
        says: inAllLanguages('Most died when somebody turned'),
        killed: 12,
        kinds: [
          { kind: 'turning', killed: 7, practise: ['left-turn', 'roundabouts'] },
          { kind: 'cyclist', killed: 5 },
        ],
      },
      {
        place: 'roundabouts',
        where: inAllLanguages('at roundabouts'),
        says: inAllLanguages('A roundabout is safer'),
        killed: 1,
      },
    ],
  },
  risks: {
    checkedOn: '2026-12-28',
    exercises: [
      { exercise: 'no-signs', killed: 43 },
      { exercise: 'left-turn', killed: 25 },
    ],
  },
  examFormat: {
    questions: 8,
    scored: 6,
    passMark: 5,
    timeLimitMinutes: 10,
    extendedTimeLimitsMinutes: [15, 18],
    questionsPerTestArea: { 'area-1': 4, 'area-2': 4 },
  },
};

function problems(input: unknown): string[] {
  return validateContent(input).problems.map(formatProblem);
}

describe('package definitions', () => {
  it('accept a complete definition', () => {
    expect(problems(definition)).toEqual([]);
  });

  it('require Swedish, the language of the originals, and each language once', () => {
    expect(problems(changed(definition, ['contentLanguages'], ['en', 'en']))).toEqual([
      'se-b: contentLanguages: must include Swedish, the language of the originals (SWR-CMS-036)',
      'se-b: contentLanguages: lists en twice (SWR-CMS-036)',
    ]);
  });

  it('check the shape of the free tier, and name its requirements (SWR-CMS-038, SWR-CMS-053)', () => {
    const freeTier = {
      practiceQuestions: ['q-1'],
      examQuestions: ['q-2', 'q-3'],
      examFormat: {
        questions: 2,
        scored: 2,
        passMark: 2,
        timeLimitMinutes: 2,
        questionsPerTestArea: { 'area-1': 1, 'area-2': 1 },
      },
    };
    const withFreeTier = { ...definition, freeTier };
    expect(problems(withFreeTier)).toEqual([]);
    expect(problems(changed(withFreeTier, ['freeTier', 'practiceQuestions'], []))).toEqual([
      'se-b: freeTier.practiceQuestions: needs at least one question (SWR-CMS-038)',
    ]);
    expect(problems(removed(withFreeTier, 'freeTier', 'examFormat', 'passMark'))).toEqual([
      'se-b: freeTier.examFormat.passMark: is required (SWR-CMS-053)',
    ]);
  });

  it('require the name of each test area in every content language', () => {
    expect(problems(removed(definition, 'testAreas', 1, 'name', 'so'))).toEqual([
      'se-b: testAreas[1].name.so: the name of test area area-2 lacks Somali (SWR-CMS-036)',
    ]);
  });

  it('TC-CMS-028 requires the name of each road sign category in every content language, and each category once', () => {
    expect(problems(removed(definition, 'roadSignCategories', 1, 'name', 'ar'))).toEqual([
      'se-b: roadSignCategories[1].name.ar: the name of road sign category prohibitory lacks Arabic (SWR-CMS-050)',
    ]);
    const twice = changed(definition, ['roadSignCategories', 1, 'id'], 'warning');
    expect(problems(twice)).toEqual([
      'se-b: roadSignCategories: lists warning twice (SWR-CMS-050)',
    ]);
    expect(problems(removed(definition, 'roadSignCategories', 0, 'id'))).toEqual([
      'se-b: roadSignCategories[0].id: is required (SWR-CMS-050)',
    ]);
  });

  it('TC-CMS-039 requires a description in every content language and a sign of each road sign category, and no moment', () => {
    expect(problems(removed(definition, 'roadSignCategories', 1, 'about'))).toEqual([
      'se-b: roadSignCategories[1].about: is required (SWR-CMS-063)',
    ]);
    expect(problems(removed(definition, 'roadSignCategories', 0, 'about', 'so'))).toEqual([
      'se-b: roadSignCategories[0].about.so: the description of road sign category warning lacks Somali (SWR-CMS-063)',
    ]);
    expect(problems(changed(definition, ['roadSignCategories', 0, 'moment'], 'Bends'))).toEqual([
      'se-b: roadSignCategories[0].moment: must be lowercase letters and digits, joined by single hyphens (SWR-CMS-064)',
    ]);
    expect(problems(removed(definition, 'roadSignCategories', 0, 'moment'))).toEqual([]);
    expect(problems(removed(definition, 'roadSignCategories', 1, 'sign'))).toEqual([
      'se-b: roadSignCategories[1].sign: is required (SWR-CMS-066)',
    ]);
  });

  it('keep the road sign categories in the order of the definition, and need none', () => {
    const read = validateContent(definition).content;
    expect(read?.kind === 'package' && read.roadSignCategories.map(({ id }) => id)).toEqual([
      'warning',
      'prohibitory',
    ]);
    const withoutSigns = validateContent(removed(definition, 'roadSignCategories'));
    expect(withoutSigns.problems).toEqual([]);
    expect(
      withoutSigns.content?.kind === 'package' && withoutSigns.content.roadSignCategories,
    ).toEqual([]);
  });

  it('TC-CMS-045 has the places of the simulator in order, each once, with a description when it has exercises', () => {
    // The statistics name places too, and have a test of their own.
    const plain = removed(removed(definition, 'accidents'), 'risks');
    const read = validateContent(plain).content;
    const places = read?.kind === 'package' ? read.simulatorPlaces : [];
    expect(
      places.map(({ id, exercises }) => [id, exercises.map((exercise) => exercise.id)]),
    ).toEqual([
      ['crossings', ['no-signs', 'left-turn']],
      ['roundabouts', []],
    ]);
    expect(problems(changed(plain, ['simulatorPlaces', 1, 'id'], 'crossings'))).toEqual([
      'se-b: simulatorPlaces: lists crossings twice (SWR-CMS-076)',
    ]);
    const twice = [{ id: 'left-turn', name: inAllLanguages('Left turn') }];
    const about = inAllLanguages('One lane and two');
    const other = { id: 'roundabouts', name: inAllLanguages('Roundabouts'), exercises: twice };
    expect(problems(changed(plain, ['simulatorPlaces', 1], { ...other, about }))).toEqual([
      'se-b: simulatorPlaces: lists exercise left-turn twice (SWR-CMS-076)',
    ]);
    expect(problems(removed(plain, 'simulatorPlaces', 0, 'about'))).toEqual([
      'se-b: simulatorPlaces[0].about: place crossings has exercises, but no description (SWR-CMS-076)',
    ]);
    expect(problems(removed(plain, 'simulatorPlaces', 0, 'exercises', 1, 'name'))).toEqual([
      'se-b: simulatorPlaces[0].exercises[1].name: is required (SWR-CMS-076)',
    ]);
    expect(problems(removed(plain, 'simulatorPlaces'))).toEqual([]);
    // The names may wait for their translation until a release holds a situation there.
    expect(problems(removed(plain, 'simulatorPlaces', 0, 'name', 'so'))).toEqual([]);
  });

  it('TC-CMS-054 have accident statistics that add up, for places and exercises of the simulator', () => {
    const read = validateContent(definition).content;
    const places = read?.kind === 'package' ? read.accidents?.places : undefined;
    expect(places?.map(({ place, killed, kinds }) => [place, killed, kinds.length])).toEqual([
      ['crossings', 12, 2],
      ['roundabouts', 1, 0],
    ]);
    expect(problems(removed(definition, 'accidents'))).toEqual([]);

    const at = ['accidents', 'places', 0];
    const wrong: [path: (string | number)[], value: unknown, problem: string][] = [
      [[...at, 'place'], 'town', 'places[0].place: names town, which is no place'],
      [[...at, 'place'], 'roundabouts', 'places: lists roundabouts twice'],
      [
        [...at, 'kinds', 0, 'practise'],
        ['u-turn'],
        'places[0].kinds: names u-turn, which is no exercise and no place',
      ],
      [[...at, 'kinds', 1, 'kind'], 'turning', 'places[0].kinds: lists turning twice'],
      [[...at, 'kinds', 0, 'killed'], 4, 'places[0].kinds: must have the most common kind first'],
      [[...at, 'killed'], 11, 'places[0].kinds: add up to 12, but only 11 died there'],
    ];
    for (const [path, value, problem] of wrong) {
      expect(problems(changed(definition, path, value))).toEqual([
        `se-b: accidents.${problem} (SWR-CMS-089)`,
      ]);
    }
    // Whoever reads the number has to be able to find it at its source.
    expect(problems(removed(definition, 'accidents', 'source', 'address'))).toEqual([
      'se-b: accidents.source.address: is required (SWR-CMS-089)',
    ]);
  });

  it('TC-CMS-058 have a number for the risk of every exercise of the simulator, and of nothing else', () => {
    const read = validateContent(definition).content;
    expect(read?.kind === 'package' ? read.risks?.exercises : undefined).toHaveLength(2);
    // A country without such numbers has no risks.
    expect(problems(removed(definition, 'risks'))).toEqual([]);

    const of = (value: unknown) => problems(changed(definition, ['risks', 'exercises'], value));
    const [first, second] = [
      { exercise: 'no-signs', killed: 43 },
      { exercise: 'left-turn', killed: 25 },
    ];
    const wrong: [exercises: unknown, problem: string][] = [
      [[first], 'has no number for exercise left-turn'],
      [[first, second, second], 'lists left-turn twice'],
      [
        [first, second, { exercise: 'crossings', killed: 1 }],
        'names crossings, which is no exercise',
      ],
    ];
    for (const [exercises, problem] of wrong) {
      expect(of(exercises)).toEqual([`se-b: risks.exercises: ${problem} (SWR-CMS-094)`]);
    }
    expect(of([first, { exercise: 'left-turn', killed: 2.5 }])).toEqual([
      'se-b: risks.exercises[1].killed: must be a whole number (SWR-CMS-094)',
    ]);
  });

  it('require the exam format to name exactly the test areas of the package', () => {
    const format = ['examFormat', 'questionsPerTestArea'];
    expect(problems(changed(definition, format, { 'area-1': 4, 'area-3': 4 }))).toEqual([
      'se-b: examFormat.questionsPerTestArea: has no number for test area area-2 (SWR-CMS-036)',
      'se-b: examFormat.questionsPerTestArea.area-3: names test area area-3, which the package does not have (SWR-CMS-036)',
    ]);
  });

  it('reject an unknown country code or licence category', () => {
    expect(problems(changed(definition, ['country'], 'Sweden'))).toEqual([
      'se-b: country: must be a two-letter country code, for example SE (SWR-CMS-036)',
    ]);
    expect(problems(changed(definition, ['licenceCategory'], 'b'))).toEqual([
      'se-b: licenceCategory: must be a licence category in capitals, for example B or AM (SWR-CMS-036)',
    ]);
  });
});
