import { lights, weathers, type Light, type Weather } from '@teoriproffs/simulator';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { partColours } from '../home/parts';

/** The light and the weather of a scene. */
export interface Air {
  readonly light: Light;
  readonly weather: Weather;
}

/** Ljus och väder (SWR-APP-376): the light and the weather change over the sheet while the learner chooses. */
export function LightAndWeather({
  air,
  onChange,
  onDone,
}: {
  air: Air;
  onChange: (air: Air) => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <AppText accessibilityRole="header" style={styles.title}>
        {t('simulator.air.title')}
      </AppText>
      <Row
        label={t('simulator.air.light')}
        options={lights}
        chosen={air.light}
        name={(light) => t(`simulator.air.${light}`)}
        onChoose={(light) => {
          onChange({ ...air, light });
        }}
      />
      <Row
        label={t('simulator.air.weather')}
        options={weathers}
        chosen={air.weather}
        name={(weather) => t(`simulator.air.${weather}`)}
        onChoose={(weather) => {
          onChange({ ...air, weather });
        }}
      />
      <View style={{ marginTop: 16 * fit }}>
        <Button label={t('simulator.air.done')} onPress={onDone} testID="air-done" />
      </View>
    </>
  );
}

/** A row of choices beside each other, of which one is chosen. */
function Row<Option extends string>({
  label,
  options,
  chosen,
  name,
  onChoose,
}: {
  label: string;
  options: readonly Option[];
  chosen: Option;
  name: (option: Option) => string;
  onChoose: (option: Option) => void;
}) {
  const fit = useFit();
  return (
    <>
      <AppText style={[styles.label, { marginTop: 14 * fit }]}>{label}</AppText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={[styles.row, { gap: 8 * fit, marginTop: 8 * fit }]}
      >
        {options.map((option) => {
          const on = option === chosen;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                onChoose(option);
              }}
              style={({ pressed }) => [
                styles.choice,
                { minHeight: 48 * fit, borderRadius: 13 * fit, paddingHorizontal: 4 * fit },
                pressed && styles.pressed,
                on && styles.on,
              ]}
              testID={`air-${option}`}
            >
              <AppText
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.name, on && styles.nameOn]}
              >
                {name(option)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
  label: {
    color: '#5f5a50',
    fontSize: 14,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
  },
  choice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f6f1e8',
  },
  pressed: {
    backgroundColor: '#ece5d8',
  },
  on: {
    backgroundColor: '#f8ded4',
  },
  name: {
    fontSize: 15,
    lineHeight: 21,
  },
  nameOn: {
    color: partColours.sim.ink,
    fontWeight: '600',
  },
});
