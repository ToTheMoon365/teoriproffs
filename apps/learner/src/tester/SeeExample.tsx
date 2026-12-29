// The way to the example for a tester who has drives of their own: the page of
// the drives shows it only before the first one. What the app learns to show
// can be looked at there, before a drive has it. Only a development build has it.
import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { Pressable } from '../design/Pressable';
import { minTouchSize } from '../design/tokens';
import { partColours } from '../home/parts';

export function SeeExample() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        router.push('/driving/round');
      }}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      testID="see-example"
    >
      <AppText style={styles.words}>Se exempelkörningen</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minWidth: minTouchSize,
    minHeight: minTouchSize,
    marginTop: 20,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  words: {
    color: partColours.drive.ink,
    fontWeight: '600',
  },
});
