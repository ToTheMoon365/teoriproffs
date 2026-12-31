// Välj själv on Övning (S43, WP-258): everything there is to practise, dealt
// from the deck to the table, so that the learner sees all of it at once. First
// lies the wide card of mixed questions (SWR-APP-001), then the test areas with
// how much the learner can against the pass mark (SWR-APP-214), and then Dina
// fel (SWR-APP-008), the saved questions (SWR-APP-007) and the conversations
// with the coach (SWR-APP-239). A tap on a card starts it at once. One that
// holds nothing yet is faint. In the free version the way to all the questions
// stands last (SWR-APP-096).
import type { InstalledRelease } from '@teoriproffs/local-store';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import { memo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';

import deck from '../../../assets/signpost/things/practice.webp';
import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { goGreen } from '../../design/GoButton';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { areaNameIn, type ShownText } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { native } from '../../part/motion';
import { PassRing } from '../../part/PassRing';
import { dealt } from '../../part/rising';
import { SoftRow } from '../../part/SoftRow';
import type { PracticeFacts } from '../readPractice';
import type { PracticeScope } from '../session';
import { areaThing, wayThings } from '../things';

import { sizes, tableOf, type TablePlace } from './table';
import type { CardTurns } from './useCardTurns';

const look = partColours.practice;
/** The room round a card for its shadow, in dp at a fit of 1. Android keeps one picture of the card with it, which is all that moves as it is dealt. */
const air = 24;
/** In dp at a fit of 1: the ring on a card, how thick it is, the thing in it, and a thing without a ring. */
const ring = { size: 61, thick: 5.5, thing: 43, alone: 66 } as const;

interface TablePageProps {
  release: InstalledRelease;
  facts: PracticeFacts;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** What the way to all the questions says, in the free version. */
  unlock: { title: string; line: string } | undefined;
  /** Where it lies on the page, and the room at its foot that the phone needs, in dp. */
  top: number;
  width: number;
  height: number;
  under: number;
  /** The middle of the deck on the page, from which the cards are dealt. */
  from: { x: number; y: number };
  /** How far the cards have been dealt, from 0 to 1. */
  shown: Animated.Value;
  /** Starts a session, whose first question is on the back of the card under the finger. */
  turns: CardTurns;
  onCoach: () => void;
  onUnlock: () => void;
}

/** Where a card lies on the table. */
type At = Omit<TablePlace, 'lean'>;
/** The most cards that it can have. */
const most = 16;
/** A copy of a card, which only shows, has nothing to press. */
const still = () => undefined;

/** A card on the table. */
interface OnTable {
  id: string;
  name: ShownText;
  line: string;
  /** The colour of the line, where it has a meaning. */
  ink?: string;
  thing: ImageSourcePropType;
  share?: number | undefined;
  spoken?: string;
  /** The session that it starts, or what else it opens, or nothing yet. */
  opens: PracticeScope | (() => void) | undefined;
}

export function TablePage({
  release,
  facts,
  pass,
  unlock,
  top,
  width,
  height,
  under,
  from,
  shown,
  turns,
  onCoach,
  onUnlock,
}: TablePageProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const margin = pageMargin * fit;
  const mixed = facts.offered > 0;
  const own = (text: string): ShownText => ({ text, language });
  const count = (number: number) => t('practice.questionCount', { count: number });
  const cards: OnTable[] = [
    ...facts.page.areas.map(({ id, questions, share }): OnTable => {
      const name = areaNameIn(release.definition.testAreas, id, language);
      const percent = share === undefined ? undefined : Math.round(100 * share);
      return {
        id: `practice-area-${id}`,
        name,
        thing: areaThing(id).small,
        share,
        ...(percent === undefined || share === undefined
          ? { line: count(questions) }
          : {
              line: t('practice.page.percent', { percent }),
              ink: (share >= pass ? meaningColours.good : meaningColours.gap).ink,
              spoken: t('practice.page.areaSpoken', {
                area: name.text,
                percent,
                pass: Math.round(100 * pass),
              }),
            }),
        opens: questions === 0 ? undefined : { kind: 'area', testArea: id },
      };
    }),
    {
      id: 'practice-mistakes',
      name: own(t('practice.mistakes')),
      thing: wayThings.mistakes.small,
      ...(facts.mistakes === 0
        ? { line: t('practice.stage.noMistakes'), opens: undefined }
        : {
            line: count(facts.mistakes),
            ink: meaningColours.wrong.ink,
            opens: { kind: 'mistakes' },
          }),
    },
    {
      id: 'practice-saved',
      name: own(t('practice.savedScope')),
      thing: wayThings.saved.small,
      ...(facts.saved === 0
        ? { line: t('practice.stage.nothingYet'), opens: undefined }
        : { line: count(facts.saved), opens: { kind: 'saved' } }),
    },
    {
      id: 'practice-coach',
      name: own(t('coach.conversations.title')),
      thing: wayThings.coach.small,
      ...(facts.conversations === 0
        ? { line: t('practice.stage.nothingYet'), opens: undefined }
        : {
            line: t('coach.conversations.count', { count: facts.conversations }),
            opens: onCoach,
          }),
    },
  ];
  const table = tableOf(
    cards.length,
    { width: width - 2 * margin, height: height - under },
    { mixed, after: unlock !== undefined },
    fit,
    fontScale,
  );
  const places = cards.length + (mixed ? 1 : 0) + (unlock === undefined ? 0 : 1);
  const wide = width - 2 * margin;
  /** Which card turns into a question: that one stays until the session has it, and all the others go out. */
  const [chosen] = useState(() => native(-1));
  const scrolled = useRef(0);
  const [stay] = useState(() =>
    Array.from({ length: most }, (_, order) =>
      Animated.multiply(
        turns.card,
        Animated.add(
          turns.round,
          Animated.multiply(
            chosen.interpolate({
              inputRange: [order - 1, order, order + 1],
              outputRange: [0, 1, 0],
              extrapolate: 'clamp',
            }),
            Animated.subtract(1, turns.round),
          ),
        ),
      ),
    ),
  );
  const start = (order: number, place: At, scope: PracticeScope, face: ReactNode) => {
    chosen.setValue(order);
    turns.start(scope, {
      face: (
        <View
          style={[
            styles.at,
            {
              left: 1 - place.width / 2,
              top: 1 - place.height / 2,
              width: place.width,
              height: place.height,
            },
          ]}
        >
          {face}
        </View>
      ),
      onDeck: false,
      width: place.width,
      height: place.height,
      x: margin + place.x + place.width / 2,
      y: top + place.y + place.height / 2 - scrolled.current,
    });
  };
  const dealtTo = (order: number, place: At) => {
    const way = dealt(shown, order, places, {
      x: from.x - margin - place.x - place.width / 2,
      y: from.y - top - place.y - place.height / 2,
    });
    const stays = stay[order];
    return stays === undefined ? way : { ...way, opacity: Animated.multiply(way.opacity, stays) };
  };
  /** Where a card lies, with the room for its shadow, and how it comes there from the deck. */
  const lies = (order: number, place: At) => [
    styles.at,
    {
      left: place.x - air * fit,
      top: place.y - air * fit,
      width: place.width + 2 * air * fit,
      height: place.height + 2 * air * fit,
      padding: air * fit,
    },
    dealtTo(order, place),
  ];
  const row = sizes.row * fit * fontScale;
  const mixedAt = { x: 0, y: sizes.over * fit, width: wide, height: sizes.mixed * fit * fontScale };
  const mixedLine = t('practice.page.mixedLine', { count: facts.offered });
  return (
    <Animated.View style={[styles.page, { top, height }]} testID="practice-table">
      <ScrollView
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        onScroll={({ nativeEvent }) => {
          scrolled.current = nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{ height: Math.max(table.height + under, height) }}
      >
        <View style={[styles.table, { marginHorizontal: margin }]}>
          {mixed ? (
            <Animated.View
              renderToHardwareTextureAndroid
              pointerEvents="box-none"
              style={lies(0, mixedAt)}
            >
              <Mixed
                line={mixedLine}
                onPress={() => {
                  start(0, mixedAt, { kind: 'all' }, <Mixed line={mixedLine} onPress={still} />);
                }}
              />
            </Animated.View>
          ) : null}
          {cards.map((one, index) => {
            const place = table.cards[index];
            const order = index + (mixed ? 1 : 0);
            return place === undefined ? null : (
              <Animated.View
                key={one.id}
                renderToHardwareTextureAndroid
                pointerEvents="box-none"
                style={lies(order, place)}
              >
                <TableCard
                  {...one}
                  pass={pass}
                  place={place}
                  onPress={() => {
                    const { opens } = one;
                    if (typeof opens === 'function') opens();
                    else if (opens !== undefined) {
                      const face = <TableCard {...one} pass={pass} place={place} onPress={still} />;
                      start(order, place, opens, face);
                    }
                  }}
                />
              </Animated.View>
            );
          })}
          {unlock === undefined ? null : (
            <Animated.View
              renderToHardwareTextureAndroid
              pointerEvents="box-none"
              style={lies(places - 1, { x: 0, y: table.after, width: wide, height: row })}
            >
              <SoftRow look={look} {...unlock} onPress={onUnlock} testID="practice-unlock" />
            </Animated.View>
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

/** Questions from every test area: the deck of the sign, and the way in. */
function Mixed({ line, onPress }: { line: string; onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('practice.page.mixed')}, ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        styles.mixed,
        {
          borderRadius: 22 * fit,
          gap: 14 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="practice-mixed"
    >
      <Image source={deck} fadeDuration={0} style={{ width: 62 * fit, height: 62 * fit }} />
      <View style={styles.fill}>
        <AppText style={styles.mixedName}>{t('practice.page.mixed')}</AppText>
        <AppText style={styles.line}>{line}</AppText>
      </View>
      <View style={[styles.go, { width: 40 * fit, height: 40 * fit, borderRadius: 20 * fit }]}>
        <Icon icon={ArrowRight} directional colour={colours.onAccent} size={21} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
}

const TableCard = memo(function TableCard({
  id,
  name,
  line,
  ink,
  thing,
  share,
  spoken,
  opens,
  onPress,
  pass,
  place,
}: OnTable & { pass: number; place: TablePlace; onPress: () => void }) {
  const fit = useFit();
  const open = opens !== undefined;
  const picture = (size: number): ReactNode => (
    <Image source={thing} fadeDuration={0} style={{ width: size * fit, height: size * fit }} />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? `${name.text}, ${line}`}
      accessibilityState={{ disabled: !open }}
      disabled={!open}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        styles.small,
        {
          borderRadius: 22 * fit,
          paddingHorizontal: 10 * fit,
          transform: [
            { rotate: pressed ? '0deg' : `${String(place.lean)}deg` },
            { scale: pressed ? 0.97 : 1 },
          ],
        },
        !open && styles.empty,
      ]}
      testID={id}
    >
      {share === undefined ? (
        <View style={[styles.middle, { height: ring.size * fit }]}>{picture(ring.alone)}</View>
      ) : (
        <PassRing
          size={ring.size * fit}
          thick={ring.thick * fit}
          share={share}
          pass={pass}
          look={look}
        >
          {picture(ring.thing)}
        </PassRing>
      )}
      <ContentText
        language={name.language}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.name, { marginTop: 8 * fit }]}
      >
        {name.text}
      </ContentText>
      <AppText
        style={[styles.line, ink === undefined ? null : [styles.says, { color: ink }]]}
        testID={`${id}-line`}
      >
        {line}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  page: { position: 'absolute', left: 0, right: 0 },
  // The cards lie in the same places in every language.
  table: { flex: 1, direction: 'ltr' },
  at: { position: 'absolute' },
  fill: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: '#fdfdfb',
    experimental_backgroundImage: 'linear-gradient(165deg, #ffffff, #f7f6f2)',
    boxShadow: '0 1.5px 0 rgba(22, 92, 102, 0.12), 0 9px 18px -8px rgba(16, 62, 72, 0.24)',
  },
  mixed: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  small: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  empty: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.98 }] },
  mixedName: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.2 },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  line: { color: look.ink, fontSize: 13.5, lineHeight: 18, textAlign: 'auto' },
  says: { fontWeight: '600' },
  go: { alignItems: 'center', justifyContent: 'center', backgroundColor: goGreen.middle },
});
