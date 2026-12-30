// The page of a lesson as a chapter of the book (S40, D-242). Jest lays nothing out, so
// the tests of the camera and of the spots say where the pictures stand, and a phone or a
// browser shows how it looks.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { StoredLesson } from '@teoriproffs/local-store';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { keptTogether } from '../../design/lineBreaks';
import preview from '../../dev/preview-release.json';
import { LanguageProvider } from '../../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../../test/device';
import { must } from '../../test/must';
import { takeOf } from '../take/takes';

import { chapterOf } from './chapter';
import { LessonBook } from './LessonBook';

const lessons = preview.lessons as unknown as StoredLesson[];
const lessonOf = (id: string) => must(lessons.find((lesson) => lesson.id === id));
const controls = lessonOf('se-b-lesson-controls');
const chapter = chapterOf(controls, 'sv');
const provisions = preview.provisions as unknown as Parameters<typeof LessonBook>[0]['provisions'];

/** A phone with a status bar and a gesture bar. */
const phone = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 28, bottom: 24, left: 0, right: 0 },
};

const opens = jest.fn();
const checks = jest.fn();

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  opens.mockClear();
  checks.mockClear();
});

const read = (lesson: StoredLesson) =>
  render(
    <SafeAreaProvider initialMetrics={phone}>
      <LanguageProvider>
        <LessonBook
          take={must(takeOf(lesson.id))}
          chapter={chapterOf(lesson, 'sv')}
          over="Kapitel 1 · Fordonskännedom"
          minutes="8 minuters läsning"
          quiet="5 frågor · ca 3 min"
          provisions={provisions}
          onOpenProvision={opens}
          onCheck={checks}
        />
      </LanguageProvider>
    </SafeAreaProvider>,
  );

describe('the page of a lesson (S40, D-242)', () => {
  beforeEach(async () => {
    await read(controls);
  });

  it('has a heading for the lesson, each part, each step and what to remember, in their order', () => {
    const headings = screen.getAllByRole('header').map(({ props }) => String(props.children));
    const titles = chapter.parts.flatMap(({ title, steps }) => [
      title.text,
      ...steps.flat().flatMap((step) => (step.title === undefined ? [] : [step.title.text])),
    ]);
    expect(headings).toEqual([chapter.title.text, ...titles, 'Kom ihåg'].map(keptTogether));
  });

  it('shows each advice in its card, and marks the sentences to take along', () => {
    const passages = chapter.parts.flatMap(({ steps }) => steps.flat());
    const cards = screen.getAllByTestId('advice-card');
    expect(cards).toHaveLength(passages.filter(({ kind }) => kind === 'advice').length);
    for (const card of cards) expect(within(card).getByText('Råd')).toBeOnTheScreen();
    expect(screen.getAllByTestId('key-line')).toHaveLength(2);
  });

  it('says each picture to a screen reader where it stands in the text', () => {
    const pictures = screen
      .getAllByRole('image')
      .map(({ props }) => String(props.accessibilityLabel));
    const scenes = chapter.parts.flatMap(({ scene }) => (scene === undefined ? [] : [scene]));
    expect(pictures).toEqual(
      scenes.filter(({ name }) => name !== 'lamp-symbols').map(({ alt }) => alt.text),
    );
  });

  it('keeps the sources in a small box at the end of each part, and opens the wording of one', async () => {
    const boxes = screen.getAllByTestId('source-box');
    expect(boxes).toHaveLength(chapter.parts.length);
    expect(screen.queryByTestId('sources-sheet')).toBeNull();
    await fireEvent.press(must(boxes[0]));
    await fireEvent.press(screen.getByTestId('source-trafikforordningen-4-10'));
    expect(opens).toHaveBeenCalledWith('trafikforordningen-4-10');
  });

  it('has the way to the check at the end, open for who scrolls there at once', async () => {
    expect(screen.getByText('5 frågor · ca 3 min')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('lesson-check'));
    expect(checks).toHaveBeenCalledTimes(1);
  });
});

describe('the rows of a lesson (S40, D-242)', () => {
  it('stand in a table when their names are words', async () => {
    await read(lessonOf('se-b-lesson-laws-of-motion'));
    const [speeds, roads] = screen.getAllByTestId('table-rows');
    expect(within(must(speeds)).getByLabelText('50 km/h: 15 + 13 = 28 meter')).toBeOnTheScreen();
    expect(within(must(roads)).getByLabelText('Is med sommardäck: 150 meter')).toBeOnTheScreen();
  });

  it('stand beside a round when they are letters', async () => {
    await read(controls);
    expect(screen.queryByTestId('table-rows')).toBeNull();
    expect(screen.getByLabelText(/^P: Parkering/u)).toBeOnTheScreen();
  });
});
