// The thing that a popup is about (WP-258), such as the open book of
// Teorikunskap: the one of the sign on Home, larger, with a mark at its foot.
import Lock from 'lucide-react-native/icons/lock';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { dayNumbers, shortMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { largeThings, type LargeThing } from '../signpost/pictures';
import { coachAvatar } from '../welcome/art';

/** How high the room of every thing is, in dp at a fit of 1, so that the titles under them stand at one place. */
export const thingRoom = 104;
/** How large each picture is drawn, which has air for its shadow, and how wide the thing in it is. */
const drawn: Readonly<Record<LargeThing, { side: number; wide: number }>> = {
  book: { side: 150, wide: 140 },
  signs: { side: 114, wide: 80 },
  practice: { side: 122, wide: 105 },
  exam: { side: 122, wide: 87 },
  sim: { side: 126, wide: 136 },
  drive: { side: 120, wide: 99 },
  progress: { side: 120, wide: 97 },
  plan: { side: 120, wide: 85 },
};
const avatar = 96;
/** A mark at the foot of a thing, and how far it stands out past its edge. */
const mark = { size: 34, out: 9 } as const;

export function PartThing({
  thing,
  locked,
  marked,
  children,
  testID,
}: {
  thing: LargeThing | 'coach';
  /** The colours of a lock at its foot, for something that is not open. */
  locked?: PartColours | undefined;
  /** Another mark in the place of the lock, such as the state of a moment. */
  marked?: ReactNode;
  /** What stands on the thing, placed from the middle of its picture. */
  children?: ReactNode;
  testID?: string;
}) {
  const fit = useFit();
  const { side, wide } = thing === 'coach' ? { side: avatar, wide: avatar } : drawn[thing];
  const size = side * fit;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.room, { width: wide * fit, height: thingRoom * fit }]}
      testID={testID}
    >
      {thing === 'coach' ? (
        <SvgXml xml={coachAvatar} width={size} height={size} />
      ) : (
        <Image
          source={largeThings[thing]}
          fadeDuration={0}
          resizeMode="contain"
          // The island of the simulator is wider than it is high.
          style={{ width: thing === 'sim' ? size * 1.125 : size, height: size }}
        />
      )}
      {children}
      {locked === undefined && marked === undefined ? null : (
        <View
          style={[
            styles.mark,
            {
              width: mark.size * fit,
              height: mark.size * fit,
              borderRadius: (mark.size / 2) * fit,
              end: -mark.out * fit,
            },
          ]}
        >
          {marked ?? <Icon icon={Lock} colour={locked?.ink} size={17} strokeWidth={2.4} />}
        </View>
      )}
    </View>
  );
}

/** Where the month and the day stand on the calendar, from the middle of its room, in dp at a fit of 1. */
const date = { month: -28, day: 16 } as const;

/** The calendar with a day such as 2027-03-31 on it, such as the last one of Hela vägen. */
export function CalendarThing({ on, testID }: { on: string; testID?: string }) {
  const { language } = useLanguage();
  const fit = useFit();
  return (
    <PartThing thing="plan" testID={testID}>
      <AppText
        maxFontSizeMultiplier={1}
        style={[styles.date, styles.month, { transform: [{ translateY: date.month * fit }] }]}
      >
        {shortMonth(on, language)}
      </AppText>
      <AppText
        maxFontSizeMultiplier={1}
        style={[styles.date, styles.day, { transform: [{ translateY: date.day * fit }] }]}
      >
        {dayNumbers(language)(on)}
      </AppText>
    </PartThing>
  );
}

const styles = StyleSheet.create({
  room: { alignItems: 'center', justifyContent: 'center' },
  mark: {
    position: 'absolute',
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 4px 10px -3px rgba(30, 42, 59, 0.3)',
  },
  date: { position: 'absolute', fontWeight: '600', textAlign: 'center' },
  month: { color: '#ffffff', fontSize: 13, lineHeight: 18, letterSpacing: 0.8 },
  day: { color: '#1b2942', fontSize: 34, lineHeight: 42 },
});
