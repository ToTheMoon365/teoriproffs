// One place of the drive in its sheet (EP-024): the place from above, what the
// phone measured there, the rule with its provision, and the theory, the film and
// the exercise about it. The two in the car have the last word, because a map can
// lack a sign.
import type { Notice, Place, Ring, Took } from '@teoriproffs/simulator/route';
import type { TFunction } from 'i18next';
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { Sheet, sheetGroundOf } from '../../design/Sheet';
import { colours, minTouchSize, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { provisionsOf } from '../../practice/legalBasis';
import { ProvisionWording } from '../../practice/ProvisionWording';
import { useStudyPackage } from '../../practice/useStudyPackage';
import { isFilmed } from '../film/scene';
import { useWatch } from '../film/useWatch';
import { LawTag } from '../LawTag';

import { Doors } from './Doors';
import { factOf, nameOfPlace, streetFirst } from './evaluationWords';
import {
  laws,
  metsOf,
  momentOf,
  pictureOfNotice,
  reasons,
  rulesOf,
  rulesOfPlace,
  waitsAt,
  type Law,
  type MomentKind,
} from './lessons';
import { noticeWords } from './noticeWords';
import { OverLimit } from './OverLimit';
import { widest } from './pageWidth';
import { PlaceMap, type Marked } from './PlaceMap';
import { PlacePicture } from './PlacePicture';
import { RingAsk } from './RingAsks';
import type { Round } from './round';
import { pictureOf, type Met } from './signs';
import { streetViewOf } from './streetView';

/** What the sheet is about: a thing to look at, or a place. */
export type Shown =
  | { readonly kind: 'notice'; readonly notice: Notice }
  | { readonly kind: 'place'; readonly met: Met; readonly place: Place };

const look = partColours.drive;
/** How high the picture of the place is, in dp. It is lower over the answers to why they braked. */
const high = { place: 232, braked: 176 };

export function PlaceSheet({
  round,
  shown,
  onClose,
  onSee,
  onWrong,
  onCount,
  onLane,
}: {
  round: Round;
  shown: Shown | undefined;
  onClose: () => void;
  /** Shows a change of lanes or a roundabout on the map of the drive, where the car drives there once more. */
  onSee: (second: number) => void;
  /** The two in the car say that a thing to look at is not right. */
  onWrong: (notice: Notice) => void;
  /** They say how many lanes there are around a roundabout, and which of two they took. */
  onCount: (ring: Ring, lanes: 1 | 2) => void;
  onLane: (ring: Ring, lane: Took['lane']) => void;
}) {
  const { t } = useTranslation();
  const watch = useWatch(round);
  const fit = useFit();
  const { width } = useWindowDimensions();
  // The sheet keeps what it is about while it goes out.
  const [last, setLast] = useState(shown);
  /** Why they braked, once they have said it. */
  const [why, setWhy] = useState<MomentKind>();
  if (shown !== undefined && shown !== last) {
    setLast(shown);
    setWhy(undefined);
  }
  if (last === undefined) return null;
  // What they say of a place while its sheet is open is in the round at once.
  const kept = last.kind === 'place' ? placeNow(round, last) : last;

  const notice = kept.kind === 'notice' ? kept.notice : undefined;
  const { title, line } =
    kept.kind === 'notice' ? noticeWords(kept.notice, t) : placeWords(round, kept, t);
  const kind = kept.kind === 'notice' ? momentOf(kept.notice) : kept.met;
  const braked = notice?.kind === 'braked';
  const rules = kept.kind === 'notice' ? rulesOf(why ?? kind) : rulesOfPlace(kept.met, kept.place);
  const room = [
    Math.min(width / fit, widest) - 2 * pageMargin,
    braked ? high.braked : high.place,
  ] as const;
  const place = kept.kind === 'place' ? kept.place : undefined;
  const change = place?.kind === 'changesLane' ? place : undefined;
  const ring = place?.kind === 'ring' ? place : undefined;
  /** What the map of the drive shows from near by. */
  const onMap = change ?? ring;
  return (
    <Sheet
      open={shown !== undefined}
      onClose={onClose}
      title={title}
      line={line}
      ground={sheetGroundOf(look)}
      art={
        kept.kind === 'place' ? (
          <PlacePicture
            round={round}
            met={kept.met}
            place={kept.place}
            part={spanOf(kept.place)}
            room={room}
          />
        ) : (
          <PlaceMap
            round={round}
            {...spanOfNotice(kept.notice)}
            marked={markedOf(kept.notice, t)}
            picture={braked ? undefined : pictureOf(pictureOfNotice(kept.notice))}
            room={room}
          />
        )
      }
      {...(notice !== undefined && isFilmed(notice)
        ? {
            action: {
              label: t('driving.scene.watch'),
              onPress: () => {
                onClose();
                watch(notice);
              },
              testID: 'watch-place',
            },
          }
        : {})}
      {...(onMap === undefined
        ? {}
        : {
            action: {
              label: t(ring === undefined ? 'driving.place.lanes.see' : 'driving.place.seeRing'),
              onPress: () => {
                onSee(onMap.at);
              },
              testID: ring === undefined ? 'see-change' : 'see-ring',
            },
          })}
      quiet={{ label: t('driving.close'), onPress: onClose, testID: 'place-close' }}
      testID="place-sheet"
    >
      <View style={{ gap: 14 * fit, marginTop: 16 * fit, marginBottom: 6 * fit }}>
        {notice?.kind === 'fast' ? (
          <OverLimit round={round} notice={notice} width={room[0]} />
        ) : null}
        {braked ? <Reasons chosen={why} onChoose={setWhy} /> : null}
        {ring === undefined ? null : <RingAsk {...{ ring, onCount, onLane }} />}
        {rules.map(({ words, law, sections }) => (
          <RuleLine key={words} words={t(words)} law={law} sections={sections} />
        ))}
        {change === undefined ? null : (
          <AppText style={styles.unseen}>{t('driving.place.lanes.signal')}</AppText>
        )}
        <Doors key={why ?? kind} kind={why ?? kind} onLeave={onClose} />
        {/* The street itself shows a sign that the map may lack. A change of lanes shows on the map. */}
        {braked || change !== undefined ? null : <Street round={round} {...whereOf(kept)} />}
        {notice === undefined ? null : (
          <Choice
            text={t(wrongOf(notice))}
            onPress={() => {
              onWrong(notice);
            }}
            testID="place-wrong"
          />
        )}
        {ring === undefined || ring.size === 'small' || ring.knownBy === undefined ? null : (
          <Choice
            text={t(`driving.place.ringCount.${ring.size === 'twoLanes' ? 'hasOne' : 'hasTwo'}`)}
            onPress={() => {
              onCount(ring, ring.size === 'twoLanes' ? 1 : 2);
            }}
            testID="ring-count-wrong"
          />
        )}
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

/** Why they braked. Each answer has its own rule, theory and exercise. */
function Reasons({
  chosen,
  onChoose,
}: {
  chosen: MomentKind | undefined;
  onChoose: (kind: MomentKind) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={{ gap: 8 * fit }} accessibilityRole="radiogroup">
      {reasons.map(({ id, kind }) => (
        <Choice
          key={id}
          text={t(`driving.reasons.${id}`)}
          role="radio"
          chosen={chosen === kind}
          onPress={() => {
            onChoose(kind);
          }}
          testID={`reason-${id}`}
        />
      ))}
    </View>
  );
}

/** A white row that leads on, or one answer of several. */
function Choice({
  text,
  role = 'button',
  chosen = false,
  onPress,
  testID,
}: {
  text: string;
  role?: 'button' | 'radio' | 'link';
  chosen?: boolean;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { checked: chosen } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.reason,
        {
          minHeight: (minTouchSize + 8) * fit,
          borderRadius: 18 * fit,
          paddingHorizontal: 16 * fit,
        },
        chosen && styles.chosen,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText style={styles.grows}>{text}</AppText>
      {role === 'link' ? (
        <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
      ) : null}
      {chosen ? <Icon icon={Check} colour={look.ink} size={20} strokeWidth={2.6} /> : null}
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

type ShownPlace = Extract<Shown, { kind: 'place' }>;

/** The same place as the round has it now. A roundabout is of another type once they have said how many lanes it has. */
function placeNow(round: Round, { met, place }: ShownPlace): ShownPlace {
  const now = round.places.find(({ kind, at }) => kind === place.kind && at === place.at) ?? place;
  return { kind: 'place', met: now.kind === 'ring' ? (metsOf(now)[0] ?? met) : met, place: now };
}

/** The words of a place: what it is, on which street, and what the phone measured there. */
function placeWords(
  round: Round,
  { met, place }: ShownPlace,
  t: TFunction,
): { title: string; line: string } {
  const [name, fact] = [nameOfPlace(met, place, t), factOf(round, place, t)];
  // The name of a crossroads says its form and its rule, and has no room for the street.
  if (place.name === '' || (place.kind === 'crossroads' && name !== t(`driving.met.${met}`))) {
    return {
      title: name,
      line: [streetFirst(place.name), fact].filter((one) => one !== '').join('. '),
    };
  }
  return { title: t('driving.place.title', { place: name, street: place.name }), line: fact };
}

/** What the two in the car can answer when a thing to look at is not right. */
function wrongOf(notice: Notice) {
  if (notice.kind !== 'couldNotStop') return `driving.wrong.${notice.kind}` as const;
  return `driving.wrong.couldNotStop.${waitsAt(notice)}` as const;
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
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colours.surface,
  },
  chosen: {
    borderColor: look.ink,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  grows: {
    flex: 1,
  },
  unseen: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
