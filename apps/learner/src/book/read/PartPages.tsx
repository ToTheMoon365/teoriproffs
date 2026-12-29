// A part of a chapter (D-242): its number and title, the words that open it, the room of
// its picture, and what one reads beside the picture, one thing at a time.
import type { Provision } from '@teoriproffs/content-schema';
import { View } from 'react-native';

import { useFit } from '../../design/fit';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { Lamp } from '../take/lampShapes';

import { AdviceCard } from './AdviceCard';
import { BookText } from './BookText';
import type { Part, Passage } from './chapter';
import { KeyLine } from './KeyLine';
import { LampRows } from './LampRows';
import { LetterRows } from './LetterRows';
import type { Look } from './looks';
import { usePage } from './page';
import { SourceBox } from './SourceBox';
import type { Room } from './spots';

/** The room over a part, over a step, and between the paragraphs of one, in dp. */
const rooms = { part: 88, step: 52, words: 14 } as const;
/** A step has at least so much of the room under the picture, so that its shot gets time. */
const least = 0.58;

export function PartPages({
  id,
  part,
  number,
  look,
  margin,
  room,
  hasSlot,
  lamps,
  provisions,
  onOpenProvision,
}: {
  id: string;
  part: Part;
  number: number;
  look: Look;
  margin: number;
  room: Room;
  /** Whether its picture has a room of its own here. The one of the first part stands on the cover. */
  hasSlot: boolean;
  /** The lamps that its rows explain, in their order. */
  lamps: readonly Lamp[] | undefined;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
}) {
  const fit = useFit();
  const { language } = useLanguage();
  const { put } = usePage();
  const isPictured = hasSlot || number === 1;
  /** How many lamps stand before each step. */
  const before = part.steps.map((_, i) =>
    part.steps
      .slice(0, i)
      .flat()
      .reduce((sum, { rows }) => sum + rows.length, 0),
  );
  return (
    <View onLayout={put(id)} style={{ paddingBottom: 24 * fit }} testID={`part-${String(number)}`}>
      <View
        onLayout={put(`${id}.head`)}
        style={{ paddingHorizontal: margin, marginTop: number === 1 ? 0 : rooms.part * fit }}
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
          style={{ marginTop: 2 * fit }}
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
          style={{ height: room.stage, marginTop: 44 * fit }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={part.scene.alt.text}
        />
      ) : null}
      {part.steps.map((step, i) => (
        <View
          key={step[0]?.text.text ?? i}
          onLayout={put(`${id}.s${String(i)}`)}
          style={{
            paddingHorizontal: margin,
            paddingTop: (hasSlot && i === 0 ? 34 : rooms.step) * fit,
            // The last step has the page to itself, because its picture goes with it.
            minHeight:
              isPictured && i < part.steps.length - 1
                ? (room.window - room.stage) * least
                : undefined,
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
        </View>
      ))}
      <View style={{ paddingHorizontal: margin }}>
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
  passage: { kind, title, text, rows },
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
      {rows.length === 0 ? null : lamps === undefined ? (
        <LetterRows id={rowsId} rows={rows} look={look} />
      ) : (
        <LampRows id={rowsId} rows={rows} lamps={lamps} />
      )}
    </>
  );
}
