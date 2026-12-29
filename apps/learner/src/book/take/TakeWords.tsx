// The words of one step of a take (D-242): what it is about in large letters, one to
// three lines, and as quietly as elsewhere in the book where they come from.
import type { Provision } from '@teoriproffs/content-schema';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { minTouchSize } from '../../design/tokens';
import type { ShownText } from '../../i18n/contentText';
import { SourceLine } from '../SourceLine';

import { AdviceCard } from './AdviceCard';
import type { Beat } from './deck';
import type { RoundPicture, Take } from './take';
import type { TakeLook } from './takeColours';

export function TakeWords({
  beat,
  over,
  parts,
  isNow,
  look,
  light,
  turn,
  onTurn,
  take,
  rounds = [],
  provisions,
  onOpenProvision,
}: {
  beat: Exclude<Beat, { kind: 'names' }>;
  /** What stands small over the large words: the chapter, or the part of the lesson. */
  over: string | undefined;
  /** What the parts of the lesson are about, which its cover says. */
  parts: readonly ShownText[];
  /** Whether it is the step that one is at. */
  isNow: boolean;
  look: TakeLook;
  /** The colour of the lamp that the step is about. */
  light: string | undefined;
  /** Which row the picture shows now, and what lets it show another one. */
  turn: number;
  onTurn: (turn: number) => void;
  take: Take;
  /** The small pictures beside what the lesson says at its end. */
  rounds?: readonly RoundPicture[] | undefined;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  // Rows need the room that the small words over them would take.
  const hasRows = 'rows' in beat && beat.rows.length > 0;
  const label =
    over === undefined || hasRows ? null : (
      <AppText style={[styles.over, { color: look.ink, marginBottom: 3 * fit }]}>{over}</AppText>
    );
  if (beat.kind === 'cover') {
    return (
      <>
        {label}
        <ContentText
          language={beat.title.language}
          accessibilityRole="header"
          style={[styles.cover, { color: look.title }]}
        >
          {beat.title.text}
        </ContentText>
        <View style={{ gap: 9 * fit, marginTop: 12 * fit }}>
          {parts.map(({ text, language }) => (
            <View key={text} style={[styles.row, { gap: 13 * fit }]}>
              <View
                style={{
                  width: 18 * fit,
                  height: 4 * fit,
                  borderRadius: 2 * fit,
                  backgroundColor: look.fill,
                }}
              />
              <ContentText language={language} style={[styles.part, { color: look.quiet }]}>
                {text}
              </ContentText>
            </View>
          ))}
        </View>
      </>
    );
  }
  if (beat.kind === 'remember') {
    return (
      <>
        <AppText accessibilityRole="header" style={[styles.cover, { color: look.title }]}>
          {t('book.remember')}
        </AppText>
        <View style={{ gap: 18 * fit, marginTop: 20 * fit }}>
          {beat.points.map(({ text, language }, i) => (
            <View key={text} style={[styles.row, { gap: 14 * fit }]}>
              <SmallPicture take={take} round={rounds[i]} />
              <ContentText language={language} style={[styles.point, { color: look.text }]}>
                {text}
              </ContentText>
            </View>
          ))}
        </View>
      </>
    );
  }
  const isPoint = beat.kind === 'point';
  return (
    <>
      {label}
      <View style={[styles.head, { gap: 12 * fit }]}>
        {isPoint && beat.number !== undefined ? (
          <Round look={look} text={String(beat.number)} size={36} />
        ) : null}
        <ContentText
          language={beat.title.language}
          accessibilityRole="header"
          style={[
            isPoint ? styles.name : beat.kind === 'opens' ? styles.opens : styles.says,
            { color: light ?? look.title },
          ]}
        >
          {beat.title.text}
        </ContentText>
      </View>
      {beat.text === undefined ? null : beat.advice ? (
        <AdviceCard text={beat.text} look={look} isLit={isNow} />
      ) : (
        <ContentText
          language={beat.text.language}
          style={[isPoint ? styles.line : styles.text, { color: look.text, marginTop: 7 * fit }]}
        >
          {beat.text.text}
        </ContentText>
      )}
      {isPoint || beat.rows.length === 0 ? null : (
        <View style={{ marginTop: 8 * fit }}>
          {beat.rows.map(({ name, line }, i) => (
            <Pressable
              key={name.text}
              accessibilityRole="button"
              accessibilityLabel={`${name.text}. ${line.text}`}
              accessibilityState={{ selected: i === turn }}
              onPress={() => {
                onTurn(i);
              }}
              style={[
                styles.row,
                { gap: 13 * fit, minHeight: minTouchSize * fit, minWidth: minTouchSize * fit },
              ]}
              testID={`take-row-${String(i)}`}
            >
              <Round look={look} text={name.text} size={34} isLit={i === turn} />
              <ContentText language={line.language} style={[styles.point, { color: look.text }]}>
                {line.text}
              </ContentText>
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ marginTop: 8 * fit }}>
        <SourceLine
          // What several steps share stands in full where their part opens.
          sources={isPoint && beat.advice ? [] : beat.sources}
          provisions={provisions}
          onOpen={onOpenProvision}
          ink={look.ink}
          quiet={look.quiet}
        />
      </View>
    </>
  );
}

/** How wide a small picture is, in dp. */
const small = 72;

/** A point of one of the pictures in a round, which the words beside it say again. */
function SmallPicture({ take, round }: { take: Take; round: RoundPicture | undefined }) {
  const fit = useFit();
  const picture = round === undefined ? undefined : take.sets[round.set]?.pictures[round.picture];
  if (round === undefined || picture === undefined) return null;
  const size = small * fit;
  const [wide, high] = [size * round.zoom, size * round.zoom * 1.25];
  return (
    <View
      style={[styles.small, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={picture.source}
        fadeDuration={0}
        accessible={false}
        style={{
          position: 'absolute',
          width: wide,
          height: high,
          left: size / 2 - round.x * wide,
          top: size / 2 - round.y * high,
        }}
      />
    </View>
  );
}

/** A number or a letter in its round. One that the picture shows now is filled. */
function Round({
  look,
  text,
  size,
  isLit = false,
}: {
  look: TakeLook;
  text: string;
  size: number;
  isLit?: boolean;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.round,
        {
          width: size * fit,
          height: size * fit,
          borderRadius: (size / 2) * fit,
          backgroundColor: isLit ? look.ink : look.round,
        },
      ]}
    >
      <AppText
        allowFontScaling={false}
        style={[styles.letter, { color: isLit ? look.ground : look.roundInk }]}
      >
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  over: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  cover: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '600',
  },
  part: {
    flexShrink: 1,
    fontSize: 17,
    lineHeight: 24,
  },
  opens: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
  },
  name: {
    flexShrink: 1,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '600',
  },
  says: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '600',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  line: {
    fontSize: 20,
    lineHeight: 29,
  },
  text: {
    fontSize: 18,
    lineHeight: 27,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  point: {
    flex: 1,
    fontSize: 18,
    lineHeight: 26,
  },
  small: {
    overflow: 'hidden',
    backgroundColor: '#ece7dd',
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
});
