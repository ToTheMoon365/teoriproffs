import { accessPeriods, type AccessPeriod } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, pageMargin } from '../design/tokens';
import { softWhite } from '../part/SoftRow';
import { settingsColours as look } from '../settings/settingsLook';

import { prices } from './accessPeriods';

/** The space between two periods, in dp at a fit of 1, and where they stand one under the other. */
const gap = { beside: 10, under: 18 } as const;
/** How high a period is, in dp at a fit of 1, and where they stand one under the other. */
const high = { beside: 84, under: minTouchSize + 8 } as const;
/** The size of a period's name, and the least at which three still stand side by side. */
const nameSize = 15;
const leastName = 12;
/** How wide a letter of the semibold typeface is at most, on average, against its size. */
const letterWidth = 0.6;

/** How the periods lie: side by side, or one under the other where their names would get too small. */
export function usePeriodsLayout() {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const fit = useFit();
  const longest = Math.max(
    ...accessPeriods.map((months) => t('purchase.months', { count: months }).length),
  );
  const count = accessPeriods.length;
  const column = (width / fit - 2 * pageMargin - (count - 1) * gap.beside) / count;
  const padding = column < 104 ? 6 : 10;
  const size = Math.min(
    nameSize,
    (column - 2 * padding) / (letterWidth * longest * Math.max(1, fontScale)),
  );
  const stacked = size < leastName;
  return {
    stacked,
    padding,
    /** How large the words are against those of a phone with room for them. */
    grown: stacked ? 1 : size / nameSize,
    /** How high all of them are, in dp at a fit of 1. */
    high: stacked ? count * high.under + (count - 1) * gap.under : high.beside,
  };
}

/**
 * The access periods of Hela vägen (C61, SWR-APP-301): three side by side as
 * one choice, each with its length and its price in one figure. The chosen one
 * is white and comes forward while the others step back, and "Passar dig"
 * stands on the edge of the one that lasts until the test (SWR-APP-302). Their
 * names all have the same size, smaller on a narrow phone, and where they
 * would get too small, as at a large text size, they stand one under the other.
 */
export function Periods({
  chosen,
  fits,
  onChoose,
}: {
  chosen: AccessPeriod;
  /** The period that fits the learner's test day, or undefined on that day itself. */
  fits: AccessPeriod | undefined;
  onChoose: (months: AccessPeriod) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { stacked, padding, grown } = usePeriodsLayout();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('purchase.periods')}
      style={[
        stacked ? null : styles.row,
        {
          gap: (stacked ? gap.under : gap.beside) * fit,
          paddingHorizontal: pageMargin * fit,
        },
      ]}
      testID="periods"
    >
      {accessPeriods.map((months) => {
        const name = t('purchase.months', { count: months });
        const price = t('purchase.price', { price: prices[months] });
        const on = months === chosen;
        const right = months === fits;
        return (
          <Pressable
            key={months}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={[name, price, ...(right ? [t('purchase.fits')] : [])].join(', ')}
            feel="choice"
            onPress={() => {
              onChoose(months);
            }}
            style={({ pressed }) => [
              styles.period,
              stacked ? styles.wide : styles.column,
              {
                minHeight: (stacked ? high.under : high.beside) * fit,
                borderRadius: 22 * fit,
                borderWidth: 2 * fit,
                paddingVertical: 8 * fit,
                paddingHorizontal: (stacked ? 16 : padding) * fit,
              },
              on ? styles.on : styles.off,
              pressed && !on && styles.pressed,
            ]}
            testID={`period-${String(months)}`}
          >
            {right ? (
              <View style={[styles.edge, { top: -14 * fit }, stacked && styles.edgeStart]}>
                <View
                  style={[
                    styles.fits,
                    { minHeight: 24 * fit, borderRadius: 12 * fit, paddingHorizontal: 10 * fit },
                  ]}
                >
                  <AppText style={styles.fitsText} numberOfLines={1}>
                    {t('purchase.fits')}
                  </AppText>
                </View>
              </View>
            ) : null}
            <AppText
              style={[styles.name, { fontSize: nameSize * grown, lineHeight: 20 }]}
              {...(stacked ? {} : { numberOfLines: 1, adjustsFontSizeToFit: true })}
            >
              {name}
            </AppText>
            <AppText
              style={[styles.price, { fontSize: 27 * grown, lineHeight: 33 }]}
              numberOfLines={1}
            >
              <PriceParts text={price} small={nameSize * grown} />
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A price such as 349 kr, whose number stands out before its small unit. */
function PriceParts({ text, small }: { text: string; small: number }) {
  const [, before = '', number = text, after = ''] = /^(\D*)([\d\s.,]*\d)(.*)$/su.exec(text) ?? [];
  const unit = [styles.unit, { fontSize: small, lineHeight: 33 }];
  return (
    <>
      {before === '' ? null : <AppText style={unit}>{before}</AppText>}
      {number}
      {after === '' ? null : <AppText style={unit}>{after}</AppText>}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  period: { alignItems: 'center', justifyContent: 'center' },
  column: { flex: 1 },
  wide: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  on: {
    backgroundColor: colours.surface,
    borderColor: look.ink,
    boxShadow: '0 10px 24px rgba(43, 74, 128, 0.2)',
  },
  off: { backgroundColor: softWhite, borderColor: 'transparent' },
  pressed: { backgroundColor: colours.surface },
  // The pill stands on the upper edge of its period, in the middle of it, or at its start where they stand one under the other.
  edge: { position: 'absolute', left: -20, right: -20, alignItems: 'center' },
  edgeStart: { alignItems: 'flex-start', paddingStart: 34 },
  fits: { justifyContent: 'center', backgroundColor: look.ink },
  fitsText: { color: colours.onAccent, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  name: { fontWeight: '600' },
  price: { fontWeight: '600', letterSpacing: -0.6 },
  unit: { fontWeight: '600', letterSpacing: 0 },
});
