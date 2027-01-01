import type { AccessPeriod } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { Flag } from '../plan/Flag';

import { prices } from './accessPeriods';

/** The access period that waits for someone else's approval, in place of the choice (SWR-APP-311). */
export function WaitCard({
  months,
  lines,
}: {
  months: AccessPeriod;
  /** Who has to do what, and what happens then. */
  lines: readonly string[];
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = t('purchase.months', { count: months });
  const price = t('purchase.price', { price: prices[months] });
  const waits = t('purchase.waits.card');
  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${price}. ${waits}. ${lines.join(' ')}`}
      style={[styles.card, { marginTop: 20 * fit, paddingHorizontal: pageMargin * fit }]}
      testID="wait-card"
    >
      <View>
        <Flag meaning="gap" text={waits} large />
      </View>
      <AppText style={[styles.what, { marginTop: 10 * fit }]}>{`${name}, ${price}`}</AppText>
      <AppText style={[styles.lines, { marginTop: 4 * fit }]}>{lines.join('\n')}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center' },
  what: { fontSize: 20, lineHeight: 27, fontWeight: '600', textAlign: 'center' },
  lines: { color: colours.mutedText, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
