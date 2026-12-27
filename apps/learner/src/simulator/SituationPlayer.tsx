// The situations of a round, each from its question to its reasons (S36): the
// scene in 3D over the whole screen, the buttons of the views over it, and a
// sheet (D-213). What the learner does in it is the order in a crossing
// (useOrderPlay), or a drive with a teacher beside (useDrivePlay). Before the
// first of an exercise the scene shows how one does it (useIntroductionPlay).
// The scene lives in a web view of its own (ADR-013) and only draws. What it
// shows is decided here and there.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import {
  isInCrossing,
  placeInFilm,
  type AnyPlace,
  type Introduction,
  type Scene,
} from '@teoriproffs/simulator';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import X from 'lucide-react-native/icons/x';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  BackHandler,
  StyleSheet,
  View,
  type LayoutRectangle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { sheetLeaving } from '../design/Sheet';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';
import { ProvisionSheet } from '../practice/AnswerSheets';
import { provisionsOf } from '../practice/legalBasis';
import { VoiceTool } from '../readAloud/ReadAloudButton';
import { stopSpeaking } from '../readAloud/speech';
import { useReadAloud } from '../readAloud/useReadAloud';

import {
  hasSeen,
  headHasTurned,
  keepAir,
  keepFirstScene,
  keepHeadTurned,
  keepSeen,
  keepSharpness,
  keepSound,
  keepView,
  readAir,
  readSharpness,
  readSound,
  readView,
} from './choices';
import { controlsHeight } from './DriveControls';
import { pillHeight } from './DrivePill';
import { partAtStart, partInFilm, partOfOrder, underControls } from './fromAbove';
import { introductionOf } from './introduction';
import { LightAndWeather } from './LightAndWeather';
import { PlaceLines } from './PlaceLines';
import { answers, type PlayPage } from './play';
import { barHeight, barWidth, SceneButtons } from './SceneButtons';
import { SceneNote } from './SceneNote';
import { panelCorner, ScenePanel } from './ScenePanel';
import { useDrivePlay } from './useDrivePlay';
import { useIntroductionPlay } from './useIntroductionPlay';
import { useListInstead } from './useListInstead';
import { useOrderPlay } from './useOrderPlay';
import { useScene } from './useScene';
import { taskOf, type MetSituation, type SituationRound } from './useSituationRound';
import type { View as SceneView } from './view';
import World from './world/World';

/** How far the controls of a drive stand from the bottom, in dp. */
const footGap = 16;
/** When the hint of the head comes, after the camera has come into the car, in milliseconds. */
const hintAfter = 1_700;

/** The size of the close button, and how far from the sides it stands and the bubble of the teacher from it, in dp. */
const close = { size: 40, side: 16, gap: 12 };

/**
 * What the web view draws of a situation. The light and the weather are the
 * learner's own (SWR-APP-400), so here they are the same in every scene, and
 * the web view has nothing new to build when the learner changes them. Those
 * whom the learner meets in a drive come from its traffic, and not from here,
 * and so do those in an introduction, whose crossing has signs of its own.
 */
function sceneOf(situation: MetSituation, introduction: Introduction | undefined): Scene<AnyPlace> {
  const { place } = situation;
  const asks = situation.task === 'order' && introduction === undefined;
  return {
    place:
      introduction !== undefined && isInCrossing(introduction)
        ? { ...placeInFilm(introduction), turned: 'turned' in place ? place.turned : 0 }
        : place,
    light: 'day',
    weather: 'dry',
    roadUsers: asks ? situation.roadUsers : [],
  };
}

/** The introduction to a situation, when the learner has not seen it yet. */
const newIn = (situation: MetSituation): Introduction | undefined => {
  const introduction = introductionOf(situation);
  return introduction === undefined || hasSeen(introduction) ? undefined : introduction;
};

/** Sentences as one text, in which a screen reader pauses after each. */
const inOne = (sentences: readonly string[]): string =>
  sentences.map((text) => (/[.?!؟]$/u.test(text) ? text : `${text}.`)).join(' ');

interface SituationPlayerProps {
  round: SituationRound;
  provisions: readonly Provision[];
  /** Whether it begins with the introduction to the first situation, also when the learner has seen it. */
  introduces: boolean;
  /** Whether the end of the round comes over the scene, which stands still meanwhile. */
  ended: boolean;
  /** The learner leaves before any answer. */
  onClose: () => void;
  /** The round has an end to show, and the sheet has gone down. */
  onEnd: () => void;
}

export function SituationPlayer({
  round,
  provisions,
  introduces,
  ended,
  onClose,
  onEnd,
}: SituationPlayerProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const list = useListInstead();

  const [opened] = useState(() => performance.now());
  const { situation } = round;
  /** What the scene shows how one does, before the learner tries it. */
  const [introduction, setIntroduction] = useState(() =>
    introduces ? introductionOf(situation) : newIn(situation),
  );
  const [air, setAir] = useState(readAir);
  const [airOpen, setAirOpen] = useState(false);
  /** The view that the learner chose, and the one that the scene shows now. */
  const [chosen, setChosen] = useState<SceneView>(readView);
  const [shows, setShows] = useState<SceneView>(chosen);
  /** Whether the learner has chosen a view in this introduction, which then no longer changes it. */
  const [looked, setLooked] = useState(false);
  const [sounds, setSounds] = useState(readSound);
  /** Whether the learner is on the way to another situation, or to the end of the round. */
  const [leaving, setLeaving] = useState<'next' | 'end'>();
  const [sharpness] = useState(readSharpness);
  /** The screen that the scene fills. The window of the phone is lower on Android, where its bars are left out. */
  const [filled, setFilled] = useState<LayoutRectangle>();
  const [heights, setHeights] = useState<{ step?: number; air?: number }>({});
  const [note, setNote] = useState<string>();
  const [law, setLaw] = useState<readonly SourceReference[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const drawn = useRef(false);
  const read = useRef(false);

  const scene = useScene(() => {
    setAirOpen(false);
  });
  const built = scene.stands && leaving !== 'next';
  /** How much of the scene a sheet covers: all that is behind it but its round corners, in dp. */
  const under = (sheet: number): number => Math.max(0, sheet - panelCorner * fit);
  const { step } = heights;
  const page: PlayPage = {
    list: list || scene.lost,
    lost: scene.lost,
    world: scene.world,
    open: built && !airOpen && law.length === 0 && leaving === undefined,
    place: round.again
      ? t('simulator.round.again')
      : t('practice.page.ofCount', { done: round.number, total: round.size }),
    last: round.last,
    provisions,
    onAnswer: round.answer,
    onView: (view) => {
      setShows(view === 'chosen' ? chosen : view);
    },
    onLaw: setLaw,
    onNext: goOn,
    onRepeat: () => {
      comeWith(round.repeat);
    },
    sound: {
      on: sounds,
      toggle: () => {
        if (sounds) stopSpeaking();
        keepSound(!sounds);
        setSounds(!sounds);
      },
    },
    covered: step === undefined ? 0 : under(step),
  };
  const toDrive = situation.task === 'order' ? undefined : situation;
  const film = useIntroductionPlay(introduction, page, tryIt);
  const toOrder = situation.task === 'order' && introduction === undefined;
  const order = useOrderPlay(toOrder ? situation : undefined, page);
  const drive = useDrivePlay(introduction === undefined ? toDrive : undefined, page);
  const play = film ?? order ?? drive;
  if (play === undefined) throw new Error('A situation asks for an order or for a drive.');
  const voice = useReadAloud(play.spoken, language, setNote);

  const stepUp = play.up && !airOpen && leaving === undefined;
  const panel = airOpen ? heights.air : stepUp ? heights.step : undefined;
  const covered = panel === undefined ? 0 : under(panel);
  /** The view of the introduction, until the learner chooses one. */
  const view = play.view === undefined || looked ? shows : play.view;
  const again = introductionOf(situation);
  /** How much of it the question covers, or the pedal and the arrows of a drive, once it is known. */
  const atFirst =
    drive !== undefined
      ? filled && underControls * filled.height
      : step === undefined
        ? undefined
        : under(step);
  const top = insets.top + 12 * fit;
  const barTop = insets.top + 66 * fit;

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  // A tester can read how long the first scene took (SWR-APP-380).
  useEffect(() => {
    if (!__DEV__ || !scene.stands || drawn.current) return;
    drawn.current = true;
    keepFirstScene(performance.now() - opened);
  }, [scene.stands, opened]);

  // A screen reader says what the sheet says each time it has come up again. What
  // the page opens with it reads by itself. iPhone has no live regions for this.
  const says = stepUp ? inOne(play.spoken) : undefined;
  useEffect(() => {
    if (read.current && says !== undefined) AccessibilityInfo.announceForAccessibility(says);
    read.current = true;
  }, [says]);

  // The voice stops when the sheet that it reads goes down.
  const { up } = play;
  const quiet = useEffectEvent(voice.stop);
  useEffect(() => {
    if (!up) quiet();
  }, [up]);

  function look(view: SceneView) {
    setChosen(view);
    setShows(view);
    setLooked(true);
    keepView(view);
    setNote(undefined);
    if (view === 'seat' && !headHasTurned()) {
      timers.current.push(
        setTimeout(() => {
          setNote(t('simulator.lookAround'));
        }, hintAfter),
      );
    }
  }

  /** Lets the sheet go down, and the lines come over the scene when another one follows, and does the rest then. */
  function leaveScene(to: 'next' | 'end', then: () => void) {
    if (leaving !== undefined) return;
    voice.stop();
    setAirOpen(false);
    setNote(undefined);
    setLeaving(to);
    timers.current.push(setTimeout(then, sheetLeaving + 40));
  }

  /**
   * Lets the situation that `comes` gives take the place of the one on the
   * page. The first of an exercise has its introduction before it.
   */
  function comeWith(comes: () => MetSituation | undefined, introduces = newIn) {
    leaveScene('next', () => {
      const following = comes();
      if (following === undefined) return;
      setIntroduction(introduces(following));
      setShows(chosen);
      setLooked(false);
      scene.onChange();
      setLeaving(undefined);
    });
  }

  /** After the introduction, or past it, the learner tries it. It comes no more by itself. */
  function tryIt() {
    if (introduction !== undefined) keepSeen(introduction);
    comeWith(
      () => situation,
      () => undefined,
    );
  }

  /** Shows once more how one does it. Then the situation begins again, with others in it when it has an answer. */
  function introduce() {
    stopSpeaking();
    comeWith(() => round.repeat() ?? situation, introductionOf);
  }

  /** To the next situation, or to the end of the round when none is left. */
  function goOn() {
    if (round.last) leaveScene('end', onEnd);
    else comeWith(round.next);
  }

  /** Closes the round, whose end shows once something is answered (SWR-APP-399). */
  function leave() {
    if (round.answered > 0) leaveScene('end', onEnd);
    else onClose();
  }
  const closeByBack = useEffectEvent(() => {
    if (airOpen) setAirOpen(false);
    else if (round.answered > 0) leave();
    else return false;
    return true;
  });

  // The phone's Back closes the sheet of the light and the weather first, and then
  // does what the close button does.
  useEffect(() => {
    if (!focused) return;
    const listening = BackHandler.addEventListener('hardwareBackPress', () => closeByBack());
    return () => {
      listening.remove();
    };
  }, [focused]);

  // Behind the clock and the battery is the pale ground of the lines, snow, or the sky of a grey day.
  const pale =
    !built ||
    (air.light !== 'night' && (view === 'above' ? air.weather === 'snow' : air.weather !== 'dry'));
  const atTheEnd = direction === 'rtl' ? 'left' : 'right';
  const summary = textIn(situation.summary, language).text;
  // The note stands over the sheet, and over the controls of a drive, which has none.
  const overControls = play.footed === true ? insets.bottom + (footGap + controlsHeight) * fit : 0;
  const noteBottom = Math.max(covered + 40 * fit, overControls) + 12 * fit;
  const goneNote = useCallback(() => {
    setNote(undefined);
  }, []);

  return (
    <View
      style={[styles.screen, { direction }]}
      onLayout={({ nativeEvent }) => {
        setFilled(nativeEvent.layout);
      }}
      testID="situation"
    >
      {focused ? <StatusBar style={pale ? 'dark' : 'light'} /> : null}
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={summary}
        style={StyleSheet.absoluteFill}
      >
        {scene.world === undefined ? null : (
          <World
            key={scene.world}
            scene={sceneOf(situation, introduction)}
            light={air.light}
            weather={air.weather}
            view={built ? view : 'above'}
            {...play.world}
            covered={covered}
            floor={Math.max(panel ?? 0, overControls)}
            bar={{
              side: atTheEnd,
              from: barTop,
              to: barTop + barHeight(again !== undefined) * fit,
              wide: (barWidth + 16 + 8) * fit,
            }}
            holds={airOpen}
            still={list}
            sleeps={!focused || ended}
            asked={scene.asked}
            sharpness={sharpness}
            onReady={answers(scene.onBuilt)}
            onSharpness={answers(keepSharpness)}
            onTurned={answers(() => {
              keepHeadTurned();
              setNote(undefined);
            })}
            onLost={() => {
              scene.onLoss();
              // This web view goes away, so nobody is there to answer.
              return new Promise<void>(() => undefined);
            }}
            dom={{
              style: styles.world,
              containerStyle: styles.world,
              scrollEnabled: false,
              bounces: false,
              overScrollMode: 'never',
              // The horn and the turn signal of a drive sound without a touch in the web view itself.
              mediaPlaybackRequiresUserAction: false,
              // The phone ended the web view's own process, on Android and on iPhone.
              onRenderProcessGone: scene.onLoss,
              onContentProcessDidTerminate: scene.onLoss,
            }}
          />
        )}
      </View>
      <PlaceLines
        shown={!built}
        draws={leaving !== 'next'}
        place={situation.place}
        part={
          introduction === undefined
            ? toDrive === undefined
              ? partOfOrder(situation)
              : partAtStart(taskOf(toDrive))
            : partInFilm(introduction, toDrive && taskOf(toDrive))
        }
        size={filled}
        covered={atFirst}
      />
      {built ? play.cover : null}

      <View style={[styles.over, { top, start: close.side * fit }]}>
        <RoundTool
          label={t('simulator.close')}
          overPicture
          onPress={leave}
          testID="close-simulator"
        >
          <Icon icon={X} colour={colours.text} size={22} />
        </RoundTool>
      </View>
      {play.top == null ? null : (
        <View
          style={[
            styles.over,
            {
              top: top - ((pillHeight - close.size) / 2) * fit,
              start: (close.side + close.size + close.gap) * fit,
              end: close.side * fit,
            },
          ]}
          testID="teacher"
        >
          {play.top}
        </View>
      )}
      <View
        style={[
          styles.over,
          {
            bottom: insets.bottom + footGap * fit,
            start: close.side * fit,
            end: close.side * fit,
          },
        ]}
        pointerEvents="box-none"
      >
        {play.foot}
      </View>
      {scene.lost ? (
        <View style={[styles.over, { top, end: close.side * fit }]}>
          <VoiceTool speaking={voice.speaking} onPress={voice.toggle} overPicture />
        </View>
      ) : (
        <View style={[styles.over, { top: barTop, end: close.side * fit }]}>
          <SceneButtons
            view={view}
            onView={look}
            airOpen={airOpen}
            onAir={() => {
              setAirOpen(!airOpen);
            }}
            speaking={voice.speaking}
            onVoice={voice.toggle}
            sound={play.sound}
            onIntroduction={again === undefined || film !== undefined ? undefined : introduce}
          />
        </View>
      )}
      {note === undefined ? null : (
        <SceneNote key={note} text={note} bottom={noteBottom} onGone={goneNote} />
      )}

      <ScenePanel
        shown={stepUp}
        tone={play.tone}
        onHeight={(step) => {
          setHeights((known) => ({ ...known, step }));
        }}
        testID="situation-sheet"
      >
        {play.sheet}
      </ScenePanel>
      <ScenePanel
        shown={airOpen}
        onHeight={(high) => {
          setHeights((known) => ({ ...known, air: high }));
        }}
        testID="air-sheet"
      >
        <LightAndWeather
          air={air}
          onChange={(chosenAir) => {
            setAir(chosenAir);
            keepAir(chosenAir);
          }}
          onDone={() => {
            setAirOpen(false);
          }}
        />
      </ScenePanel>
      <ProvisionSheet
        provisions={provisionsOf(law, provisions)}
        look={partColours.sim}
        back={t('simulator.back')}
        onClose={() => {
          setLaw([]);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
    overflow: 'hidden',
  },
  world: {
    flex: 1,
    backgroundColor: colours.background,
  },
  over: {
    position: 'absolute',
  },
});
