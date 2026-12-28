// The moments under their main kinds (EP-024): a card for each main kind, such
// as the roundabouts, and in it a cell for each type of it, such as those with
// one lane and those with two. The page of a drive says how each went on it, and
// the page of all drives how they come on.
import { Children, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours } from '../../design/tokens';
import { WhiteCard } from '../../design/WhiteCard';

import type { GroupId } from './groups';
import type { MomentKind } from './lessons';
import { Mark } from './MomentRow';
import { pictureOf, typePictureOf, type Picture } from './signs';

const { gap } = meaningColours;
/** In dp: the sign of a main kind and that of a type, the least height of a cell, and the room between two. */
const sizes = { sign: 46, type: 32, cell: 58, between: 8, across: 2 };

/** The name of a main kind. Without a motorway on the drive it is only a road that one joins and leaves. */
export function useGroupName(): (id: GroupId, kinds: readonly MomentKind[]) => string {
  const { t } = useTranslation();
  return (id, kinds) =>
    id === 'great' && !kinds.includes('motorway')
      ? t('driving.groups.slips')
      : t(`driving.groups.${id}`);
}

/** The sign of a main kind: its own, or that of the first type of it that they met. */
export function pictureOfGroup(
  id: GroupId,
  [first]: readonly [MomentKind, ...MomentKind[]],
): Picture {
  switch (id) {
    case 'rings':
      return 'ring';
    case 'crossings':
      return 'crossing';
    case 'turns':
      return 'turns';
    case 'people':
      return 'walkers';
    default:
      return first === 'speed' ? 'limit-50' : first;
  }
}

export function GroupCard({
  id,
  name,
  picture,
  line,
  went,
  children,
}: {
  id: GroupId | 'unmet';
  name: string;
  picture?: Picture;
  /** How often, and how it went, in short. */
  line: string;
  /** Whether it went well, or there is something to practise, where the app can say it. */
  went?: 'well' | 'practise' | undefined;
  /** A TypeCell for each type. */
  children: ReactNode;
}) {
  const fit = useFit();
  const all = Children.toArray(children);
  const { across, between } = sizes;
  const rows = Array.from({ length: Math.ceil(all.length / across) }, (_, row) =>
    all.slice(row * across, (row + 1) * across),
  );
  return (
    <WhiteCard testID={`group-${id}`}>
      <View style={{ padding: 12 * fit, paddingTop: 9 * fit, gap: 12 * fit }}>
        <View style={[styles.head, { gap: 13 * fit }]} accessible accessibilityRole="header">
          {picture === undefined ? null : (
            <SvgXml xml={pictureOf(picture)} width={sizes.sign * fit} height={sizes.sign * fit} />
          )}
          <View style={styles.grows}>
            <AppText style={styles.name}>{name}</AppText>
            <AppText style={styles.line}>{line}</AppText>
          </View>
          {went === undefined ? null : <Mark of={went} size={28} />}
        </View>
        <View style={{ gap: between * fit }}>
          {rows.map((row, i) => (
            <View key={i} style={[styles.row, { gap: between * fit }]}>
              {row}
              {row.length < across && i > 0 ? <View style={styles.grows} /> : null}
            </View>
          ))}
        </View>
      </View>
    </WhiteCard>
  );
}

export function TypeCell({
  kind,
  spoken,
  tone = 'plain',
  onPress,
  children,
}: {
  kind: MomentKind;
  /** What screen readers hear for the whole cell. */
  spoken: string;
  /** Whether there is something to practise, or whether they have not met it yet. */
  tone?: 'plain' | 'practise' | 'unmet';
  onPress: () => void;
  /** The figure under the name. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const isUnmet = tone === 'unmet';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={({ pressed }) => [
        styles.grows,
        styles.cell,
        {
          minHeight: sizes.cell * fit,
          borderRadius: 16 * fit,
          paddingVertical: 8 * fit,
          paddingStart: 10 * fit,
          paddingEnd: 8 * fit,
          gap: 10 * fit,
        },
        tone === 'practise' && styles.practise,
        isUnmet && styles.unmet,
        pressed && styles.pressed,
      ]}
      testID={`moment-${kind}`}
    >
      <View style={isUnmet && styles.faded}>
        <SvgXml xml={typePictureOf(kind)} width={sizes.type * fit} height={sizes.type * fit} />
      </View>
      <View style={styles.grows}>
        <AppText style={[styles.type, isUnmet && styles.quiet]}>
          {t(`driving.types.${kind}`)}
        </AppText>
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  grows: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  cell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: '#f1f5fb',
  },
  practise: {
    borderColor: gap.mark,
    backgroundColor: gap.head,
  },
  unmet: {
    borderStyle: 'dashed',
    borderColor: colours.border,
    backgroundColor: 'transparent',
  },
  faded: {
    opacity: 0.5,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  type: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  quiet: {
    color: colours.mutedText,
    fontWeight: '400',
  },
});
