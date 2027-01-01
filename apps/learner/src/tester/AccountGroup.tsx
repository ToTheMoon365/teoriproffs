import { useRouter } from 'expo-router';
import Hourglass from 'lucide-react-native/icons/hourglass';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import { useState } from 'react';
import { View } from 'react-native';

import { useFit } from '../design/fit';
import { sheetLeaving } from '../design/Sheet';
import { lastDays } from '../purchase/accessPeriods';
import { useAskWhile } from '../purchase/waitingPurchase';
import { lastDayWords } from '../purchase/wayWords';
import { ChoiceSheet } from '../settings/ChoiceSheet';
import { Group } from '../settings/Group';
import { SettingRow } from '../settings/SettingRow';
import { usePurchases } from '../sync/SyncProvider';
import { dayFromNow } from '../today';

import { MadeUpPurchaseSheet } from './MadeUpPurchaseSheet';
import { Segment } from './Segment';
import type { TimeLeft } from './testAccounts';
import { changed } from './testerLook';
import { useTestAccount } from './useTestAccount';

/** Says how long a time that lasts until the day lasts, or when it ended. */
const lasts = (day: string) =>
  `${day < dayFromNow(0) ? 'Tog slut' : 'Till och med'} ${lastDayWords(day, 'sv')}`;

/** Kontot: the free version or a bought account, how much time is left, and a purchase that is made up (SWR-APP-336 to SWR-APP-338). */
export function AccountGroup() {
  const fit = useFit();
  const router = useRouter();
  const account = useTestAccount();
  const { bought } = account;
  const [open, setOpen] = useState<'time' | 'purchase'>();
  const close = () => {
    setOpen(undefined);
  };
  // A purchase that waits is approved while the tester looks at the page.
  useAskWhile(usePurchases().some(({ status }) => status === 'waiting'));

  return (
    <>
      <Group title="Kontot" testID="tester-account">
        <View style={{ padding: 12 * fit }}>
          <Segment
            label="Kontot"
            options={[
              { value: 'free', label: 'Gratis', testID: 'version-free' },
              { value: 'bought', label: 'Köpt', testID: 'version-bought' },
            ]}
            chosen={bought === null ? 'free' : 'bought'}
            onChoose={account.chooseVersion}
          />
        </View>
        <SettingRow
          icon={Hourglass}
          name="Tid kvar"
          value={bought === null ? 'Bara för ett köpt konto' : lasts(bought.lastDay)}
          tone={bought !== null && bought.timeLeft !== 'whole' ? changed.line : undefined}
          onPress={
            bought === null
              ? undefined
              : () => {
                  setOpen('time');
                }
          }
          testID="tester-time-left"
        />
        <SettingRow
          icon={ReceiptText}
          name="Simulera ett köp"
          onPress={() => {
            setOpen('purchase');
          }}
          testID="tester-purchase"
        />
      </Group>
      <ChoiceSheet<TimeLeft>
        open={open === 'time'}
        onClose={close}
        title="Tid kvar"
        line="Så länge gäller Hela vägen."
        options={[
          {
            value: 'whole',
            label: 'Hela tiden',
            detail: bought === null ? '' : lasts(bought.whole),
            testID: 'time-whole',
          },
          {
            value: 'last days',
            label: '7 dagar kvar',
            detail: lasts(dayFromNow(lastDays)),
            testID: 'time-last-days',
          },
          {
            value: 'ended',
            label: 'Har tagit slut',
            detail: lasts(dayFromNow(-1)),
            testID: 'time-ended',
          },
        ]}
        chosen={bought?.timeLeft ?? 'whole'}
        onChoose={account.chooseTimeLeft}
        testID="time-left-sheet"
      />
      <MadeUpPurchaseSheet
        open={open === 'purchase'}
        onClose={close}
        onBuy={(months, ends) => {
          account.buy(months, ends);
          close();
          // The receipt comes in once the sheet has gone.
          setTimeout(() => {
            router.push('/receipts');
          }, sheetLeaving);
        }}
      />
    </>
  );
}
