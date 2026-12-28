// Ni mötte (EP-024): the signs of what the drive held, each with how many
// times. The map shows them all, and a tap leaves only one kind on it.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours, minTouchSize } from '../../design/tokens';
import { WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';

import { mapColours } from './mapColours';
import { metPictures, type Met } from './signs';

/** How many signs stand in a row. */
const across = 6;

export function MetSigns({
  counts,
  lit,
  onLight,
}: {
  /** The kinds that they met, and how many times. */
  counts: readonly (readonly [kind: Met, times: number])[];
  /** The only kind on the map, or nothing while the map shows them all. */
  lit: Met | undefined;
  onLight: (kind: Met | undefined) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const spokenOf = (kind: Met, count: number) =>
    t('driving.met.spoken', { place: t(`driving.met.${kind}`), count });
  const chosen = counts.find(([kind]) => kind === lit);
  return (
    <WhiteCard testID="met-signs">
      <View style={[styles.signs, { padding: 7 * fit }]}>
        {counts.map(([kind, count]) => {
          const on = lit === kind;
          return (
            <Pressable
              key={kind}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={spokenOf(kind, count)}
              feel="choice"
              onPress={() => {
                onLight(on ? undefined : kind);
              }}
              style={({ pressed }) => [
                styles.sign,
                {
                  width: `${String(100 / across)}%`,
                  minWidth: minTouchSize * fit,
                  minHeight: 66 * fit,
                  borderRadius: 14 * fit,
                  gap: 3 * fit,
                },
                on && styles.on,
                pressed && !on && styles.pressed,
              ]}
              testID={`met-${kind}`}
            >
              <SvgXml xml={metPictures[kind]} width={30 * fit} height={30 * fit} />
              <AppText style={styles.count}>{count}</AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText style={[styles.line, { paddingHorizontal: 14 * fit, paddingBottom: 11 * fit }]}>
        {chosen === undefined ? t('driving.met.hint') : spokenOf(...chosen)}
      </AppText>
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  signs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sign: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  on: {
    borderColor: mapColours.way,
    backgroundColor: partColours.drive.tint,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  count: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
