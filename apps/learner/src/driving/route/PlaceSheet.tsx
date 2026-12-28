// One place of the drive in its sheet (EP-024): the place from above, what the
// phone measured there, the rule with its provision, and the same thing to
// drive in the simulator. The two in the car have the last word, because a map
// can lack a sign.
import type { Notice, Place } from '@teoriproffs/simulator/route';
import { useRouter } from 'expo-router';
import type { TFunction } from 'i18next';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { Sheet } from '../../design/Sheet';
import { colours, minTouchSize, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { provisionsOf } from '../../practice/legalBasis';
import { ProvisionWording } from '../../practice/ProvisionWording';
import { useStudyPackage } from '../../practice/useStudyPackage';
import { filmParams } from '../../simulator/roundScope';
import { limitPicture } from '../../simulator/signPictures';
import { isFilmed } from '../film/scene';
import { WatchPill } from '../film/WatchPill';
import { LawTag } from '../LawTag';

import {
  exerciseAt,
  exerciseOf,
  laws,
  reasons,
  rulesOf,
  rulesOfPlace,
  waitsAt,
  type Law,
} from './lessons';
import { widest } from './pageWidth';
import { PlaceMap, type Marked } from './PlaceMap';
import type { Round } from './round';
import { metPictures, type Met } from './signs';
import { streetViewOf } from './streetView';

/** What the sheet is about: a thing to look at, or a place. */
export type Shown =
  | { readonly kind: 'notice'; readonly notice: Notice }
  | { readonly kind: 'place'; readonly met: Met; readonly place: Place };

const look = partColours.drive;
const exits = ['first', 'second', 'third', 'fourth'] as const;
/** How high the picture of the place is, in dp. It is lower over the answers to why they braked. */
const high = { place: 232, braked: 176 };

export function PlaceSheet({
  round,
  shown,
  onClose,
  onWrong,
}: {
  round: Round;
  shown: Shown | undefined;
  onClose: () => void;
  /** The two in the car say that a thing to look at is not right. */
  onWrong: (notice: Notice) => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const { width } = useWindowDimensions();
  // The sheet keeps what it is about while it goes out.
  const [kept, setKept] = useState(shown);
  if (shown !== undefined && shown !== kept) setKept(shown);
  if (kept === undefined) return null;

  const { title, line } = wordsOf(kept, t);
  const exercise = kept.kind === 'notice' ? exerciseOf(kept.notice) : exerciseAt[kept.met];
  const practise = (id: string) => {
    onClose();
    router.push({
      pathname: '/simulator/practice',
      params: filmParams({ kind: 'exercise', exercise: id }),
    });
  };
  const rules = kept.kind === 'notice' ? rulesOf(kept.notice) : rulesOfPlace(kept.met, kept.place);
  const room = [
    Math.min(width / fit, widest) - 2 * pageMargin,
    kept.kind === 'notice' && kept.notice.kind === 'braked' ? high.braked : high.place,
  ] as const;
  return (
    <Sheet
      open={shown !== undefined}
      onClose={onClose}
      title={title}
      line={line}
      art={
        <View>
          <PlaceMap
            round={round}
            {...(kept.kind === 'place' ? spanOf(kept.place) : spanOfNotice(kept.notice))}
            marked={kept.kind === 'notice' ? markedOf(kept.notice, t) : undefined}
            picture={pictureOf(kept)}
            room={room}
          />
          {kept.kind === 'notice' && isFilmed(kept.notice) ? (
            <WatchPill round={round} notice={kept.notice} onOpen={onClose} />
          ) : null}
        </View>
      }
      action={
        exercise === undefined
          ? { label: t('driving.close'), onPress: onClose, testID: 'place-close' }
          : {
              label: t('driving.practise'),
              onPress: () => {
                practise(exercise);
              },
              testID: 'place-practise',
            }
      }
      {...(kept.kind === 'notice'
        ? {
            quiet: {
              label: t(wrongOf(kept.notice)),
              onPress: () => {
                onWrong(kept.notice);
              },
              testID: 'place-wrong',
            },
          }
        : {})}
      testID="place-sheet"
    >
      <View style={{ gap: 14 * fit, marginTop: 16 * fit, marginBottom: 6 * fit }}>
        {kept.kind === 'notice' && kept.notice.kind === 'braked' ? (
          <Reasons onChoose={practise} />
        ) : (
          <Street round={round} {...whereOf(kept)} />
        )}
        {rules.map(({ words, law, sections }) => (
          <RuleLine key={words} words={t(words)} law={law} sections={sections} />
        ))}
      </View>
    </Sheet>
  );
}

/** The way to the street itself in Google Maps, where one sees whether a sign stands there. */
export function Street({
  round,
  way: index,
  along,
  name = '',
}: {
  round: Round;
  way: number;
  along: number;
  /** The name of the street, where nothing else says it. */
  name?: string;
}) {
  const { t } = useTranslation();
  const way = round.ways[index];
  if (way === undefined) return null;
  return (
    <Choice
      text={name === '' ? t('driving.place.street') : t('driving.place.named', { street: name })}
      role="link"
      onPress={() => {
        void Linking.openURL(streetViewOf(round.roads, way, along));
      }}
      testID="place-street"
    />
  );
}

/** Why they braked. Each answer is an exercise. */
function Reasons({ onChoose }: { onChoose: (exercise: string) => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ gap: 8 * fit }}>
      {reasons.map(({ id, exercise }) => (
        <Choice
          key={id}
          text={t(`driving.reasons.${id}`)}
          role="button"
          onPress={() => {
            onChoose(exercise);
          }}
          testID={`reason-${id}`}
        />
      ))}
    </View>
  );
}

/** A white row that leads on. */
function Choice({
  text,
  role,
  onPress,
  testID,
}: {
  text: string;
  role: 'button' | 'link';
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole={role}
      onPress={onPress}
      style={({ pressed }) => [
        styles.reason,
        {
          minHeight: (minTouchSize + 4) * fit,
          borderRadius: 16 * fit,
          paddingHorizontal: 16 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText style={styles.grows}>{text}</AppText>
      <Icon icon={ChevronRight} colour={look.ink} size={20} />
    </Pressable>
  );
}

/** A rule in one sentence, with its section, which opens the wording under it. */
export function RuleLine({
  words,
  law,
  sections,
}: {
  words: string;
  law: Law;
  sections: readonly string[];
}) {
  const fit = useFit();
  const [open, setOpen] = useState(false);
  const all = useStudyPackage()?.provisions ?? [];
  const provisions = provisionsOf(
    sections.map((section) => ({ ...laws[law], section })),
    all,
  );
  return (
    <View style={{ gap: 7 * fit }}>
      <AppText>{words}</AppText>
      <LawTag
        sections={sections}
        // Most rules are in Trafikförordningen, so only another law says its name.
        law={law === 'traffic' ? undefined : laws[law].name}
        open={open}
        onPress={
          provisions.length === 0
            ? undefined
            : () => {
                setOpen(!open);
              }
        }
        testID="law-of-rule"
      />
      {open ? (
        <Animated.View entering={FadeIn.duration(180)}>
          <ProvisionWording provisions={provisions} look={look} />
        </Animated.View>
      ) : null}
    </View>
  );
}

function wordsOf(shown: Shown, t: TFunction): { title: string; line: string } {
  if (shown.kind === 'place') {
    const { met, place } = shown;
    return {
      title: t(place.name === '' ? 'driving.place.nowhere' : 'driving.place.title', {
        place: t(`driving.met.${met}`),
        street: place.name,
      }),
      line:
        place.kind === 'lights'
          ? place.waited < 2
            ? t('driving.place.through')
            : t('driving.place.waited', { count: place.waited })
          : place.kind === 'ring'
            ? t(`driving.place.exits.${exits[place.exit - 1] ?? 'later'}`)
            : place.kind === 'crossroads' && place.rule === 'signed'
              ? t('driving.place.signed')
              : t('driving.place.passed'),
    };
  }
  return noticeWords(shown.notice, t);
}

/** The words of a thing to look at, on its row and in its sheet. */
export function noticeWords(notice: Notice, t: TFunction): { title: string; line: string } {
  const street = notice.name === '' ? t('driving.look.road') : notice.name;
  switch (notice.kind) {
    case 'couldNotStop':
      return {
        title: t(`driving.look.couldNotStop.${waitsAt(notice)}`, { street }),
        line: t('driving.look.couldNotStop.line', { speed: notice.speed, needs: notice.needs }),
      };
    case 'joinedSlowly':
      return {
        title: t('driving.look.joinedSlowly.title'),
        line: t('driving.look.joinedSlowly.line', { speed: notice.speed, limit: notice.limit }),
      };
    case 'fast':
      return {
        title: t('driving.look.fast.title', { street }),
        line: t('driving.look.fast.line', { speed: notice.speed, limit: notice.limit }),
      };
    case 'rolled':
      return {
        title: t('driving.look.rolled.title', { street }),
        line: t('driving.look.rolled.line', { speed: notice.speed }),
      };
    case 'braked':
      return {
        title: t('driving.look.braked.title'),
        line: t('driving.look.braked.line', { from: notice.from, to: notice.to }),
      };
  }
}

/** What the two in the car can answer when a thing to look at is not right. */
function wrongOf(notice: Notice) {
  if (notice.kind !== 'couldNotStop') return `driving.wrong.${notice.kind}` as const;
  return `driving.wrong.couldNotStop.${waitsAt(notice)}` as const;
}

/** The sign of the place. For a speed it is the limit that the map has. */
function pictureOf(shown: Shown): string | undefined {
  if (shown.kind === 'place') return metPictures[shown.met];
  switch (shown.notice.kind) {
    case 'couldNotStop':
      return metPictures[waitsAt(shown.notice)];
    case 'rolled':
      return metPictures.stop;
    case 'fast':
    case 'joinedSlowly':
      return limitPicture(shown.notice.limit);
    case 'braked':
      return undefined;
  }
}

/** The part of the way that the picture marks, and what it says there. */
function markedOf(notice: Notice, t: TFunction): Marked {
  const { along: from, until: to } = notice;
  switch (notice.kind) {
    case 'couldNotStop':
      return { from, to, words: t('driving.place.metres', { metres: notice.needs }) };
    case 'fast':
    case 'rolled':
    case 'joinedSlowly':
      return { from, to, words: t('driving.place.speed', { speed: notice.speed }) };
    case 'braked':
      return { from, to, words: t('driving.place.speeds', { from: notice.from, to: notice.to }) };
  }
}

/** What the picture has to show of a place. Of a fast road it is where they join it, which its rule is about. */
function spanOf({ kind, way, from, to }: Place): { way: number; from: number; to: number } {
  return kind === 'fastRoad' ? { way, from: from - 100, to: from + 80 } : { way, from, to };
}

/** Where on the way the place of the sheet begins. */
function whereOf(shown: Shown): { way: number; along: number } {
  if (shown.kind === 'place') return { way: shown.place.way, along: shown.place.from };
  const { notice } = shown;
  return { way: notice.way, along: 'place' in notice ? notice.place.from : notice.along };
}

function spanOfNotice(notice: Notice): { way: number; from: number; to: number } {
  if ('place' in notice) return spanOf(notice.place);
  return { way: notice.way, from: notice.along, to: notice.until };
}

const styles = StyleSheet.create({
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  grows: {
    flex: 1,
  },
});
