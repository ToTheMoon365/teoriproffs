import { createContext, use, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import {
  // The keyboard's height on the UI thread, frame by frame, on both
  // platforms and in Expo Go. Reanimated marks it as deprecated in favour of
  // react-native-keyboard-controller, a new dependency whose provider at the
  // root of the app would change the keyboard on every screen.
  useAnimatedKeyboard,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { groundPicture } from '../signpost/pictures';

/** The app draws under the system bars on Android, so the height is the keyboard's distance from the edge of the phone. */
const edgeToEdge = {
  isStatusBarTranslucentAndroid: true,
  isNavigationBarTranslucentAndroid: true,
};

const KeyboardContext = createContext<SharedValue<number> | undefined>(undefined);

/**
 * What the whole way in stands on (WP-258): the tour, the sign-in and the first
 * questions. The sky of Home stands still under them all. They share one
 * height of the keyboard, since a step that comes in while that is up would
 * not know of it by itself.
 */
export function StepGround({ children }: { children: ReactNode }) {
  const { width, height } = useSafeAreaFrame();
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- see the import.
  const keyboard = useAnimatedKeyboard(edgeToEdge);
  return (
    <KeyboardContext value={keyboard.height}>
      <View style={styles.ground}>
        <Image
          source={groundPicture}
          resizeMode="stretch"
          fadeDuration={0}
          style={[styles.sky, { width, height }]}
        />
        {children}
      </View>
    </KeyboardContext>
  );
}

/** How high the keyboard stands over the edge of the phone, in dp. */
export function useKeyboardHeight(): SharedValue<number> {
  const height = use(KeyboardContext);
  if (height === undefined) throw new Error('A step of the way in needs a StepGround under it.');
  return height;
}

const styles = StyleSheet.create({
  ground: { flex: 1 },
  sky: { position: 'absolute', top: 0, left: 0 },
});
