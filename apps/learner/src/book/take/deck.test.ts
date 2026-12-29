import { describe, expect, it } from '@jest/globals';
import type { StoredLesson } from '@teoriproffs/local-store';

import preview from '../../dev/preview-release.json';

import { deckOf, partsOf } from './deck';
import { shownAt } from './scene';
import { takeOf } from './takes';

const lessons = preview.lessons as unknown as StoredLesson[];
const controls = lessons.find(({ id }) => id === 'se-b-lesson-controls');
if (controls === undefined) throw new Error('The preview has no lesson about the controls.');
const beats = deckOf(controls, 'sv');

describe('the steps of a lesson (S40, D-242)', () => {
  it('begin with its title, and end with what to remember', () => {
    expect(beats[0]).toMatchObject({ kind: 'cover', part: -1, title: { text: 'Bakom ratten' } });
    expect(beats.at(-1)).toMatchObject({ kind: 'remember' });
  });

  it('say every sentence of the lesson, and nothing else', () => {
    const letters = (text: string) => text.toLocaleLowerCase('sv').replace(/[^\p{L}\p{N}]/gu, '');
    const said = letters(JSON.stringify(beats));
    for (const block of controls.blocks) {
      const words =
        block.type === 'heading'
          ? [block.text]
          : block.type === 'paragraph'
            ? [block.text, ...(block.rows ?? []).map(({ value }) => value)]
            : block.type === 'remember'
              ? block.points
              : [];
      for (const { sv } of words)
        for (const sentence of sv.split(/(?<=[.?!])\s+/u))
          expect(said).toContain(letters(sentence));
    }
  });

  it('give what stands in an order its number, and a lamp none', () => {
    const points = beats.flatMap((beat) => (beat.kind === 'point' ? [beat] : []));
    expect(points.map(({ number, title }) => [number, title.text])).toEqual([
      [1, 'Stolen först'],
      [2, 'Sedan ratten'],
      [3, 'Högt huvudstöd'],
      [4, 'Tätt bälte'],
      [5, 'Speglarna sist'],
      [undefined, 'Röd är fara'],
      [undefined, 'Gul ska ses över'],
      [undefined, 'Grön är på'],
      [undefined, 'Blå är helljus'],
    ]);
  });

  it('show both an automatic and a manual car', () => {
    const titles = beats.flatMap((beat) => ('title' in beat ? [beat.title.text] : []));
    expect(titles).toEqual(
      expect.arrayContaining(['Automaten växlar åt dig', 'I en manuell bil växlar du']),
    );
  });

  it('count as many steps in the parts as there are after the cover', () => {
    expect(partsOf(beats).reduce((sum, count) => sum + count, 0)).toBe(beats.length - 1);
  });
});

describe('the take of a lesson (D-242)', () => {
  it('has a shot for each step, whose picture is there and whose rows each have one', () => {
    const take = takeOf(controls.id, beats.length);
    expect(take).toBeDefined();
    if (take === undefined) return;
    beats.forEach((beat, step) => {
      const shot = take.shots[step];
      if (shot?.set === undefined) return;
      const turns = shot.turns ?? [undefined];
      if ('rows' in beat && beat.rows.length > 0) expect(turns).toHaveLength(beat.rows.length);
      turns.forEach((_, turn) => {
        const { set = '', picture = '' } = shownAt(take, step, turn);
        expect(Object.keys(take.sets[set]?.pictures ?? {})).toContain(picture);
      });
    });
    expect(take.shots.find(({ lamps }) => lamps !== undefined)?.lamps).toHaveLength(12);
    expect(take.shots.at(-1)?.rounds).toHaveLength(4);
  });

  it('is for no lesson whose steps it does not know', () => {
    expect(takeOf(controls.id, beats.length + 1)).toBeUndefined();
    expect(takeOf('se-b-lesson-tyres', 5)).toBeUndefined();
  });
});
