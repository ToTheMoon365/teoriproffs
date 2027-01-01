import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { countParts } from '../access/countParts';
import type { Versions } from '../access/versions';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { settingsColours as look } from '../settings/settingsLook';
import { flyingThings } from '../signpost/pictures';
import { coachAvatar } from '../welcome/art';

import { openingSteps, settle, stepOf, type Followed } from './wayMotion';

/** The parts that access opens, in the order of the signs on Home, and the coach. */
const opens = ['book', 'signs', 'practice', 'exam', 'sim', 'coach'] as const;
type OpenedPart = (typeof opens)[number];

/** A thing in dp at a fit of 1, and its check. */
const sizes = { thing: 58, check: 22 } as const;

/** Each part and how much of it the content release holds, without those of which it has none. */
function useOpened(versions: Versions): { part: OpenedPart; name: string; count: string }[] {
  const { t } = useTranslation();
  const counted: Record<OpenedPart, { count: number; name: string; text: string }> = {
    book: {
      count: versions.moment.whole,
      name: t('home.parts.book'),
      text: t('lock.moments', { count: versions.moment.whole }),
    },
    signs: {
      count: versions.signs.whole,
      name: t('home.parts.signs'),
      text: t('signs.count', { count: versions.signs.whole }),
    },
    practice: {
      count: versions.practice.whole,
      name: t('home.parts.practice'),
      text: t('practice.questionCount', { count: versions.practice.whole }),
    },
    exam: {
      count: versions.exam.whole,
      name: t('home.parts.exam'),
      text: t('purchase.holds.exam', { count: versions.exam.whole }),
    },
    sim: {
      count: versions.situations.whole,
      name: t('home.parts.sim'),
      text: t('simulator.count', { count: versions.situations.whole }),
    },
    coach: {
      count: versions.coach.whole,
      name: t('coach.conversations.title'),
      text: t('purchase.holds.coach', { count: versions.coach.whole }),
    },
  };
  return opens
    .filter((part) => counted[part].count > 0)
    .map((part) => ({ part, name: counted[part].name, count: counted[part].text }));
}

/**
 * What access opens (C62, SWR-APP-306): the thing of each sign on Home with how
 * much there is of it in the content release on the device. Where the learner
 * has access each has a green check, which comes one after the other as a
 * purchase opens the road (S49).
 */
export function Holds({
  title,
  versions,
  opening,
  checked,
}: {
  title: string;
  versions: Versions;
  /** How far the road has opened, while the checks follow it. */
  opening: Followed | undefined;
  /** Whether each part has its check, or gets it as the road opens. */
  checked: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const column = { width: fontScale > 1.3 ? '50%' : '33.3%' } as const;
  return (
    <View style={{ marginTop: 26 * fit, paddingHorizontal: pageMargin * fit }} testID="opens-card">
      <AppText accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      <View style={[styles.things, { rowGap: 18 * fit, marginTop: 14 * fit }]}>
        {useOpened(versions).map(({ part, name, count }, place) => (
          <View
            key={part}
            accessible
            accessibilityLabel={`${name}, ${count}. ${t(`purchase.part.${part}`)}.`}
            style={[styles.part, column]}
            testID={`opens-${part}`}
          >
            <View style={{ width: sizes.thing * fit, height: sizes.thing * fit }}>
              <Thing part={part} size={sizes.thing * fit} />
              {checked ? <Check place={place} opening={opening} testID={`has-${part}`} /> : null}
            </View>
            <Figure text={count} />
          </View>
        ))}
      </View>
    </View>
  );
}

function Thing({ part, size }: { part: OpenedPart; size: number }) {
  return part === 'coach' ? (
    <SvgXml xml={coachAvatar} width={size} height={size} />
  ) : (
    <Image source={flyingThings[part]} style={{ width: size, height: size }} resizeMode="contain" />
  );
}

/** The green check at the foot of a thing, which grows out of its own middle as the road opens. */
function Check({
  place,
  opening,
  testID,
}: {
  place: number;
  opening: Followed | undefined;
  testID: string;
}) {
  const fit = useFit();
  const size = (sizes.check + 4) * fit;
  const grows = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          opening === undefined
            ? 1
            : settle(stepOf(opening.get(), openingSteps.check, place * openingSteps.checkAfter)),
      },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.check,
        { end: -8 * fit, bottom: -2 * fit, width: size, height: size, borderRadius: size / 2 },
        grows,
      ]}
      testID={testID}
    >
      <VerdictMark passed size={sizes.check} />
    </Animated.View>
  );
}

/** How much there is of a part: its number over what it counts, or the words alone where they say the number. */
function Figure({ text }: { text: string }) {
  const fit = useFit();
  const { before, number, after } = countParts(text);
  return (
    <>
      {number === undefined ? null : (
        <AppText style={[styles.number, { marginTop: 5 * fit }]}>{number}</AppText>
      )}
      <AppText style={[styles.unit, { paddingHorizontal: 4 * fit }]}>
        {`${before}${after}`.trim()}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  title: { color: look.ink, fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  things: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  part: { alignItems: 'center' },
  check: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
  number: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.3 },
  unit: { color: colours.mutedText, fontSize: 13.5, lineHeight: 18, textAlign: 'center' },
});
