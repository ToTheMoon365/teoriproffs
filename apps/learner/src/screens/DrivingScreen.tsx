import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

/** The pages of Övningskörning, in the order that one meets them. */
type Page = 'door' | 'now' | 'round' | 'moment' | 'film' | 'replay';

/**
 * The pages of Övningskörning (S35, S37 and S55 to S57, EP-024), and a sketch of
 * the learner's looks that no button opens. Metro drops a require in a __DEV__
 * branch from a production build, so no release contains them (SWR-APP-591).
 * There the door leads to the page of a part that is still to come.
 */
let pages: Readonly<Record<Page, ComponentType>> | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the pages into every build */
  const { DarkPage, DrivesPage, FilmPage, MomentPage, ReplayPage, RoundPage } =
    require('../driving/pages') as typeof import('../driving/pages');
  /* eslint-enable @typescript-eslint/no-require-imports */
  pages = {
    door: DrivesPage,
    now: DarkPage,
    round: RoundPage,
    moment: MomentPage,
    film: FilmPage,
    replay: ReplayPage,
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
export const DriveNowScreen = () => <Sketch of="now" />;
export const DriveRoundScreen = () => <Sketch of="round" />;
export const DriveMomentScreen = () => <Sketch of="moment" />;
export const DriveFilmScreen = () => <Sketch of="film" />;
export const DriveReplayScreen = () => <Sketch of="replay" />;
