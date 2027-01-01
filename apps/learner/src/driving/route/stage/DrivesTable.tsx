// Every drive on the phone as a card on the table (S35, WP-258), the newest
// first: its small map, its day, when it began and how far it was, and a mark
// that says whether there is something to practise. A tap opens the drive.
import { memo, type ReactNode } from 'react';
import { StyleSheet, View, type Animated } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '../../../design/AppText';
import { useFit } from '../../../design/fit';
import { Pressable } from '../../../design/Pressable';
import { colours, meaningColours } from '../../../design/tokens';
import { partColours } from '../../../home/parts';
import { CardTable, type TableRoom } from '../../../part/CardTable';
import { Drawn } from '../../../part/Drawn';
import type { TablePlace } from '../../../part/table';
import { cardStyles, shadowOf } from '../../../part/ThingCard';
import { VerdictMark } from '../../../exam/VerdictMark';
import { useDriveWords } from '../driveName';
import { Globe, smallWide } from '../Globe';
import { mapKey } from '../DrawsMaps';
import type { Drive } from '../../record/drives';
import type { Result } from '../results';

import { useWent } from './Went';

const look = partColours.drive;
/** With more drives than this, three of them lie in a row. */
const fewInRows = 6;
/** In dp at a fit of 1: the mark on a map, and the figure in it. */
const mark = { size: 24, figure: 14 } as const;

interface DrivesTableProps {
  drives: readonly Drive[];
  found: ReadonlyMap<number, Result | undefined>;
  /** The maps that have been drawn just now, by mapKey. */
  drawn: ReadonlyMap<string, string>;
  room: TableRoom;
  /** The middle of the map in front, from which the cards are dealt. */
  from: { x: number; y: number };
  /** How far the cards have been dealt, from 0 to 1. */
  shown: Animated.Value;
  /** Who made the maps, whom the licence wants to be named beside them. */
  credit: string | undefined;
  onDrive: (drive: number) => void;
  /** The way of a tester to the example, which only a development build has. */
  example: ReactNode;
}

export function DrivesTable({
  drives,
  found,
  drawn,
  room,
  from,
  shown,
  credit,
  onDrive,
  example,
}: DrivesTableProps) {
  return (
    <CardTable
      room={room}
      from={from}
      shown={shown}
      columns={drives.length > fewInRows ? 3 : 2}
      cards={drives.map((drive) => ({
        key: String(drive.id),
        face: (place) => (
          <DriveCard
            drive={drive}
            result={found.get(drive.id)}
            reads={!found.has(drive.id)}
            drawn={drawn.get(mapKey(drive.id, 'small'))}
            place={place}
            onOpen={onDrive}
          />
        ),
      }))}
      rows={example === undefined ? [] : [{ key: 'example', face: example }]}
      note={credit}
      testID="drives-table"
    />
  );
}

const DriveCard = memo(function DriveCard({
  drive,
  result,
  reads,
  drawn,
  place: { lean },
  onOpen,
}: {
  drive: Drive;
  result: Result | undefined;
  reads: boolean;
  drawn: string | undefined;
  place: TablePlace;
  onOpen: (drive: number) => void;
}) {
  const fit = useFit();
  const { nameOf, sizeOf, shortDayOf, clockOf, kmOf } = useDriveWords();
  const wentOf = useWent();
  const count = result?.practise.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[nameOf(drive), sizeOf(drive), wentOf(result, reads)].join('. ')}
      onPress={() => {
        onOpen(drive.id);
      }}
      style={({ pressed }) => [
        cardStyles.card,
        shadowOf(look),
        styles.card,
        {
          borderRadius: 22 * fit,
          paddingHorizontal: 6 * fit,
          transform: [
            { rotate: pressed ? '0deg' : `${String(lean)}deg` },
            { scale: pressed ? 0.97 : 1 },
          ],
        },
      ]}
      testID={`drive-card-${String(drive.id)}`}
    >
      <View>
        <Globe drive={drive} result={result} drawn={drawn} place="small" side={smallWide * fit} />
        {count === undefined ? null : (
          <View style={[styles.mark, { right: -5 * fit, bottom: -4 * fit }]}>
            {count === 0 ? <VerdictMark passed size={mark.size} /> : <Count count={count} />}
          </View>
        )}
      </View>
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.name, { marginTop: 9 * fit }]}
      >
        {drive.name ?? shortDayOf(drive.id)}
      </AppText>
      <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.line}>
        {`${clockOf(drive.id)} · ${kmOf(drive.metres)}`}
      </AppText>
    </Pressable>
  );
});

/** How many things there are to practise, in the orange of a gap. */
function Count({ count }: { count: number }) {
  const fit = useFit();
  const side = mark.size * fit;
  return (
    <View style={[styles.count, { width: side, height: side }]}>
      <Svg width={side} height={side} viewBox="0 0 24 24" style={StyleSheet.absoluteFill}>
        <Circle cx={12} cy={12} r={12} fill={meaningColours.gap.mark} />
      </Svg>
      <Drawn size={mark.figure * fit} colour={colours.surface}>
        {String(count)}
      </Drawn>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute' },
  count: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  line: { color: look.ink, fontSize: 13.5, lineHeight: 18, textAlign: 'center' },
});
