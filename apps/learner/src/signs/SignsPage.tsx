// S18 Vägmärken (D-189, D-196, WP-258): the page of the road signs, behind its
// sign on Home. It is one page with four views, and each of them has one thing
// to look at and one way on:
//
// - the road with the signs that the learner practises next, one in front
//   (SWR-APP-277), with its name and what it means (SWR-APP-281);
// - everything there is to practise: every sign in no order, and the kinds of
//   signs (SWR-APP-278);
// - all signs of a kind at once, as on a poster (SWR-APP-280);
// - the road again, with the signs of that kind.
//
// Back goes the same way back. The magnifier finds any sign (SWR-APP-279).
import type { Provision } from '@teoriproffs/content-schema';
import { nextSigns } from '@teoriproffs/core';
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Search from 'lucide-react-native/icons/search';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  BackHandler,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { LockedPage } from '../access/LockedPage';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { lessonAbout } from '../book/lessonAbout';
import { readConversations } from '../coach/conversations';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { RoundTool } from '../design/RoundTool';
import { colours } from '../design/tokens';
import { inSentence, textIn, type ShownText } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useArrival } from '../part/arrival';
import { useFresh } from '../part/useFresh';
import { useStore } from '../store/StoreProvider';

import { printOf } from './print';
import { signAspect } from './SignPicture';
import {
  canPractise,
  inRow,
  readSignFacts,
  signCardOf,
  type RowSign,
  type SignCard,
  type SignFacts,
  type SignGroup,
} from './signFacts';
import { Foot } from './stage/Foot';
import { GroupPoster, posterFor, type OnPage } from './stage/GroupPoster';
import { signsGround } from './stage/ground';
import { KindsPage } from './stage/KindsPage';
import { rooms, signsLayout } from './stage/layout';
import { RoadView } from './stage/RoadView';
import { signAt, type Row } from './stage/row';
import { useRising } from './stage/rising';
import { SignOnPost } from './stage/SignOnPost';
import { SignsBar } from './stage/SignsBar';
import { apart, landing, plateOf } from './stage/standing';
import { afterDrawing, move, native, useStage } from './stage/useStage';

/** Where the page begins: with the signs that come next, with all signs of a group, or with one of them. */
export interface Beginning {
  group?: string | undefined;
  sign?: string | undefined;
}

type View_ =
  | { kind: 'next' }
  | { kind: 'kinds' }
  | { kind: 'poster'; group: string }
  | { kind: 'sign'; group: string };

/** The sign on Home that opens the page. */
const onHome = '-sign-a19';
/** In ms: the road and the foot go out as another view comes, and come in again, and the kinds of signs come up out of the ground. */
const time = { away: 170, back: 260, kinds: 820 } as const;

/** What the page reads from the device, again each time it comes into view. */
function read(db: Database, release: InstalledRelease, offer: Offer) {
  const now = Date.now();
  const facts = readSignFacts(db, release, offer);
  const next = nextSigns(facts.open, facts.records, now);
  return {
    facts,
    card: facts.open.length === 0 ? undefined : signCardOf(facts, now),
    next: {
      id: `next ${String(printOf(next.map(({ id }) => id).join()))}`,
      signs: inRow(next, facts),
    },
    conversations: readConversations(db, release.package).filter((one) => one.aboutRoadSigns)
      .length,
  };
}

const rowOfGroup = (group: SignGroup): Row => ({
  id: `group ${group.category.id}`,
  signs: group.signs.map((sign) => ({ sign, group })),
});

export function SignsPage({ release, from }: { release: InstalledRelease; from: Beginning }) {
  const { t } = useTranslation();
  const db = useStore();
  const offer = useOffer();
  const page = useFresh(useCallback(() => read(db, release, offer), [db, release, offer]));
  const { width, height } = useSafeAreaFrame();
  const { group: id } = from;
  const group = page.facts.groups.find(({ category }) => category.id === id);
  if (page.card === undefined || (id !== undefined && group === undefined)) {
    return <MessageScreen message={t('signs.none')} />;
  }
  if (id !== undefined && group?.open === false) {
    return <LockedPage what="signs" target={{ pathname: '/signs/group', params: { id } }} />;
  }
  return (
    <Signs
      // On a screen that has turned, the signs stand up again.
      key={`${String(width)} ${String(height)}`}
      {...page}
      card={page.card}
      from={from}
      release={release}
      provisions={release.provisions}
    />
  );
}

interface SignsProps {
  facts: SignFacts;
  card: SignCard;
  /** The signs that the next round asks about, in the order in which they matter. */
  next: Row;
  /** How many conversations with the coach are about road signs. */
  conversations: number;
  from: Beginning;
  release: InstalledRelease;
  provisions: readonly Provision[];
}

function Signs({ facts, card, next, conversations, from, release, provisions }: SignsProps) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const explainLock = useExplainLock();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = signsLayout(screen, bars, fit, fontScale);
  const { groups, open, all } = facts;
  const groupOf = (id: string) => groups.find(({ category }) => category.id === id);

  const [way, setWay] = useState<readonly View_[]>(() => [
    from.group === undefined
      ? { kind: 'next' }
      : { kind: from.sign === undefined ? 'poster' : 'sign', group: from.group },
  ]);
  const view = way.at(-1) ?? { kind: 'next' };
  const onRoad = view.kind === 'next' || view.kind === 'sign';

  const arrival = useArrival();
  const [home] = useState(() => homeOf(facts, arrival));
  const [start] = useState(() => {
    const group = from.sign === undefined ? undefined : groupOf(from.group ?? '');
    if (group === undefined) return { row: next, at: 0 };
    return {
      row: rowOfGroup(group),
      at: Math.max(
        0,
        group.signs.findIndex(({ id }) => id === from.sign),
      ),
    };
  });
  const moving = useStage(start, apart * layout.size, home);
  const { row, front, rests, turnTo } = moving;
  const inFront = signAt(row, front);

  // The sign on Home flies to its post, and back again.
  const { size, down } = layout;
  useEffect(() => {
    if (home === undefined) return undefined;
    const { sign } = home.item;
    const { square, turn, short } = landing;
    return home.arrival.lands({
      foot: { x: screen.width / 2, y: down },
      square: {
        x: square.x * size,
        y: (square.y - plateOf(sign, signAspect(sign)).middle) * size,
        side: square.side * size,
      },
      thing: (
        <SignOnPost
          sign={sign}
          size={size}
          turn={`${String(turn)}rad`}
          lifted={-short * size}
          shaded={0}
        />
      ),
    });
  }, [home, size, down, screen.width]);

  /** How much shows of the road. */
  const [road] = useState(() => native(onRoad ? 1 : 0));
  const kinds = useRising(view.kind === 'kinds' ? true : undefined, time.kinds);
  const poster = useRising(view.kind === 'poster' ? view.group : undefined);
  /** The sign that is on its way between the poster and its post. */
  const [taken, setTaken] = useState<string>();
  const roadScrolled = useRef(0);
  const posterScrolled = useRef(0);

  // After a round, other signs come next, and the one in front turns round to the first of them.
  const isNext = view.kind === 'next';
  useEffect(() => {
    if (isNext && rests && row.id !== next.id && row.id.startsWith('next')) {
      turnTo({ row: next, at: 0 });
    }
  }, [isNext, rests, row, next, turnTo]);

  const top = bars.top + rooms.bar * fit;
  const posterRoom = {
    width: screen.width,
    height: screen.height - top - bars.bottom - (rooms.over + rooms.foot + rooms.under) * fit,
    fit,
    fontScale,
  };

  function toRoad() {
    if (row.id !== next.id) moving.show({ row: next, at: 0 });
    afterDrawing(() => {
      move(road, 1, time.back).start();
    });
  }

  function go(to: View_) {
    if (onRoad) move(road, 0, time.away).start();
    setWay([...way, to]);
  }

  function toSign(group: SignGroup, sign: RowSign['sign'], at: OnPage) {
    if (!rests) return;
    moving.comeFrom(
      {
        x: at.x - screen.width / 2,
        y: at.y - layout.down + roadScrolled.current,
        width: at.width,
      },
      { row: rowOfGroup(group), at: group.signs.indexOf(sign) },
      () => {
        road.setValue(1);
        setTaken(sign.id);
        setWay([...way, { kind: 'sign', group: group.category.id }]);
      },
    );
  }

  const lessonOf = (group: SignGroup | undefined) =>
    lessonAbout(db, release, access, group?.category.moment);

  /** The sign in front goes back to its place on the poster, which comes up round it. */
  function toPoster(group: SignGroup, before: readonly View_[]) {
    const index = group.signs.findIndex(({ id }) => id === inFront?.sign.id);
    const {
      margin,
      from: head,
      places,
    } = posterFor(group, posterRoom, lessonOf(group) !== undefined);
    const place = places[index];
    setWay(before);
    if (place === undefined) {
      move(road, 0, time.away).start();
      return;
    }
    setTaken(inFront?.sign.id);
    moving.goTo(
      {
        x: margin + place.x + place.width / 2 - screen.width / 2,
        y:
          top +
          head +
          place.y +
          place.height / 2 -
          posterScrolled.current -
          layout.down +
          roadScrolled.current,
        width: place.width,
      },
      () => {
        setTaken(undefined);
        afterDrawing(() => {
          road.setValue(0);
        });
      },
    );
  }

  /** Whether the learner wanted to go back while a sign was still on its way, which happens once it stands. */
  const wantsBack = useRef(false);

  function back() {
    const before = way.slice(0, -1);
    const to = before.at(-1);
    if (to === undefined) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    if (!rests) {
      wantsBack.current = true;
      return;
    }
    const group = view.kind === 'sign' ? groupOf(view.group) : undefined;
    if (to.kind === 'poster' && group !== undefined) {
      toPoster(group, before);
      return;
    }
    if (to.kind === 'next') toRoad();
    if (to.kind === 'sign') move(road, 1, time.back).start();
    setWay(before);
  }

  // The phone's Back goes the same way as the arrow.
  const goesBack = useRef(back);
  useEffect(() => {
    goesBack.current = back;
  });
  useEffect(() => {
    if (!rests || !wantsBack.current) return;
    wantsBack.current = false;
    goesBack.current();
  }, [rests]);
  const deep = way.length > 1;
  useFocusEffect(
    useCallback(() => {
      if (!deep) return undefined;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        goesBack.current();
        return true;
      });
      return () => {
        listener.remove();
      };
    }, [deep]),
  );

  function explain() {
    explainLock({ what: 'signs', target: { pathname: '/signs' } });
  }

  const onPoster = poster.there === undefined ? undefined : groupOf(poster.there);
  const lesson = lessonOf(onPoster);
  // In the free version, the way to all signs stands after the kinds.
  const free = open.length < all.length ? groups.find((group) => group.open) : undefined;

  /** The group that the page shows, or none for the signs that come next. */
  const group = view.kind === 'poster' || view.kind === 'sign' ? groupOf(view.group) : undefined;
  const name: ShownText =
    view.kind === 'kinds'
      ? { text: t('signs.stage.kinds'), language }
      : group === undefined
        ? { text: t('home.parts.signs'), language }
        : textIn(group.category.name, language);
  const known = group === undefined ? card.known : group.counts.known;
  const total = group === undefined ? card.total : group.signs.length;
  const line =
    view.kind === 'kinds'
      ? t('signs.count', { count: all.length })
      : known > 0
        ? t('signs.stage.known', { known, total })
        : group === undefined
          ? t('signs.stage.swipe')
          : t('signs.count', { count: total });

  // One button leads on from every view but that of the kinds, each of which is a way on by itself.
  const mayPractise = canPractise(open);
  const withFoot = mayPractise && view.kind !== 'kinds';
  const [foot] = useState(() => native(withFoot ? 1 : 0));
  useEffect(() => {
    move(foot, withFoot ? 1 : 0, withFoot ? time.back : time.away).start();
  }, [foot, withFoot]);
  // It keeps its words while it goes out.
  const [practised, setPractised] = useState(group?.category.id);
  if (withFoot && practised !== group?.category.id) setPractised(group?.category.id);
  const asked = practised === undefined ? undefined : groupOf(practised);

  return (
    <View style={[styles.page, { direction }]} testID="signs">
      {onPoster === undefined ? null : (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={view.kind === 'poster' ? 'box-none' : 'none'}
        >
          <GroupPoster
            group={onPoster}
            records={facts.records}
            lesson={
              lesson === undefined
                ? undefined
                : {
                    title: t('signs.stage.lesson', {
                      minutes: t('plan.session.minutes', { minutes: lesson.minutes }),
                    }),
                    onPress: () => {
                      const target = {
                        pathname: '/book/lesson',
                        params: { moment: lesson.moment },
                      } as const;
                      if (lesson.locked) explainLock({ what: 'moment', target });
                      else router.push(target);
                    },
                  }
            }
            top={top}
            width={posterRoom.width}
            height={posterRoom.height}
            fontScale={fontScale}
            shown={poster.shown}
            taken={taken}
            scrolledRef={posterScrolled}
            onSign={(sign, at) => {
              toSign(onPoster, sign, at);
            }}
          />
        </View>
      )}
      {kinds.there === undefined ? null : (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={view.kind === 'kinds' ? 'box-none' : 'none'}
        >
          <KindsPage
            groups={groups}
            mixed={
              mayPractise
                ? {
                    signs: open,
                    line: t(
                      open.length === all.length ? 'signs.stage.mixedAll' : 'signs.stage.mixedLine',
                      {
                        number: open.length,
                      },
                    ),
                    onPress: () => {
                      router.push({ pathname: '/signs/practice', params: { mixed: 'yes' } });
                    },
                  }
                : undefined
            }
            conversations={conversations}
            unlock={
              free === undefined
                ? undefined
                : {
                    title: t('signs.unlockAll', { number: all.length }),
                    line: t('signs.freeGroup', {
                      group: textIn(free.category.name, language).text,
                    }),
                  }
            }
            top={top}
            height={screen.height - top}
            under={bars.bottom + rooms.under * fit}
            shown={kinds.shown}
            onKind={(group) => {
              if (group.open) go({ kind: 'poster', group: group.category.id });
              else explain();
            }}
            onConversations={() => {
              router.push({ pathname: '/coach/conversations', params: { part: 'signs' } });
            }}
            onUnlock={explain}
          />
        </View>
      )}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: road }]}
        pointerEvents={onRoad ? 'box-none' : 'none'}
        accessibilityElementsHidden={!onRoad}
        importantForAccessibility={onRoad ? 'auto' : 'no-hide-descendants'}
        testID="signs-road"
      >
        <ScrollView
          scrollEnabled={layout.height > screen.height + 1}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: layout.height, paddingTop: top }}
          onScroll={({ nativeEvent }) => {
            roadScrolled.current = nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
        >
          <RoadView
            moving={moving}
            layout={layout}
            width={screen.width}
            facts={facts}
            provisions={provisions}
            home={
              home === undefined
                ? undefined
                : { id: home.item.sign.id, stands: home.arrival.stands }
            }
          />
        </ScrollView>
      </Animated.View>
      {mayPractise ? (
        <Animated.View
          pointerEvents={withFoot ? 'box-none' : 'none'}
          accessibilityElementsHidden={!withFoot}
          importantForAccessibility={withFoot ? 'auto' : 'no-hide-descendants'}
          style={[StyleSheet.absoluteFill, { opacity: foot }]}
        >
          <Foot
            over
            on
            label={
              asked === undefined
                ? t('signs.stage.practise', { count: next.signs.length })
                : t('signs.stage.practiseGroup', {
                    group: inSentence(textIn(asked.category.name, language)),
                  })
            }
            onPress={() => {
              router.push(
                asked === undefined
                  ? '/signs/practice'
                  : { pathname: '/signs/practice', params: { group: asked.category.id } },
              );
            }}
            testID={asked === undefined ? 'signs-start' : 'sign-group-start'}
          />
        </Animated.View>
      ) : null}
      <View style={styles.top} pointerEvents="box-none">
        <SignsBar
          title={name}
          line={line}
          onPress={back}
          tools={
            view.kind === 'next' ? (
              <KindsTool
                onPress={() => {
                  if (rests) go({ kind: 'kinds' });
                }}
              />
            ) : (
              <RoundTool
                label={t('signs.search.open')}
                onPress={() => {
                  router.push('/signs/search');
                }}
                testID="signs-search"
              >
                <Icon icon={Search} colour={colours.text} size={20} />
              </RoundTool>
            )
          }
        />
      </View>
    </View>
  );
}

/** The sign on Home that the page comes out of, when it does. */
function homeOf(facts: SignFacts, arrival: ReturnType<typeof useArrival>) {
  if (arrival === undefined) return undefined;
  const item = inRow(
    facts.all.filter(({ id }) => id.endsWith(onHome)),
    facts,
  )[0];
  return item === undefined ? undefined : { item, arrival };
}

/** The way to everything there is to practise, with its name, so that nobody has to look for it. */
function KindsTool({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={6 * fit}
      style={({ pressed }) => [
        styles.kinds,
        {
          height: 40 * fit,
          borderRadius: 20 * fit,
          paddingStart: 13 * fit,
          paddingEnd: 16 * fit,
          gap: 8 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="signs-kinds"
    >
      <Icon icon={LayoutGrid} colour={colours.text} size={17} />
      <AppText style={styles.kindsName}>{t('signs.stage.kinds')}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, ...signsGround },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  kinds: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 4px 12px rgba(30, 42, 59, 0.06)',
  },
  pressed: { backgroundColor: colours.pressed },
  kindsName: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
});
