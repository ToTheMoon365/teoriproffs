// What the learner buys, on one sheet before the payment (S28, D-204, WP-258):
// the access period with its price, its last day, that it never renews, that
// the price holds the VAT, the guarantee with its terms, and the consent to
// immediate access (SWR-APP-104, SWR-APP-105). A purchase that stops comes back
// here with one row that says why, and that nothing has been charged
// (SWR-APP-310). On the test server the learner chooses how the purchase ends,
// on a page beside it, where a store shows its own sheet (SWR-APP-315).
import type { AccessPeriod } from '@teoriproffs/core';
import Info from 'lucide-react-native/icons/info';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Image, StyleSheet, View } from 'react-native';

import shield from '../../assets/purchase/small/shield.webp';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Checkbox } from '../design/Checkbox';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { SheetNote } from '../design/SheetNote';
import { TurnSheet, type SheetPage } from '../design/TurnSheet';
import { Unfold } from '../design/Unfold';
import { Hairline, RowGround, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { CalendarThing } from '../part/PartThing';
import { PopupText } from '../part/Popup';
import { SoftRow } from '../part/SoftRow';
import { settingsColours as look } from '../settings/settingsLook';
import { MainButton } from '../signIn/MainButton';

import { prices } from './accessPeriods';
import { guaranteeDays } from './guarantee';
import { GuaranteeSteps } from './GuaranteeSteps';
import type { Outcome, Stopped } from './shop';
import { lastDayWords } from './wayWords';

/** The page beside the first one: the terms of the guarantee, or how the purchase on the test server ends. */
type Beside = 'guarantee' | 'trial';

export function BuySheet({
  open,
  onClose,
  months,
  lastDay,
  onBuy,
}: {
  open: boolean;
  onClose: () => void;
  months: AccessPeriod;
  /** The last day of the access that the purchase gives. */
  lastDay: string;
  /** Buys the access period, and says how the purchase ended. */
  onBuy: (ends: Outcome) => Promise<Outcome>;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const [ticked, setTicked] = useState(false);
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [beside, setBeside] = useState<Beside>();
  // Why the last purchase stopped stays in its row while the row folds back.
  const [stopped, setStopped] = useState<Stopped>();
  const [told, setTold] = useState(false);
  // The box is empty each time the sheet opens, since it is never ticked beforehand (SWR-APP-105).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTicked(false);
      setMissed(false);
      setBusy(false);
      setBeside(undefined);
      setTold(false);
    }
  }

  const price = t('purchase.price', { price: prices[months] });

  function pay() {
    if (!ticked) {
      setMissed(true);
      return;
    }
    setTold(false);
    setBeside('trial');
  }

  async function ends(outcome: Outcome) {
    setBeside(undefined);
    setBusy(true);
    const ended = await onBuy(outcome);
    // The page closes the sheet, whose button keeps its word on the way out.
    if (ended === 'paid' || ended === 'waits') return;
    setBusy(false);
    setStopped(ended);
    setTold(true);
    AccessibilityInfo.announceForAccessibility(t(`purchase.buy.${ended}`));
  }

  const besides: Record<Beside, SheetPage> = {
    guarantee: {
      title: t('purchase.sure.how'),
      content: <GuaranteeSteps />,
      button: (
        <Button
          label={t('common.back')}
          onPress={() => {
            setBeside(undefined);
          }}
          testID="buy-guarantee-done"
        />
      ),
    },
    trial: {
      title: t('purchase.trial.title'),
      content: <TrialEnds onEnd={(outcome) => void ends(outcome)} />,
      button: (
        <Button
          label={t('purchase.trial.paid')}
          onPress={() => void ends('paid')}
          testID="trial-paid"
        />
      ),
      quiet: {
        label: t('purchase.trial.cancel'),
        onPress: () => void ends('cancelled'),
        testID: 'trial-cancelled',
      },
    },
  };

  return (
    <TurnSheet
      open={open}
      // A purchase that runs is not left on its way.
      onClose={() => {
        if (busy) return;
        if (beside === 'trial') void ends('cancelled');
        else onClose();
      }}
      onBack={() => {
        if (beside === 'trial') void ends('cancelled');
        else setBeside(undefined);
      }}
      first={{
        art: <CalendarThing on={lastDay} testID="buy-calendar" />,
        title: t('purchase.buy.what', {
          period: t('purchase.months', { count: months }),
          price,
        }),
        content: (
          <>
            <PopupText testID="buy-facts">
              {t('purchase.buy.facts', { date: lastDayWords(lastDay, language) })}
            </PopupText>
            <Unfold open={told}>
              {stopped === undefined ? null : (
                <SheetNote
                  text={t(`purchase.buy.${stopped}`)}
                  icon={stopped === 'offline' ? WifiOff : Info}
                  testID="buy-stopped"
                />
              )}
            </Unfold>
            <View style={{ marginTop: 18 * fit, gap: 18 * fit }}>
              <SoftRow
                white
                look={look}
                art={
                  <Image
                    source={shield}
                    fadeDuration={0}
                    style={{ width: 46 * fit, height: 46 * fit, marginStart: -6 * fit }}
                  />
                }
                title={t('purchase.sure.title')}
                line={t('purchase.sure.text', { days: guaranteeDays })}
                onPress={() => {
                  setBeside('guarantee');
                }}
                testID="buy-guarantee"
              />
              <Checkbox
                small
                label={t('purchase.buy.accept')}
                checked={ticked}
                onPress={() => {
                  setTicked(!ticked);
                  setMissed(false);
                }}
                {...(missed ? { problem: t('purchase.buy.missing') } : {})}
                testID="buy-accept"
              />
            </View>
          </>
        ),
        button: (
          <MainButton
            label={t('purchase.buy.pay', { price })}
            busyLabel={t('purchase.buy.paying')}
            busy={busy}
            onPress={pay}
            testID="buy-pay"
          />
        ),
        quiet: busy
          ? undefined
          : { label: t('plan.sheet.notNow'), onPress: onClose, testID: 'buy-not-now' },
      }}
      beside={beside === undefined ? undefined : besides[beside]}
      testID="buy-sheet"
    />
  );
}

/** How a purchase on the test server ends, other than paid or left by the learner. */
const trialEnds = ['declined', 'waits', 'offline'] as const satisfies readonly Outcome[];

function TrialEnds({ onEnd }: { onEnd: (outcome: Outcome) => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <PopupText>{t('purchase.trial.text')}</PopupText>
      <WhiteCard testID="trial-ends">
        {trialEnds.map((outcome, place) => (
          <Fragment key={outcome}>
            {place === 0 ? null : <Hairline start={16} />}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onEnd(outcome);
              }}
              style={[styles.end, { minHeight: 52 * fit, paddingHorizontal: 16 * fit }]}
              testID={`trial-${outcome}`}
            >
              {({ pressed }) => (
                <>
                  <RowGround pressed={pressed} lines />
                  <AppText>{t(`purchase.trial.${outcome}`)}</AppText>
                </>
              )}
            </Pressable>
          </Fragment>
        ))}
      </WhiteCard>
    </>
  );
}

const styles = StyleSheet.create({ end: { justifyContent: 'center' } });
