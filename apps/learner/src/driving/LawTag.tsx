// What a line rests on (D-230): the sections of the law, which open their
// wording, or that it is advice.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize } from '../design/tokens';
import { partColours } from '../home/parts';
import { sectionsText } from '../simulator/situationWords';

const { tint, pill, ink } = partColours.drive;

export function LawTag({
  sections,
  law,
  open,
  onPress,
  testID,
}: {
  sections: readonly string[];
  /** The law, where it is another than Trafikförordningen. */
  law?: string | undefined;
  /** Whether its wording is on the page. */
  open: boolean;
  /** Shows or hides the wording, or nothing when the release on the device lacks it. */
  onPress: (() => void) | undefined;
  testID?: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const shape = [
    styles.tag,
    { minHeight: 26 * fit, borderRadius: 13 * fit, paddingHorizontal: 10 * fit },
  ];
  if (sections.length === 0) {
    return (
      <View style={[shape, styles.advice]}>
        <AppText style={styles.adviceText}>{t('driving.advice')}</AppText>
      </View>
    );
  }
  const cited = sectionsText(sections, t('simulator.and'));
  const text = law === undefined ? cited : `${law} ${cited}`;
  return (
    <Pressable
      disabled={onPress === undefined}
      accessibilityRole={onPress === undefined ? 'text' : 'button'}
      accessibilityState={{ expanded: open }}
      accessibilityLabel={law === undefined ? `Trafikförordningen ${text}` : text}
      hitSlop={((minTouchSize - 26) / 2) * fit}
      onPress={onPress}
      style={({ pressed }) => [
        shape,
        { minWidth: minTouchSize * fit },
        styles.law,
        (pressed || open) && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText style={styles.lawText}>{text}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  law: {
    backgroundColor: tint,
  },
  pressed: {
    backgroundColor: pill,
  },
  lawText: {
    color: ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  advice: {
    backgroundColor: colours.pressed,
  },
  adviceText: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
