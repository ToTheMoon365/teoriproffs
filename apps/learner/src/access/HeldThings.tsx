// What the free version or Hela vägen holds (WP-258): the thing of each sign on
// Home with how much there is of it, and the coach. The offer (S28) and the
// popup of the free version (C53) show it alike.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { flyingThings } from '../signpost/pictures';
import { coachAvatar } from '../welcome/art';

import { CountFigure } from './CountFigure';
import type { Versions } from './versions';

/** The parts in the order of the signs on Home, and the coach. */
const held = ['book', 'signs', 'practice', 'exam', 'sim', 'coach'] as const;
export type HeldPart = (typeof held)[number];

interface HeldThing {
  part: HeldPart;
  name: string;
  /** How much there is of it in words, such as 324 skyltar. */
  count: string;
}

/** What one of the two versions holds, without the parts of which it holds nothing. */
export function useHeld(versions: Versions, version: 'free' | 'whole'): HeldThing[] {
  const { t } = useTranslation();
  const count = {
    book: versions.moment[version],
    signs: versions.signs[version],
    practice: versions.practice[version],
    exam: versions.exam[version],
    sim: versions.situations[version],
    coach: versions.coach[version],
  };
  const things: Record<HeldPart, Omit<HeldThing, 'part'>> = {
    book: { name: t('home.parts.book'), count: t('lock.moments', { count: count.book }) },
    signs: { name: t('home.parts.signs'), count: t('signs.count', { count: count.signs }) },
    practice: {
      name: t('home.parts.practice'),
      count: t('practice.questionCount', { count: count.practice }),
    },
    exam: { name: t('home.parts.exam'), count: t('purchase.holds.exam', { count: count.exam }) },
    sim: { name: t('home.parts.sim'), count: t('simulator.count', { count: count.sim }) },
    coach: {
      name: t('coach.conversations.title'),
      count: t('purchase.holds.coach', { count: count.coach }),
    },
  };
  return held.filter((part) => count[part] > 0).map((part) => ({ part, ...things[part] }));
}

export function HeldThings({
  versions,
  version,
  coach = true,
  size,
  says,
  mark,
  testID,
}: {
  versions: Versions;
  version: 'free' | 'whole';
  /** Whether the coach is one of them, which a learner without an account does not have. */
  coach?: boolean;
  /** How large a thing is, in dp at a fit of 1. */
  size: number;
  /** What a screen reader says more about a part. */
  says?: (part: HeldPart) => string;
  /** What stands on a thing, such as a check. */
  mark?: (part: HeldPart, place: number) => ReactNode;
  /** The start of the test ID of each. */
  testID: string;
}) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const column = { width: fontScale > 1.3 ? '50%' : '33.3%' } as const;
  return (
    <View style={[styles.things, { rowGap: 18 * fit }]}>
      {useHeld(versions, version)
        .filter(({ part }) => coach || part !== 'coach')
        .map(({ part, name, count }, place) => (
          <View
            key={part}
            accessible
            accessibilityLabel={`${name}, ${count}.${says === undefined ? '' : ` ${says(part)}`}`}
            style={[styles.thing, column]}
            testID={`${testID}-${part}`}
          >
            <View style={{ width: size * fit, height: size * fit, marginBottom: 5 * fit }}>
              <Thing part={part} size={size * fit} />
              {mark?.(part, place)}
            </View>
            <CountFigure text={count} />
          </View>
        ))}
    </View>
  );
}

function Thing({ part, size }: { part: HeldPart; size: number }) {
  return part === 'coach' ? (
    <SvgXml xml={coachAvatar} width={size} height={size} />
  ) : (
    <Image source={flyingThings[part]} style={{ width: size, height: size }} resizeMode="contain" />
  );
}

/** The small title over them. */
export function HeldTitle({ text, colour }: { text: string; colour: string }) {
  return (
    <AppText accessibilityRole="header" style={[styles.title, { color: colour }]}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  things: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  thing: { alignItems: 'center' },
  title: { fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
});
