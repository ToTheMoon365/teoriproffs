import type { ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';

import { dealt } from './rising';
import { sizes, tableOf, type TablePlace } from './table';

/** The room round a card for its shadow, in dp at a fit of 1. Android keeps one picture of the card with it, which is all that moves as it is dealt. */
const air = 24;
/** The most cards that come one after another. The others lie there with the last of them. */
const mostDealt = 9;
/** How high the title over the rows is, with its air, in dp at a fit of 1. */
const heading = 44;
/** How high the line under everything is, in dp at a fit of 1. */
const noted = 40;

interface OnTable {
  key: string;
  face: ReactNode;
}

/** Where a table lies on its page, and the room at its foot that the phone needs, in dp. */
export interface TableRoom {
  top: number;
  width: number;
  height: number;
  under: number;
}

interface CardTableProps {
  room: TableRoom;
  /** The point on the page from which the cards are dealt. */
  from: { x: number; y: number };
  /** How far they have been dealt, from 0 to 1. */
  shown: Animated.Value;
  /** The wide card that lies first. */
  first?: OnTable | undefined;
  /** Those that lie two in a row, or as many as `columns` says, and how high they are at most, in dp at a fit of 1. */
  cards: readonly { key: string; face: (place: TablePlace) => ReactNode }[];
  columns?: number | undefined;
  most?: number | undefined;
  /** What stands in their place when there is none. */
  none?: string;
  /** The rows that lie after them, with what stands over them. */
  rows?: readonly OnTable[];
  title?: string | undefined;
  /** A line under everything, such as what is still to come. */
  note?: string | undefined;
  testID: string;
}

/** The cards of a page, dealt to the table (S33, S14, WP-258). */
export function CardTable({
  room: { top, width, height, under },
  from,
  shown,
  first,
  cards,
  columns,
  most,
  none,
  rows = [],
  title,
  note,
  testID,
}: CardTableProps) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const margin = pageMargin * fit;
  const wide = width - 2 * margin;
  const leads = first === undefined ? 0 : 1;
  const table = tableOf(
    cards.length,
    { width: wide, height: height - under },
    { mixed: leads > 0, after: rows.length > 0, columns, most },
    fit,
    fontScale,
  );
  const places = Math.min(mostDealt, leads + cards.length + rows.length);
  const row = sizes.row * fit * fontScale;
  const over = title === undefined ? 0 : heading * fit * fontScale;
  const rowsFrom = table.after + over;
  const lower = (index: number) => rowsFrom + index * (row + sizes.air * fit);
  const end = rows.length === 0 ? table.after : lower(rows.length);
  const lines = note === undefined ? 0 : noted * fit * fontScale;
  const lies = (order: number, place: Omit<TablePlace, 'lean'>, key: string, face: ReactNode) => (
    <Animated.View
      key={key}
      renderToHardwareTextureAndroid
      pointerEvents="box-none"
      style={[
        styles.at,
        {
          left: place.x - air * fit,
          top: place.y - air * fit,
          width: place.width + 2 * air * fit,
          height: place.height + 2 * air * fit,
          padding: air * fit,
        },
        dealt(shown, Math.min(order, places - 1), places, {
          x: from.x - margin - place.x - place.width / 2,
          y: from.y - top - place.y - place.height / 2,
        }),
      ]}
    >
      {face}
    </Animated.View>
  );
  return (
    <Animated.View style={[styles.page, { top, height }]} testID={testID}>
      <ScrollView
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          height: Math.max(end + lines + under, height),
        }}
      >
        <View style={[styles.table, { marginHorizontal: margin }]}>
          {first === undefined
            ? null
            : lies(
                0,
                { x: 0, y: sizes.over * fit, width: wide, height: sizes.mixed * fit * fontScale },
                first.key,
                first.face,
              )}
          {cards.map(({ key, face }, index) => {
            const place = table.cards[index];
            return place === undefined ? null : lies(index + leads, place, key, face(place));
          })}
          {cards.length > 0 || none === undefined ? null : (
            <Animated.View style={[styles.none, { top: table.after + 14 * fit, opacity: shown }]}>
              <AppText variant="muted" style={styles.middle}>
                {none}
              </AppText>
            </Animated.View>
          )}
          {note === undefined ? null : (
            <Animated.View
              style={[styles.none, styles.note, { top: end, height: lines, opacity: shown }]}
            >
              <AppText variant="muted" style={styles.middle}>
                {note}
              </AppText>
            </Animated.View>
          )}
          {title === undefined ? null : (
            <Animated.View
              style={[styles.title, { top: table.after, height: over, opacity: shown }]}
            >
              <AppText accessibilityRole="header" style={styles.heading}>
                {title}
              </AppText>
            </Animated.View>
          )}
          {rows.map(({ key, face }, index) =>
            lies(
              leads + cards.length + index,
              { x: 0, y: lower(index), width: wide, height: row },
              key,
              face,
            ),
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { position: 'absolute', left: 0, right: 0 },
  // The cards lie in the same places in every language.
  table: { flex: 1, direction: 'ltr' },
  at: { position: 'absolute' },
  none: { position: 'absolute', left: 0, right: 0 },
  note: { justifyContent: 'center' },
  middle: { textAlign: 'center' },
  title: { position: 'absolute', left: 4, right: 4, justifyContent: 'flex-end', paddingBottom: 10 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
});
