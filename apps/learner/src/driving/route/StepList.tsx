// What one does at a kind of place, as the stops of a way down the page (EP-024):
// each step in a few words, with its provision, which opens its wording, or that
// it is advice (D-230).
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { partColours } from '../../home/parts';

import { RuleLine } from './PlaceSheet';
import type { Met } from './signs';
import { stepsAt } from './knowHow';

const look = partColours.drive;
/** How wide the number of a step is, in dp. */
const dot = 30;

export function StepList({ of }: { of: Met }) {
  const { t } = useTranslation();
  const fit = useFit();
  const steps = stepsAt[of];
  return (
    <View style={{ marginTop: 14 * fit }} testID="steps">
      {steps.map(({ id, law, sections }, i) => (
        <View key={id} style={[styles.step, { gap: 14 * fit }]}>
          <View style={{ width: dot * fit }}>
            {i === steps.length - 1 ? null : (
              <View
                style={[
                  styles.way,
                  { top: dot * fit, start: (dot / 2 - 1.75) * fit, width: 3.5 * fit },
                ]}
              />
            )}
            <View
              style={[
                styles.dot,
                { width: dot * fit, height: dot * fit, borderRadius: (dot / 2) * fit },
              ]}
            >
              <AppText style={styles.number}>{i + 1}</AppText>
            </View>
          </View>
          <View style={[styles.says, { paddingBottom: (i === steps.length - 1 ? 0 : 22) * fit }]}>
            <AppText style={[styles.title, { marginTop: 2 * fit }]}>
              {t(`driving.steps.${id}.title`)}
            </AppText>
            <RuleLine words={t(`driving.steps.${id}.line`)} law={law} sections={sections} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
  },
  way: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: '#b4cdee',
  },
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.ink,
  },
  number: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  says: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '600',
  },
});
