// S35 Övningskörning, a sketch (EP-024): they drive their usual round, and the
// app finds out by itself what it held. One page: the round on a map, what they
// met, what to look at, and Kör. Nobody chooses a moment and nobody makes a
// plan, because a round is never about one thing (the PO, 2026-12-28).
import type { Notice, Place } from '@teoriproffs/simulator/route';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Eye from 'lucide-react-native/icons/eye';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { BookFooter } from '../../book/BookFooter';
import { PartBar } from '../../book/PartBar';
import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import {
  colours,
  fontSizes,
  meaningColours,
  minTouchSize,
  pageMargin,
  partSizes,
  spacing,
} from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { BeforeSheet } from '../BeforeSheet';

import { metOf } from './lessons';
import { mapColours } from './mapColours';
import { noticeWords, PlaceSheet, type Shown } from './PlaceSheet';
import { widest } from './pageWidth';
import { exampleRound, type Round } from './round';
import { RouteMap } from './RouteMap';
import { met as kinds, metPictures, type Met } from './signs';

const look = partColours.drive;
/** How high the map is, in dp, and how many things to look at the page shows. */
const sizes = { map: 306, corner: 26, notices: 3 };

export function RoutePage() {
  return (
    <Fit>
      <Page />
    </Fit>
  );
}

function Page() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { width } = useWindowDimensions();
  // Right after a drive the way draws itself.
  const comes = useLocalSearchParams<{ after?: string }>().after === 'drive';
  const [scrolled, setScrolled] = useState(false);
  const [found, setFound] = useState<Round>();
  const [lit, setLit] = useState<Met>();
  const [shown, setShown] = useState<Shown>();
  const [ready, setReady] = useState(false);
  const [denied, setDenied] = useState<readonly Notice[]>([]);
  useEffect(() => {
    // The page stands there before the phone works out the drive.
    const later = setTimeout(() => {
      setFound(exampleRound());
    }, 30);
    return () => {
      clearTimeout(later);
    };
  }, []);

  const round =
    found === undefined
      ? undefined
      : { ...found, notices: found.notices.filter((notice) => !denied.includes(notice)) };
  const places = new Map<Met, readonly Place[]>(
    kinds.map((kind) => [kind, (round?.places ?? []).filter((place) => metOf(place) === kind)]),
  );
  const room = [Math.min(width / fit, widest) - 2 * pageMargin, sizes.map] as const;
  const size = {
    km: Math.round((round?.length ?? 0) / 1000),
    minutes: Math.round((round?.lasted ?? 0) / 60),
  };
  return (
    <View style={[styles.screen, { direction }]} testID="driving">
      <PartBar
        part="drive"
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
      <ScrollView
        contentContainerStyle={[
          styles.page,
          {
            maxWidth: widest * fit,
            paddingTop: 14 * fit,
            paddingHorizontal: pageMargin * fit,
            paddingBottom: spacing.xl * fit,
          },
        ]}
        onScroll={({ nativeEvent }) => {
          setScrolled(nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <View style={{ gap: spacing.xs * fit }}>
          <AppText accessibilityRole="header" style={styles.title}>
            {t(comes ? 'driving.after.title' : 'driving.title')}
          </AppText>
          <AppText style={styles.muted}>
            {t(comes ? 'driving.after.line' : 'driving.subtitle', size)}
          </AppText>
        </View>

        <View
          style={[
            styles.map,
            {
              height: sizes.map * fit,
              borderRadius: sizes.corner * fit,
              marginTop: spacing.m * fit,
            },
          ]}
          testID="route-map"
        >
          {round === undefined ? (
            <AppText style={styles.waits}>{t('driving.reads')}</AppText>
          ) : (
            <Animated.View key={comes ? 'comes' : 'rests'} entering={FadeIn.duration(220)}>
              <RouteMap
                round={round}
                room={room}
                comes={comes}
                lit={lit === undefined ? undefined : { met: lit, places: places.get(lit) ?? [] }}
                onPlace={(place) => {
                  const kind = metOf(place);
                  if (kind !== undefined) setShown({ kind: 'place', met: kind, place });
                }}
                onNotice={(index) => {
                  const notice = round.notices[index];
                  if (notice !== undefined) setShown({ kind: 'notice', notice });
                }}
              />
            </Animated.View>
          )}
          <View style={[styles.tags, { top: 12 * fit, start: 12 * fit, gap: 6 * fit }]}>
            <Tag text={t('driving.example')} />
            {round === undefined || comes ? null : <Tag text={t('driving.size', size)} />}
          </View>
          <AppText style={[styles.credit, { bottom: 6 * fit, end: 12 * fit }]}>
            {round?.roads.credit ?? ''}
          </AppText>
        </View>

        <AppText
          accessibilityRole="header"
          style={[styles.heading, { marginTop: spacing.l * fit }]}
        >
          {t('driving.met.title')}
        </AppText>
        <View style={[styles.tiles, { gap: 8 * fit, marginTop: 10 * fit }]}>
          {[kinds.slice(0, 4), kinds.slice(4)].map((row, i) => (
            <View key={i} style={[styles.tileRow, { gap: 8 * fit }]}>
              {row.map((kind) => (
                <MetTile
                  key={kind}
                  kind={kind}
                  count={places.get(kind)?.length ?? 0}
                  on={lit === kind}
                  onPress={() => {
                    if ((places.get(kind)?.length ?? 0) === 0)
                      setShown({ kind: 'never', met: kind });
                    else setLit(lit === kind ? undefined : kind);
                  }}
                />
              ))}
            </View>
          ))}
        </View>

        <AppText
          accessibilityRole="header"
          style={[styles.heading, { marginTop: spacing.l * fit }]}
        >
          {t('driving.look.title')}
        </AppText>
        <View style={[styles.card, { borderRadius: 22 * fit, marginTop: 10 * fit }]}>
          {(round?.notices ?? []).slice(0, sizes.notices).map((notice, index) => (
            <NoticeRow
              key={`${notice.kind}-${String(notice.at)}`}
              number={index + 1}
              notice={notice}
              onPress={() => {
                setShown({ kind: 'notice', notice });
              }}
            />
          ))}
          {round?.notices.length === 0 ? (
            <AppText style={[styles.muted, { padding: 18 * fit }]}>
              {t('driving.look.none')}
            </AppText>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            router.push('/driving/replay');
          }}
          style={({ pressed }) => [
            styles.row,
            styles.card,
            {
              minHeight: minTouchSize * fit,
              gap: 14 * fit,
              borderRadius: 22 * fit,
              marginTop: spacing.m * fit,
              paddingHorizontal: 16 * fit,
              paddingVertical: 13 * fit,
            },
            pressed && styles.pressed,
          ]}
          testID="open-replay"
        >
          <View style={[styles.eye, { width: 28 * fit, height: 28 * fit, borderRadius: 14 * fit }]}>
            <Icon icon={Eye} colour={look.ink} size={18} />
          </View>
          <View style={styles.grows}>
            <AppText style={styles.rowTitle}>{t('driving.looks.title')}</AppText>
            <AppText style={styles.rowLine}>{t('driving.looks.line')}</AppText>
          </View>
          <Icon icon={ChevronRight} colour={look.ink} size={20} />
        </Pressable>
      </ScrollView>
      <BookFooter
        label={t('driving.go')}
        quiet={t('driving.stays')}
        onPress={() => {
          setReady(true);
        }}
        testID="drive"
      />
      {round === undefined ? null : (
        <PlaceSheet
          round={round}
          shown={shown}
          onClose={() => {
            setShown(undefined);
          }}
          onWrong={(notice) => {
            setDenied([...denied, notice]);
            setShown(undefined);
          }}
        />
      )}
      <BeforeSheet
        open={ready}
        onClose={() => {
          setReady(false);
        }}
        onGo={() => {
          setReady(false);
          router.push('/driving/drive');
        }}
      />
    </View>
  );
}

/** A kind of place with its sign and how many they met. A tap puts its signs on the map. */
function MetTile({
  kind,
  count,
  on,
  onPress,
}: {
  kind: Met;
  count: number;
  on: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const never = count === 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={t(never ? 'driving.met.never' : 'driving.met.spoken', {
        place: t(`driving.met.${kind}`),
        times: count,
      })}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          minHeight: 76 * fit,
          borderRadius: 18 * fit,
          paddingTop: 11 * fit,
          paddingBottom: 8 * fit,
        },
        never && styles.neverTile,
        on && styles.onTile,
        pressed && styles.pressed,
      ]}
      testID={`met-${kind}`}
    >
      <View style={[styles.tileTop, { gap: 7 * fit }]}>
        <View style={never && styles.pale}>
          <SvgXml xml={metPictures[kind]} width={30 * fit} height={30 * fit} />
        </View>
        <AppText style={[styles.count, never && styles.muted]}>{count}</AppText>
      </View>
      <AppText style={[styles.tileName, never && styles.muted]} numberOfLines={1}>
        {t(`driving.met.${kind}`)}
      </AppText>
    </Pressable>
  );
}

function NoticeRow({
  number,
  notice,
  onPress,
}: {
  number: number;
  notice: Notice;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { title, line } = noticeWords(notice, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: minTouchSize * fit,
          gap: 14 * fit,
          paddingHorizontal: 16 * fit,
          paddingVertical: 13 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`notice-${String(number)}`}
    >
      <View style={[styles.number, { width: 28 * fit, height: 28 * fit, borderRadius: 14 * fit }]}>
        <AppText style={styles.figure}>{number}</AppText>
      </View>
      <View style={styles.grows}>
        <AppText style={styles.rowTitle}>{title}</AppText>
        <AppText style={styles.rowLine}>{line}</AppText>
      </View>
      <Icon icon={ChevronRight} colour={look.ink} size={20} />
    </Pressable>
  );
}

function Tag({ text }: { text: string }) {
  const fit = useFit();
  return (
    <View style={[styles.tag, { borderRadius: 12 * fit, paddingHorizontal: 10 * fit }]}>
      <AppText style={styles.tagText}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  page: {
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  map: {
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: mapColours.ground,
  },
  waits: {
    color: look.ink,
    textAlign: 'center',
  },
  tags: {
    position: 'absolute',
    flexDirection: 'row',
  },
  tag: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 3,
  },
  tagText: {
    color: look.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  credit: {
    position: 'absolute',
    color: '#56708f',
    fontSize: 10,
    lineHeight: 14,
  },
  heading: {
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  tiles: {
    width: '100%',
  },
  tileRow: {
    flexDirection: 'row',
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colours.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 5,
  },
  onTile: {
    borderStyle: 'solid',
    borderColor: mapColours.way,
    backgroundColor: look.tint,
  },
  neverTile: {
    backgroundColor: 'transparent',
    borderColor: colours.divider,
    borderStyle: 'dashed',
  },
  pale: {
    opacity: 0.45,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
  },
  tileName: {
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: meaningColours.gap.mark,
  },
  eye: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.tint,
  },
  figure: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  grows: {
    flex: 1,
  },
  rowTitle: {
    fontWeight: '600',
  },
  rowLine: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
