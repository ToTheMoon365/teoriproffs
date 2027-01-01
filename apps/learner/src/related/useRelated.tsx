// The ways from what a page is about to what belongs to it (WP-258): the lesson
// opens in the book, the questions start a session, and the sign comes up in
// its sheet over the page. Each of them leads back to the page.
import type { InstalledRelease, StoredRoadSign } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, type ImageSourcePropType } from 'react-native';

import book from '../../assets/signpost/things/book.webp';
import deck from '../../assets/signpost/things/practice.webp';
import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { useFit } from '../design/fit';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { scopeParams } from '../practice/session';
import { inRow, readSignFacts, type RowSign, type SignFacts } from '../signs/signFacts';
import { SignPicture } from '../signs/SignPicture';
import { SignSheet } from '../signs/SignSheet';
import { useStore } from '../store/StoreProvider';

import { signsOf, type Related } from './related';
import type { RelatedWay } from './RelatedRow';

/** How high a sign is on its card against the other pictures, which have air round them. */
const sign = 0.86;

export function useRelated(release: InstalledRelease): {
  waysOf: (related: Related) => RelatedWay[];
  /** The sheet of a sign, which the page shows over itself. */
  sheet: ReactNode;
} {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const fit = useFit();
  /** The sign whose sheet is open, and what the learner knows of the signs, which is read as the first one opens. */
  const [shown, setShown] = useState<{ facts: SignFacts; item: RowSign | undefined }>();

  function openSign(one: StoredRoadSign) {
    const facts = readSignFacts(db, release, offer, signsOf(db, release));
    const [item] = inRow([one], facts);
    if (item?.group.open === true) setShown({ facts, item });
    else explainLock({ what: 'signs', target: { pathname: '/signs' } });
  }

  const thing = (source: ImageSourcePropType) => (high: number) => (
    <Image source={source} fadeDuration={0} style={{ width: high * fit, height: high * fit }} />
  );
  return {
    waysOf: ({ lesson, sign: about, questions }) => [
      ...(lesson === undefined
        ? []
        : [
            {
              id: 'lesson' as const,
              word: t('related.lesson'),
              spoken: t('related.lessonSpoken', {
                minutes: t('plan.session.minutes', { minutes: lesson.minutes }),
              }),
              art: thing(book),
              locked: lesson.locked,
              onPress: () => {
                const target = {
                  pathname: '/book/lesson',
                  params: { moment: lesson.moment },
                } as const;
                if (lesson.locked) explainLock({ what: 'moment', target });
                else router.push(target);
              },
            },
          ]),
      ...(about === undefined
        ? []
        : [
            {
              id: 'sign' as const,
              word: t('related.sign'),
              spoken: t('related.signSpoken', { name: textIn(about.name, language).text }),
              art: (high: number) => (
                <SignPicture sign={about} room={[1.5 * sign * high, sign * high]} />
              ),
              locked: false,
              onPress: () => {
                openSign(about);
              },
            },
          ]),
      ...(questions === undefined
        ? []
        : [
            {
              id: 'questions' as const,
              word: t('related.questions'),
              spoken: t('related.questionsSpoken', { count: questions.length }),
              art: thing(deck),
              locked: questions.length === 0,
              onPress: () => {
                if (questions.length === 0) {
                  explainLock({ what: 'practice', target: { pathname: '/practice' } });
                  return;
                }
                router.push({
                  pathname: '/practice/session',
                  params: scopeParams({ kind: 'step', step: 'questions', questions }),
                });
              },
            },
          ]),
    ],
    sheet:
      shown === undefined ? null : (
        <SignSheet
          item={shown.item}
          facts={shown.facts}
          provisions={release.provisions}
          onClose={() => {
            setShown({ ...shown, item: undefined });
          }}
        />
      ),
  };
}
