// All signs of a group at once, as on a poster (S18, WP-258, SWR-APP-280): how
// to know them on the road with the lesson about them, how the learner stands
// with them, and each sign as it looks there, with the mark of what the learner
// knows of it. A tap takes a sign to the post in the middle of the page.
import type { SignRecord } from '@teoriproffs/core';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';

import { spokenTally } from '../../book/StateMarks';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { colours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { comesUp } from '../../part/rising';
import { SoftRow } from '../../part/SoftRow';
import type { SignGroup } from '../signFacts';
import { signAspect } from '../SignPicture';
import { useSignTally } from '../SignState';

import { posterOf } from './poster';
import { SignOnPoster } from './SignOnPoster';
import { Tally, tallyHeight } from './Tally';

const look = partColours.signs;

/** In dp at a fit of 1: the air at the top, the row of the lesson with a line of its words, the same words alone, how the learner stands, and the air over the signs. */
const head = { over: 6, row: 40, line: 18, alone: 21, tally: tallyHeight, air: 14 } as const;
/** About how many letters go on a line in the row of the lesson, and alone. */
const letters = { row: 40, alone: 44 } as const;

/** Where a sign is seen on the page, by its middle, in dp. */
export interface OnPage {
  x: number;
  y: number;
  width: number;
}

/** The room of a poster: that of the page under its bar, in dp, and whether the group has a lesson. */
interface PosterRoom {
  width: number;
  height: number;
  fit: number;
  fontScale: number;
}

/** The poster of a group on a page of this size, which the page asks for too as a sign goes back to its place. */
export function posterFor(
  { signs, category, counts }: SignGroup,
  { width, height, fit, fontScale }: PosterRoom,
  lesson: boolean,
) {
  const text = Math.min(1.6, fontScale);
  const lines = Math.ceil(category.about.sv.length / (lesson ? letters.row : letters.alone));
  const about = (lesson ? head.row + lines * head.line : lines * head.alone) * text;
  const answered = counts.known + counts.started + counts.missed > 0;
  const from = (head.over + about + (answered ? head.tally * text + 4 : 0) + head.air) * fit;
  const margin = pageMargin * fit;
  const { places, height: high } = posterOf(
    signs.map(signAspect),
    { width: width - 2 * margin, height: height - from - 8 * fit },
    fit,
  );
  return { margin, about, from, places, high, whole: Math.max(height, from + high + 8 * fit) };
}

interface GroupPosterProps extends Omit<PosterRoom, 'fit'> {
  group: SignGroup;
  records: ReadonlyMap<string, SignRecord>;
  /** The lesson about the group, when the release has one. */
  lesson: { title: string; onPress: () => void } | undefined;
  /** Where it lies on the page, in dp. */
  top: number;
  /** How far its signs have come up, from 0 to 1. */
  shown: Animated.Value;
  /** The sign that is on its way between the poster and its post, and is not on the poster. */
  taken: string | undefined;
  /** How far the poster has scrolled. */
  scrolledRef: RefObject<number>;
  onSign: (sign: SignGroup['face'], at: OnPage) => void;
}

export function GroupPoster({
  group,
  records,
  lesson,
  top,
  width,
  height,
  fontScale,
  shown,
  taken,
  scrolledRef,
  onSign,
}: GroupPosterProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const tally = useSignTally()(group.counts, ['known', 'started', 'missed']).filter(
    ({ count }) => count > 0,
  );
  const { category, signs, counts } = group;
  const about = textIn(category.about, language);
  const {
    margin,
    about: aboutHigh,
    from,
    places,
    high,
    whole,
  } = posterFor(group, { width, height, fit, fontScale }, lesson !== undefined);
  const rows = [...new Set(places.map(({ row }) => row))];
  return (
    <Animated.View style={[styles.poster, { top, height }]} testID="sign-poster">
      <ScrollView
        scrollEnabled={whole > height + 1}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ height: whole }}
        onScroll={({ nativeEvent }) => {
          scrolledRef.current = nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        <Animated.View
          style={{
            paddingHorizontal: margin,
            paddingTop: head.over * fit,
            gap: 4 * fit,
            opacity: comesUp(shown, 0, 1).opacity,
          }}
        >
          {lesson === undefined ? (
            <View style={[styles.about, { height: aboutHigh * fit }]}>
              <ContentText language={about.language} style={styles.aboutText}>
                {about.text}
              </ContentText>
            </View>
          ) : (
            <SoftRow
              look={look}
              title={lesson.title}
              line={about.text}
              height={aboutHigh}
              onPress={lesson.onPress}
              testID="sign-group-lesson"
            />
          )}
          {tally.length === 0 ? null : (
            <Tally
              counts={tally}
              testID="sign-tally"
              spoken={`${t('signs.page.knownSpoken', { known: counts.known, total: signs.length })} ${spokenTally(tally)}`}
            />
          )}
        </Animated.View>
        {rows.map((row) => (
          <Animated.View
            key={row}
            pointerEvents="box-none"
            style={[
              styles.row,
              { top: from, left: margin, right: margin, height: high },
              comesUp(shown, row, rows.length),
            ]}
          >
            {signs.map((sign, index) => {
              const place = places[index];
              if (place?.row !== row) return null;
              return (
                <SignOnPoster
                  key={sign.id}
                  sign={sign}
                  state={records.get(sign.id)?.state ?? 'new'}
                  place={place}
                  gone={taken === sign.id}
                  testID={`sign-${sign.id}`}
                  onPress={() => {
                    onSign(sign, {
                      x: margin + place.x + place.width / 2,
                      y: top + from + place.y + place.height / 2 - scrolledRef.current,
                      width: place.width,
                    });
                  }}
                />
              );
            })}
          </Animated.View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  poster: { position: 'absolute', left: 0, right: 0 },
  about: { justifyContent: 'center' },
  aboutText: { color: colours.mutedText, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  // The signs stand in the same order in every language, as in the row along the road.
  row: { position: 'absolute', direction: 'ltr' },
});
