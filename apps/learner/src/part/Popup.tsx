import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Sheet, sheetGroundOf } from '../design/Sheet';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';

interface PopupProps extends Pick<
  ComponentProps<typeof Sheet>,
  'open' | 'onClose' | 'title' | 'action' | 'quiet' | 'note' | 'testID'
> {
  /** The colours of the part that it is about. */
  look: PartColours;
  /** What it shows over its title, such as the book of Teorikunskap (PartThing). */
  thing?: ReactNode;
  children?: ReactNode;
}

/**
 * A popup that says one thing (WP-258), such as why something is locked: the
 * thing that it is about, a title and a sentence in the middle, on the colour
 * of its part, over the green button and at most one quiet way. Every one has
 * them in the same places.
 */
export function Popup({ look, thing, ...sheet }: PopupProps) {
  return <Sheet {...sheet} art={thing} centred ground={sheetGroundOf(look)} />;
}

/** The sentence under the title of a popup. */
export function PopupText({ children, testID }: { children: ReactNode; testID?: string }) {
  const fit = useFit();
  return (
    <AppText style={[styles.text, { marginTop: 6 * fit }]} testID={testID}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  text: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
});
