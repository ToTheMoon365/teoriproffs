// The top of a new Home (WP-257): the greeting, and the learner's picture,
// which leads to Din plan, Framsteg and the settings.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { Sheet } from '../design/Sheet';
import { CardRow, Hairline, WhiteCard } from '../design/WhiteCard';
import { Marked } from '../home/Marked';
import { PartDrawing } from '../home/PartDrawing';
import { ProgressDrawing } from '../home/ProgressDrawing';
import { initialOf } from '../newLearner/answers';
import { avatars } from '../newLearner/avatars';
import { AppDrawing, rowArt } from '../settings/RowDrawings';
import { settingsColours } from '../settings/settingsLook';

import { inks, type NewHomeProps } from './newHome';

/** How far the greeting stands under the phone's own bar, in dp at a fit of 1. */
export const greetingTop = 5;
/** The height of its row, and of the picture in it. */
export const greetingHeight = 44;

type GreetingProps = Pick<NewHomeProps, 'view' | 'onOpen' | 'onProgress' | 'onSettings' | 'tag'>;

export function Greeting({ view, onOpen, onProgress, onSettings, tag }: GreetingProps) {
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const size = greetingHeight * fit;
  return (
    <View
      style={[
        styles.row,
        {
          top: insets.top + greetingTop * fit,
          height: size,
          left: 24 * fit,
          right: 24 * fit,
          gap: 10 * fit,
        },
      ]}
      pointerEvents="box-none"
    >
      <AppText style={styles.hello} numberOfLines={1} testID="new-home-hello">
        {view.hello}
      </AppText>
      {tag}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Din plan, framsteg och inställningar"
        hitSlop={8}
        onPress={() => {
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.ring,
          { width: size, height: size, borderRadius: size / 2 },
          pressed && styles.pressed,
        ]}
        testID="new-home-me"
      >
        <Face view={view} size={size} />
      </Pressable>
      {open ? (
        <Me
          view={view}
          onClose={() => {
            setOpen(false);
          }}
          rows={[
            {
              art: <PartDrawing part="plan" size={rowArt * fit} share={view.level} />,
              name: 'Din plan',
              line: view.plan,
              open: () => {
                onOpen('plan');
              },
            },
            {
              art: <ProgressDrawing size={rowArt * fit} />,
              name: 'Framsteg',
              line: view.progress,
              open: onProgress,
            },
            {
              art: <AppDrawing size={rowArt * fit} />,
              name: 'Inställningar',
              line: 'Provdag, språk, ljud och konto',
              open: onSettings,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

/** The learner's chosen picture, or the first letter of the name. */
function Face({ view, size }: { view: GreetingProps['view']; size: number }) {
  const { name, picture } = view.learner;
  const xml = avatars.find(({ id }) => id === picture)?.xml;
  return (
    <View style={[styles.face, { borderRadius: size / 2 }]}>
      {xml === undefined ? (
        <AppText style={styles.letter}>{name === '' ? '?' : initialOf(name)}</AppText>
      ) : (
        <SvgXml xml={xml} width={size} height={size} />
      )}
    </View>
  );
}

interface MeRow {
  art: ReactNode;
  name: string;
  line: string;
  open: () => void;
}

/** What belongs to the learner, in a sheet of its own. */
function Me({
  view,
  rows,
  onClose,
}: {
  view: GreetingProps['view'];
  rows: readonly MeRow[];
  onClose: () => void;
}) {
  const fit = useFit();
  return (
    <Sheet
      open
      onClose={onClose}
      title={view.learner.name === '' ? 'Ditt' : view.learner.name}
      quiet={{ label: 'Stäng', onPress: onClose }}
      testID="new-home-me-sheet"
    >
      <WhiteCard>
        {rows.map(({ art, name, line, open }, index) => (
          <View key={name}>
            {index === 0 ? null : <Hairline />}
            <CardRow
              art={<Marked size={rowArt * fit}>{art}</Marked>}
              name={name}
              line={line}
              ink={settingsColours.ink}
              onPress={() => {
                // The sheet goes at once, as the page comes in.
                onClose();
                open();
              }}
              testID={`new-home-me-${String(index)}`}
            />
          </View>
        ))}
      </WhiteCard>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  hello: {
    flex: 1,
    color: inks.line,
    fontWeight: '600',
  },
  ring: {
    boxShadow: '0 0 0 2.5px rgba(255, 255, 255, 0.92), 0 4px 12px rgba(30, 42, 59, 0.14)',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  letter: {
    color: inks.title,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '600',
  },
});
