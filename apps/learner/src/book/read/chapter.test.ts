import { describe, expect, it } from '@jest/globals';
import type { StoredLesson } from '@teoriproffs/local-store';

import preview from '../../dev/preview-release.json';
import { must } from '../../test/must';
import { takeOf } from '../take/takes';

import { chapterOf, type Passage } from './chapter';

const lessons = preview.lessons as unknown as StoredLesson[];
const controls = must(lessons.find(({ id }) => id === 'se-b-lesson-controls'));
const chapter = chapterOf(controls, 'sv');
const take = must(takeOf(controls.id));
const passages = chapter.parts.flatMap(({ opens, steps }) => [...opens, ...steps.flat()]);
const kinds = (kind: Passage['kind']) => passages.filter((passage) => passage.kind === kind);

describe('a lesson as a chapter of the book (S40, D-242)', () => {
  it('has a part for each heading, in their order', () => {
    expect(chapter.title.text).toBe('Bakom ratten');
    expect(chapter.parts.map(({ title }) => title.text)).toEqual([
      'Sitt rätt innan du kör',
      'Färgen visar hur allvarligt det är',
      'Tolv lampor att känna igen',
      'Vem växlar, du eller bilen?',
      'Bilen ska stå kvar när du går',
    ]);
    expect(chapter.remember).toHaveLength(4);
  });

  it('says every word of the lesson once', () => {
    const paragraphs = controls.blocks.flatMap((block) =>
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

  it('opens every step beside a picture with a title, and shows what is advice and what to take along', () => {
    for (const { steps } of chapter.parts)
      for (const step of steps) expect(step[0]?.title).toBeDefined();
    expect(kinds('advice')).toHaveLength(
      controls.blocks.filter((block) => block.type === 'paragraph' && block.advice === true).length,
    );
    expect(kinds('key').map(({ text }) => text.text)).toEqual([
      'Ett enda klick halverar nästan risken att dödas eller skadas svårt.',
      'Kör aldrig vidare med röd bromslampa.',
    ]);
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
        const rows = step.flatMap((passage) => passage.rows);
        expect(shots.steps[i]?.rows ?? []).toHaveLength(rows.length);
      });
    }
  });
});
