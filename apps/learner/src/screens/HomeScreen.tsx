import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useAccount } from '../account/AccountProvider';
import { Fit } from '../design/fit';
import { introduction } from '../newLearner/introduction';
import { SignIn } from '../signIn/SignIn';
import { afterDrawing } from '../part/motion';
import { StepGround } from '../steps/StepGround';
import { stepTo } from '../steps/stepMotion';
import { tourStore } from '../welcome/tourStore';
import { WelcomeTour } from '../welcome/WelcomeTour';

import { StartScreen } from './StartScreen';

/**
 * The first screen after the launch screen. The first time the app starts
 * with nobody signed in, it is the welcome tour (SWR-APP-151), which leads to
 * the email sign-in in place (D-135). After the tour, and when a learner is
 * signed in, it is the home screen. A learner who started the sign-in from the
 * tour stays with the tour and the sign-in until they sign in or try the app
 * without an account (SYS-080). A new account that signs in from the tour
 * stays there while the app gets to know the learner (S31, D-140). The next
 * start shows the home screen.
 *
 * The way in and Home have the same sky (WP-258). So as the learner comes in,
 * only what stands on it goes, and the signpost comes.
 */
export function HomeScreen() {
  const account = useAccount();
  const tourSeen = useSyncExternalStore(tourStore.subscribe, tourStore.seen);
  const introducing = useSyncExternalStore(introduction.subscribe, introduction.active);
  const [welcome, setWelcome] = useState(false);
  const isIn = (account.state.status === 'signed in' && !introducing) || (tourSeen && !welcome);
  // Until the session is read, nothing shows, so that neither screen flashes by.
  const shows = isIn ? 'home' : account.state.status === 'loading' ? 'nothing' : 'wayIn';
  const [wayIn, setWayIn] = useState<'away' | 'here' | 'goes'>('away');
  if (shows === 'wayIn' && wayIn !== 'here') setWayIn('here');
  if (shows === 'home' && wayIn === 'here') setWayIn('goes');
  return (
    <View style={styles.screen}>
      {shows === 'home' ? <StartScreen /> : null}
      {wayIn === 'away' ? null : (
        <Goes
          key="wayIn"
          going={wayIn === 'goes'}
          onGone={() => {
            setWayIn('away');
          }}
        >
          <Welcome
            onStart={() => {
              setWelcome(true);
              tourStore.markSeen();
            }}
            onLeave={() => {
              setWelcome(false);
            }}
          />
        </Goes>
      )}
    </View>
  );
}

/** In ms: the way in goes off the sky. */
const goesIn = 320;

/** What lies over Home until it goes, which it does once and softly. */
function Goes({
  going,
  onGone,
  children,
}: {
  going: boolean;
  onGone: () => void;
  children: ReactNode;
}) {
  const shown = useSharedValue(1);
  useEffect(() => {
    if (!going) return;
    const gone = (finished?: boolean) => {
      'worklet';
      if (finished === true) scheduleOnRN(onGone);
    };
    shown.set(withTiming(0, { duration: goesIn, reduceMotion: ReduceMotion.Never }, gone));
  }, [going, onGone, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <Animated.View
      pointerEvents={going ? 'none' : 'auto'}
      renderToHardwareTextureAndroid={going}
      style={[StyleSheet.absoluteFill, style]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * The welcome tour, and the sign-in that continues it in place (D-135). Hoppa
 * över and Kom igång bring the sign-in in over the tour, and Back, on the
 * screen or the phone, takes it out the same way.
 */
function Welcome({ onStart, onLeave }: { onStart: () => void; onLeave: () => void }) {
  const handOver = useSharedValue(0);
  // What the button of the tour said as the sign-in came in over it, from its start until it has gone out again.
  const [signIn, setSignIn] = useState<{ button: string }>();
  // While the sign-in goes out, the tour below takes the touches again, so
  // that Kom igång can bring the sign-in back in mid-way.
  const [closing, setClosing] = useState(false);

  function start(button: string) {
    onStart();
    setSignIn({ button });
    setClosing(false);
  }
  // It comes once the phone has drawn it.
  const open = signIn !== undefined && !closing;
  useEffect(() => {
    if (!open) return undefined;
    return afterDrawing(() => {
      handOver.set(stepTo(1));
    });
  }, [open, handOver]);

  const back = useCallback(() => {
    setClosing(true);
    handOver.set(
      stepTo(0, () => {
        setSignIn(undefined);
        setClosing(false);
      }),
    );
  }, [handOver]);

  // The phone's Back takes the sign-in out, while the home screen is on top.
  useFocusEffect(
    useCallback(() => {
      if (!open) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [open, back]),
  );

  // The tour and the sign-in grow with the screen as one (D-136), so that
  // Kom igång and the sign-in's button, which takes its place, match.
  return (
    <Fit>
      <StepGround>
        <WelcomeTour onStart={start} handOver={handOver} away={signIn !== undefined} />
        {signIn === undefined ? null : (
          <View style={StyleSheet.absoluteFill} pointerEvents={closing ? 'none' : 'auto'}>
            <SignIn
              onBack={back}
              onTryFree={onLeave}
              handOver={handOver}
              tourButton={signIn.button}
            />
          </View>
        )}
      </StepGround>
    </Fit>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
