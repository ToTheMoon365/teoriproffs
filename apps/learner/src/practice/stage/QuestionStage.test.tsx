// A question on its card, in practice (S07), in an exam (S12) and in its review
// (S15).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { StoredQuestion } from '@teoriproffs/local-store';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { useState, type ComponentProps } from 'react';
import { Text } from 'react-native';

import * as images from '../../content/images';
import { LanguageProvider } from '../../i18n/LanguageProvider';
import type { Language } from '../../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../../test/device';
import {
  fixtureImages,
  questionWithImage,
  questionWithImageOptions,
  questionWithTwoOptions,
} from '../../test/questions';

import { QuestionStage, type Asked } from './QuestionStage';
import { examSuit, practiceSuit } from './suits';

const page: Omit<ComponentProps<typeof QuestionStage>, 'pages' | 'number' | 'suit'> = {
  corner: () => null,
  notice: undefined,
  width: 390,
  onSelect: () => undefined,
  onOpenImage: () => undefined,
  onScrolled: () => undefined,
};

const asked = (question: StoredQuestion, more: Partial<Asked> = {}): Asked => ({
  number: 1,
  question,
  language: 'sv',
  selected: undefined,
  answered: undefined,
  ...more,
});

/** The question with the selection kept in state, as the session keeps it. */
function Selectable({ question, language }: { question: StoredQuestion; language: Language }) {
  const [selected, setSelected] = useState<string>();
  return (
    <QuestionStage
      {...page}
      suit={practiceSuit}
      pages={[asked(question, { language, selected })]}
      number={1}
      onSelect={setSelected}
    />
  );
}

async function renderQuestion(question: StoredQuestion, language: Language = 'sv') {
  await render(
    <LanguageProvider>
      <Selectable question={question} language={language} />
    </LanguageProvider>,
  );
}

/** The question once its answer shows, which was left without one when `answered` is undefined. */
async function renderAnswered(answered: string | undefined, onOpenImage = jest.fn()) {
  await render(
    <LanguageProvider>
      <QuestionStage
        {...page}
        suit={examSuit}
        pages={[asked(questionWithImage, { answered, revealed: true })]}
        number={1}
        onOpenImage={onOpenImage}
      />
    </LanguageProvider>,
  );
  return onOpenImage;
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  jest
    .spyOn(images, 'imageXml')
    .mockImplementation((packageId, file) => fixtureImages[packageId]?.[file]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const junction = 'En korsning utan vägmärken. En bil kommer från höger.';

describe('question screen (SWR-APP-003)', () => {
  it('TC-APP-002 shows the text, the image and all four options of a question with an image', async () => {
    await renderQuestion(questionWithImage);

    expect(
      screen.getByRole('header', { name: 'Vem ska släppa fram vem i korsningen på bilden?' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('question-image')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: junction })).toBeOnTheScreen();
    expect(
      screen.getAllByRole('radio').map((option) => option.props.accessibilityLabel as string),
    ).toEqual(['Bilen från höger', 'Du', 'Den som kör fortast', 'Ingen']);
  });

  it('TC-APP-002 shows the text and both options of a question without an image', async () => {
    await renderQuestion(questionWithTwoOptions);

    expect(
      screen.getByRole('header', { name: 'Ska du hålla ett längre avstånd när det regnar?' }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('question-media')).not.toBeOnTheScreen();
    // Hills of paper keep the place of its picture, and screen readers skip them.
    expect(
      screen.getByTestId('question-placeholder', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('TC-APP-002 keeps exactly one option selected', async () => {
    await renderQuestion(questionWithImage);

    await fireEvent.press(screen.getByRole('radio', { name: 'Du' }));
    expect(screen.getByRole('radio', { name: 'Du' })).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Ingen' }));
    expect(screen.getByRole('radio', { name: 'Ingen' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Du' })).not.toBeChecked();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  });

  it('shows the question in the content language, right to left in Arabic', async () => {
    await renderQuestion(questionWithImage, 'ar');

    const text = screen.getByRole('header', {
      name: 'من يجب أن يفسح الطريق لمن عند التقاطع في الصورة؟',
    });
    expect(text).toHaveStyle({ writingDirection: 'rtl' });
  });
});

describe('questions beside the one that shows (WP-258)', () => {
  it('lets only the one that shows take a tap and be read', async () => {
    const select = jest.fn();
    await render(
      <LanguageProvider>
        <QuestionStage
          {...page}
          suit={practiceSuit}
          pages={[asked(questionWithImage), asked(questionWithTwoOptions, { number: 2 })]}
          number={1}
          onSelect={select}
        />
      </LanguageProvider>,
    );

    // Screen readers find the four options of the first question only.
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    const beside = screen.getByTestId(`question-${questionWithTwoOptions.id}`, {
      includeHiddenElements: true,
    });
    expect(beside).toHaveProp('pointerEvents', 'none');
    const [option] = within(beside).getAllByRole('radio', { includeHiddenElements: true });
    if (option === undefined) throw new Error('It has no option.');
    // A finger that was down as the question changed.
    await fireEvent.press(option);
    expect(select).not.toHaveBeenCalled();
  });

  it('puts what stands over the foot with each question, and shows that of the one that shows', async () => {
    await render(
      <LanguageProvider>
        <QuestionStage
          {...page}
          suit={examSuit}
          pages={[
            asked(questionWithImage, { answered: 'a', revealed: true }),
            asked(questionWithTwoOptions, { number: 2, revealed: true }),
          ]}
          number={1}
          over={{ foot: 60, panel: ({ number }) => <Text>{`Förklaring ${String(number)}`}</Text> }}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText('Förklaring 1')).toBeOnTheScreen();
    expect(screen.queryByText('Förklaring 2')).toBeNull();
    expect(screen.getByText('Förklaring 2', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('images (SWR-APP-003, SWR-APP-004, ADR-011)', () => {
  it('opens the image in full screen when the learner taps it', async () => {
    const openImage = await renderAnswered('b');

    const image = screen.getByRole('imagebutton', { name: junction });
    expect(image).toHaveProp('accessibilityHint', 'Öppnar bilden i helskärm, där du kan zooma in.');
    await fireEvent.press(image);
    expect(openImage).toHaveBeenCalledTimes(1);
  });

  it('draws the images of image options, with their text alternatives as labels', async () => {
    await renderQuestion(questionWithImageOptions);

    expect(screen.getByTestId('option-a-image')).toBeOnTheScreen();
    expect(screen.getByTestId('option-b-image')).toBeOnTheScreen();
    expect(
      screen.getAllByRole('radio').map((option) => option.props.accessibilityLabel as string),
    ).toEqual(['Stopp', 'Väjningsplikt']);
  });

  it('lets the text alternative stand in when the build lacks the image', async () => {
    jest.spyOn(images, 'imageXml').mockReturnValue(undefined);
    await renderQuestion(questionWithImage);

    expect(screen.getByTestId('question-image-missing')).toBeOnTheScreen();
    expect(screen.getByText(junction)).toBeOnTheScreen();
  });
});

describe('feedback marks (SWR-APP-005)', () => {
  it('marks the chosen wrong option and the correct option with an icon and a text', async () => {
    await renderAnswered('a');

    expect(screen.getByRole('radio', { name: 'Bilen från höger, Ditt svar' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeDisabled();
    expect(screen.getByTestId('option-a-wrong', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('option-b-right', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('option-c-closed', { includeHiddenElements: true })).toBeTruthy();
  });

  it('lets the own answer stand first in a review, and then the right one', async () => {
    await renderAnswered('c');

    expect(
      screen.getAllByRole('radio').map((option) => option.props.accessibilityLabel as string),
    ).toEqual(['Den som kör fortast, Ditt svar', 'Du, Rätt svar', 'Bilen från höger', 'Ingen']);
  });

  it('marks only the correct option when the answer was right', async () => {
    await renderAnswered('b');

    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeOnTheScreen();
    expect(screen.queryByText('Ditt svar')).not.toBeOnTheScreen();
  });

  it('TC-APP-209 marks only the correct option of a question that the learner left without an answer', async () => {
    await renderAnswered(undefined);

    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeDisabled();
    expect(screen.queryByText('Ditt svar')).not.toBeOnTheScreen();
    expect(screen.getByTestId('option-a-closed', { includeHiddenElements: true })).toBeTruthy();
  });
});
