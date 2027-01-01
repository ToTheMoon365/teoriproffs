import { Link, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Pressable } from './Pressable';
import { PressGround } from './PressGround';
import { colours, minTouchSize, spacing } from './tokens';

/** A link in a text's place, such as the terms under the acceptance: small, and 48 dp high. It opens another screen. */
export function TextLink({ href, label, testID }: { href: Href; label: string; testID: string }) {
  const fit = useFit();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        // Link hands its child one style, so the style is flat.
        style={StyleSheet.flatten([
          styles.link,
          { minHeight: minTouchSize * fit, minWidth: minTouchSize * fit },
        ])}
        testID={testID}
      >
        {({ pressed }) => (
          <>
            <PressGround pressed={pressed} start={-spacing.s} end={-spacing.s} />
            <AppText variant="label" style={styles.label}>
              {label}
            </AppText>
          </>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    justifyContent: 'center',
  },
  label: {
    color: colours.accent,
    fontSize: 14.5,
    lineHeight: 20,
  },
});
