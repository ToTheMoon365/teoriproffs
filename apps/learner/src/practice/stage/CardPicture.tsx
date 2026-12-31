// The picture of a question on its card (WP-258, WP-147): from edge to edge at
// the top, as large as the card is wide, and never cut, because a sign at its
// edge may be what the question is about. A tap opens it in full screen, where
// the learner zooms it (SWR-APP-004). A question without one has hills of paper
// there, in the same size, so that every card looks alike and nothing moves
// when its picture comes. The hills have no sign, no car and no crossing, so
// that nobody takes them for the situation.
import type { StoredQuestion } from '@teoriproffs/local-store';
import Maximize2 from 'lucide-react-native/icons/maximize-2';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import noPicture from '../../../assets/practice/no-picture.webp';
import { ContentImage } from '../../content/ContentImage';
import { aspectOf, pictureOf } from '../../content/images';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import type { PartColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import type { Language } from '../../i18n/languages';

/** A picture at least this wide against its height fills the card. Another one, such as a sign, stands in the middle of a wide ground. */
const wideFrom = 1.3;
const ground = 16 / 9;
/** The most room that it takes, in heights of the window, so that the question shows under it on a wide screen too. */
const most = 0.36;

interface CardPictureProps {
  question: StoredQuestion;
  language: Language;
  look: PartColours;
  /** The corners of the card, in dp. */
  round: number;
  onOpen: () => void;
}

export function CardPicture({ question, language, look, round, onOpen }: CardPictureProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const { height } = useWindowDimensions();
  const frame = {
    maxHeight: most * height,
    borderTopLeftRadius: round,
    borderTopRightRadius: round,
    backgroundColor: look.tint,
  };
  const media = pictureOf(question);
  if (media === undefined) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.picture, frame, { aspectRatio: ground }]}
        testID="question-placeholder"
      >
        <Image source={noPicture} fadeDuration={0} style={styles.whole} />
      </View>
    );
  }
  const alt = media.alt === undefined ? undefined : textIn(media.alt, language);
  const aspect = aspectOf(question.package, media.file) ?? 0;
  const fills = aspect >= wideFrom;
  const zoom = 36 * fit;
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={alt?.text ?? t('practice.image')}
      accessibilityHint={t('practice.openImage')}
      onPress={onOpen}
      style={[
        styles.picture,
        frame,
        { aspectRatio: fills ? aspect : ground, padding: fills ? 0 : 14 * fit },
      ]}
      testID="question-media"
    >
      <ContentImage
        packageId={question.package}
        file={media.file}
        alt={alt}
        style={styles.image}
        testID="question-image"
      />
      <View
        style={[
          styles.zoom,
          {
            end: 12 * fit,
            bottom: 12 * fit,
            width: zoom,
            height: zoom,
            borderRadius: zoom / 2,
          },
        ]}
      >
        <Icon icon={Maximize2} colour={colours.text} size={17} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  whole: { width: '100%', height: '100%' },
  image: { height: '100%', maxWidth: '100%' },
  zoom: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
});
