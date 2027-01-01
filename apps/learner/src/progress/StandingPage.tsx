// S16 Framsteg (D-199, D-200, WP-258): where the learner stands and what raises
// the score. One thing stands in the ring: first the whole test, with the
// likely score against the pass mark (SWR-APP-286, SWR-APP-287), and then each
// test area, the weakest first (SWR-APP-032). One button practises what is in
// front, and for the whole test what Övning's button starts (SWR-APP-291).
//
// Under it stand the three ways on: the areas together, the likely score over
// time (SWR-APP-288), and the chance to pass (SWR-APP-033). Before the first 20
// answers each says when it comes (SWR-APP-292), and in the free version what
// Hela vägen shows (SWR-APP-293).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import type { TFunction } from 'i18next';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessNotice } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import { useAccess, useOffer } from '../access/useAccess';
import { daysUntil, shortDayAndMonth } from '../dates';
import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';
import { examOfferOf } from '../exam/examOffer';
import { useExamStart } from '../exam/useExamStart';
import { areaNameIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { BarPill } from '../part/BarPill';
import { RingPage } from '../part/RingPage';
import { rooms } from '../part/rooms';
import { useCovered } from '../part/useCovered';
import type { WayOn } from '../part/WaysOn';
import { useStartPractice } from '../practice/useStartPractice';

import type { ProgressFacts } from './progressFacts';
import { progressLook as look } from './progressLook';
import type { Development } from './progressPage';
import { chanceWords, ProgressSheet, type Explained } from './ProgressSheets';
import { AreasArt, ChanceArt, CurveArt } from './stage/progressArt';
import { StandingDisc } from './stage/StandingDisc';
import { useStandings, type StandingInRow } from './stage/standings';
import { useAskArea } from './useAskArea';
import { useProgress } from './useProgress';

/** In ms: by then the page of a way on has covered this one. */
const covered = 700;

export function StandingPage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const router = useRouter();
  const access = useAccess();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const { width, height } = useSafeAreaFrame();
  const facts = useProgress(release);
  const things = useStandings(release)(facts);
  const buttonOf = useButton(release, facts);
  const lineOf = useChangeLine();
  const page = useCovered(covered);
  const areas = useAskArea(release, facts);
  /** What a popup explains, which stays while it goes out. */
  const [explained, setExplained] = useState<{ of: Explained; open: boolean }>();
  /** The area that the learner practised last from here, which is in front when its place in the row has changed. */
  const [practised, setPractised] = useState<string>();
  const { standing } = facts;
  const unlock = () => {
    explainLock({ what: 'score', target: { pathname: '/progress' } });
  };
  const explains = (of: Explained) => () => {
    setExplained({ of, open: true });
  };
  const ways = useWays(release, facts, {
    opens: (pathname) => () => {
      router.push(pathname);
      page.opens();
    },
    explains,
    unlock,
  });

  /** What a press on the one in front opens: how the app counts, or the area with what raises its share. */
  function opensOf(thing: StandingInRow): (() => void) | undefined {
    if (thing.kind === 'area') {
      return thing.area.share === undefined
        ? undefined
        : () => {
            areas.asks(thing.area);
          };
    }
    if (standing.kind === 'free') return unlock;
    if (standing.kind !== 'score') return explains(laterOf(facts, 'curve'));
    const { expected, scored, passMark } = standing;
    return explains({ kind: 'how', score: { score: expected, of: scored, passMark } });
  }

  return (
    <>
      <RingPage
        // The row begins anew on a screen that has turned, and when the areas have changed places.
        key={`${String(width)} ${String(height)} ${things.map(({ key }) => key).join(' ')}`}
        look={look}
        title={t('start.progress')}
        line={lineOf(facts)}
        tools={<RealTest />}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
        things={things}
        begins={Math.max(
          0,
          things.findIndex(({ key }) => key === practised),
        )}
        draws={(thing, sizes) => <StandingDisc of={thing} sizes={sizes} />}
        opensOf={opensOf}
        hintOf={(thing) =>
          t(thing.kind === 'area' ? 'progress.area.behind' : 'progress.stage.hintTest')
        }
        ways={ways}
        buttonOf={(thing) =>
          buttonOf(thing, () => {
            setPractised(thing.key);
          })
        }
        foot={offer === 'nothing' ? <Notice access={access} /> : undefined}
        covered={page.covered}
        testID="progress"
      />
      {areas.popup}
      <ProgressSheet
        of={explained?.of}
        open={explained?.open === true}
        onClose={() => {
          setExplained(explained && { ...explained, open: false });
        }}
      />
    </>
  );
}

/** What a way says that has nothing to show yet: after how many answers it has, or that the package lacks questions. */
function laterOf({ standing, needed }: ProgressFacts, shows: 'curve' | 'chance'): Explained {
  if (standing.kind === 'unknown') return { kind: 'none' };
  const after = shows === 'curve' && standing.kind === 'first' ? standing.left : needed;
  return { kind: 'later', shows, after };
}

/** The three ways on, each with how it stands. */
function useWays(
  release: InstalledRelease,
  facts: ProgressFacts,
  {
    opens,
    explains,
    unlock,
  }: {
    opens: (page: '/progress/areas' | '/progress/curve') => () => void;
    explains: (of: Explained) => () => void;
    unlock: () => void;
  },
): readonly WayOn[] {
  const { t } = useTranslation();
  const { areas, pass, standing, development, chance } = facts;
  const { passMark, scored } = release.definition.examFormat;
  const locked = standing.kind === 'free';
  const count = (of: (area: (typeof areas)[number]) => number) =>
    areas.reduce((sum, area) => sum + of(area), 0);
  const later = (shows: 'curve' | 'chance') => {
    const of = laterOf(facts, shows);
    return {
      line: locked
        ? t('lock.wholeWay')
        : of.kind === 'later'
          ? t('progress.stage.after', { count: of.after })
          : t('plan.tiles.noScore'),
      locked,
      onPress: locked ? unlock : explains(of),
    };
  };
  return [
    {
      id: 'areas',
      name: t('progress.stage.areas'),
      line: areas.some(({ share }) => share !== undefined)
        ? t('progress.stage.passed', {
            count: count(({ share = 0 }) => (share >= pass ? 1 : 0)),
            total: areas.length,
          })
        : locked
          ? t('progress.stage.rightOf', {
              right: count(({ free }) => free?.right ?? 0),
              total: count(({ free }) => free?.of ?? 0),
            })
          : t('progress.areas.answers', { count: count(({ answers }) => answers) }),
      art: <AreasArt areas={areas} pass={pass} />,
      onPress: opens('/progress/areas'),
    },
    {
      id: 'curve',
      name: t('progress.stage.curve'),
      art: <CurveArt development={development} passMark={passMark} scored={scored} />,
      ...(development === undefined
        ? later('curve')
        : { line: changeOf(t, development), onPress: opens('/progress/curve') }),
    },
    {
      id: 'chance',
      name: t('progress.stage.chance'),
      art: <ChanceArt parts={chance?.parts ?? 0} />,
      ...(chance === undefined
        ? later('chance')
        : {
            line: chanceWords(t, chance),
            onPress: explains({ kind: 'chance', chance, passMark }),
          }),
    },
  ];
}

/** How much the likely score has changed, as its card says it. */
function changeOf(t: TFunction, { change }: Development): string {
  if (change === undefined) return t('progress.stage.begins');
  if (change.score === 0) return t('progress.stage.same');
  return t(change.score > 0 ? 'progress.development.up' : 'progress.development.down', {
    count: Math.abs(change.score),
  });
}

/** The line under the title: how much the likely score has changed and since when, or what the page is for. */
function useChangeLine() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return ({ development }: ProgressFacts): string => {
    if (development === undefined) return t('progress.stage.what');
    const { change } = development;
    if (change === undefined) return t('progress.stage.firstDay');
    const { since, score } = change;
    if (score === 0) {
      return since === 'window'
        ? t('progress.development.sameWindow')
        : t('progress.development.sameDay', { day: shortDayAndMonth(since.day, language) });
    }
    return `${changeOf(t, development)} ${
      since === 'window'
        ? t('progress.development.sinceWindow')
        : t('progress.development.sinceDay', { day: shortDayAndMonth(since.day, language) })
    }`;
  };
}

/** The button for the one in front: the area itself, and for the whole test what helps most now, as on Övning (SWR-APP-291). */
function useButton(release: InstalledRelease, { practice, offered }: ProgressFacts) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const offer = useOffer();
  const openExam = useExamStart(release);
  const practise = useStartPractice(release.package);
  const { start, card } = practice;
  return (thing: StandingInRow, onPractise: () => void) => {
    if (start === 'exam' && thing.kind === 'test') {
      return {
        label: t(examOfferOf(release, offer).free ? 'exam.page.startFree' : 'exam.page.start'),
        onPress: () => {
          openExam();
        },
        testID: 'progress-exam',
      };
    }
    // The free version has a few questions, which are one round.
    const scope =
      thing.kind === 'area' && card.kind !== 'free'
        ? ({ kind: 'area', testArea: thing.area.id } as const)
        : start === 'exam'
          ? ({ kind: 'all' } as const)
          : start;
    return {
      label:
        scope.kind === 'area'
          ? t('practice.page.practiseArea', {
              area: areaNameIn(release.definition.testAreas, scope.testArea, language).text,
            })
          : t(card.kind === 'free' ? 'practice.page.practiseFree' : 'practice.page.practiseMixed'),
      disabled: offered === 0,
      onPress: () => {
        onPractise();
        practise(scope);
      },
    };
  };
}

/** From the day of the real test on, the way to tell how it went (SWR-APP-294). */
function RealTest() {
  const { t } = useTranslation();
  const router = useRouter();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  return test === '' || daysUntil(test) > 0 ? null : (
    <BarPill
      icon={ClipboardCheck}
      label={t('progress.stage.yourTest')}
      onPress={() => {
        router.push('/result-report');
      }}
      testID="report-result"
    />
  );
}

/** Why the learner may not study now. The progress is their own also then (D-134). */
function Notice({ access }: { access: ReturnType<typeof useAccess> }) {
  const fit = useFit();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.foot,
        {
          paddingHorizontal: pageMargin * fit,
          paddingTop: rooms.over * fit,
          paddingBottom: bottom + rooms.under * fit,
        },
      ]}
      testID="action-bar"
    >
      <AccessNotice access={access} />
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0 },
});
