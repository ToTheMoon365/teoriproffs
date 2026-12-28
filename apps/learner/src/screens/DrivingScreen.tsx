import { Redirect } from 'expo-router';

/**
 * The sketch of Övningskörning (S35, S37 and S38, EP-024). Metro drops a
 * require in a __DEV__ branch from a production build, so no release contains
 * its pages. There the door leads to the page of a part that is still to come.
 */
let pages: typeof import('../driving/pages') | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the pages into every build */
  pages = require('../driving/pages') as typeof import('../driving/pages');
  /* eslint-enable @typescript-eslint/no-require-imports */
}

const soon = <Redirect href={{ pathname: '/soon', params: { part: 'drive' } }} />;

export function DrivingScreen() {
  return pages === undefined ? soon : <pages.DrivingPage />;
}

export function DriveNowScreen() {
  return pages === undefined ? soon : <pages.DarkPage />;
}

export function DriveReplayScreen() {
  return pages === undefined ? soon : <pages.ReplayPage />;
}
