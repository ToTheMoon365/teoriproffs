// A chapter of Teorikunskap on the sheet of its page (S39, WP-258): its thing,
// its name and how many of its moments the learner has understood, and an
// arrow in a ring that fills as they learn. A tap folds its moments out.
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import { use, useCallback, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated as Phone, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import leaf from '../../assets/chapters/leaf.webp';
import licence from '../../assets/chapters/licence.webp';
import light from '../../assets/chapters/light.webp';
import triangle from '../../assets/chapters/triangle.webp';
import wheel from '../../assets/chapters/wheel.webp';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, minTouchSize, partSizes, spacing } from '../design/tokens';
import { Unfold, unfoldEasing } from '../design/Unfold';
import { useSink } from '../design/useSink';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { openTime, ShowStretch } from '../part/PartPage';

import type { BookChapter as Chapter, BookMoment } from './book';
import { bookColours } from './bookColours';
import { LockMark, StateSymbol } from './StateSymbol';
import { useStateWord } from './stateWords';

/** In dp at a fit of 1: the thing of a chapter, over the states of its moments, the ring round its arrow, and how far the ground of now reaches out. */
const size = { thing: 52, gap: 14, ring: 36, out: 10 } as const;

/** The things of the chapters of car B, in one family with those on the signs of Home. */
const things: Readonly<Record<string, ImageSourcePropType>> = {
  'vehicle-and-manoeuvring': wheel,
  environment: leaf,
  'traffic-safety': triangle,
  'traffic-rules': light,
  'personal-conditions': licence,
};

interface MomentActions {
  onLesson: (moment: string) => void;
  onCheck: (moment: string) => void;
  onExplain: (moment: string) => void;
  onLocked: (moment: string) => void;
}

interface BookChapterProps extends MomentActions {
  chapter: Chapter;
  open: boolean;
  /** Whether it is the first on the sheet, without a line over it. */
  first: boolean;
  /** The moment of now, which the chapter marks with Nu, if the learner has started. */
  now: string | undefined;
  onToggle: () => void;
}

export function BookChapter({ chapter, open, first, now, onToggle, ...actions }: BookChapterProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const sink = useSink();
  const name = textIn(chapter.name, language);
  const total = chapter.moments.length;
  const thing = things[chapter.id];
  // The moments are there only while they show, so that the page itself is light to build.
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const folded = useCallback(() => {
    setThere(false);
  }, []);
  // The page follows as the chapter opens, so that its moments show.
  const show = use(ShowStretch);
  const place = useRef({ y: 0, head: 0 });
  return (
    <View
      style={first ? null : styles.parted}
      onLayout={(event) => {
        place.current.y = event.nativeEvent.layout.y;
      }}
      testID={`chapter-${chapter.id}`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t('book.chapterLabel', {
          number: chapter.number,
          name: name.text,
          understood: chapter.understood,
          total,
        })}
        onPress={onToggle}
        onPressIn={sink.onPressIn}
        onPressOut={sink.onPressOut}
        style={{ minHeight: 80 * fit }}
        onLayout={(event) => {
          place.current.head = event.nativeEvent.layout.height;
        }}
        testID={`chapter-head-${chapter.id}`}
      >
        <Phone.View
          style={[
            styles.row,
            { minHeight: 80 * fit, gap: size.gap * fit, paddingVertical: 12 * fit },
            sink.style,
          ]}
        >
          <View style={[styles.middle, { width: size.thing * fit, height: size.thing * fit }]}>
            {thing === undefined ? (
              <AppText style={styles.number}>{String(chapter.number)}</AppText>
            ) : (
              <Image
                source={thing}
                fadeDuration={0}
                style={{ width: 58 * fit, height: 58 * fit }}
              />
            )}
          </View>
          <View style={styles.words}>
            <ContentText language={name.language} style={styles.name}>
              {name.text}
            </ContentText>
            <AppText style={[styles.count, { marginTop: 1 * fit }]}>
              {chapter.understood === 0
                ? t('book.chapterMoments', { count: total })
                : t('book.chapterUnderstood', { understood: chapter.understood, total })}
            </AppText>
          </View>
          <ArrowRing open={open} share={total === 0 ? 0 : chapter.understood / total} />
        </Phone.View>
      </Pressable>
      <View style={{ marginHorizontal: -size.out * fit }}>
        <Unfold
          open={open}
          time={openTime}
          onHeight={(height) => {
            const { y, head } = place.current;
            if (open && height > 0) show(y, y + head + height);
          }}
          onFolded={folded}
        >
          {there ? (
            <View style={{ paddingHorizontal: size.out * fit, paddingBottom: 14 * fit }}>
              {chapter.moments.map((item) => (
                <MomentRow
                  key={item.moment.id}
                  item={item}
                  now={item.moment.id === now}
                  {...actions}
                />
              ))}
            </View>
          ) : null}
        </Unfold>
      </View>
    </View>
  );
}

/** The arrow that tells that a chapter opens, in a ring that fills with the moments understood in the green of progress. */
function ArrowRing({ open, share }: { open: boolean; share: number }) {
  const fit = useFit();
  const centre = size.ring / 2;
  const radius = centre - 2;
  const length = 2 * Math.PI * radius;
  const turn = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: withTiming(open ? '180deg' : '0deg', { duration: openTime, easing: unfoldEasing }),
      },
    ],
  }));
  return (
    <View style={[styles.middle, { width: size.ring * fit, height: size.ring * fit }]}>
      <Svg
        width={size.ring * fit}
        height={size.ring * fit}
        viewBox={`0 0 ${String(size.ring)} ${String(size.ring)}`}
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={bookColours.ringTrack}
          strokeWidth={3}
        />
        {share > 0 ? (
          <Circle
            cx={centre}
            cy={centre}
            r={radius}
            fill="none"
            stroke={bookColours.ring}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={[length, length]}
            strokeDashoffset={length * (1 - share)}
            transform={`rotate(-90 ${String(centre)} ${String(centre)})`}
          />
        ) : null}
      </Svg>
      <Animated.View style={turn}>
        <Icon icon={ChevronDown} colour={colours.text} size={20} />
      </Animated.View>
    </View>
  );
}

interface MomentRowProps extends MomentActions {
  item: BookMoment;
  now: boolean;
}

/**
 * A moment of an open chapter: the symbol of its state under the chapter's
 * thing, its name under the chapter's, and the check under the arrow. The
 * symbol explains its state (SWR-APP-184), the name opens the lesson, and the
 * check starts without it (SWR-APP-162). The whole row sinks as the learner
 * presses its name (D-242). A locked moment shows the lock and says in a popup
 * why (SWR-APP-262), and a moment whose lesson the release does not have yet
 * says that it comes soon.
 */
function MomentRow({ item, now, onLesson, onCheck, onExplain, onLocked }: MomentRowProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const sink = useSink();
  const symbolSink = useSink();
  const checkSink = useSink();
  const stateWord = useStateWord();
  const name = textIn(item.moment.name, language);
  const id = item.moment.id;
  const row = [styles.row, { minHeight: 54 * fit, gap: size.gap * fit, paddingVertical: 5 * fit }];
  const mark = (symbol?: ReactNode) => (
    <View style={[styles.middle, { width: size.thing * fit }]}>{symbol}</View>
  );

  if (item.lock === 'locked') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('access.lockedWholeWay', { name: name.text })}
        onPress={() => {
          onLocked(id);
        }}
        onPressIn={sink.onPressIn}
        onPressOut={sink.onPressOut}
        testID={`moment-${id}`}
      >
        <Phone.View style={[row, sink.style]}>
          {mark(<LockMark />)}
          <ContentText language={name.language} style={[styles.moment, styles.words, styles.muted]}>
            {name.text}
          </ContentText>
        </Phone.View>
      </Pressable>
    );
  }

  if (!item.hasLesson || item.lock === 'hidden') {
    return (
      <View
        accessible
        accessibilityLabel={
          item.hasLesson
            ? `${name.text}, ${stateWord(item.state)}`
            : `${name.text}, ${t('book.soonSpoken')}`
        }
        style={row}
        testID={`moment-${id}`}
      >
        {mark(item.hasLesson ? <StateSymbol state={item.state} /> : undefined)}
        <ContentText
          language={name.language}
          style={[styles.moment, styles.words, item.hasLesson ? null : styles.muted]}
        >
          {name.text}
        </ContentText>
        {item.hasLesson ? null : <AppText variant="muted">{t('book.soon')}</AppText>}
      </View>
    );
  }

  return (
    <View testID={`moment-${id}`}>
      {now ? (
        <View
          style={[
            styles.now,
            { start: -size.out * fit, end: -size.out * fit, borderRadius: 16 * fit },
          ]}
        />
      ) : null}
      <Phone.View style={[row, sink.style]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={stateWord(item.state)}
          accessibilityHint={t('book.meaning.hint')}
          onPress={() => {
            onExplain(id);
          }}
          onPressIn={symbolSink.onPressIn}
          onPressOut={symbolSink.onPressOut}
          style={[styles.middle, { width: size.thing * fit, minHeight: minTouchSize * fit }]}
          testID={`moment-state-${id}`}
        >
          <Phone.View style={symbolSink.style}>
            <StateSymbol state={item.state} />
          </Phone.View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name.text}, ${stateWord(item.state)}${now ? `, ${t('book.now')}` : ''}`}
          accessibilityHint={t('book.opensLesson')}
          onPress={() => {
            onLesson(id);
          }}
          onPressIn={sink.onPressIn}
          onPressOut={sink.onPressOut}
          style={[
            styles.words,
            styles.row,
            { minHeight: minTouchSize * fit, gap: spacing.s * fit },
          ]}
          testID={`moment-open-${id}`}
        >
          <ContentText
            language={name.language}
            style={[styles.moment, styles.words, now && styles.nowName]}
          >
            {name.text}
          </ContentText>
          {now ? (
            <View
              style={[
                styles.nowPill,
                { height: 20 * fit, borderRadius: 10 * fit, paddingHorizontal: spacing.s * fit },
              ]}
            >
              <AppText style={styles.nowText}>{t('book.now')}</AppText>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('book.checkOf', { name: name.text })}
          onPress={() => {
            onCheck(id);
          }}
          onPressIn={checkSink.onPressIn}
          onPressOut={checkSink.onPressOut}
          style={[
            styles.middle,
            {
              width: minTouchSize * fit,
              height: minTouchSize * fit,
              // The icon stands under the arrow of the chapter.
              marginEnd: ((size.ring - minTouchSize) / 2) * fit,
            },
          ]}
          testID={`moment-check-${id}`}
        >
          <Phone.View style={checkSink.style}>
            <Icon
              icon={ClipboardCheck}
              colour={now ? bookColours.ink : colours.border}
              size={21}
              strokeWidth={1.8}
            />
          </Phone.View>
        </Pressable>
      </Phone.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
  parted: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
  number: { color: bookColours.ink, fontSize: fontSizes.title, fontWeight: '600' },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  count: { color: colours.mutedText, fontSize: fontSizes.small },
  moment: { fontSize: partSizes.moment },
  muted: { color: colours.mutedText },
  now: { position: 'absolute', top: 0, bottom: 0, backgroundColor: bookColours.tint },
  nowName: { fontWeight: '600' },
  nowPill: { justifyContent: 'center', backgroundColor: bookColours.pill },
  nowText: { color: bookColours.ink, fontSize: 12, fontWeight: '600' },
});
