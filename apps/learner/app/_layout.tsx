import { LocaleProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps, ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockProvider } from '../src/access/LockProvider';
import { AccountProvider } from '../src/account/AccountProvider';
import { useTypeface } from '../src/design/fonts';
import { ExamPrompt } from '../src/exam/ExamPrompt';
import { LanguageProvider, useLanguage } from '../src/i18n/LanguageProvider';
import { LaunchCover } from '../src/launch/LaunchCover';
import { FadesIn } from '../src/part/FadesBack';
import { pageStaysUnder } from '../src/part/pageStaysUnder';
import { StudyPackageProvider } from '../src/practice/StudyPackageProvider';
import { StartPrompts } from '../src/prompts/StartPrompts';
import { StoreProvider } from '../src/store/StoreProvider';
import { StudyClockProvider } from '../src/studyTime/StudyClockProvider';
import { SyncProvider } from '../src/sync/SyncProvider';
import { TelemetryProvider } from '../src/telemetry/TelemetryProvider';
import { UpdatesProvider } from '../src/updates/UpdatesProvider';

// A tester moves the day of a development build (SWR-APP-342), and nothing may
// read the time before that. No release contains it (SWR-APP-335).
/** The pages that grow out of a sign on the Home that the PO tries (WP-258), only in a development build. */
let signpost: typeof import('../src/signpost/GrownPage') | undefined;
/** What flies between that Home and its pages. */
let FlightLayer: typeof import('../src/signpost/FlightLayer').FlightLayer | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put them into every build */
  const { startTester } = require('../src/tester/start') as typeof import('../src/tester/start');
  signpost = require('../src/signpost/GrownPage') as typeof import('../src/signpost/GrownPage');
  const flight =
    require('../src/signpost/FlightLayer') as typeof import('../src/signpost/FlightLayer');
  FlightLayer = flight.FlightLayer;
  /* eslint-enable @typescript-eslint/no-require-imports */
  startTester();
}

// The native splash screen stays until the launch screen has rendered and
// hides it (S29). It fades out in 0.2 s, so the brand wave of the launch
// screen shows softly on the same background. Android always fades it, and
// iOS fades it with this option.
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 200, fade: true });

/**
 * Gesture Handler needs its root view around every screen that has gestures,
 * such as the image zoom (ADR-011). The launch screen covers the app until
 * its first screen shows (SWR-APP-150). The language comes before it, so
 * that its line about the app is in the interface language from the first
 * frame. The typeface comes first of all: until it has loaded from the app
 * itself, the native splash screen stays, so that no text changes its font
 * (ADR-012).
 */
export default function RootLayout() {
  const typefaceReady = useTypeface();
  if (!typefaceReady) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <LanguageProvider>
        <LaunchCover>
          <UpdatesProvider>
            <StoreProvider>
              <TelemetryProvider>
                <StudyPackageProvider>
                  <AccountProvider>
                    <SyncProvider>
                      <StudyClockProvider>
                        <LockProvider>
                          <Navigator />
                          {FlightLayer === undefined ? null : <FlightLayer />}
                        </LockProvider>
                        <ExamPrompt />
                        <StartPrompts />
                      </StudyClockProvider>
                    </SyncProvider>
                  </AccountProvider>
                </StudyPackageProvider>
              </TelemetryProvider>
            </StoreProvider>
          </UpdatesProvider>
        </LaunchCover>
      </LanguageProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

type PageLayout = NonNullable<ComponentProps<typeof Stack>['screenLayout']>;

/** Whether a page was opened from another, which says so in its address. */
function isFrom(page: 'settings' | 'card' | 'watch', params: object | undefined): boolean {
  return params !== undefined && 'from' in params && params.from === page;
}

/** The pages behind a row of the settings, which have the same sky and the same bar, and the way in, which has the sky of Home. */
const behindSettings: ReadonlySet<string> = new Set([
  'change-email',
  'open-source',
  'purchase',
  'receipts',
  'sign-in',
  'tester',
  'tour',
]);

/** Whether a page fades in over the one below, whose bar stands still in it, or whose light goes out. */
function fades(name: string, params: object | undefined): boolean {
  return (
    name === 'signs/search' ||
    name.startsWith('plan/') ||
    name === 'progress' ||
    name.startsWith('progress/') ||
    behindSettings.has(name) ||
    name === 'driving/drive' ||
    name === 'driving/round' ||
    name === 'driving/film' ||
    name === 'practice/session' ||
    name === 'simulator/practice' ||
    (name.startsWith('exam/') && name !== 'exam/index') ||
    (name === 'legal' && isFrom('settings', params))
  );
}

/** Whether a page makes its own way in and out: out of a card of Övning, or round the stopwatch of Prov. */
function hasItsWay({ name, params }: { name: string; params?: object | undefined }): boolean {
  return (
    (name === 'practice/session' && isFrom('card', params)) ||
    ((name === 'exam/session' || name === 'exam/result') && isFrom('watch', params))
  );
}

/** What the navigator puts round each page. */
function pageLayout(page: Parameters<PageLayout>[0]): ReactElement {
  const { route, children } = page;
  if (pageStaysUnder && fades(route.name, route.params) && !hasItsWay(route)) {
    return <FadesIn value>{children}</FadesIn>;
  }
  return signpost?.pageLayout(page) ?? children;
}

/**
 * The screens follow the reading direction of the interface language: a new
 * screen slides in from the end edge, which is the left edge in Arabic
 * (SWR-APP-060, motion rule 10 in the tools landscape). The search of the
 * road signs fades in, because its field takes the place of the magnifier in
 * the bar of the page below (S18), and so do the pages behind the rows of the
 * settings, which have the same bar (S26, S27, S28, S51), and the pages behind
 * the cards of Din plan (S32) and of Framsteg (S16), and the dark page of a
 * practice drive (S37), as the light goes out, and the page of a drive (S55),
 * as its map comes nearer on the page below, and a round in the simulator
 * (S36), into whose world the learner goes. A practice session makes its own
 * way in, because a card of Övning turns into its first question (S07), and so
 * do an exam and its result, which have the stopwatch of Prov in the same place
 * (S11, S14). The other pages of an exam and
 * the other practice sessions fade in. On Android all of these let the page
 * below through, so that it stays drawn under them.
 */
function Navigator() {
  const { direction } = useLanguage();
  return (
    <LocaleProvider direction={direction}>
      <StatusBar style="dark" />
      <Stack
        screenLayout={pageLayout}
        screenOptions={({ route }) => {
          const grows = hasItsWay(route) && pageStaysUnder;
          const fadesIn = fades(route.name, route.params);
          return {
            headerShown: false,
            presentation: (grows || fadesIn) && pageStaysUnder ? 'transparentModal' : 'card',
            animation: grows
              ? 'none'
              : fadesIn
                ? 'fade'
                : direction === 'rtl'
                  ? 'slide_from_left'
                  : 'slide_from_right',
            ...signpost?.pageOptions(route),
          };
        }}
      />
    </LocaleProvider>
  );
}
