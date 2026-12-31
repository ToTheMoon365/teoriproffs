// The picture of a question on its card (WP-258, WP-147): from edge to edge at
// the top, as large as the card is wide, and never cut, because a sign at its
// edge may be what the question is about. A tap opens it in full screen, where
// the learner zooms it (SWR-APP-004). A question without one has hills of paper
// there, in the same size, so that every card looks alike and nothing moves
// when its picture comes. The hills have no sign, no car and no crossing, so
// that nobody takes them for the situation.
import type { StoredQuestion } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import { ContentImage } from '../../content/ContentImage';
import { aspectOf, pictureOf } from '../../content/images';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { textIn } from '../../i18n/contentText';
import type { Language } from '../../i18n/languages';

import type { Suit } from './suits';

/** A picture at least this wide against its height fills the card. Another one, such as a sign, stands in the middle of a wide ground. */
const wideFrom = 1.3;
const ground = 16 / 9;
/** The most room that it takes, in heights of the window, so that the question shows under it on a wide screen too. */
const most = 0.36;
/** In dp at a fit of 1: how low it may be in a review, still enough to know a picture again, and only a band of the hills. */
const least = { picture: 112, hills: 60 } as const;

/** How wide a picture is against its height, or undefined for one that does not fill the card. */
function wideOf(question: StoredQuestion): number | undefined {
  const media = pictureOf(question);
  const aspect = media === undefined ? undefined : aspectOf(question.package, media.file);
  return aspect !== undefined && aspect >= wideFrom ? aspect : undefined;
}

/**
 * How high the picture of a question is, in dp, and how low it may be.
 *
 * @param width The width of the card.
 * @param window The height of the window.
 */
export function heightsOf(
  question: StoredQuestion,
  width: number,
  window: number,
  fit: number,
): { usual: number; least: number } {
  const usual = Math.min(most * window, width / (wideOf(question) ?? ground));
  const low = pictureOf(question) === undefined ? least.hills : least.picture;
  return { usual, least: Math.min(usual, low * fit) };
}

interface CardPictureProps {
  question: StoredQuestion;
  language: Language;
  suit: Suit;
  /** Its height and the corners of the card, in dp. */
  height: number;
  round: number;
  onOpen: () => void;
}

export function CardPicture({ question, language, suit, height, round, onOpen }: CardPictureProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const frame = {
    height,
    borderTopLeftRadius: round,
    borderTopRightRadius: round,
    backgroundColor: suit.look.tint,
  };
  const media = pictureOf(question);
  if (media === undefined) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.picture, frame]}
        testID="question-placeholder"
      >
        <Image source={suit.hills} fadeDuration={0} style={styles.whole} />
      </View>
    );
  }
  const alt = media.alt === undefined ? undefined : textIn(media.alt, language);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={alt?.text ?? t('practice.image')}
      accessibilityHint={t('practice.openImage')}
      onPress={onOpen}
      style={[styles.picture, frame, { padding: wideOf(question) === undefined ? 14 * fit : 0 }]}
      testID="question-media"
    >
      <ContentImage
        packageId={question.package}
        file={media.file}
        alt={alt}
        style={styles.image}
        testID="question-image"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  whole: { width: '100%', height: '100%' },
  image: { height: '100%', maxWidth: '100%' },
});
