// What stands in the row of Framsteg (S16, WP-258): first the whole test with
// the likely score, and then each test area, the weakest first. Each says in a
// few words how it stands against the pass mark and how it has changed.
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';

import { shortDayAndMonth } from '../../dates';
import { meaningColours } from '../../design/tokens';
import { likelyScoreFrom } from '../../home/home';
import { areaNameIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { RingThing } from '../../part/RingPage';
import type { ProgressArea, ProgressFacts } from '../progressFacts';
import { minutesFor } from '../progressPage';

/** How full a ring is, and where its pass mark stands. */
interface Filled {
  share: number;
  pass: number | undefined;
}

/** The whole test, as far as the app can say it. */
export interface WholeTest extends RingThing, Filled {
  kind: 'test';
  /** The number in the middle and what it is out of, or nothing while there is none. */
  figure: { value: string; of: string } | undefined;
  /** What stands at the foot of its ring: the pass mark, once there is a score. */
  pill: string | undefined;
  /** Whether the likely score comes with Hela vägen. */
  locked: boolean;
}
/** A test area. */
export interface AreaStanding extends RingThing, Filled {
  kind: 'area';
  area: ProgressArea;
  /** What stands at the foot of its ring: its share, or the questions answered so far. */
  pill: string;
}
export type StandingInRow = WholeTest | AreaStanding;

export function useStandings(release: InstalledRelease) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const changeOf = useChangeWords();

  function wholeTest({ standing, status }: ProgressFacts): WholeTest {
    const none = {
      kind: 'test',
      key: 'test',
      figure: undefined,
      pill: undefined,
      locked: false,
    } as const;
    switch (standing.kind) {
      case 'free':
        return {
          ...none,
          name: t('progress.stage.free'),
          line: t('progress.stage.freeLine'),
          share: 0,
          pass: undefined,
          locked: true,
        };
      case 'unknown':
        return {
          ...none,
          name: t('plan.tiles.noScore'),
          line: t('progress.stage.noScore'),
          share: 0,
          pass: undefined,
        };
      case 'first':
        return {
          ...none,
          name: t('progress.first.left', { count: standing.left }),
          line: t('progress.stage.minutes', { count: minutesFor(standing.left) }),
          share: standing.answers / likelyScoreFrom,
          pass: undefined,
          figure: {
            value: String(standing.answers),
            of: t('progress.first.of', { total: likelyScoreFrom }),
          },
        };
      case 'score': {
        const { expected, scored, passMark, low, high } = standing;
        return {
          ...none,
          name:
            status === undefined
              ? t('home.first.title')
              : status.kind === 'provklar'
                ? t('progress.status.provklar', { day: shortDayAndMonth(status.since, language) })
                : status.kind === 'left'
                  ? t('progress.status.left', { count: status.count })
                  : status.count === 0
                    ? t('progress.status.atPass')
                    : t('progress.status.over', { count: status.count }),
          line: t('home.first.range', { low, high }),
          share: Math.min(1, expected / scored),
          pass: passMark / scored,
          pill: t('home.first.passMark', { passMark }),
          figure: { value: String(expected), of: t('home.scoreOf', { scored }) },
        };
      }
    }
  }

  function areaOf(area: ProgressArea, { pass, development }: ProgressFacts): AreaStanding {
    const { id, share, free, answered, questions, change = 0 } = area;
    const { text } = areaNameIn(release.definition.testAreas, id, language);
    const row = { kind: 'area', key: id, name: text, area } as const;
    if (share !== undefined) {
      return {
        ...row,
        line: changeOf(area, development?.change?.since),
        ink: change > 0 && area.missing === 0 ? meaningColours.good.ink : undefined,
        share,
        pass,
        pill: t('practice.page.percent', { percent: Math.round(100 * share) }),
      };
    }
    if (free !== undefined) {
      return {
        ...row,
        line: t('progress.stage.freeRight'),
        share: free.of === 0 ? 0 : free.right / free.of,
        pass: undefined,
        pill: t('practice.page.ofCount', { done: free.right, total: free.of }),
      };
    }
    return {
      ...row,
      line: t('progress.stage.answeredHere'),
      share: questions === 0 ? 0 : answered / questions,
      pass: undefined,
      pill: t('practice.page.ofCount', { done: answered, total: questions }),
    };
  }

  return (facts: ProgressFacts): readonly StandingInRow[] => [
    wholeTest(facts),
    ...facts.areas.map((area) => areaOf(area, facts)),
  ];
}

/** How much the share of an area has changed and since when, or what its first picture still needs (SWR-APP-034). */
export function useChangeWords() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (area: ProgressArea, since: { day: string } | 'window' | undefined): string => {
    if (area.missing > 0) return t('progress.stage.missing', { count: area.missing });
    if (area.change === undefined || since === undefined) return t('progress.stage.firstDay');
    const percent = Math.round(100 * (area.share ?? 0)) - area.change;
    const way = area.change > 0 ? 'up' : area.change < 0 ? 'down' : 'same';
    return since === 'window'
      ? t(`progress.stage.window.${way}`, { percent })
      : t(`progress.stage.since.${way}`, { percent, day: shortDayAndMonth(since.day, language) });
  };
}
