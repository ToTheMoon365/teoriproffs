// Vad gör du? (S36): the learner drives with a teacher beside (D-212). The
// scene, where the engine runs, tells what the drive has come to, and here
// the teacher gets its words, the learner the pedal and the arrows, and the
// sheet what the teacher saw.
import { choicesIn, roadChoicesIn } from '@teoriproffs/simulator';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { answerHaptic } from '../design/haptics';
import { stopSpeaking } from '../readAloud/speech';

import { keepPace, keepSound, readSound } from './choices';
import { DriveControls, type Side } from './DriveControls';
import { DrivePill } from './DrivePill';
import {
  DriveList,
  DriveMoment,
  DriveResult,
  sentencesOf,
  useOutcomeTitle,
  whoIn,
} from './DriveSheet';
import { DriveWords, outcomeOf, type TeachersWords } from './driveWords';
import { answers, type Play, type PlayPage } from './play';
import type { PanelTone } from './ScenePanel';
import {
  isOnRoad,
  type Decided,
  type ListChoice,
  type RideOrders,
  type RideState,
  type Seen,
} from './ride';
import { RoadWords } from './roadWords';
import { taskOf, type MetDrive } from './useSituationRound';
import { useRideHere } from './useRideHere';
import { useTeacherVoice } from './useTeacherVoice';

/** How long the last word of the teacher stands before the sheet comes, in milliseconds. */
const beforeSheet = { stopped: 900, out: 250 };

interface OwnDrive {
  readonly situation: MetDrive | undefined;
  /** Goes up by one for each drive. */
  readonly run: number;
  readonly list: boolean;
  /** Which web view it goes on in. */
  readonly world: number | undefined;
  /** Whether the learner holds the pedal, and the brake of a road. */
  readonly pressed: boolean;
  readonly brakes: boolean;
  readonly taps: readonly Side[];
  /** What the learner had to decide in the list, and what they chose. */
  readonly decision?: Decided | undefined;
  readonly chosen?: ListChoice;
  /** What the drive has come to, once the scene has said it. */
  readonly state?: RideState;
  /** Whether what the teacher saw has come up. */
  readonly told: boolean;
  /** The remark whose moment shows again, and how many times a moment has. */
  readonly remark?: Seen | undefined;
  readonly looks: number;
}

const begin = (
  situation: MetDrive | undefined,
  { list, world }: Pick<PlayPage, 'list' | 'world'>,
  run: number,
): OwnDrive => ({
  situation,
  run,
  list,
  world,
  pressed: false,
  brakes: false,
  taps: [],
  told: false,
  looks: 0,
});

/** What the scene is told of an order, when the learner drives. */
const noOrder = {
  phase: 'ask',
  order: [],
  run: 0,
  words: {
    you: '',
    names: {},
    first: { rightHand: '', leftTurn: '', giveWay: '', stop: '', roundabout: '' },
    youWait: '',
    waits: '',
  },
} as const;
const nothing = answers(() => undefined);

const tones: Readonly<Record<ReturnType<typeof outcomeOf>, PanelTone>> = {
  good: 'right',
  help: 'help',
  miss: 'wrong',
  braked: 'wrong',
};

/** The drive of a situation, or undefined when the one on the page asks for something else. */
export function useDrivePlay(situation: MetDrive | undefined, page: PlayPage): Play | undefined {
  const { t } = useTranslation();
  const titleOf = useOutcomeTitle();
  const [kept, setOwn] = useState(() => begin(situation, page, 1));
  const [sounds, setSounds] = useState(readSound);
  // Another situation begins a drive of its own. In the middle of one so does the
  // list, and a new web view after the phone took the scene back.
  const same = kept.list === page.list && kept.world === (page.world ?? kept.world);
  const goesOn = kept.situation === situation && (same || kept.state?.ending !== undefined);
  const own = goesOn ? kept : begin(situation, page, kept.run + 1);
  if (own !== kept) setOwn(own);
  const { run, list, taps, chosen, decision, state, remark, looks } = own;
  const ending = state?.ending;
  const drives = situation !== undefined && !list && ending === undefined;
  const controls = drives && page.open;
  // The foot is off the pedal when the pedal is not there.
  if ((own.pressed || own.brakes) && !controls) setOwn({ ...own, pressed: false, brakes: false });

  const orders: RideOrders | undefined = situation && {
    run,
    task: taskOf(situation),
    seed: situation.seed,
    help: situation.help,
    pressed: own.pressed,
    brakes: own.brakes,
    taps,
    list,
    chosen,
    again: remark && { run: looks, at: remark.at ?? 0, who: remark.who },
  };

  /** The scene says what the drive has come to, once for each thing that is new. */
  function follow(now: RideState) {
    if (now.run !== run) return;
    setOwn((before) =>
      before.run === now.run
        ? { ...before, state: now, decision: now.decision ?? before.decision }
        : before,
    );
    // The teacher brakes.
    if (now.line.says === 'stop' && state?.line.says !== 'stop' && !list) answerHaptic(false);
    const { ending: how } = now;
    if (how === undefined || ending !== undefined) return;
    const right = how.judged.every(({ grade }) => grade !== 'miss');
    // The drive is kept with what the teacher remarked on (SWR-APP-398).
    page.onAnswer(
      how.judged.flatMap(({ subject, why, grade }) =>
        grade === 'good' ? [] : `${subject}:${why}`,
      ),
      right,
    );
    if (how.by === 'out' || list) answerHaptic(right);
    page.onView('above');
  }
  // Without the scene the drive goes on in the app itself.
  useRideHere(page.lost ? orders : undefined, follow);

  // The teacher has the last word before the sheet comes.
  const tell = useEffectEvent(() => {
    setOwn((now) => (now.run === run ? { ...now, told: true } : now));
  });
  const endsBy = ending?.by;
  useEffect(() => {
    if (endsBy === undefined) return;
    const timer = setTimeout(tell, beforeSheet[endsBy]);
    return () => {
      clearTimeout(timer);
    };
  }, [endsBy, run]);

  const task = orders?.task;
  const words: TeachersWords | undefined =
    task &&
    (isOnRoad(task)
      ? new RoadWords(t, task.event)
      : new DriveWords(t, { to: task.to, help: orders.help }));
  const line = state?.line ?? words?.asks;
  const text = words !== undefined && line !== undefined ? words.line(line) : undefined;
  useTeacherVoice(
    situation !== undefined && !list && sounds && !own.told ? text : undefined,
    run,
    line?.says === words?.asks.says,
  );

  if (
    task === undefined ||
    orders === undefined ||
    words === undefined ||
    line === undefined ||
    text === undefined
  ) {
    return undefined;
  }

  /** Plays the seconds round a remark. */
  function see(which: Seen) {
    page.onView('above');
    setOwn({ ...own, remark: which, looks: looks + 1 });
  }

  let sheet: ReactNode = null;
  let spoken: readonly string[] = [];
  let tone: PanelTone = 'plain';
  if (own.told && ending !== undefined && remark !== undefined) {
    const said = words.saw(remark, ending);
    spoken = [t(`simulator.driving.subjects.${remark.subject}`), said];
    sheet = (
      <DriveMoment
        remark={remark}
        text={said}
        source={words.source(remark)}
        provisions={page.provisions}
        list={page.list}
        onLaw={page.onLaw}
        onSeeAgain={() => {
          see(remark);
        }}
        onBack={() => {
          setOwn({ ...own, remark: undefined });
        }}
      />
    );
  } else if (own.told && ending !== undefined) {
    const outcome = outcomeOf(ending);
    tone = tones[outcome];
    spoken = [titleOf(outcome), ...sentencesOf(ending, words)];
    sheet = (
      <DriveResult
        ending={ending}
        words={words}
        place={page.place}
        last={page.last}
        onSee={see}
        onAgain={page.onRepeat}
        onNext={page.onNext}
      />
    );
  } else if (decision !== undefined) {
    const choices = (isOnRoad(task) ? roadChoicesIn(task.event) : choicesIn(task)).map(
      ({ choice }) => choice,
    );
    spoken = [
      t('simulator.driving.question'),
      words.decides(decision),
      ...choices.map((choice) => words.choice(choice, whoIn(decision))),
    ];
    sheet = (
      <DriveList
        decision={decision}
        choices={choices}
        words={words}
        place={page.place}
        onChoose={(choice) => {
          if (chosen === undefined) setOwn({ ...own, chosen: choice });
        }}
      />
    );
  }

  return {
    world: {
      ...noOrder,
      drive: { ...orders, sounds },
      onPick: nothing,
      onPlayed: answers((pace) => {
        if (__DEV__ && pace !== null) keepPace(pace);
      }),
      onDrive: answers(follow),
    },
    up: own.told || (list && decision !== undefined && chosen === undefined),
    tone,
    sheet,
    spoken,
    top: list || own.told ? null : <DrivePill text={text} tone={line.tone} task={task} />,
    foot: controls ? (
      <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(160)}>
        <DriveControls
          pressed={own.pressed}
          braking={isOnRoad(task) ? own.brakes : undefined}
          signal={state?.signal ?? 'straight'}
          line={line}
          onPedal={(pressed) => {
            setOwn((now) => ({ ...now, pressed }));
          }}
          onBrake={(brakes) => {
            setOwn((now) => ({ ...now, brakes }));
          }}
          onArrow={(side) => {
            setOwn((now) => ({ ...now, taps: [...now.taps, side] }));
          }}
        />
      </Animated.View>
    ) : null,
    sound: drives
      ? {
          on: sounds,
          toggle: () => {
            if (sounds) stopSpeaking();
            keepSound(!sounds);
            setSounds(!sounds);
          },
        }
      : undefined,
  };
}
