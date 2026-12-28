import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

/** The pages of Övningskörning, in the order that one meets them. */
type Page = 'door' | 'stage' | 'before' | 'now' | 'answers' | 'replay' | 'result';

/**
 * The sketch of Övningskörning (S35, S37 and S38, EP-024). Metro drops a
 * require in a __DEV__ branch from a production build, so no release contains
 * its pages. There the door leads to the page of a part that is still to come.
 */
let pages: Readonly<Record<Page, ComponentType>> | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the pages into every build */
  const { AnswersPage, BeforePage, DarkPage, DrivingPage, ReplayPage, ResultPage, StagePage } =
    require('../driving/pages') as typeof import('../driving/pages');
  /* eslint-enable @typescript-eslint/no-require-imports */
  pages = {
    door: DrivingPage,
    stage: StagePage,
    before: BeforePage,
    now: DarkPage,
    answers: AnswersPage,
    replay: ReplayPage,
    result: ResultPage,
  };
}

function Sketch({ of }: { of: Page }) {
  const Shown = pages?.[of];
  if (Shown === undefined) {
    return <Redirect href={{ pathname: '/soon', params: { part: 'drive' } }} />;
  }
  return <Shown />;
}

export const DrivingScreen = () => <Sketch of="door" />;
export const DriveStageScreen = () => <Sketch of="stage" />;
export const BeforeDriveScreen = () => <Sketch of="before" />;
export const DriveNowScreen = () => <Sketch of="now" />;
export const DriveAnswersScreen = () => <Sketch of="answers" />;
export const DriveReplayScreen = () => <Sketch of="replay" />;
export const DriveResultScreen = () => <Sketch of="result" />;
