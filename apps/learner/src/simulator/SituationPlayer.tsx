// A right-of-way situation from its question to its reasons (S36): the scene in
// 3D over the whole screen, the buttons of the views over it, and a sheet that
// asks, plays the learner's order and explains (D-213). The scene lives in a
// web view of its own (ADR-013) and only draws. What it shows is decided here.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import type { StoredSituation } from '@teoriproffs/local-store';
import { RightOfWay } from '@teoriproffs/simulator';
import { useIsFocused, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import X from 'lucide-react-native/icons/x';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  BackHandler,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useFit } from '../design/fit';
import { answerHaptic, choiceHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { sheetLeaving } from '../design/Sheet';
import { colours } from '../design/tokens';
import { partColours } from '../home/parts';
import { ProvisionSheet } from '../practice/AnswerSheets';
import { provisionsOf } from '../practice/legalBasis';
import { VoiceTool } from '../readAloud/ReadAloudButton';
import { useReadAloud } from '../readAloud/useReadAloud';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

import { next, noAnswer, type Answer, type Step } from './answer';
import {
  headHasTurned,
  keepFirstScene,
  keepHeadTurned,
  keepLastSituation,
  keepPace,
  keepSharpness,
  keepView,
  readSharpness,
  readView,
} from './choices';
import { LightAndWeather, type Air } from './LightAndWeather';
import { PlaceLines } from './PlaceLines';
import { barHeight, barWidth, SceneButtons } from './SceneButtons';
import { SceneNote } from './SceneNote';
import { panelCorner, ScenePanel } from './ScenePanel';
import { SituationSheet, textsOf, type Said } from './SituationSheet';
import { SituationWords } from './situationWords';
import { useListInstead } from './useListInstead';
import { useScene } from './useScene';
import type { View as SceneView } from './view';
import World from './world/World';

/** When the hint of the head comes, after the camera has come into the car, in milliseconds. */
const hintAfter = 1_700;

const airOf = ({ light, weather }: StoredSituation): Air => ({ light, weather });

/** Sentences as one text, in which a screen reader pauses after each. */
const inOne = (sentences: readonly string[]): string =>
  sentences.map((text) => (/[.?؟]$/u.test(text) ? text : `${text}.`)).join(' ');

/** What the web view calls in the app has to give a promise, which it waits for. */
const answers =
  <Said extends unknown[]>(act: (...said: Said) => void) =>
  (...said: Said): Promise<void> => {
    act(...said);
    return Promise.resolve();
  };

interface SituationPlayerProps {
  /** The situations that the learner may meet, which follow each other. */
  situations: readonly StoredSituation[];
  /** The one that comes first. */
  first: StoredSituation;
  provisions: readonly Provision[];
  onClose: () => void;
}

export function SituationPlayer({ situations, first, provisions, onClose }: SituationPlayerProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const focused = useIsFocused();
  const list = useListInstead();

  const [opened] = useState(() => performance.now());
  const [visit] = useState(newActivityId);
  useStudyActivity({ package: first.package, activity: 'situation', id: visit });

  const [situation, setSituation] = useState(first);
  const [task, setTask] = useState(() => new RightOfWay(first));
  const [answer, setAnswer] = useState<Answer>(noAnswer);
  const [air, setAir] = useState<Air>(() => airOf(first));
  const [airOpen, setAirOpen] = useState(false);
  /** The view that the learner chose, and the one that the scene shows now. */
  const [chosen, setChosen] = useState<SceneView>(readView);
  const [shows, setShows] = useState<SceneView>(chosen);
  /** Whether the learner is on the way to another situation. */
  const [leaving, setLeaving] = useState(false);
  const [sharpness] = useState(readSharpness);
  const [heights, setHeights] = useState<{ step?: number; air?: number }>({});
  const [note, setNote] = useState<string>();
  const [law, setLaw] = useState<readonly SourceReference[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const drawn = useRef(false);
  const read = useRef(false);

  const words = new SituationWords(t, task);
  const mistake = task.mistakeIn(answer.order);
  const { phase } = answer;
  const scene = useScene(() => {
    setAirOpen(false);
    // Without the scene nobody drives, so the answer comes at once.
    if (phase === 'drive') played(answer);
  });
  /** The sheet keeps its words while it goes down. */
  const [said, setSaid] = useState<Said>('ask');
  if (phase !== 'drive' && phase !== said) setSaid(phase);

  const spoken = textsOf(said, answer, mistake, words, {
    question: t('simulator.question'),
    instruction: t('simulator.instruction'),
    wrong: t('book.notQuite'),
    right: t('book.right'),
    order: t('simulator.rightOrder'),
  });
  const voice = useReadAloud(spoken, language, setNote);

  const withList = list || scene.lost;
  const stepUp = phase !== 'drive' && !airOpen && !leaving;
  const built = scene.stands && !leaving;
  const panel = airOpen ? heights.air : stepUp ? heights.step : undefined;
  const covered = panel === undefined ? 0 : Math.max(0, panel - panelCorner * fit);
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
  const says = stepUp ? inOne(spoken) : undefined;
  useEffect(() => {
    if (read.current && says !== undefined) AccessibilityInfo.announceForAccessibility(says);
    read.current = true;
  }, [says]);

  /** The next moment of the answer, and what goes with it. */
  function go(step: Step) {
    const then = next(task, answer, step);
    if (then === answer) return;
    setAnswer(then);
    if (then.phase === 'drive') {
      voice.stop();
      // Two that almost meet are seen best from above.
      setShows(task.mistakeIn(then.order) === undefined ? chosen : 'above');
      if (scene.lost) played(then);
    }
  }

  /** Everyone has driven, or two almost touch. The learner's first try is the one that counts. */
  function played(from: Answer) {
    const then = next(task, from, { type: 'played' });
    if (then === from) return;
    setAnswer(then);
    setShows('above');
    if (from.run === 1) {
      answerHaptic(from.right === true);
      keepLastSituation(situation.package, situation.id);
    }
  }

  function pick(id: string) {
    if (phase !== 'ask' || airOpen) return;
    choiceHaptic();
    go({ type: 'pick', id });
  }

  /** A press in the list, which says the number that it gave, because a screen reader has already read the row. */
  function pickInList(id: string) {
    const step = { type: 'pick', id } as const;
    const number = next(task, answer, step).order.indexOf(id) + 1;
    go(step);
    if (number > 0) AccessibilityInfo.announceForAccessibility(t('simulator.numbered', { number }));
  }

  function look(view: SceneView) {
    setChosen(view);
    setShows(view);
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

  /** To the next situation: the sheet goes down, the lines of its place come, and then its scene. */
  function goOn() {
    voice.stop();
    setLeaving(true);
    timers.current.push(
      setTimeout(() => {
        const at = situations.indexOf(situation);
        const following = situations[(at + 1) % situations.length] ?? situation;
        setSituation(following);
        setTask(new RightOfWay(following));
        setAnswer(noAnswer);
        setAir(airOf(following));
        setShows(chosen);
        // A single situation begins again in the scene that stands there.
        if (following !== situation) scene.onChange();
        setLeaving(false);
      }, sheetLeaving + 40),
    );
  }

  // The phone's Back closes the sheet of the light and the weather before it leaves the situation.
  useFocusEffect(
    useCallback(() => {
      const listening = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!airOpen) return false;
        setAirOpen(false);
        return true;
      });
      return () => {
        listening.remove();
      };
    }, [airOpen]),
  );

  // Behind the clock and the battery is the pale ground of the lines, snow, or the sky of a grey day.
  const pale =
    !built ||
    (air.light !== 'night' && (shows === 'above' ? air.weather === 'snow' : air.weather !== 'dry'));
  const atTheEnd = direction === 'rtl' ? 'left' : 'right';
  const summary = textIn(situation.summary, language).text;
  const noteBottom = covered + (40 + 12) * fit;
  const goneNote = useCallback(() => {
    setNote(undefined);
  }, []);

  return (
    <View style={[styles.screen, { direction }]} testID="situation">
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
            scene={{
              place: situation.place,
              light: situation.light,
              weather: situation.weather,
              roadUsers: situation.roadUsers,
            }}
            light={air.light}
            weather={air.weather}
            view={built ? shows : 'above'}
            phase={phase}
            order={answer.order}
            run={answer.run}
            covered={covered}
            bar={{
              side: atTheEnd,
              from: barTop,
              to: barTop + barHeight * fit,
              wide: (barWidth + 16 + 8) * fit,
            }}
            words={words.labels(mistake)}
            holds={airOpen}
            still={list}
            sleeps={!focused}
            sharpness={sharpness}
            onReady={answers(scene.onBuilt)}
            onPick={answers(pick)}
            onPlayed={answers((pace) => {
              if (__DEV__ && pace !== null) keepPace(pace);
              played(answer);
            })}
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
              // The phone ended the web view's own process, on Android and on iPhone.
              onRenderProcessGone: scene.onLoss,
              onContentProcessDidTerminate: scene.onLoss,
            }}
          />
        )}
      </View>
      <PlaceLines
        shown={!built}
        size={{ width, height }}
        covered={
          heights.step === undefined ? undefined : Math.max(0, heights.step - panelCorner * fit)
        }
      />

      <View style={[styles.close, { top, start: 16 * fit }]}>
        <RoundTool
          label={t('simulator.close')}
          overPicture
          onPress={onClose}
          testID="close-simulator"
        >
          <Icon icon={X} colour={colours.text} size={22} />
        </RoundTool>
      </View>
      {scene.lost ? (
        <View style={[styles.buttons, { top, end: 16 * fit }]}>
          <VoiceTool speaking={voice.speaking} onPress={voice.toggle} overPicture />
        </View>
      ) : (
        <View style={[styles.buttons, { top: barTop, end: 16 * fit }]}>
          <SceneButtons
            view={shows}
            onView={look}
            airOpen={airOpen}
            onAir={() => {
              setAirOpen(!airOpen);
            }}
            speaking={voice.speaking}
            onVoice={voice.toggle}
          />
        </View>
      )}
      {note === undefined ? null : (
        <SceneNote key={note} text={note} bottom={noteBottom} onGone={goneNote} />
      )}

      <ScenePanel
        shown={stepUp}
        tone={
          said === 'mistake'
            ? 'wrong'
            : said === 'solved' && answer.right === true
              ? 'right'
              : 'plain'
        }
        onHeight={(step) => {
          setHeights((known) => ({ ...known, step }));
        }}
        testID="situation-sheet"
      >
        <SituationSheet
          said={said}
          answer={answer}
          task={task}
          words={words}
          mistake={mistake}
          list={withList}
          provisions={provisions}
          onPick={pickInList}
          onDrive={() => {
            go({ type: 'drive' });
          }}
          onShow={() => {
            go({ type: 'show' });
          }}
          onNext={goOn}
          onLaw={setLaw}
        />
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
          onChange={setAir}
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
  close: {
    position: 'absolute',
  },
  buttons: {
    position: 'absolute',
  },
});
