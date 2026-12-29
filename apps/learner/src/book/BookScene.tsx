// A scene of a lesson (S40) or of its check (S41): the book's own picture of
// it, as wide as the text (D-240).
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import { Image, StyleSheet, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { spacing } from '../design/tokens';
import type { ShownText } from '../i18n/contentText';

import { bookColours } from './bookColours';
import { bookPictures } from './bookPictures';

/** The shape of every picture of the book: its width by its height. */
const pictureShape = 1344 / 840;

interface BookSceneProps {
  /** The scene's name in the lesson, such as `crossroads-right-hand-rule`. */
  scene: string;
  /** What the picture shows, which a screen reader reads (WCAG 1.1.1). */
  alt: ShownText;
  /** The space over it, in dp. */
  marginTop: number;
  testID?: string;
}

/**
 * The picture of a scene with its round corners. The app has none of a scene
 * that is newer than the app, and shows its text alternative instead, so that
 * the learner misses no fact.
 */
export function BookScene({ scene, alt, marginTop, testID }: BookSceneProps) {
  const fit = useFit();
  const picture = bookPictures[scene];
  if (picture === undefined) {
    return (
      <View
        style={[
          styles.standIn,
          {
            marginTop,
            gap: spacing.m * fit - spacing.xs * fit,
            borderRadius: 20 * fit,
            padding: spacing.m * fit,
          },
        ]}
        testID={testID}
      >
        <Icon icon={Clapperboard} colour={bookColours.ink} />
        <ContentText language={alt.language} style={styles.text}>
          {alt.text}
        </ContentText>
      </View>
    );
  }
  return (
    <Image
      source={picture}
      resizeMode="cover"
      fadeDuration={0}
      accessible
      accessibilityRole="image"
      accessibilityLabel={alt.text}
      accessibilityLanguage={alt.language}
      accessibilityIgnoresInvertColors
      style={[styles.picture, { marginTop, borderRadius: 20 * fit }]}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  picture: {
    width: '100%',
    height: undefined,
    aspectRatio: pictureShape,
  },
  standIn: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: bookColours.tint,
  },
  text: {
    flex: 1,
  },
});
