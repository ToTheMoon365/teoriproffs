// What stands between the ring and the button on the page of Hela vägen (S28,
// WP-258), in one and the same place: the prices, the purchase that waits for
// someone's approval, or the ways on for a learner who has access.
import type { AccessPeriod } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import moreTime from '../../assets/purchase/small/more.webp';
import receipt from '../../assets/purchase/small/receipt.webp';
import shield from '../../assets/purchase/small/shield.webp';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { wayHigh } from '../part/ringLayout';
import { SoftSwap } from '../part/SoftSwap';
import { softWhite } from '../part/SoftRow';
import { wayArt, WaysOn, type WayOn } from '../part/WaysOn';
import { settingsColours as look } from '../settings/settingsLook';

import { prices } from './accessPeriods';
import { guaranteeDays } from './guarantee';
import { Periods, usePeriodsLayout } from './Periods';

/** The room over the prices for "Passar dig" on the edge of one of them, in dp at a fit of 1. */
const edge = 14;

export type Under =
  | {
      kind: 'prices';
      chosen: AccessPeriod;
      fits: AccessPeriod | undefined;
      onChoose: (months: AccessPeriod) => void;
    }
  | {
      kind: 'waits';
      months: AccessPeriod;
      /** What happens then. */
      then: string;
    }
  | {
      kind: 'has';
      /** Leads to more time, where that is one of the ways on. */
      onMore: (() => void) | undefined;
      onGuarantee: () => void;
      onReceipts: () => void;
    };

/** How high the place is, in dp at a fit of 1. */
export function useUnderHeight(): number {
  return Math.max(wayHigh, usePeriodsLayout().high + edge);
}

export function UnderWay({ under }: { under: Under }) {
  return (
    <SoftSwap value={under} keyOf={({ kind }) => kind}>
      {(shown) =>
        shown.kind === 'prices' ? (
          <Prices {...shown} />
        ) : shown.kind === 'waits' ? (
          <Waits {...shown} />
        ) : (
          <Has {...shown} />
        )
      }
    </SoftSwap>
  );
}

function Prices({ chosen, fits, onChoose }: Extract<Under, { kind: 'prices' }>) {
  const fit = useFit();
  return (
    <View style={{ paddingTop: edge * fit }}>
      <Periods chosen={chosen} fits={fits} onChoose={onChoose} />
    </View>
  );
}

/** The purchase, and what happens once someone has approved it. */
function Waits({ months, then }: Extract<Under, { kind: 'waits' }>) {
  const { t } = useTranslation();
  const fit = useFit();
  const what = t('purchase.buy.what', {
    period: t('purchase.months', { count: months }),
    price: t('purchase.price', { price: prices[months] }),
  });
  return (
    <View style={{ paddingHorizontal: pageMargin * fit }}>
      <View
        accessible
        accessibilityLabel={`${what}. ${then}`}
        style={[
          styles.waits,
          { minHeight: wayHigh * fit, borderRadius: 22 * fit, gap: 14 * fit, padding: 16 * fit },
        ]}
        testID="wait-card"
      >
        <Art source={receipt} />
        <View style={styles.words}>
          <AppText style={styles.what}>{what}</AppText>
          <AppText style={[styles.then, { color: look.ink }]}>{then}</AppText>
        </View>
      </View>
    </View>
  );
}

/** More time, the guarantee and the receipts, as the ways on of every page with a ring. */
function Has({ onMore, onGuarantee, onReceipts }: Extract<Under, { kind: 'has' }>) {
  const { t } = useTranslation();
  const ways: WayOn[] = [
    {
      id: 'guarantee',
      name: t('purchase.buy.guarantee'),
      line: t('purchase.buy.more', { count: guaranteeDays }),
      art: <Art source={shield} />,
      onPress: onGuarantee,
    },
    {
      id: 'receipts',
      name: t('purchase.cards.receipts'),
      line: t('purchase.cards.own'),
      art: <Art source={receipt} />,
      onPress: onReceipts,
    },
  ];
  if (onMore !== undefined) {
    ways.unshift({
      id: 'more',
      name: t('purchase.cards.more'),
      line: t('purchase.cards.from', { price: t('purchase.price', { price: prices[1] }) }),
      art: <Art source={moreTime} />,
      onPress: onMore,
    });
  }
  return <WaysOn look={look} ways={ways} testID="purchase" />;
}

/** One of the pictures, a little larger than its room, because it has air for its shadow. */
function Art({ source }: { source: ImageSourcePropType }) {
  const side = 1.24 * wayArt.high * useFit();
  return <Image source={source} fadeDuration={0} style={{ width: side, height: side }} />;
}

const styles = StyleSheet.create({
  waits: { flexDirection: 'row', alignItems: 'center', backgroundColor: softWhite },
  words: { flex: 1 },
  what: { color: colours.text, fontSize: 17, lineHeight: 23, fontWeight: '600' },
  then: { fontSize: 15, lineHeight: 21 },
});
