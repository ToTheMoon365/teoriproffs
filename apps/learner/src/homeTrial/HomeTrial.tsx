// The trial of two new Homes in the development build (WP-257): today's Home,
// or the one that the PO has chosen in the settings. StartScreen requires this
// file only in a development build, so no release contains it, and the pictures
// and Skia, which draws them, load only with a new Home.
import { lazy, Suspense, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colours } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { useHomeChoice } from './choice';
import { homeView, type TrialProps } from './facts';

/* eslint-disable @typescript-eslint/no-require-imports -- a require waits until its Home shows, also under Jest, which has no import() */
const MistHome = lazy(() =>
  Promise.resolve({
    default: (require('./mist/MistHome') as typeof import('./mist/MistHome')).MistHome,
  }),
);
const PlanetHome = lazy(() =>
  Promise.resolve({
    default: (require('./planet/PlanetHome') as typeof import('./planet/PlanetHome')).PlanetHome,
  }),
);
/* eslint-enable @typescript-eslint/no-require-imports */

export function HomeTrial({ today, ...facts }: TrialProps & { today: ReactNode }) {
  const { language } = useLanguage();
  const { home, stage } = useHomeChoice();
  // The new ones have their texts only in Swedish.
  if (home === 'today' || language !== 'sv') return today;
  const { locks, openPart, openProgress, openSettings, inView, step, tag, popups } = facts;
  const shown = {
    view: homeView(facts, stage),
    locks,
    inView,
    onStart: step.start,
    onOpen: openPart,
    onProgress: openProgress,
    onSettings: openSettings,
    tag,
  };
  return (
    <View style={styles.home} testID="home">
      <Suspense fallback={null}>
        {home === 'mist' ? <MistHome {...shown} /> : <PlanetHome {...shown} />}
      </Suspense>
      {popups}
    </View>
  );
}

const styles = StyleSheet.create({
  home: {
    flex: 1,
    overflow: 'hidden',
    direction: 'ltr',
    backgroundColor: colours.background,
  },
});
