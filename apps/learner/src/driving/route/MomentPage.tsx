// One kind of place that a drive met, to explore (EP-024): a large picture of it
// from above, what one does there step by step with the provision behind each
// step, the sign that stands there, the film and the exercise about it, and
// where they met it. So what happened on the road leads to what one learns from
// it. The types of the same main kind are a press away.
import { wasJudged, type Notice, type Place } from '@teoriproffs/simulator/route';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { PartBar } from '../../book/PartBar';
import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours, meaningColours, pageMargin, partSizes, spacing } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';

import { DoorRow, useWaysOn } from './Doors';
import { factOf, isAbout, useMomentWords } from './evaluationWords';
import { groups } from './groups';
import { Lens } from './Lens';
import { momentsOf, type DriveMoment } from './lessons';
import { Mark } from './MomentRow';
import { noticeWords } from './noticeWords';
import { widest } from './pageWidth';
import { PlaceMap } from './PlaceMap';
import { PlaceSheet, type Shown } from './PlaceSheet';
import { largePictures } from './placePictures';
import { PlayPill } from './PlayPill';
import type { Round } from './round';
import { met, metPictures, type Met } from './signs';
import { SignsHere } from './SignsHere';
import { StepList } from './StepList';
import { useRound } from './useRound';
import { Wave, waveHigh } from './Wave';

const look = partColours.drive;
/** In dp: how high the picture is where it is as wide as the phone, and how large the picture of a type is, and how far it stands over the foot of the large one. */
const sizes = { picture: 396 / 393, type: 72, over: 44 };
/** The most of the screen that the picture takes. */
const share = 0.46;
/** The picture of a place where they met it, in dp. */
const card = { width: 262, height: 164 };

/** A moment that is a kind of place, and has a picture. */
type PlaceMoment = DriveMoment & { readonly kind: Met };
const isPlace = (moment: DriveMoment): moment is PlaceMoment =>
  moment.kind !== 'speed' && moment.kind !== 'braking';

export function MomentPage() {
  const { drive, kind } = useLocalSearchParams<{ drive?: string; kind?: string }>();
  const first = met.find((one) => one === kind);
  if (first === undefined) return <Redirect href="/driving" />;
  return (
    <Fit>
      <OneMoment
        key={`${drive ?? 'example'}-${first}`}
        drive={drive === undefined ? undefined : Number(drive)}
        first={first}
      />
    </Fit>
  );
}

function OneMoment({ drive, first }: { drive: number | undefined; first: Met }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { width, height } = useWindowDimensions();
  const { lineOf } = useMomentWords();
  const { round, denies } = useRound(drive);
  /** The type that the page is about, and the one before it, which lies under its picture while it comes. */
  const [[kind, before], setKind] = useState<readonly [Met, Met | undefined]>([first, undefined]);
  const [scrolled, setScrolled] = useState(false);
  const [bar, setBar] = useState(0);
  const [shown, setShown] = useState<Shown>();
  const { film, others } = useWaysOn(kind, stays);
  const types = useMemo(() => {
    const main = groups.find(({ types: ones }) => (ones as readonly string[]).includes(first));
    const ones: readonly string[] = main?.types ?? [];
    return (round === undefined ? [] : momentsOf(round)).filter(
      (one) => isPlace(one) && ones.includes(one.kind),
    ) as readonly PlaceMoment[];
  }, [round, first]);

  const moment = types.find((one) => one.kind === kind);
  const high = Math.min(width * sizes.picture, share * height);
  const column = [
    styles.column,
    { maxWidth: widest * fit, paddingHorizontal: pageMargin * fit },
  ] as const;
  const head = [styles.head, { marginTop: 32 * fit }];
  const hasTypes = types.length > 1;
  return (
    <View style={[styles.screen, { direction }]} testID="moment">
      <View
        style={styles.bar}
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => {
          setBar(nativeEvent.layout.height);
        }}
      >
        <PartBar
          part="drive"
          scrolled={scrolled}
          clear={!scrolled}
          onBack={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/driving');
          }}
        />
      </View>
      <ScrollView
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ paddingBottom: spacing.xl * fit }}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > high - bar - (waveHigh / 2) * fit);
        }}
        scrollEventThrottle={32}
      >
        <View style={[styles.picture, { height: high }]}>
          {before === undefined ? null : <Picture of={before} />}
          <Animated.View
            key={kind}
            entering={before === undefined ? undefined : FadeIn.duration(260)}
            style={StyleSheet.absoluteFill}
          >
            <Picture of={kind} />
          </Animated.View>
          <Wave fit={fit} />
          {film === undefined ? null : (
            <PlayPill
              label={t('driving.about.film')}
              onPress={film.onPress}
              over={hasTypes ? sizes.over + 14 : undefined}
            />
          )}
        </View>
        {hasTypes ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: -sizes.over * fit }}
            contentContainerStyle={{ paddingHorizontal: (pageMargin - 8) * fit }}
            accessibilityRole="radiogroup"
          >
            {types.map((one) => (
              <Type
                key={one.kind}
                kind={one.kind}
                chosen={one.kind === kind}
                onPress={() => {
                  if (one.kind !== kind) setKind([one.kind, kind]);
                }}
              />
            ))}
          </ScrollView>
        ) : null}
        <View style={column}>
          <AppText accessibilityRole="header" style={[styles.title, { marginTop: 10 * fit }]}>
            {t(`driving.met.${kind}`)}
          </AppText>
          {moment === undefined ? null : (
            <AppText style={[styles.muted, { marginTop: 2 * fit }]}>
              {moment.judged === undefined && moment.metres === undefined
                ? t('driving.moment.here', { count: moment.times })
                : lineOf(moment)}
            </AppText>
          )}
          <AppText accessibilityRole="header" style={[head, { marginTop: 24 * fit }]}>
            {t('driving.steps.title')}
          </AppText>
          <StepList key={kind} of={kind} />
          <SignsHere of={kind} headStyle={head} />
          {others.length === 0 ? null : (
            <>
              <AppText accessibilityRole="header" style={head}>
                {t('driving.about.learn')}
              </AppText>
              <View style={{ marginTop: 12 * fit }}>
                <DoorRow ways={film === undefined ? others : [film, ...others]} />
              </View>
            </>
          )}
        </View>
        {round === undefined || moment === undefined ? null : (
          <Places key={kind} round={round} moment={moment} headStyle={head} onShow={setShown} />
        )}
      </ScrollView>
      {round === undefined ? null : (
        <PlaceSheet
          round={round}
          shown={shown}
          onClose={() => {
            setShown(undefined);
          }}
          onWrong={(notice) => {
            denies(notice);
            setShown(undefined);
          }}
        />
      )}
    </View>
  );
}
/** The page stays where it is when a door opens. */
const stays = () => undefined;

function Picture({ of }: { of: Met }) {
  return (
    <Animated.Image
      source={largePictures[of]}
      style={styles.fills}
      resizeMode="cover"
      fadeDuration={0}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** A type of the main kind, such as the roundabout with two lanes. */
function Type({ kind, chosen, onPress }: { kind: Met; chosen: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      accessibilityLabel={t(`driving.met.${kind}`)}
      onPress={onPress}
      style={[styles.type, { width: 94 * fit, minHeight: 112 * fit }]}
      testID={`type-${kind}`}
    >
      <View
        style={[
          styles.ring,
          { padding: 4 * fit, borderRadius: 60 * fit },
          chosen && { backgroundColor: look.line },
        ]}
      >
        <Lens met={kind} size={sizes.type} edge={4} />
      </View>
      <AppText style={[styles.typeName, chosen && styles.chosenName]}>
        {t(`driving.types.${kind}`)}
      </AppText>
    </Pressable>
  );
}

/** Where they met it on the drive, each as a cut of the map that one can press. What there is to practise comes first. */
function Places({
  round,
  moment: { kind, places, notices },
  headStyle,
  onShow,
}: {
  round: Round;
  moment: PlaceMoment;
  headStyle: object;
  onShow: (shown: Shown) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const cards: readonly { place: Place; notice?: Notice }[] = [
    ...notices.flatMap((notice) => ('place' in notice ? [{ place: notice.place, notice }] : [])),
    ...places
      .filter((place) => !notices.some((notice) => isAbout(notice, place)))
      .map((place) => ({ place })),
  ];
  if (cards.length === 0) return null;
  return (
    <>
      <AppText
        accessibilityRole="header"
        style={[headStyle, styles.column, { paddingHorizontal: pageMargin * fit }]}
      >
        {t('driving.about.places', { count: cards.length })}
      </AppText>
      <FlatList
        horizontal
        data={cards}
        keyExtractor={({ place }) => String(place.at)}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={2}
        windowSize={5}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 12 * fit,
          paddingBottom: 14 * fit,
          gap: 14 * fit,
        }}
        renderItem={({ item: { place, notice }, index }) => {
          const street = place.name === '' ? t('driving.place.unnamed') : place.name;
          const fact = notice === undefined ? factOf(round, place, t) : noticeWords(notice, t).line;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${street}. ${fact}`}
              onPress={() => {
                onShow(
                  notice === undefined
                    ? { kind: 'place', met: kind, place }
                    : { kind: 'notice', notice },
                );
              }}
              style={({ pressed }) => [
                styles.card,
                { width: card.width * fit, minHeight: 250 * fit, borderRadius: 26 * fit },
                pressed && styles.pressed,
              ]}
              testID={`${notice === undefined ? 'place' : 'notice'}-${String(index + 1)}`}
            >
              <View style={[styles.cut, { borderRadius: 26 * fit }]} pointerEvents="none">
                <PlaceMap
                  round={round}
                  way={place.way}
                  from={place.from}
                  to={place.to}
                  picture={metPictures[kind]}
                  room={[card.width, card.height]}
                />
              </View>
              <View style={[styles.words, { gap: 10 * fit, padding: 14 * fit }]}>
                <Mark
                  of={
                    notice === undefined ? (wasJudged(round, place) ? 'well' : 'place') : 'practise'
                  }
                  size={30}
                />
                <View style={styles.grows}>
                  <AppText style={styles.street}>{street}</AppText>
                  <AppText style={[styles.fact, notice !== undefined && styles.toPractise]}>
                    {fact}
                  </AppText>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 5,
  },
  column: {
    width: '100%',
    maxWidth: widest * 1.2,
    alignSelf: 'center',
  },
  picture: {
    overflow: 'hidden',
    backgroundColor: look.tint,
  },
  fills: {
    width: '100%',
    height: '100%',
  },
  type: {
    alignItems: 'center',
  },
  ring: {
    backgroundColor: 'transparent',
  },
  typeName: {
    color: '#3d5270',
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  chosenName: {
    color: look.ink,
    fontWeight: '600',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  head: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 18px rgba(30, 42, 59, 0.08)',
  },
  pressed: {
    opacity: 0.86,
  },
  cut: {
    overflow: 'hidden',
  },
  words: {
    flexDirection: 'row',
  },
  grows: {
    flex: 1,
    minWidth: 0,
  },
  street: {
    fontWeight: '600',
  },
  fact: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  toPractise: {
    color: meaningColours.gap.ink,
  },
});
