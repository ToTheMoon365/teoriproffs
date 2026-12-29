import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { StoredLesson } from '@teoriproffs/local-store';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import preview from '../../dev/preview-release.json';
import { LanguageProvider } from '../../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../../test/device';
import { must } from '../../test/must';
import { endPicture, questionTake } from '../take/questions';

import { EndPage } from './EndPage';

const lessons = preview.lessons as unknown as StoredLesson[];
const lesson = must(lessons.find(({ id }) => id === 'se-b-lesson-controls'));
const provisions = preview.provisions as unknown as Parameters<typeof EndPage>[0]['provisions'];
const phone = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 28, bottom: 24, left: 0, right: 0 },
};
const again = jest.fn();

async function ends(missed: Parameters<typeof EndPage>[0]['missed']) {
  const isUnderstood = missed.length === 0;
  await render(
    <SafeAreaProvider initialMetrics={phone}>
      <LanguageProvider>
        <EndPage
          picture={{ ...must(endPicture(lesson, isUnderstood)), first: undefined }}
          over={{ text: lesson.title.sv, language: 'sv' }}
          state={isUnderstood ? 'understood' : 'partly understood'}
          word={isUnderstood ? 'Förstått' : 'Delvis förstått'}
          line="Så gick det."
          missed={missed}
          provisions={provisions}
          onOpenProvision={jest.fn()}
          again={{ label: 'Gör om kontrollen', length: '5 frågor · ca 3 min', onPress: again }}
          footer={null}
        />
      </LanguageProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  again.mockClear();
});

describe('the end of a check in the look of the book (S41, D-242)', () => {
  it('says the new state and how it went, and takes the check again', async () => {
    await ends([]);
    expect(screen.getByRole('header', { name: 'Förstått' })).toBeOnTheScreen();
    expect(screen.getByText('Så gick det.')).toBeOnTheScreen();
    expect(screen.queryByTestId('check-missed')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Gör om kontrollen' }));
    expect(again).toHaveBeenCalledTimes(1);
  });

  it('shows each question that the learner missed with its right answer and its sources', async () => {
    const missed = lesson.check.slice(0, 2);
    await ends(missed);
    const list = within(screen.getByTestId('check-missed'));
    for (const { text, options } of missed) {
      expect(list.getByText(text.sv)).toBeOnTheScreen();
      const right = must(options.find(({ correct }) => correct)).text.sv;
      expect(list.getByLabelText(`Rätt svar: ${right}`)).toBeOnTheScreen();
    }
    expect(list.getAllByTestId('source-box')).toHaveLength(missed.length);
  });

  it('lets the car drive off only when the learner has understood the moment', () => {
    const [away, home] = [true, false].map((is) => must(endPicture(lesson, is)));
    expect(must(away).shot.set).toBe('drives-off');
    expect(must(home).shot.set).toBe('seat');
    // The picture comes out of that of the last question, so its take has both.
    for (const { take, shot } of [must(away), must(home)]) {
      expect(must(take.sets[shot.set]).pictures[shot.picture]).toBeDefined();
      for (const set of Object.keys(questionTake.sets)) expect(take.sets[set]).toBeDefined();
    }
  });
});
