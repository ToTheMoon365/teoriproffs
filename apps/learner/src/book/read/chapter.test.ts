import { describe, expect, it } from '@jest/globals';

import preview from '../../dev/preview-release.json';
import { drawnLessons } from '../../test/drawnLessons';
import { must } from '../../test/must';

import { areLetters, chapterOf, type Chapter, type Passage } from './chapter';

const passagesOf = ({ parts }: Chapter): readonly Passage[] =>
  parts.flatMap(({ opens, steps }) => [...opens, ...steps.flat()]);

describe('the first chapter of the book (S40, D-242)', () => {
  const first = drawnLessons.find(({ lesson }) => lesson.id === 'se-b-lesson-controls');
  const chapter = chapterOf(must(first).lesson, 'sv');

  it('has a part for each heading, in their order, and what to take along', () => {
    expect(chapter.title.text).toBe('Bakom ratten');
    expect(chapter.parts.map(({ title }) => title.text)).toEqual([
      'Sitt rätt innan du kör',
      'Färgen visar hur allvarligt det är',
      'Tolv lampor att känna igen',
      'Vem växlar, du eller bilen?',
      'Bilen ska stå kvar när du går',
    ]);
    expect(chapter.remember).toHaveLength(4);
    const keys = passagesOf(chapter).filter(({ kind }) => kind === 'key');
    expect(keys.map(({ text }) => text.text)).toEqual([
      'Ett enda klick halverar nästan risken att dödas eller skadas svårt.',
      'Kör aldrig vidare med röd bromslampa.',
    ]);
  });
});

describe.each(drawnLessons)('$name as a chapter of the book (S40, D-242)', ({ lesson, take }) => {
  const chapter = chapterOf(lesson, 'sv');
  const passages = passagesOf(chapter);

  it('says every word of the lesson once', () => {
    const paragraphs = lesson.blocks.flatMap((block) =>
      block.type === 'paragraph' ? [block] : [],
    );
    expect(passages.map(({ text }) => text.text)).toEqual(paragraphs.map(({ text }) => text.sv));
    expect(passages.flatMap(({ title }) => (title === undefined ? [] : [title.text]))).toEqual(
      paragraphs.flatMap(({ title }) => (title === undefined ? [] : [title.sv])),
    );
    expect(passages.flatMap(({ rows }) => rows.map(({ line }) => line.text))).toEqual(
      paragraphs.flatMap(({ rows }) => (rows ?? []).map(({ value }) => value.sv)),
    );
  });

  it('shows every road sign of the lesson with the words that speak of it', () => {
    expect(passages.flatMap(({ signs }) => signs)).toEqual(
      lesson.blocks.flatMap((block) => (block.type === 'signs' ? block.signs : [])),
    );
  });

  it('opens every step beside a picture with a title, and shows what is advice', () => {
    for (const { steps } of chapter.parts)
      for (const step of steps) expect(step[0]?.title).toBeDefined();
    expect(passages.filter(({ kind }) => kind === 'advice')).toHaveLength(
      lesson.blocks.filter((block) => block.type === 'paragraph' && block.advice === true).length,
    );
  });

  it('tells the sources of each part once, and the device has the wording of each', () => {
    for (const { sources } of chapter.parts) {
      const cited = sources.map(({ name, number, section }) => [name, number, section].join(' '));
      expect(cited.length).toBeGreaterThan(0);
      expect(new Set(cited).size).toBe(cited.length);
      for (const { name, number, section } of sources)
        expect(preview.provisions).toContainEqual(
          expect.objectContaining({ name, number, section }),
        );
    }
  });

  it('has a picture for every step and every letter, and a lamp for every row about one', () => {
    for (const { scene, steps } of chapter.parts) {
      const { name } = must(scene);
      const lamps = take.lamps[name];
      if (lamps !== undefined) {
        expect(steps.flat().flatMap(({ rows }) => rows)).toHaveLength(lamps.length);
        continue;
      }
      const shots = must(take.scenes[name]);
      expect(shots.steps).toHaveLength(steps.length);
      steps.forEach((step, i) => {
        // One reads a table at once, so its rows share the picture of the step.
        const letters = step.flatMap(({ rows }) => (areLetters(rows) ? rows : []));
        expect(shots.steps[i]?.rows ?? []).toHaveLength(letters.length);
      });
    }
  });
});
