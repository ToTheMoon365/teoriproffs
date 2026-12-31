// Everything there is to practise in Vägmärken (S18, WP-258). First stands
// Blandat, every sign in no order (the PO, 2026-12-31). Under it stand the kinds
// of road signs, all ten at once and by name: the sign whose shape and colour
// the learner knows each kind by, on a post in the ground, and how many of its
// signs the learner can (SWR-APP-278). A tap shows all signs of that kind. In
// the free version the kinds that come with Hela vägen have a lock beside their
// count, and the way to them stands last (SWR-APP-267). The conversations with
// the coach about road signs stand after the kinds, once there are any
// (SWR-APP-239).
import type { StoredRoadSign } from '@teoriproffs/local-store';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Lock from 'lucide-react-native/icons/lock';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { goGreen } from '../../design/GoButton';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { comesUp, growsUp } from '../../part/rising';
import { softWhite, SoftRow } from '../../part/SoftRow';
import { CoachDrawing } from '../../practice/PracticeDrawings';
import type { SignGroup } from '../signFacts';
import { SignPicture } from '../SignPicture';

import { KindSign, kindRoom } from './KindSign';

const look = partColours.signs;

/** In dp at a fit of 1: the air over the first row, Blandat, the least and the most height of a kind, the air between the rows, and a row after them. */
const sizes = { over: 6, mixed: 80, least: 120, most: 150, air: 8, row: 64 } as const;
/** How the three signs of Blandat lie, in dp at a fit of 1: how large, how far from the start and down, and how much they lean. */
const heap = [
  { size: 40, x: 0, y: 13, lean: '-13deg', at: 0.06 },
  { size: 40, x: 50, y: 13, lean: '12deg', at: 0.82 },
  { size: 46, x: 22, y: 5, lean: '0deg', at: 0.4 },
] as const;

interface KindsPageProps {
  groups: readonly SignGroup[];
  /** The signs that a mixed round asks about, and what its row says of them. Without it there are too few. */
  mixed: { signs: readonly StoredRoadSign[]; line: string; onPress: () => void } | undefined;
  /** How many conversations with the coach are about road signs. */
  conversations: number;
  /** What the way to all signs says, in the free version. */
  unlock: { title: string; line: string } | undefined;
  /** Where it lies on the page, and the room at its foot that the phone needs, in dp. */
  top: number;
  height: number;
  under: number;
  /** How far the kinds have come up, from 0 to 1. */
  shown: Animated.Value;
  onKind: (group: SignGroup) => void;
  onConversations: () => void;
  onUnlock: () => void;
}

export function KindsPage({
  groups,
  mixed,
  conversations,
  unlock,
  top,
  height,
  under,
  shown,
  onKind,
  onConversations,
  onUnlock,
}: KindsPageProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const air = sizes.air * fit;
  const rows = Array.from({ length: Math.ceil(groups.length / 2) }, (_, row) =>
    groups.slice(2 * row, 2 * row + 2),
  );
  const after = (conversations > 0 ? 1 : 0) + (unlock === undefined ? 0 : 1);
  const count = rows.length + 1 + after;
  const others =
    sizes.over +
    (mixed === undefined ? 0 : sizes.mixed + sizes.air) +
    after * (sizes.row + sizes.air);
  const room = (height - under - others * fit) / Math.max(1, rows.length) - air;
  const high = Math.min(sizes.most * fit, Math.max(sizes.least * fit, room));
  return (
    <Animated.View style={[styles.page, { top, height }]} testID="sign-kinds">
      <ScrollView
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: sizes.over * fit,
          paddingBottom: under,
          gap: air,
        }}
      >
        {mixed === undefined ? null : (
          <Animated.View style={comesUp(shown, 0, count)}>
            <Mixed {...mixed} />
          </Animated.View>
        )}
        {rows.map((row, index) => (
          <View key={row[0]?.category.id} style={[styles.row, { minHeight: high }]}>
            {row.map((group, side) => (
              <Kind
                key={group.category.id}
                group={group}
                shown={shown}
                place={2 * index + side + 1}
                places={2 * count}
                onKind={onKind}
              />
            ))}
            {row.length === 1 ? <View style={styles.fill} /> : null}
          </View>
        ))}
        {conversations === 0 ? null : (
          <Animated.View style={comesUp(shown, rows.length + 1, count)}>
            <SoftRow
              look={look}
              art={<CoachDrawing size={38 * fit} colours={look} />}
              title={t('coach.conversations.title')}
              line={t('coach.conversations.roadSignCount', { count: conversations })}
              onPress={onConversations}
              testID="coach-conversations-link"
            />
          </Animated.View>
        )}
        {unlock === undefined ? null : (
          <Animated.View style={comesUp(shown, count - 1, count)}>
            <SoftRow look={look} {...unlock} onPress={onUnlock} testID="signs-unlock" />
          </Animated.View>
        )}
      </ScrollView>
    </Animated.View>
  );
}

/** Every sign in no order: a heap of them, and the way in. */
function Mixed({
  signs,
  line,
  onPress,
}: {
  signs: readonly StoredRoadSign[];
  line: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('signs.stage.mixed')}, ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.mixed,
        {
          minHeight: sizes.mixed * fit,
          borderRadius: 28 * fit,
          gap: 16 * fit,
          paddingStart: 18 * fit,
          paddingEnd: 16 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="signs-mixed"
    >
      <View style={[styles.heap, { width: 90 * fit, height: 56 * fit }]}>
        {heap.map(({ size, x, y, lean, at }) => {
          const sign = signs[Math.floor(at * signs.length)];
          return sign === undefined ? null : (
            <View
              key={sign.id}
              style={[
                styles.inHeap,
                {
                  left: x * fit,
                  top: y * fit,
                  width: size * fit,
                  height: size * fit,
                  transform: [{ rotate: lean }],
                },
              ]}
            >
              <SignPicture sign={sign} room={[size, size]} />
            </View>
          );
        })}
      </View>
      <View style={styles.fill}>
        <AppText style={styles.mixedName}>{t('signs.stage.mixed')}</AppText>
        <AppText style={styles.count}>{line}</AppText>
      </View>
      <View style={[styles.go, { width: 40 * fit, height: 40 * fit, borderRadius: 20 * fit }]}>
        <Icon icon={ArrowRight} directional colour={colours.onAccent} size={21} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
}

const Kind = memo(function Kind({
  group,
  shown,
  place,
  places,
  onKind,
}: {
  group: SignGroup;
  shown: Animated.Value;
  /** Its place among what comes up, one after another. */
  place: number;
  places: number;
  onKind: (group: SignGroup) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { category, face, open, counts, signs } = group;
  const { known } = counts;
  const total = signs.length;
  const name = textIn(category.name, language);
  const count = t('signs.count', { count: total });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        open
          ? t('signs.page.groupSpoken', { group: name.text, known, total })
          : t('access.lockedWholeWay', { name: `${name.text}, ${count}` })
      }
      onPress={() => {
        onKind(group);
      }}
      style={styles.kind}
      testID={`sign-group-${category.id}`}
    >
      {({ pressed }) => (
        <>
          <Animated.View style={[styles.foot, growsUp(shown, place, places)]}>
            <View style={pressed && styles.lower}>
              <KindSign sign={face} />
            </View>
          </Animated.View>
          <Animated.View
            style={[
              styles.words,
              { marginTop: 7 * fit, opacity: comesUp(shown, place, places).opacity },
            ]}
          >
            <ContentText
              language={name.language}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={styles.name}
            >
              {name.text}
            </ContentText>
            <View style={[styles.line, { gap: 5 * fit }]}>
              {open ? null : <Icon icon={Lock} colour={look.ink} size={12} strokeWidth={2.6} />}
              <AppText style={[styles.count, known === total && styles.whole]}>
                {known > 0 ? t('practice.page.ofCount', { done: known, total }) : count}
              </AppText>
            </View>
          </Animated.View>
        </>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  page: { position: 'absolute', left: 0, right: 0 },
  fill: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row' },
  kind: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  words: { alignSelf: 'stretch', alignItems: 'center' },
  // A sign comes up out of the ground that it stands on.
  foot: { transformOrigin: '50% 100%' },
  lower: { transform: [{ scale: 0.93 }] },
  line: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 15.5, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  count: { color: look.ink, fontSize: 13.5, lineHeight: 18 },
  whole: { color: meaningColours.good.ink, fontWeight: '600' },
  mixed: { flexDirection: 'row', alignItems: 'center', backgroundColor: softWhite },
  pressed: { backgroundColor: colours.surface, transform: [{ scale: 0.98 }] },
  mixedName: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
  // The heap lies the same way in every language.
  heap: { direction: 'ltr' },
  inHeap: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  go: { alignItems: 'center', justifyContent: 'center', backgroundColor: goGreen.middle },
});

/** How high the sign of a kind is with its post, in dp at a fit of 1. */
export const kindHeight = kindRoom.plate[1] + kindRoom.post;
