import type { InstalledRelease } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';

import type { Offer } from '../../access/offer';
import { examOfferOf } from '../../exam/examOffer';
import { areaNameIn, inSentence, type ShownText } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';

import type { DeckCard } from './cards';

/** The words of a card of the deck. */
export interface CardSays {
  name: ShownText;
  line: string;
  /** The figure on its face, such as 64 %. A card without one shows only its thing. */
  figure: string | undefined;
  /** What screen readers hear for the name and the figure. */
  spoken: string;
  /** The page's button while the card is in front. */
  button: string;
}

/** What the cards of Övning say (S43, SWR-APP-213, SWR-APP-214, WP-258). */
export function useCardSays(
  release: InstalledRelease,
  offer: Offer,
  pass: number,
): (card: DeckCard) => CardSays {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const passes = Math.round(100 * pass);
  const app = (text: string): ShownText => ({ text, language });
  const mixed = {
    name: app(t('practice.page.mixed')),
    button: t('practice.page.practiseMixed'),
  };
  return ({ of }) => {
    switch (of.kind) {
      case 'first':
      case 'free': {
        const free = of.kind === 'free';
        const done = free ? of.answered : of.answers;
        const name = free ? app(t('practice.page.freeTitle')) : mixed.name;
        return {
          name,
          line: !free
            ? t('practice.page.firstLine', { number: of.of })
            : t(done === of.of ? 'lock.practiceUsedUp.text' : 'practice.page.freeLine'),
          figure: t('practice.page.ofCount', { done, total: of.of }),
          spoken: `${name.text}. ${t('practice.page.answersSpoken', { done, total: of.of })}`,
          button: free ? t('practice.page.practiseFree') : mixed.button,
        };
      }
      case 'mixed':
      case 'all':
        return {
          ...mixed,
          line: t(of.kind === 'mixed' ? 'practice.page.mixedNoEstimate' : 'practice.stage.mixed'),
          figure: undefined,
          spoken: mixed.name.text,
        };
      case 'area': {
        const { id, questions, share } = of.area;
        const name = areaNameIn(release.definition.testAreas, id, language);
        const button = t('practice.page.practiseArea', { area: inSentence(name) });
        const count = t('practice.questionCount', { count: questions });
        if (share === undefined) {
          return {
            name,
            line: count,
            figure: undefined,
            spoken: `${name.text}, ${count}`,
            button,
          };
        }
        const percent = Math.round(100 * share);
        return {
          name,
          line: of.weakest
            ? t('practice.page.weakestLine', { pass: passes })
            : t(share >= pass ? 'practice.stage.strong' : 'practice.stage.weak', { pass: passes }),
          figure: t('practice.page.percent', { percent }),
          spoken: t('practice.page.areaSpoken', { area: name.text, percent, pass: passes }),
          button,
        };
      }
      case 'mistakes': {
        const name = app(t('practice.mistakes'));
        return {
          name,
          line: t('practice.stage.mistakes'),
          figure: String(of.count),
          spoken: `${name.text}, ${t('practice.questionCount', { count: of.count })}`,
          button: t('practice.stage.practiseMistakes'),
        };
      }
      case 'ready': {
        const { format, free } = examOfferOf(release, offer);
        const name = app(t('practice.page.ready'));
        return {
          name,
          line: t('practice.page.readyLine', {
            questions: format.questions,
            minutes: format.timeLimitMinutes,
          }),
          figure: t('practice.page.ofCount', { done: of.areas, total: of.areas }),
          spoken: `${name.text} ${t('practice.page.readySpoken', { done: of.areas, total: of.areas })}`,
          button: t(free ? 'exam.page.startFree' : 'exam.page.start'),
        };
      }
    }
  };
}
