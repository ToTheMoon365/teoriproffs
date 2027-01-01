import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';

import type { Licence } from './answers';
import { VehicleTile } from './VehicleTile';
import { licencesHere, tileGap, tileWidth, vehicles } from './vehicles';

/**
 * The licence question of S31 (D-140) and of the settings: the six packages of
 * the welcome tour's last page, three in a row. Car B is chosen. The others
 * cannot be chosen until they come, which the line over them says, and screen
 * readers say at each.
 */
export function LicenceChoices({
  width,
  onChoose,
  top = 0,
}: {
  /** The width of the page, which takes three tiles to a row. */
  width: number;
  onChoose: (licence: Licence) => void;
  /** How far they stand under what is over them, in dp at a fit of 1. */
  top?: number;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.grid, { gap: tileGap * fit, marginTop: top * fit }]}
      testID="licence-choices"
    >
      {vehicles.map((vehicle) => {
        const licence = licencesHere[vehicle];
        const isHere = licence !== undefined;
        return (
          <Pressable
            key={vehicle}
            accessibilityRole="radio"
            accessibilityState={{ checked: isHere, disabled: !isHere }}
            // Screen readers get the licence whole, without its soft hyphen.
            accessibilityLabel={`${t(`welcome.packages.${vehicle}`)}, ${t(
              `welcome.packages.${vehicle}Licence`,
            ).replaceAll('\u00ad', '')}, ${t(`welcome.packages.${isHere ? 'now' : 'soon'}`)}`}
            disabled={!isHere}
            onPress={() => {
              if (licence !== undefined) onChoose(licence);
            }}
            style={({ pressed }) => pressed && styles.pressed}
            testID={`licence-${vehicle}`}
          >
            <VehicleTile vehicle={vehicle} isHere={isHere} width={tileWidth(width, fit)} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  pressed: { transform: [{ scale: 0.97 }] },
});
