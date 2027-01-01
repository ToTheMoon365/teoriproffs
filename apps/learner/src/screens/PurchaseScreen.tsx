import * as Haptics from 'expo-haptics';
import { lastDayOfPeriod, type AccessPeriod } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import Calendar from 'lucide-react-native/icons/calendar';
import LogIn from 'lucide-react-native/icons/log-in';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { lastDayOf } from '../access/access';
import { hrefOf, lockedFunctionOf, signInFromOffer } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { useVersions } from '../access/useVersions';
import { daysBetween, shortDayAndMonth } from '../dates';
import { Fit } from '../design/fit';
import { notificationHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { Sheet } from '../design/Sheet';
import { meaningColours } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { BarePage } from '../part/BarePage';
import { BarPill } from '../part/BarPill';
import { ReachRing } from '../part/ReachRing';
import { ringShares } from '../part/ringLayout';
import { RingPage, type PillWords } from '../part/RingPage';
import { useCovered } from '../part/useCovered';
import { useLeave } from '../part/useLeave';
import { TestDaySheet } from '../plan/TestDaySheet';
import { useStudyPackage } from '../practice/useStudyPackage';
import {
  lastDays,
  periodFor,
  prices,
  reachOf,
  startOf,
  testAhead,
} from '../purchase/accessPeriods';
import { BuySheet } from '../purchase/BuySheet';
import { GuaranteeSteps } from '../purchase/GuaranteeSteps';
import { KnowSheet } from '../purchase/KnowSheet';
import { PartSheet } from '../purchase/PartSheet';
import { reachPill, reachRing, type ShownReach } from '../purchase/reach';
import { firstRoad, nextRoad, type Road } from '../purchase/roadState';
import { useShop, type Outcome } from '../purchase/shop';
import { OfferDisc } from '../purchase/stage/OfferDisc';
import { lookOf, useOfferRow, type OfferThing } from '../purchase/stage/offerRow';
import { pageOf, tasteOf, type Told } from '../purchase/taste';
import { UnderWay, useUnderHeight, type Under } from '../purchase/UnderWay';
import { noteWaiting, useWaitingPurchase } from '../purchase/waitingPurchase';
import { useOpening } from '../purchase/wayMotion';
import { goOnWord, lastDayWords, openedTitle, wayTitle } from '../purchase/wayWords';
import { settingsColours as look } from '../settings/settingsLook';
import { useStore } from '../store/StoreProvider';
import { useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

/** In ms: by then a page that fades in over this one has covered it. */
const covers = 700;

/**
 * Hela vägen (S28), where every lock leads (D-193, D-203, D-204, WP-258), in
 * the form of Din plan: one thing at a time in a ring, the prices under it and
 * one button. First stands the way to the test, whose ring says whether the
 * access lasts until the learner's test (SWR-APP-304), and a finger draws the
 * next thing into it: each part with how much of it opens, and last what
 * happens to who was provklar and did not pass (SWR-APP-301 to SWR-APP-307). A
 * press on a part says what it is, and leads to a taste of it. A purchase opens the way on the page itself (S49, SWR-APP-312), and one that
 * waits for approval says so (SWR-APP-311). With access the page shows how long
 * all of it is open (SWR-APP-313), and leads to more time (SWR-APP-314). The
 * access comes only from the entitlements that the API returns (SWR-APP-100).
 * While nothing can take a purchase, the button leads back to what is free
 * (SWR-APP-309).
 */
export function PurchaseScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const access = useAccess();
  const leave = useLeave();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      {/* The session is read in a moment, and then the page is the right one at once. */}
      {access === 'checking' ? (
        <BarePage look={look} title={t('purchase.title')} onBack={leave} testID="purchase" />
      ) : (
        <Roads release={release} granted={access === 'granted'} />
      )}
    </Fit>
  );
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
  const db = useStore();
  const { language } = useLanguage();
  const { width, height } = useSafeAreaFrame();
  const leave = useLeave();
  const target = lockedFunctionOf(useLocalSearchParams());
  const signedOut = useAccess() === 'signed out';
  const today = useToday();
  const { name, test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const versions = useVersions(release);
  const page = useCovered(covers);
  const underHigh = useUnderHeight();
  // The learner's own choice, or none, while the one that fits is chosen.
  const [choice, setChoice] = useState<AccessPeriod>();
  const [sheet, setSheet] = useState<'testDay' | 'guarantee' | 'know' | 'buy' | { part: Told }>();
  // The sheets go down as the way opens under them.
  const [wasOpened, setWasOpened] = useState(opens);
  if (opens !== wasOpened) {
    setWasOpened(opens);
    setSheet(undefined);
  }
  const closeSheet = () => {
    setSheet(undefined);
  };

  const testDay = testAhead(test, today);
  // A new period starts today, or on the last day of the access that the learner had before it.
  const start = startOf(today, had);
  const fits = periodFor(testDay, start);
  const waits = waiting !== undefined && view !== 'mine';
  const chosen = waiting ?? choice ?? fits;
  const periodEnd = lastDayOfPeriod(start, chosen);
  const until = (day: string) => t('purchase.openTo', { date: lastDayWords(day, language) });

  const openedName = openedTitle(t, name, view === 'more');
  const { change, stage } = useOpening(opens, () => {
    notificationHaptic(Haptics.NotificationFeedbackType.Success);
    AccessibilityInfo.announceForAccessibility(
      [openedName, until(lastDay ?? periodEnd), t('purchase.opened.receipt')].join('. '),
    );
  });
  const open = useSharedValue(1);
  /** Whether a purchase has opened the way on this page, and whether the learner has access in any way. */
  const opened = stage !== 'before';
  const has = opened || view === 'mine';
  /** The last day of what the page shows: of the access, or of the one that the chosen period gives. */
  const end = (has ? lastDay : undefined) ?? periodEnd;
  const testToday = testDay === today;
  const reach: ShownReach = testToday ? { kind: 'today' } : reachOf(end, testDay);
  const ring = reachRing(reach, today, end, testDay);

  const left = daysBetween(today, end);
  const sellsMore = view === 'mine' && onBuy !== undefined && waiting === undefined;
  /** Whether more time is the one thing to do now. */
  const runsOut = sellsMore && (reach.kind === 'ends' || left <= lastDays);

  const opensPage = (to: Href) => () => {
    setSheet(undefined);
    router.push(to);
    page.opens();
  };
  const signIn = opensPage(signInFromOffer(target));
  const toMore = opensPage('/purchase?time=more');

  /** What the page says of the way itself, under the ring. */
  function wayNow(): { name: string; line: string } {
    if (has) return { name: openedName, line: until(end) };
    if (waits) return { name: t('purchase.waits.title'), line: t('purchase.waits.approve') };
    return {
      name: view === 'more' ? t('purchase.more.title') : wayTitle(t, name, language),
      line: onBuy === undefined ? t('purchase.soon') : until(end),
    };
  }

  /** What holds, under the name of the page: how long the access lasts, or that the learner pays once. */
  function lineNow(): string {
    if (has) return left <= 0 ? t('settings.way.today') : t('settings.way.left', { count: left });
    return view === 'more'
      ? t('purchase.more.has', { date: lastDayWords(start, language) })
      : t('purchase.paysOnce');
  }

  /** What the ring says: of the way whether it lasts until the test, and of everything else that a press tells more. */
  function pillOf(thing: OfferThing): PillWords {
    if (thing.kind !== 'way') return { says: t('purchase.readMore'), ink: lookOf(thing).ink };
    if (opened) return { says: t('purchase.opened.receipt'), ink: look.ink };
    if (waits) return { says: t('purchase.waits.card'), ink: meaningColours.gap.ink };
    return reachPill(t, reach);
  }

  function underNow(): Under {
    if (has) {
      return {
        kind: 'has',
        onMore: sellsMore && !runsOut ? toMore : undefined,
        onGuarantee: () => {
          setSheet('guarantee');
        },
        onReceipts: opensPage('/receipts'),
      };
    }
    if (waits) {
      const then = view === 'more' ? 'purchase.waits.added' : 'purchase.waits.then';
      return { kind: 'waits', months: waiting, then: t(then) };
    }
    return { kind: 'prices', chosen, fits: testToday ? undefined : fits, onChoose: setChoice };
  }

  /** The one thing to do now. */
  function buttonNow(): { label: string; onPress: () => void; testID: string } {
    if (opened) {
      return {
        label: goOnWord(t, target),
        onPress: () => {
          router.dismissTo(target === undefined ? '/' : hrefOf(target));
        },
        testID: 'opened-go-on',
      };
    }
    if (runsOut) return { label: t('purchase.more.title'), onPress: toMore, testID: 'add-time' };
    if (has || waits || onBuy === undefined) {
      return {
        label: t(view === 'offer' ? 'purchase.goOnFree' : 'purchase.goOn.home'),
        onPress: leave,
        testID: 'offer-go-on',
      };
    }
    return {
      label: t(view === 'more' ? 'purchase.more.add' : 'purchase.choose', {
        period: t('purchase.months', { count: chosen }),
        price: t('purchase.price', { price: prices[chosen] }),
      }),
      onPress: () => {
        if (opens) return;
        if (signedOut) signIn();
        else setSheet('buy');
      },
      testID: 'offer-choose',
    };
  }

  /** What a press on the thing in front opens: the day of the test, what the part is, or the terms of the guarantee. */
  function opensOf(thing: OfferThing): (() => void) | undefined {
    // A way that a purchase has opened, or that waits for one, says nothing of the test.
    if (thing.kind === 'way' && (opened || waits)) return undefined;
    return () => {
      if (thing.kind === 'part') setSheet({ part: thing.part });
      else setSheet(thing.kind === 'way' ? 'testDay' : 'guarantee');
    };
  }

  const things = useOfferRow(versions, wayNow());
  const button = buttonNow();
  return (
    <>
      <RingPage
        // The row begins anew on a screen that has turned.
        key={`${String(width)} ${String(height)}`}
        look={look}
        title={t('purchase.title')}
        line={lineNow()}
        tools={
          signedOut ? (
            <BarPill
              icon={LogIn}
              label={t('signIn.submit')}
              onPress={signIn}
              testID="offer-sign-in"
            />
          ) : (
            <BarPill
              icon={Calendar}
              label={
                testDay === undefined
                  ? t('plan.page.testDay')
                  : testToday
                    ? t('plan.week.today')
                    : shortDayAndMonth(testDay, language)
              }
              onPress={() => {
                setSheet('testDay');
              }}
              testID="way-test-day"
            />
          )
        }
        onBack={leave}
        things={things}
        begins={0}
        toFirst={opens}
        draws={(thing, sizes) => (
          <OfferDisc
            thing={thing}
            sizes={sizes}
            opening={view === 'offer' ? change : open}
            has={has}
          />
        )}
        still={(sizes, inFront) => (
          <ReachRing
            size={sizes.ring}
            thick={ringShares.thick * sizes.ring}
            look={look}
            {...(inFront === undefined || inFront.kind === 'way'
              ? {
                  share: ring.share,
                  colour: opened && reach.kind !== 'ends' ? meaningColours.good.mark : ring.colour,
                }
              : { share: 1, colour: lookOf(inFront).line })}
          />
        )}
        pill={pillOf}
        opensOf={opensOf}
        hintOf={({ kind }) =>
          t(
            kind === 'way'
              ? 'calendar.open'
              : kind === 'part'
                ? 'purchase.whatHint'
                : 'purchase.sure.how',
          )
        }
        below={{ high: underHigh, shows: <UnderWay under={underNow()} /> }}
        buttonOf={() => button}
        quiet={{
          label: t('purchase.know.title'),
          onPress: () => {
            setSheet('know');
          },
          testID: 'purchase-know',
        }}
        covered={page.covered}
        testID="purchase"
      />
      <TestDaySheet open={sheet === 'testDay'} onClose={closeSheet} />
      <PartSheet
        part={typeof sheet === 'object' ? sheet.part : undefined}
        versions={versions}
        has={has}
        onClose={closeSheet}
        onOpen={(part) => {
          opensPage(has ? pageOf[part] : tasteOf(part, db, release, language))();
        }}
      />
      <Sheet
        open={sheet === 'guarantee'}
        onClose={closeSheet}
        centred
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
      <KnowSheet
        open={sheet === 'know'}
        onClose={closeSheet}
        opens={opensPage}
        has={has}
        onSignIn={signedOut ? signIn : undefined}
      />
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
  );
}
