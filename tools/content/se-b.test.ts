// Keeps the car B package in content/se-b valid while it grows (WP-019).
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { formatProblem, formatSourceReference } from '@teoriproffs/content-schema';
import { riskGrade, type RiskGrade } from '@teoriproffs/core';
import { ordersOf, playOrder, RightOfWay } from '@teoriproffs/simulator';
import { describe, expect, it } from 'vitest';

import { readContentFiles, readPackageFolder } from './folder.ts';
import { previewDraftsFolder } from './preview.ts';

const folder = path.resolve(import.meta.dirname, '../../content/se-b');
const { content, problems } = readPackageFolder(folder);

describe('the car B package', () => {
  it('passes the content checks in every file', () => {
    expect(problems.map(formatProblem)).toEqual([]);
    expect(content?.definition.id).toBe('se-b');
  });

  it('has the exam format of SWR-CMS-006 with the extended time limits of SWR-CMS-008', () => {
    expect(content?.definition.examFormat).toMatchObject({
      questions: 70,
      scored: 65,
      passMark: 52,
      timeLimitMinutes: 50,
      extendedTimeLimitsMinutes: [75, 90],
    });
  });

  it('TC-APP-426 grades the risk of a bend and of overtaking highest, and that of the roundabouts lowest', () => {
    const { risks, simulatorPlaces = [] } = content?.definition ?? {};
    const graded = (grade: RiskGrade) =>
      risks?.exercises
        .filter(({ killed }) => riskGrade(killed) === grade)
        .map(({ exercise }) => exercise);
    const exercises = simulatorPlaces.flatMap((place) => place.exercises);
    expect(graded(3)).toEqual(['bend', 'overtaking']);
    expect(graded(1)).toEqual(['one-lane', 'ring-walkers']);
    expect(graded(2)).toHaveLength(exercises.length - 4);
  });

  it("records the check of the exam format against Trafikverket's pages (SWR-CMS-007)", () => {
    expect(content?.definition.examFormatCheck?.sources).toEqual([
      'https://www.trafikverket.se/korkort/korkortsprov/personbil-och-latt-lastbil/kunskapsprov-b/',
      'https://www.trafikverket.se/korkort/ta-korkort/anpassade-teoriprov/',
    ]);
  });

  it('has the free tier of SWR-CMS-054: five practice questions, and a free exam of ten others', () => {
    const { freeTier, testAreas = [] } = content?.definition ?? {};
    const areaOf = new Map(
      (content?.items ?? []).flatMap((item) =>
        item.kind === 'question' ? [[item.id, item.testArea] as const] : [],
      ),
    );
    const perArea = (ids: readonly string[] = []) =>
      testAreas.map(({ id }) => ids.filter((question) => areaOf.get(question) === id).length);
    expect(perArea(freeTier?.practiceQuestions)).toEqual([1, 1, 1, 1, 1]);
    expect(perArea(freeTier?.examQuestions)).toEqual([2, 2, 2, 2, 2]);
    expect(
      new Set([...(freeTier?.practiceQuestions ?? []), ...(freeTier?.examQuestions ?? [])]).size,
    ).toBe(15);
    expect(freeTier?.examFormat).toMatchObject({
      questions: 10,
      scored: 10,
      passMark: 8,
      timeLimitMinutes: 7,
      extendedTimeLimitsMinutes: [11, 13],
    });
  });

  it('has free questions that a learner can answer without a picture, with an explanation of every option', () => {
    const free = new Set([
      ...(content?.definition.freeTier?.practiceQuestions ?? []),
      ...(content?.definition.freeTier?.examQuestions ?? []),
    ]);
    const lacking = (content?.items ?? []).flatMap((item) =>
      item.kind === 'question' &&
      free.has(item.id) &&
      item.options.some(({ explanation }) => explanation === undefined)
        ? [item.id]
        : [],
    );
    expect(lacking).toEqual([]);
  });

  it('has the wording of every provision that an item cites', () => {
    const provisions = new Set(content?.provisions.map(formatSourceReference));
    const missing = (content?.items ?? []).flatMap((item) =>
      item.sources
        .map(formatSourceReference)
        .filter((source) => !provisions.has(source))
        .map((source) => `${item.id}: ${source}`),
    );
    expect(missing).toEqual([]);
  });

  it('records a passed check of the Swedish text against every cited provision, in each item that AI wrote or that is past draft', () => {
    // The PO's own bank comes in as drafts that people wrote, and each of its
    // questions is checked against its provisions when it is verified (D-174,
    // SWR-CMS-026). What AI writes is checked before it comes in, apart from the
    // drafts of the road signs and of the lessons, whose checks are work packages
    // of their own (D-195, D-241).
    const waits = new Set(['road-sign', 'lesson']);
    const checked = (content?.items ?? []).filter(
      (item) => (item.origin.ai && !waits.has(item.kind)) || item.state !== 'draft',
    );
    const unchecked = checked.flatMap((item) =>
      item.sources
        .map(formatSourceReference)
        .filter(
          (source) =>
            !item.verifications.some(
              (record) =>
                record.version === item.version &&
                record.language === 'sv' &&
                record.against === source &&
                record.result === 'passed',
            ),
        )
        .map((source) => `${item.id}: ${source}`),
    );
    expect(unchecked).toEqual([]);
  });
});

describe('the road signs of car B (WP-154)', () => {
  const items = content?.items ?? [];
  const signs = items.flatMap((item) => (item.kind === 'road-sign' ? [item] : []));
  const categories = content?.definition.roadSignCategories ?? [];

  it('has the warning signs first, which are free (D-193), and enough names in every category for four choices', () => {
    expect(categories[0]?.id).toBe('warning');
    const names = categories.map(
      ({ id }) =>
        new Set(signs.filter(({ category }) => category === id).map(({ name }) => name.sv)).size,
    );
    expect(Math.min(...names)).toBeGreaterThanOrEqual(4);
  });

  it('has each code, picture and meaning once, and names each sign after its code', () => {
    for (const of of [
      signs.map(({ code }) => code),
      signs.map(({ image }) => image),
      signs.map(({ meaning }) => meaning.sv),
    ]) {
      expect(new Set(of).size).toBe(signs.length);
    }
    const misnamed = signs.filter(({ id, code }) => id !== `se-b-sign-${code.toLowerCase()}`);
    expect(misnamed.map(({ id }) => id)).toEqual([]);
  });

  it('keeps each meaning short enough for the sheet of the sign', () => {
    const long = signs.filter(({ meaning }) => meaning.sv.length > 150);
    expect(long.map(({ id }) => id)).toEqual([]);
  });

  it('describes each category in one or two sentences that fit on a row of a phone each', () => {
    const rows = categories.map(({ about }) => about.sv.split(/(?<=\.) /));
    expect(rows.filter((sentences) => sentences.length < 1 || sentences.length > 2)).toEqual([]);
    expect(rows.flat().filter((sentence) => sentence.length > 43)).toEqual([]);
  });

  it('names two easily confused signs once, and a moment of the package for every category', () => {
    const pairs = signs.flatMap(({ id, similar }) => similar.map((other) => [id, other].sort()));
    expect(new Set(pairs.map(String)).size).toBe(pairs.length);
    const moments = new Set(items.flatMap(({ kind, id }) => (kind === 'moment' ? [id] : [])));
    expect(categories.filter(({ moment }) => !moments.has(moment ?? ''))).toEqual([]);
  });
});

describe('the moments of car B and their course plan (WP-124)', () => {
  const items = content?.items ?? [];
  const moments = items.flatMap((item) => (item.kind === 'moment' ? [item] : []));
  const questions = items.flatMap((item) => (item.kind === 'question' ? [item] : []));
  const coursePlan = content?.coursePlan;

  it('has the course plan of TSFS 2011:20 with its 50 goals, and a moment for each goal (SWR-CMS-056, SWR-CMS-057)', () => {
    expect(coursePlan).toMatchObject({ id: 'se-b-course-plan', number: 'TSFS 2011:20' });
    expect(coursePlan?.goals).toHaveLength(50);
    const covered = new Set(moments.flatMap(({ goals }) => goals));
    expect(coursePlan?.goals.map(({ id }) => id).filter((goal) => !covered.has(goal))).toEqual([]);
  });

  it('cites the section of TSFS 2011:20 that holds each goal of a moment', () => {
    const sections = new Map(coursePlan?.goals.map(({ id, section }) => [id, section]));
    const uncited = moments.flatMap((moment) =>
      moment.goals
        .filter(
          (goal) =>
            !moment.sources.some(
              ({ number, section }) => number === 'TSFS 2011:20' && section === sections.get(goal),
            ),
        )
        .map((goal) => `${moment.id}: ${goal}`),
    );
    expect(uncited).toEqual([]);
  });

  it('puts the knowledge point of every question into exactly one moment of its test area (SWR-CMS-011)', () => {
    const misplaced = questions.flatMap((question) => {
      const holders = moments.filter(({ knowledgePoints }) =>
        knowledgePoints.includes(question.knowledgePoint),
      );
      const [holder] = holders;
      return holders.length === 1 && holder?.testArea === question.testArea
        ? []
        : [`${question.id}: ${question.knowledgePoint}`];
    });
    expect(misplaced).toEqual([]);
  });

  it('gives each moment a place of its own in the plan and in the book of its test area (SWR-CMS-055)', () => {
    const places = (list: number[]): number[] => [...list].sort((a, b) => a - b);
    const oneTo = (count: number): number[] => Array.from({ length: count }, (_, i) => i + 1);
    expect(places(moments.map(({ plan }) => plan))).toEqual(oneTo(moments.length));
    for (const area of content?.definition.testAreas ?? []) {
      const book = moments.filter(({ testArea }) => testArea === area.id).map(({ book }) => book);
      expect(book.length).toBeGreaterThan(0);
      expect(places(book)).toEqual(oneTo(book.length));
    }
  });
});

describe('the lessons of car B (WP-129)', () => {
  const lessons = (content?.items ?? []).flatMap((item) => (item.kind === 'lesson' ? [item] : []));
  // The first lessons of 2026 have no headings, and get the new form with their chapters.
  const written = lessons.filter(({ blocks }) => blocks.some(({ type }) => type === 'heading'));
  const pictures = path.resolve(import.meta.dirname, '../../apps/learner/assets/book');
  const scenesOf = (lesson: (typeof lessons)[number]): string[] =>
    lesson.blocks.flatMap((block) => (block.type === 'scene' ? [block.scene] : []));

  it('teach every moment of the car and how one manoeuvres it, the first chapter of the book', () => {
    const chapter = (content?.items ?? []).flatMap((item) =>
      item.kind === 'moment' && item.testArea === 'vehicle-and-manoeuvring' ? [item.id] : [],
    );
    expect(chapter).toHaveLength(13);
    const taught = new Set(written.map(({ moment }) => moment));
    expect(chapter.filter((moment) => !taught.has(moment))).toEqual([]);
  });

  /** The files of the app that say which pictures follow a lesson as one reads it (D-242). */
  const takes = globSync('src/book/take/*.ts', { cwd: path.join(pictures, '../..') })
    .filter((file) => !file.endsWith('.test.ts'))
    .map((file) => readFileSync(path.join(pictures, '../..', file), 'utf8'))
    .join('\n');

  it('TC-CMS-063 show pictures of the book that the app has, each at most 130 kB', () => {
    const isDrawn = (scene: string) => existsSync(path.join(pictures, `${scene}.webp`));
    const isFollowed = (scene: string) => new RegExp(`^ +'?${scene}'?: `, 'm').test(takes);
    const missing = written.flatMap((lesson) => [
      ...scenesOf(lesson).filter((scene) => !isFollowed(scene) && !isDrawn(scene)),
      ...lesson.check.flatMap(({ scene }) =>
        scene === undefined || isDrawn(scene.scene) ? [] : [scene.scene],
      ),
    ]);
    expect(missing).toEqual([]);
    const heavy = globSync('**/*.webp', { cwd: pictures }).filter(
      (file) => statSync(path.join(pictures, file)).size > 130_000,
    );
    expect(heavy).toEqual([]);
  });

  it('TC-CMS-063 ask every check question with a picture, and no two of a lesson with the same one', () => {
    const wrong = written.flatMap(({ id, check }) => {
      const shown = check.map(({ scene, picture }) => scene?.scene ?? picture?.file);
      return shown.includes(undefined) || new Set(shown).size < shown.length ? [id] : [];
    });
    expect(wrong).toEqual([]);
  });

  it('TC-CMS-063 point only at numbers that a picture of the lesson has', () => {
    const wrong = written.flatMap((lesson) => {
      let numbers = 0;
      return lesson.blocks.flatMap((block) => {
        if (block.type === 'heading') numbers = 0;
        if (block.type === 'scene')
          numbers = Math.max(
            numbers,
            ...[...block.alt.sv.matchAll(/\((\d)\)/g)].map(([, n]) => Number(n)),
          );
        if (block.type !== 'paragraph') return [];
        const texts = [
          block.text,
          ...(block.points ?? []),
          ...(block.rows ?? []).flatMap(({ name, value }) => [name, value]),
        ];
        return texts.flatMap(({ sv }) =>
          [...sv.matchAll(/\((\d)\)/g)]
            .filter(([, n]) => Number(n) > numbers)
            .map(() => `${lesson.id}: ${sv}`),
        );
      });
    });
    expect(wrong).toEqual([]);
  });
});

describe('the traffic situations that wait for their check (WP-127, WP-106)', () => {
  const drafts = readContentFiles(previewDraftsFolder);
  const situations = drafts.items.flatMap((item) => (item.kind === 'situation' ? [item] : []));

  it('pass the content checks, and are drafts that nobody has verified', () => {
    expect(drafts.problems.map(formatProblem)).toEqual([]);
    expect(situations).toHaveLength(drafts.items.length);
    expect(new Set(situations.map(({ state }) => state))).toEqual(new Set(['draft']));
    expect(situations.flatMap(({ verifications }) => verifications)).toEqual([]);
    const own = new Set(content?.items.map(({ id }) => id));
    expect(situations.filter(({ id }) => own.has(id))).toEqual([]);
  });

  it('fill each exercise of the places that are built, numbered from 1 and named after it', () => {
    const places = content?.definition.simulatorPlaces ?? [];
    const numbers = places.map(({ exercises }) =>
      exercises.map(({ id }) =>
        situations
          .filter(({ exercise }) => exercise === id)
          .map(({ number }) => number)
          .sort((one, other) => one - other),
      ),
    );
    const oneTo = (count: number): number[] => Array.from({ length: count }, (_, i) => i + 1);
    const [crossings, countryRoad, motorway] = [
      [9, 8, 5, 6, 8, 5, 8],
      [2, 1, 2, 5, 2, 2, 6, 6, 1],
      [4, 3, 2, 2, 2],
    ].map((counts) => counts.map(oneTo));
    const roundabouts = [oneTo(10), oneTo(5)];
    expect(numbers).toEqual([crossings, roundabouts, [], countryRoad, motorway, []]);
    const misnamed = situations.filter(
      ({ id, exercise, number }) => id !== `se-b-situation-${exercise}-${String(number)}`,
    );
    expect(misnamed.map(({ id }) => id)).toEqual([]);
  });

  it('belong to a moment, cite a wording of the package, and say the scene in a line that names no vehicle that can be another one', () => {
    const points = new Set(
      content?.items.flatMap((item) => (item.kind === 'moment' ? item.knowledgePoints : [])),
    );
    const provisions = new Set(content?.provisions.map(formatSourceReference));
    const faults = situations.filter(
      ({ knowledgePoint, sources, summary, task }) =>
        !points.has(knowledgePoint) ||
        !sources.every((source) => provisions.has(formatSourceReference(source))) ||
        summary.sv.length > 42 ||
        (task === 'road' ? /taxi|buss/i : /taxi|buss|lastbil/i).test(summary.sv),
    );
    expect(faults.map(({ id }) => id)).toEqual([]);
  });

  it('TC-APP-344 play a right order in at most 9 seconds', () => {
    const long = situations.flatMap((situation) => {
      if (situation.task !== 'order') return [];
      const task = new RightOfWay(situation);
      return ordersOf(task.waiting.map(({ id }) => id))
        .filter((order) => task.mistakeIn(order) === undefined)
        .map((order) => ({ id: situation.id, through: playOrder(task, order).through }))
        .filter(({ through }) => through > 9);
    });
    expect(long).toEqual([]);
  });
});
