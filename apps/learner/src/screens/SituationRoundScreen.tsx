// S36 A round of traffic situations (D-213, D-218): up to five that the app
// chooses (SWR-APP-394, SWR-APP-395), one after the other in the 3D world. A
// missed one comes back until the learner has it right (SWR-APP-396). The end
// of the round (S44) shows when none is left, or when the learner closes a
// round with answers.
import { situationRoundSize } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AccessGate } from '../access/AccessGate';
import { LockedPage } from '../access/LockedPage';
import { useOffer } from '../access/useAccess';
import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { useStudyPackage } from '../practice/useStudyPackage';
import { EndOfRound } from '../simulator/EndOfRound';
import {
  beginsWithFilm,
  roundParams,
  roundScopeOf,
  situationsOf,
  type RoundScope,
} from '../simulator/roundScope';
import { readSituationFacts, type SituationFacts } from '../simulator/situationFacts';
import { SituationPlayer } from '../simulator/SituationPlayer';
import { useSituationRound } from '../simulator/useSituationRound';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

export function SituationRoundScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const params = useLocalSearchParams();
  const scope = roundScopeOf(params);
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate
      what="situations"
      freeTier
      target={{ pathname: '/simulator/practice', params: roundParams(scope) }}
    >
      <Fit>
        <RoundOfPackage release={release} scope={scope} film={beginsWithFilm(params)} />
      </Fit>
    </AccessGate>
  );
}

/** In ms: how long after the round the scene goes, which the end has covered by then. */
const sceneGoes = 1_200;

interface RoundOfPackageProps {
  release: InstalledRelease;
  scope: RoundScope;
  /** Whether it begins with how one does the first situation, because the learner opened an exercise (SWR-APP-476, SWR-APP-536). */
  film: boolean;
}

function RoundOfPackage({ release, scope, film }: RoundOfPackageProps) {
  const { t } = useTranslation();
  const db = useStore();
  const offer = useOffer();
  // The round goes on with what the learner had solved when it began.
  const [facts] = useState(() => readSituationFacts(db, release, offer));
  const { situations, locked } = situationsOf(scope, facts);
  if (locked) {
    return (
      <LockedPage
        what="situations"
        target={{ pathname: '/simulator/practice', params: roundParams(scope) }}
      />
    );
  }
  if (situations.length === 0) return <MessageScreen message={t('simulator.none')} />;
  return <Round release={release} scope={scope} film={film} facts={facts} />;
}

function Round({ release, scope, film, facts }: RoundOfPackageProps & { facts: SituationFacts }) {
  const router = useRouter();
  const { situations } = situationsOf(scope, facts);
  const round = useSituationRound(release.package, facts, situations, film);
  const [ended, setEnded] = useState(false);
  /** The end comes over the scene, so the screen is never empty. The scene goes once nothing moves any more. */
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(() => {
      setCovered(true);
    }, sceneGoes);
    return () => {
      clearTimeout(timer);
    };
  }, [ended]);
  // The round's study time is kept as the end shows, so that the end can say its minutes.
  useStudyActivity(
    ended ? undefined : { package: release.package, activity: 'situation', id: round.roundId },
  );

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/simulator');
  }

  return (
    <>
      {covered ? null : (
        <SituationPlayer
          round={round}
          provisions={release.provisions}
          introduces={film}
          ended={ended}
          onClose={leave}
          onEnd={() => {
            setEnded(true);
          }}
        />
      )}
      {ended ? (
        <EndOfRound
          release={release}
          roundId={round.roundId}
          more={situations.length > situationRoundSize ? situationRoundSize : undefined}
          onDone={leave}
          onGoOn={() => {
            router.replace({ pathname: '/simulator/practice', params: roundParams(scope) });
          }}
          onPlan={() => {
            router.dismissTo('/plan');
          }}
        />
      ) : null}
    </>
  );
}
