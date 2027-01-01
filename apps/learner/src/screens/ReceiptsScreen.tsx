import { Redirect } from 'expo-router';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking, StyleSheet } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { AppText } from '../design/AppText';
import { colours } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { Foot } from '../part/Foot';
import { useAskWhile } from '../purchase/waitingPurchase';
import { keepAsPdf } from '../receipts/keepReceipt';
import { periodWords, purchaseLine, storeOf, type Words } from '../receipts/purchaseWords';
import { Receipt } from '../receipts/Receipt';
import { fileName, receiptHtml } from '../receipts/receiptFile';
import { Group } from '../settings/Group';
import { ReadingPage } from '../settings/ReadingPage';
import { SettingRow } from '../settings/SettingRow';
import { settingsColours } from '../settings/settingsLook';
import { usePurchases } from '../sync/SyncProvider';

/**
 * S51, what the learner has bought: the latest purchase open as a paper
 * receipt, with the button that makes a file of it, and a row for each other
 * purchase, whose receipt a press opens in the place of the one above
 * (SWR-APP-328 to SWR-APP-333). The purchases lie on the phone, so all of it
 * but the store's own page works without a connection.
 */
export function ReceiptsScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const purchases = usePurchases();
  const { state } = useAccount();
  const [chosen, setChosen] = useState<string>();
  const [making, setMaking] = useState(false);
  const [failed, setFailed] = useState(false);
  // A purchase that someone approves becomes a receipt while the learner looks at it.
  useAskWhile(purchases.some(({ status }) => status === 'waiting'));

  const [latest] = purchases;
  // Nobody comes here without a purchase, but it may belong to an account that has signed out.
  if (latest === undefined || state.status === 'signed out') return <Redirect href="/settings" />;

  const words: Words = { t, language };
  const open = purchases.find(({ id }) => id === chosen) ?? latest;
  const others = purchases.filter((purchase) => purchase !== open);
  const store = storeOf(open);
  const buyer = state.status === 'signed in' ? state.email : '';

  async function keep() {
    setMaking(true);
    setFailed(false);
    try {
      const html = receiptHtml(words, open, buyer);
      await keepAsPdf(html, fileName(words, open), t('receipts.keep'));
    } catch {
      setFailed(true);
      AccessibilityInfo.announceForAccessibility(t('receipts.failed'));
    }
    setMaking(false);
  }

  return (
    <ReadingPage
      title={t('receipts.title')}
      line={t('receipts.once')}
      foot={
        open.status === 'waiting' ? undefined : (
          <>
            {failed ? (
              <AppText style={styles.failed} testID="receipt-failed">
                {t('receipts.failed')}
              </AppText>
            ) : null}
            <Foot
              look={settingsColours}
              label={t(making ? 'receipts.making' : 'receipts.keep')}
              disabled={making}
              onPress={() => void keep()}
              quiet={
                store === undefined
                  ? undefined
                  : {
                      label: t('receipts.inStore', { store: store.name }),
                      onPress: () => void Linking.openURL(store.purchases),
                      testID: 'receipt-in-store',
                    }
              }
              testID="keep-receipt"
            />
          </>
        )
      }
      testID="receipts"
    >
      <Receipt purchase={open} />
      {others.length === 0 ? null : (
        <Group
          title={t(open === latest ? 'receipts.earlier' : 'receipts.others')}
          testID="other-purchases"
        >
          {others.map((purchase, index) => (
            <SettingRow
              key={purchase.id}
              icon={ReceiptText}
              name={periodWords(words, purchase)}
              value={purchaseLine(words, purchase)}
              onPress={() => {
                setChosen(purchase.id);
                setFailed(false);
              }}
              testID={`purchase-${String(index)}`}
            />
          ))}
        </Group>
      )}
    </ReadingPage>
  );
}

const styles = StyleSheet.create({
  failed: { color: colours.incorrect, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
