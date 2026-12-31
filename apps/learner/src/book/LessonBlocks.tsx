// The blocks of a lesson (S40): a heading over each point, short paragraphs with
// their points, rows and sources, the book's pictures, road signs, and at the end
// what to remember (D-160, D-241).
import type { LocalizedText, Provision } from '@teoriproffs/content-schema';
import type { StoredLesson } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentImage } from '../content/ContentImage';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { fontSizes, partSizes, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import { bookColours } from './bookColours';
import { BookScene } from './BookScene';
import { LessonSigns } from './LessonSigns';
import { SourceLine } from './SourceLine';

type Block = StoredLesson['blocks'][number];

/** The height of the pictures from the package, which take the width that their shape needs. */
const pictureHeight = 156;

/** How many letters a name and its value may have together to share one line of a row. */
const lettersOfRow = 36;

/**
 * The space over a block, in dp: more over a heading, which begins something new,
 * and less under it and under a picture, which belong to what follows.
 */
function spaceOver(block: Block, before: Block | undefined): number {
  if (before === undefined) return block.type === 'heading' ? 20 : 14;
  if (block.type === 'heading' || block.type === 'remember') return 36;
  if (before.type === 'heading') return block.type === 'paragraph' ? 6 : 12;
  if (before.type === 'scene' || before.type === 'picture') return 16;
  return 20;
}

interface LessonBlocksProps {
  packageId: string;
  lesson: StoredLesson;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
}

export function LessonBlocks({
  packageId,
  lesson,
  provisions,
  onOpenProvision,
}: LessonBlocksProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  return lesson.blocks.map((block, index) => {
    // A lesson's blocks never change order in a release, so their places are their keys.
    const key = `${block.type}-${String(index)}`;
    const marginTop = spaceOver(block, lesson.blocks[index - 1]) * fit;
    switch (block.type) {
      case 'heading': {
        const text = textIn(block.text, language);
        return (
          <ContentText
            key={key}
            language={text.language}
            accessibilityRole="header"
            style={[styles.heading, { marginTop }]}
          >
            {text.text}
          </ContentText>
        );
      }
      case 'paragraph': {
        const text = textIn(block.text, language);
        const title = block.title === undefined ? undefined : textIn(block.title, language);
        return (
          <View key={key} style={{ marginTop }} testID={`lesson-paragraph-${String(index)}`}>
            {title === undefined ? null : (
              <ContentText
                language={title.language}
                accessibilityRole="header"
                style={[styles.step, { marginBottom: 4 * fit }]}
              >
                {title.text}
              </ContentText>
            )}
            <ContentText language={text.language} style={styles.text}>
              {text.text}
            </ContentText>
            {block.points === undefined ? null : <Points points={block.points} marginTop={10} />}
            {block.rows === undefined ? null : <Rows rows={block.rows} />}
            <SourceLine
              sources={block.sources}
              provisions={provisions}
              onOpen={onOpenProvision}
              advice={block.advice === true}
              testID={`lesson-sources-${String(index)}`}
            />
          </View>
        );
      }
      case 'picture':
        return (
          <View
            key={key}
            style={[
              styles.card,
              styles.picture,
              { marginTop, borderRadius: 20 * fit, padding: spacing.m * fit },
            ]}
            testID={`lesson-picture-${String(index)}`}
          >
            <ContentImage
              packageId={packageId}
              file={block.file}
              alt={textIn(block.alt, language)}
              style={[styles.image, { height: pictureHeight * fit }]}
            />
          </View>
        );
      case 'scene':
        return (
          <View key={key} testID={`lesson-scene-${String(index)}`}>
            <BookScene
              scene={block.scene}
              alt={textIn(block.alt, language)}
              marginTop={marginTop}
            />
            {block.legend === undefined ? null : <Legend legend={block.legend} />}
          </View>
        );
      case 'signs':
        return <LessonSigns key={key} signs={block.signs} marginTop={marginTop} />;
      case 'remember':
        return (
          <View
            key={key}
            style={[
              styles.card,
              {
                marginTop,
                borderRadius: 20 * fit,
                paddingHorizontal: 18 * fit,
                paddingVertical: spacing.m * fit,
              },
            ]}
            testID="lesson-remember"
          >
            <AppText accessibilityRole="header" style={styles.remember}>
              {t('book.remember')}
            </AppText>
            <Points points={block.points} marginTop={8} />
          </View>
        );
    }
  });
}

/** Short points, one under the other, each after a dot. */
function Points({ points, marginTop }: { points: readonly LocalizedText[]; marginTop: number }) {
  const { language } = useLanguage();
  const fit = useFit();
  return (
    <View style={{ marginTop: marginTop * fit, gap: spacing.s * fit }}>
      {points.map((point, index) => {
        const text = textIn(point, language);
        return (
          <View key={index} style={[styles.point, { gap: 12 * fit }]}>
            <View
              style={[
                styles.dot,
                { width: 7 * fit, height: 7 * fit, borderRadius: 4 * fit, marginTop: 10 * fit },
              ]}
            />
            <ContentText language={text.language} style={[styles.text, styles.fills]}>
              {text.text}
            </ContentText>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Rows with a name and its value, such as a speed and how far one drives before the
 * car stands. Short values stand beside their names; if one of them is longer, every
 * value stands under its name, so that the rows look alike.
 */
function Rows({ rows }: { rows: readonly { name: LocalizedText; value: LocalizedText }[] }) {
  const { language } = useLanguage();
  const fit = useFit();
  const texts = rows.map((row) => ({
    name: textIn(row.name, language),
    value: textIn(row.value, language),
  }));
  const under = texts.some(
    ({ name, value }) => name.text.length + value.text.length > lettersOfRow,
  );
  return (
    <View
      style={[
        styles.card,
        { marginTop: 12 * fit, borderRadius: 16 * fit, paddingHorizontal: spacing.m * fit },
      ]}
    >
      {texts.map(({ name, value }, index) => (
        <View
          key={index}
          accessible
          accessibilityLabel={`${name.text}: ${value.text}`}
          accessibilityLanguage={name.language}
          style={[
            under ? { gap: 2 * fit } : [styles.row, { gap: spacing.m * fit }],
            { paddingVertical: 10 * fit },
            index > 0 && styles.parted,
          ]}
        >
          <ContentText
            language={name.language}
            style={[styles.text, under ? styles.strong : styles.name]}
          >
            {name.text}
          </ContentText>
          <ContentText
            language={value.language}
            style={[styles.text, !under && [styles.strong, styles.value]]}
          >
            {value.text}
          </ContentText>
        </View>
      ))}
    </View>
  );
}

/** What the numbers in a picture point at, each after its number, as it stands in the picture. */
function Legend({ legend }: { legend: readonly LocalizedText[] }) {
  const { language } = useLanguage();
  const fit = useFit();
  return (
    <View style={{ marginTop: 12 * fit, gap: spacing.s * fit }}>
      {legend.map((entry, index) => {
        const text = textIn(entry, language);
        return (
          <View key={index} style={[styles.point, { gap: 10 * fit }]}>
            <View
              style={[
                styles.number,
                {
                  minWidth: 22 * fit,
                  height: 22 * fit,
                  borderRadius: 11 * fit,
                  marginTop: 1 * fit,
                },
              ]}
            >
              <AppText style={styles.numeral}>{String(index + 1)}</AppText>
            </View>
            <ContentText language={text.language} style={[styles.legend, styles.fills]}>
              {text.text}
            </ContentText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
  },
  heading: {
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  text: {
    fontSize: partSizes.lesson,
  },
  card: {
    backgroundColor: bookColours.tint,
  },
  picture: {
    alignItems: 'center',
  },
  image: {
    maxWidth: '100%',
  },
  point: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dot: {
    backgroundColor: bookColours.line,
  },
  fills: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  parted: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: bookColours.line,
  },
  name: {
    flexGrow: 1,
    flexShrink: 1,
  },
  strong: {
    fontWeight: '600',
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: bookColours.ink,
  },
  numeral: {
    color: '#ffffff',
    fontSize: partSizes.source,
    fontWeight: '600',
  },
  legend: {
    fontSize: fontSizes.body,
  },
  remember: {
    color: bookColours.ink,
    fontSize: partSizes.lesson,
    fontWeight: '600',
  },
});
