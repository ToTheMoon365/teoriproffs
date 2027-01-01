// The places of Simulator and their exercises on the table (S34, S53, WP-258).
// First lie the places, with how much of each the learner has solved
// (SWR-APP-389), and the places that are still to come stand under them
// (SWR-APP-390). A place deals its exercises, each with its world, how far the
// learner has come and how dangerous it is what it is about (SWR-APP-391,
// SWR-APP-541), and what the accidents there are (SWR-APP-530). A wide card of
// situations from all of it lies first on both.
import type { InstalledRelease, StoredSituation } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import type { Animated } from 'react-native';

import { useFit } from '../../design/fit';
import { partColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { CardTable, type TableRoom } from '../../part/CardTable';
import { MixedCard } from '../../part/MixedCard';
import { SoftRow } from '../../part/SoftRow';
import type { TablePlace } from '../../part/table';
import { accidentsAt, RealityRow } from '../InReality';
import type { ExerciseGroup, PlaceGroup, SituationFacts } from '../situationFacts';
import { SituationPicture } from '../SituationPicture';
import { useSpokenExercise } from '../spokenExercise';

import { WorldCard } from './WorldCard';

const look = partColours.sim;
/** In dp at a fit of 1: how high the card of a place is at most, and how wide the world on a wide card is. */
const most = 250;
const mixedWorld = 88;
/** How many exercises of a place lie in a row, so that all of them show at once. */
const inRows = (count: number): number => (count > 6 ? 3 : count > 2 ? 2 : 1);

/** Where a table lies, where its cards are dealt from, and how far they have been. */
interface OnPage {
  room: TableRoom;
  from: { x: number; y: number };
  shown: Animated.Value;
}

/** The world on a wide card. */
function MixedWorld({ face }: { face: StoredSituation | undefined }) {
  const fit = useFit();
  return face === undefined ? null : (
    <SituationPicture situation={face} style={{ width: mixedWorld * fit }} />
  );
}

interface PlacesTableProps extends OnPage {
  facts: SituationFacts;
  /** What the way to all the situations says, in the free version. */
  unlock: { title: string; line: string } | undefined;
  onPlace: (group: PlaceGroup, place: TablePlace) => void;
  onMixed: () => void;
  onUnlock: () => void;
}

export function PlacesTable({
  facts: { places, coming, open },
  unlock,
  onPlace,
  onMixed,
  onUnlock,
  ...onPage
}: PlacesTableProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <CardTable
      {...onPage}
      most={most}
      first={{
        key: 'mixed',
        face: (
          <MixedCard
            look={look}
            art={<MixedWorld face={places[0]?.face} />}
            name={t('simulator.stage.mixed')}
            line={t('simulator.count', { count: open.length })}
            onPress={onMixed}
            testID="simulator-mixed"
          />
        ),
      }}
      cards={places.map((group) => ({
        key: group.place.id,
        face: (place) => {
          const name = textIn(group.place.name, language);
          const { solved } = group.counts;
          const total = group.situations.length;
          return (
            <WorldCard
              name={name}
              line={t('simulator.stage.ofAll', { solved, total })}
              spoken={t('simulator.page.placeSpoken', { place: name.text, solved, total })}
              face={group.face}
              solved={solved === total}
              locked={false}
              place={place}
              onPress={() => {
                onPlace(group, place);
              }}
              testID={`place-${group.place.id}`}
            />
          );
        },
      }))}
      rows={
        unlock === undefined
          ? []
          : [
              {
                key: 'unlock',
                face: (
                  <SoftRow
                    look={look}
                    white
                    {...unlock}
                    onPress={onUnlock}
                    testID="simulator-unlock"
                  />
                ),
              },
            ]
      }
      note={
        coming.length === 0
          ? undefined
          : t('simulator.page.soon', {
              places: coming.map(({ name }) => textIn(name, language).text).join(', '),
            })
      }
      testID="places"
    />
  );
}

interface PlaceTableProps extends OnPage {
  release: InstalledRelease;
  group: PlaceGroup;
  onExercise: (group: ExerciseGroup) => void;
  onMixed: () => void;
  /** What the accidents at such places are. */
  onReality: () => void;
}

export function PlaceTable({
  release: {
    definition: { accidents: statistics },
  },
  group: { place, exercises, face },
  onExercise,
  onMixed,
  onReality,
  ...onPage
}: PlaceTableProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const spokenExercise = useSpokenExercise();
  const accidents = accidentsAt(statistics, place);
  const open = exercises.some((group) => group.open);
  return (
    <CardTable
      {...onPage}
      columns={inRows(exercises.length)}
      most={inRows(exercises.length) === 3 ? undefined : most}
      first={
        open
          ? {
              key: 'mixed',
              face: (
                <MixedCard
                  look={look}
                  art={<MixedWorld face={face} />}
                  name={t('simulator.stage.mixed')}
                  line={
                    place.about === undefined
                      ? textIn(place.name, language).text
                      : textIn(place.about, language).text
                  }
                  onPress={onMixed}
                  testID="place-start"
                />
              ),
            }
          : undefined
      }
      cards={exercises.map((group) => ({
        key: group.exercise.id,
        face: (at) => {
          const { solved } = group.counts;
          const total = group.situations.length;
          return (
            <WorldCard
              name={textIn(group.exercise.name, language)}
              line={
                group.open
                  ? t('simulator.stage.ofAll', { solved, total })
                  : t('simulator.count', { count: total })
              }
              spoken={spokenExercise(group)}
              face={group.face}
              risk={group.risk}
              solved={solved === total}
              locked={!group.open}
              place={at}
              onPress={() => {
                onExercise(group);
              }}
              testID={`exercise-${group.exercise.id}`}
            />
          );
        },
      }))}
      rows={
        statistics === undefined || accidents === undefined
          ? []
          : [
              {
                key: 'reality',
                face: (
                  <RealityRow statistics={statistics} accidents={accidents} onPress={onReality} />
                ),
              },
            ]
      }
      testID="place"
    />
  );
}
