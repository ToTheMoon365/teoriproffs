import * as Haptics from 'expo-haptics';
import { lastDayOfPeriod, type AccessPeriod } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { lastDayOf } from '../access/access';
import { hrefOf, lockedFunctionOf, signInFromOffer } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { useVersions } from '../access/useVersions';
import { daysBetween } from '../dates';
import { notificationHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { Sheet } from '../design/Sheet';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { Foot } from '../part/Foot';
import { TestDaySheet } from '../plan/TestDaySheet';
import { useStudyPackage } from '../practice/useStudyPackage';
import {
  lastDays,
  periodFor,
  prices,
  reachOf,
  startOf,
  testAhead,
  wayShare,
} from '../purchase/accessPeriods';
import { BuySheet } from '../purchase/BuySheet';
import { GivesWay } from '../purchase/GivesWay';
import { GuaranteeSteps } from '../purchase/GuaranteeSteps';
import { Holds } from '../purchase/Holds';
import { Lasts, reachText } from '../purchase/Lasts';
import { OfferLinks } from '../purchase/OfferLinks';
import { Periods } from '../purchase/Periods';
import { firstRoad, nextRoad, type Road } from '../purchase/roadState';
import { useShop, type Outcome } from '../purchase/shop';
import { Until } from '../purchase/Until';
import { WaitCard } from '../purchase/WaitCard';
import { noteWaiting, useWaitingPurchase } from '../purchase/waitingPurchase';
import { useOpening } from '../purchase/wayMotion';
import { Soon, WayFoot, WayScroll, WayTitle, WayToTest } from '../purchase/WayParts';
import { WayRows } from '../purchase/WayRows';
import { goOnWord, lastDayWords, openedTitle, wayTitle } from '../purchase/wayWords';
import { settingsColours as look } from '../settings/settingsLook';
import { SettingsPage } from '../settings/SettingsPage';
import { useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

/**
 * Hela vägen (S28), where every lock leads (D-193, D-203, D-204, WP-258), under
 * the sky of Home and the bar of the settings. Before the learner has access
 * it shows which access period lasts until the test, what each one costs, and
 * what access opens, and further down what happens to who was provklar and
 * did not pass (SWR-APP-301 to SWR-APP-307). A purchase opens the learner's
 * road on the page itself (S49, SWR-APP-312), and one that waits for approval
 * says so (SWR-APP-311). With access the page shows how long all of it is open
 * (SWR-APP-313), and leads to more time (SWR-APP-314). The access comes only
 * from the entitlements that the API returns (SWR-APP-100). While nothing can
 * take a purchase, the button leads back to what is free (SWR-APP-309).
 */
export function PurchaseScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const access = useAccess();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  // The session is read in a moment, and then the page is the right one at once.
  if (access === 'checking') {
    return (
      <SettingsPage
        title={t('purchase.title')}
        line={t('purchase.paysOnce')}
        under="/"
        testID="purchase"
      >
        {() => null}
      </SettingsPage>
    );
  }
  return <Roads release={release} granted={access === 'granted'} />;
}

/** Follows the access and the purchase, and starts the page anew when it becomes another one (roadState.ts). */
function Roads({ release, granted }: { release: InstalledRelease; granted: boolean }) {
  const shop = useShop();
  const more = useLocalSearchParams().time === 'more' && shop !== undefined;
  const entitlements = useEntitlements();
  const lastDay = granted ? lastDayOf(entitlements, release.package) : undefined;
  const waiting = useWaitingPurchase(release.package, lastDay);
  const [buying, setBuying] = useState(false);
  const facts = { granted, lastDay, more, buying, waiting };
  const [known, setKnown] = useState(() => firstRoad(facts));
  const road = nextRoad(known, facts);
  if (road !== known) {
    setKnown(road);
    if (road.page !== known.page) setBuying(false);
  }

  async function buy(months: AccessPeriod, ends: Outcome): Promise<Outcome> {
    if (shop === undefined) return 'cancelled';
    const purchase = { packageId: release.package, months };
    setBuying(true);
    const ended = await shop.buy(purchase, ends);
    if (ended === 'waits') noteWaiting(purchase, lastDay);
    // A paid purchase runs until its access has come, which opens the road.
    if (ended !== 'paid') setBuying(false);
    return ended;
  }

  return (
    <Way
      key={road.page}
      release={release}
      road={road}
      lastDay={lastDay}
      onBuy={shop === undefined ? undefined : buy}
    />
  );
}

interface WayProps {
  release: InstalledRelease;
  road: Road;
  /** The last day of the access now. */
  lastDay: string | undefined;
  /** Buys an access period, or undefined while nothing can take a purchase. */
  onBuy: ((months: AccessPeriod, ends: Outcome) => Promise<Outcome>) | undefined;
}

function Way({ release, road: { view, opens, waiting, lastDay: had }, lastDay, onBuy }: WayProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const target = lockedFunctionOf(useLocalSearchParams());
  const signedOut = useAccess() === 'signed out';
  const today = useToday();
  const { name, test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const versions = useVersions(release);
  // The learner's own choice, or none, while the one that fits is chosen.
  const [choice, setChoice] = useState<AccessPeriod>();
  const [sheet, setSheet] = useState<'testDay' | 'guarantee' | 'buy'>();
  // The sheets go down as the road opens under them.
  const [wasOpened, setWasOpened] = useState(opens);
  if (opens !== wasOpened) {
    setWasOpened(opens);
    setSheet(undefined);
  }
  function closeSheet() {
    setSheet(undefined);
  }

  const testDay = testAhead(test, today);
  // A new period starts today, or on the last day of the access that the learner had before it.
  const start = startOf(today, had);
  const fits = periodFor(testDay, start);
  const waits = waiting !== undefined && view !== 'mine';
  const chosen = waiting ?? choice ?? fits;
  const periodEnd = lastDayOfPeriod(start, chosen);
  const price = t('purchase.price', { price: prices[chosen] });
  const period = t('purchase.months', { count: chosen });

  const title = waits
    ? t('purchase.waits.title')
    : view === 'more'
      ? t('purchase.more.title')
      : wayTitle(t, name, language);
  const opened = opens
    ? {
        title: openedTitle(t, name, view === 'more'),
        says: t('purchase.openUntil', { date: lastDayWords(lastDay ?? periodEnd, language) }),
        line: t('purchase.opened.receipt'),
      }
    : undefined;
  const { change, stage } = useOpening(opens, () => {
    notificationHaptic(Haptics.NotificationFeedbackType.Success);
    if (opened === undefined) return;
    AccessibilityInfo.announceForAccessibility([opened.title, opened.says, opened.line].join(' '));
  });
  const open = useSharedValue(1);

  /** How long the access of a learner who has it lasts, and whether more time is the one thing to do now. */
  const reach = view === 'mine' && lastDay !== undefined ? reachOf(lastDay, testDay) : undefined;
  const runsOut =
    reach?.kind === 'ends' || (lastDay !== undefined && daysBetween(today, lastDay) <= lastDays);
  const sellsMore = view === 'mine' && onBuy !== undefined && waiting === undefined;

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  function signIn() {
    router.push(signInFromOffer(target));
  }
  function toMore() {
    router.push('/purchase?time=more');
  }

  /** What holds, under the name of the page: until when all of it is open, or that the learner pays once. */
  function lineNow(): string {
    const until = lastDay === undefined ? undefined : { date: lastDayWords(lastDay, language) };
    if (view === 'mine' || stage !== 'before') {
      return until === undefined ? t('purchase.allOpen') : t('settings.way.until', until);
    }
    return view === 'more'
      ? t('purchase.more.has', { date: lastDayWords(start, language) })
      : t('purchase.paysOnce');
  }

  /** The one thing to do now. */
  function foot() {
    if (view === 'mine') {
      return sellsMore && runsOut ? (
        <Foot look={look} on label={t('purchase.more.title')} onPress={toMore} testID="add-time" />
      ) : undefined;
    }
    if (stage !== 'before') {
      return (
        <Foot
          look={look}
          on
          label={goOnWord(t, target)}
          onPress={() => {
            router.dismissTo(target === undefined ? '/' : hrefOf(target));
          }}
          testID="opened-go-on"
        />
      );
    }
    if (waits || onBuy === undefined) {
      return (
        <Foot
          look={look}
          on
          label={t(view === 'more' ? 'purchase.goOn.home' : 'purchase.goOnFree')}
          onPress={leave}
          testID="offer-go-on"
        />
      );
    }
    return (
      <Foot
        look={look}
        label={t(view === 'more' ? 'purchase.more.add' : 'purchase.choose', { period, price })}
        onPress={() => {
          if (opens) return;
          if (signedOut) signIn();
          else setSheet('buy');
        }}
        testID="offer-choose"
        {...(signedOut
          ? { quiet: { label: t('purchase.have'), onPress: signIn, testID: 'offer-sign-in' } }
          : {})}
      />
    );
  }

  /** What stands between the road and what opens: the choice, the purchase that waits, or how long the access lasts. */
  function middle() {
    if (waits) {
      return (
        <WaitCard
          months={waiting}
          lines={[
            t('purchase.waits.approve'),
            t(view === 'more' ? 'purchase.waits.added' : 'purchase.waits.then'),
          ]}
        />
      );
    }
    if (view === 'mine') {
      return (
        <Until
          says={reach === undefined ? t('purchase.allOpen') : reachText(t, reach)}
          short={reach?.kind === 'ends'}
          testID="way-reach"
        />
      );
    }
    return (
      <>
        <Periods chosen={chosen} fits={fits} onChoose={setChoice} />
        <Lasts reach={reachOf(periodEnd, testDay)} lastDay={periodEnd} />
        {onBuy === undefined ? <Soon /> : null}
      </>
    );
  }

  return (
    <SettingsPage
      title={t('purchase.title')}
      line={lineNow()}
      under="/"
      foot={foot()}
      testID="purchase"
    >
      {({ paddingTop, paddingBottom }) => (
        <>
          <WayScroll
            says={(opened ?? { title }).title}
            still={opens && stage !== 'done'}
            paddingTop={paddingTop}
            paddingBottom={paddingBottom}
          >
            <GivesWay
              change={change}
              after={
                opened === undefined ? undefined : (
                  <WayTitle text={opened.title} testID="way-open-words" />
                )
              }
            >
              <WayTitle text={title} testID="way-words" />
            </GivesWay>
            <WayToTest
              opening={view === 'offer' ? change : open}
              share={wayShare(
                today,
                (opens || view === 'mine' ? lastDay : undefined) ?? periodEnd,
                testDay,
              )}
              testDay={testDay}
              onTestDay={() => {
                setSheet('testDay');
              }}
            />
            <GivesWay
              change={change}
              after={
                opened === undefined ? undefined : (
                  <Until says={opened.says} line={opened.line} testID="way-opened" />
                )
              }
            >
              {middle()}
            </GivesWay>
            <Holds
              title={t(view === 'offer' && stage === 'before' ? 'purchase.opens' : 'purchase.mine')}
              versions={versions}
              opening={view === 'offer' && stage !== 'done' ? change : undefined}
              checked={view !== 'offer' || opens}
            />
            {waits ? null : (
              <WayFoot>
                <WayRows
                  has={view === 'mine' || opens}
                  onMore={sellsMore && !runsOut ? toMore : undefined}
                  onHow={() => {
                    setSheet('guarantee');
                  }}
                />
                <OfferLinks onSignIn={signedOut ? signIn : undefined} />
              </WayFoot>
            )}
          </WayScroll>
          <TestDaySheet open={sheet === 'testDay'} onClose={closeSheet} />
          <Sheet
            open={sheet === 'guarantee'}
            onClose={closeSheet}
            title={t('purchase.sure.how')}
            action={{
              label: t('purchase.sure.close'),
              onPress: closeSheet,
              testID: 'guarantee-close',
            }}
            testID="guarantee-sheet"
          >
            <GuaranteeSteps />
          </Sheet>
          {onBuy === undefined ? null : (
            <BuySheet
              open={sheet === 'buy'}
              onClose={closeSheet}
              months={chosen}
              lastDay={periodEnd}
              onBuy={async (ends) => {
                const ended = await onBuy(chosen, ends);
                if (ended === 'waits') closeSheet();
                return ended;
              }}
            />
          )}
        </>
      )}
    </SettingsPage>
  );
}
