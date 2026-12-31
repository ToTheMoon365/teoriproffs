// A part of a chapter (D-242): its number and title, the words that open it, the room of
// its picture, and what one reads beside the picture, one thing at a time.
import type { Provision } from '@teoriproffs/content-schema';
import { Animated, StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { useLanguage } from '../../i18n/LanguageProvider';
import { LessonSigns } from '../LessonSigns';
import type { Lamp } from '../take/lampShapes';

import { AdviceCard } from './AdviceCard';
import { BookText } from './BookText';
import { areLetters, type Part, type Passage } from './chapter';
import { KeyLine } from './KeyLine';
import { LampRows } from './LampRows';
import { LetterRows } from './LetterRows';
import type { Look } from './looks';
import { usePage } from './page';
import { SourceBox } from './SourceBox';
import type { Room } from './spots';
import { TableRows } from './TableRows';

/**
 * How much there is of the words that the picture does not show. The ones that it does show
 * stand out, and they come forward as it turns to them, so that one sees that they are one.
 */
const aside = 0.72;
/** The room over a part, over the first one, over a step, and between the paragraphs of one, in dp. */
const rooms = { part: 64, first: 40, step: 42, words: 14 } as const;

export function PartPages({
  id,
  part,
  number,
  underSky,
  look,
  margin,
  room,
  hasSlot,
  point,
  shots,
  lamps,
  provisions,
  onOpenProvision,
}: {
  id: string;
  part: Part;
  number: number;
  /** Whether the dusk or the dawn ends over it, which is all the room that it needs. */
  underSky: boolean;
  look: Look;
  margin: number;
  room: Room;
  /** Whether its picture has a room of its own here. The one of the first part stands on the cover. */
  hasSlot: boolean;
  /** How far its picture has come through its shots, and the first and the last shot of each step. */
  point: Animated.Value | undefined;
  shots: readonly (readonly [first: number, last: number])[] | undefined;
  /** The lamps that its rows explain, in their order. */
  lamps: readonly Lamp[] | undefined;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
}) {
  const fit = useFit();
  const { language } = useLanguage();
  const { put } = usePage();
  /** How many lamps stand before each step. */
  const before = part.steps.map((_, i) =>
    part.steps
      .slice(0, i)
      .flat()
      .reduce((sum, { rows }) => sum + rows.length, 0),
  );
  /** The words of a step come forward with its picture, and stand back with it. */
  const forward = (i: number) => {
    const [first, last] = shots?.[i] ?? [0, 0];
    if (point === undefined || first === 0) return 1;
    return point.interpolate({
      inputRange: [first - 1, first, last + 0.001, last + 1],
      outputRange: [aside, 1, 1, aside],
      extrapolate: 'clamp',
    });
  };
  return (
    <View onLayout={put(id)} style={{ paddingBottom: 24 * fit }} testID={`part-${String(number)}`}>
      <View
        onLayout={put(`${id}.head`)}
        style={[
          styles.head,
          {
            gap: 14 * fit,
            paddingHorizontal: margin,
            marginTop: (underSky ? 0 : number === 1 ? rooms.first : rooms.part) * fit,
          },
        ]}
      >
        <BookText
          as="number"
          text={{ text: String(number), language }}
          colour={look.fill}
          accessible={false}
        />
        <BookText
          as="part"
          text={part.title}
          colour={look.title}
          accessibilityRole="header"
          style={styles.title}
        />
      </View>
      <View onLayout={put(`${id}.lead`)} style={{ paddingHorizontal: margin, marginTop: 18 * fit }}>
        {part.opens.map((passage, i) => (
          <PassageWords
            key={passage.text.text}
            id={`${id}.lead.p${String(i)}`}
            passage={passage}
            as="lead"
            isFirst={i === 0}
            look={look}
          />
        ))}
      </View>
      {hasSlot && part.scene !== undefined ? (
        <View
          onLayout={put(`${id}.slot`)}
          style={{ height: room.stage, marginTop: 30 * fit }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={part.scene.alt.text}
        />
      ) : null}
      {part.steps.map((step, i) => (
        <Animated.View
          key={step[0]?.text.text ?? i}
          onLayout={put(`${id}.s${String(i)}`)}
          // A margin, so that its place is that of its title.
          style={{
            paddingHorizontal: margin,
            marginTop: (hasSlot && i === 0 ? 26 : rooms.step) * fit,
            opacity: forward(i),
          }}
        >
          {step.map((passage, j) => (
            <PassageWords
              key={passage.text.text}
              id={`${id}.s${String(i)}.p${String(j)}`}
              rowsId={`${id}.s${String(i)}.rows`}
              passage={passage}
              as="words"
              isFirst={j === 0}
              look={look}
              lamps={lamps?.slice(before[i])}
            />
          ))}
        </Animated.View>
      ))}
      <View onLayout={put(`${id}.foot`)} style={{ paddingHorizontal: margin }}>
        <SourceBox
          sources={part.sources}
          provisions={provisions}
          onOpenProvision={onOpenProvision}
          look={look}
        />
      </View>
    </View>
  );
}

/** Words of a page as what they are: a paragraph, the sentence to take along, or an advice. */
function PassageWords({
  id,
  rowsId = `${id}.rows`,
  passage: { kind, title, text, rows, signs },
  as,
  isFirst,
  look,
  lamps,
}: {
  id: string;
  rowsId?: string;
  passage: Passage;
  as: 'lead' | 'words';
  isFirst: boolean;
  look: Look;
  lamps?: readonly Lamp[] | undefined;
}) {
  const fit = useFit();
  return (
    <>
      {title === undefined ? null : (
        <BookText as="step" text={title} colour={look.title} accessibilityRole="header" />
      )}
      {kind === 'key' ? <KeyLine id={id} text={text} look={look} /> : null}
      {kind === 'advice' ? <AdviceCard id={id} text={text} look={look} /> : null}
      {kind === 'words' ? (
        <BookText
          as={as}
          text={text}
          colour={look.text}
          style={{ marginTop: (title === undefined ? (isFirst ? 0 : rooms.words) : 10) * fit }}
        />
      ) : null}
      {rows.length === 0 ? null : lamps !== undefined ? (
        <LampRows id={rowsId} rows={rows} lamps={lamps} />
      ) : areLetters(rows) ? (
        <LetterRows id={rowsId} rows={rows} look={look} />
      ) : (
        <TableRows id={rowsId} rows={rows} look={look} />
      )}
      {signs.length === 0 ? null : <LessonSigns signs={signs} marginTop={18 * fit} />}
    </>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
});
