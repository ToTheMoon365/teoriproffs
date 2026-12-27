// The introduction to an exercise (S36): before the learner tries something,
// the scene shows how one does it, step by step (SWR-APP-457 to SWR-APP-470).
// The film goes on in the scene, where the engine runs, and tells which step it
// has come to. Here are its words, its line of steps, and the way from step to
// step.
import { provisionsOfStep, type Introduction } from '@teoriproffs/simulator';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { stopSpeaking } from '../readAloud/speech';
import { readSpeed } from '../readAloud/speed';

import { FilmCover } from './FilmCover';
import { lastsOf, shotsOf, wordsOf } from './introduction';
import { IntroductionSheet } from './IntroductionSheet';
import { answers, noOrder, type Play, type PlayPage } from './play';
import type { RideOrders, RideState } from './ride';
import { StepLine } from './StepLine';
import { taskOf, type MetDrive } from './useSituationRound';
import { useTeacherVoice } from './useTeacherVoice';
import type { FilmOrders } from './world/film';

interface OwnFilm {
  readonly introduction: Introduction | undefined;
  /** Goes down by one each time that an introduction opens. The drives of the learner count upwards. */
  readonly run: number;
  readonly step: number;
  /** How many times the learner has gone to a step. */
  readonly jumps: number;
  /** How many times the learner has begun it once more after its end. */
  readonly again: number;
  readonly paused: boolean;
  readonly over: boolean;
  /** Whether the scene has stood there, so that the film has begun. */
  readonly begun: boolean;
  /** For how long each step lasts, once the scene has said it. */
  readonly lasts?: readonly number[];
}

const begin = (introduction: Introduction | undefined, run: number): OwnFilm => ({
  introduction,
  run,
  step: 0,
  jumps: 0,
  again: 0,
  paused: false,
  over: false,
  begun: false,
});

const nothing = answers(() => undefined);

/**
 * The introduction to a situation, or undefined when none is on the page.
 *
 * @param onTry The learner has seen it, or goes past it, and tries it now.
 */
export function useIntroductionPlay(
  introduction: Introduction | undefined,
  situation: MetDrive | undefined,
  page: PlayPage,
  onTry: () => void,
): Play | undefined {
  const { t } = useTranslation();
  const [kept, setOwn] = useState(() => begin(introduction, -1));
  const [speed] = useState(readSpeed);
  const fresh = kept.introduction === introduction ? kept : begin(introduction, kept.run - 1);
  const own = page.open && !fresh.begun ? { ...fresh, begun: true } : fresh;
  if (own !== kept) setOwn(own);
  const { run, step, jumps, again, paused, over, begun, lasts } = own;
  const { list, sound } = page;
  const words = introduction === undefined ? [] : wordsOf(t, introduction);
  const now = words[step];
  const end =
    introduction === undefined
      ? undefined
      : {
          title: t('simulator.introduction.yourTurn'),
          text: t(`simulator.introduction.${introduction}.yourTurn`),
        };
  const says = over ? end : now;
  useTeacherVoice(
    begun && !list && sound.on && says !== undefined ? `${says.title}. ${says.text}` : undefined,
    run,
    false,
  );
  if (
    introduction === undefined ||
    situation === undefined ||
    now === undefined ||
    end === undefined
  ) {
    return undefined;
  }

  const film: FilmOrders = {
    shows: introduction,
    lasts: lastsOf(introduction, words, speed),
    jumps,
    step: over ? words.length : step,
    plays: page.open && !paused,
    marks: {
      gap: t('simulator.introduction.marks.gap'),
      mirror: t('simulator.introduction.marks.mirror'),
      side: t('simulator.introduction.marks.side'),
      blind: t('simulator.introduction.marks.blind'),
    },
  };
  const orders: RideOrders = {
    run,
    task: taskOf(situation),
    seed: situation.seed,
    help: situation.help,
    pressed: false,
    brakes: false,
    taps: [],
    list,
    film,
  };

  /** The scene says which step the film has come to. */
  function follow({ run: told, film: state }: RideState) {
    // In the list the learner goes from step to step, and nothing goes on by itself.
    if (list || told !== run || state?.jumps !== jumps) return;
    setOwn((before) =>
      before.run === told && before.jumps === state.jumps
        ? { ...before, step: state.step, over: state.over, lasts: state.lasts }
        : before,
    );
  }

  /** Goes to a step, or to the end after the last one. */
  function go(to: number, times = again) {
    const last = words.length - 1;
    setOwn({
      ...own,
      step: Math.min(Math.max(to, 0), last),
      over: to > last,
      jumps: jumps + 1,
      again: times,
      paused: false,
    });
  }

  function leave() {
    stopSpeaking();
    onTry();
  }

  return {
    world: {
      ...noOrder,
      drive: { ...orders, sounds: sound.on },
      onPick: nothing,
      onPlayed: nothing,
      onDrive: answers(follow),
    },
    up: true,
    tone: 'plain',
    spoken: over ? [end.title, end.text] : [now.title, now.text],
    view: shotsOf[introduction][now.id].view,
    top: (
      <StepLine
        count={words.length}
        step={step}
        over={over}
        lasts={lasts?.[step]}
        plays={page.open && !paused && !over && !list}
        jumps={jumps}
        still={list}
      />
    ),
    cover:
      list || over ? null : (
        <FilmCover
          paused={paused}
          bottom={page.covered}
          onPress={() => {
            if (!paused) stopSpeaking();
            setOwn({ ...own, paused: !paused });
          }}
        />
      ),
    sound: list ? undefined : sound,
    sheet: (
      <IntroductionSheet
        key={run}
        steps={words.map((each) => ({
          ...each,
          sources: provisionsOfStep(introduction, each.id),
        }))}
        end={end}
        at={over ? words.length : step}
        again={again}
        provisions={page.provisions}
        onLaw={page.onLaw}
        onSkip={leave}
        onGo={go}
        onAgain={() => {
          go(0, again + 1);
        }}
      />
    ),
  };
}
