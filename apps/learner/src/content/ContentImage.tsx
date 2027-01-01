import ImageIcon from 'lucide-react-native/icons/image';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { colours, radius, spacing } from '../design/tokens';
import type { ShownText } from '../i18n/contentText';

import { examplePictures } from './examplePictures';
import { aspectOf, imageXml } from './images';

interface ContentImageProps {
  packageId: string;
  /** The image's path in the package folder, such as `media/sign-z1.svg`. */
  file: string;
  /** The text alternative, which a screen reader reads for the image (SWR-CMS-015). */
  alt: ShownText | undefined;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * An image of the content, drawn from the SVG text that the build carries
 * (ADR-011), or an example of a question's picture. It takes the width that its parent gives it and the height that
 * its aspect ratio needs. Should the build lack the image, its text
 * alternative stands in, so the learner can still answer.
 */
export function ContentImage({ packageId, file, alt, style, testID }: ContentImageProps) {
  const xml = imageXml(packageId, file);
  const example = examplePictures[file];
  if (xml === undefined && example === undefined) {
    return (
      <View
        style={[styles.standIn, style]}
        testID={testID === undefined ? undefined : `${testID}-missing`}
      >
        <Icon icon={ImageIcon} colour={colours.mutedText} />
        {alt !== undefined && (
          <ContentText language={alt.language} style={styles.standInText}>
            {alt.text}
          </ContentText>
        )}
      </View>
    );
  }
  // An image without a text alternative is decoration, which screen readers
  // skip (WCAG 1.1.1). The content checks require one for every image that
  // is needed to answer (SWR-APP-072).
  return (
    <View
      accessible={alt !== undefined}
      accessibilityRole={alt === undefined ? undefined : 'image'}
      accessibilityLabel={alt?.text}
      accessibilityLanguage={alt?.language}
      importantForAccessibility={alt === undefined ? 'no-hide-descendants' : 'yes'}
      style={[{ aspectRatio: aspectOf(packageId, file) }, style]}
      testID={testID}
    >
      {xml === undefined ? (
        <Image source={example} fadeDuration={0} style={styles.whole} />
      ) : (
        <SvgXml xml={xml} width="100%" height="100%" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  whole: { width: '100%', height: '100%' },
  standIn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colours.mutedText,
  },
  standInText: {
    flex: 1,
  },
});
