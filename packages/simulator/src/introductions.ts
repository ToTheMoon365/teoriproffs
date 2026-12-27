// The introductions: before an exercise the learner sees how one does it, step
// by step, and then tries it (SYS-241, SYS-282). Here is which situations have
// one, and what each of its steps rests on. How the steps are driven is told
// where each place has its engine (road/film.ts and ring-film.ts), and the app
// has the words.
import { trafikforordningen, vagmarkesforordningen, type CitedProvision } from './provisions.ts';
import { asksIn, type Asks, type RoadEvent } from './road/events.ts';

const by = (...sections: readonly string[]): readonly CitedProvision[] =>
  sections.map(trafikforordningen);

/** The steps of each introduction, in the order in which one does them, with the provisions that each one rests on. */
const steps = {
  /** On to the motorway from its slip road. */
  joinMotorway: {
    look: by('3 kap. 23 §'),
    speed: by('3 kap. 23 §'),
    signal: by('3 kap. 65 §'),
    shoulder: by('3 kap. 43 §'),
    gap: by('3 kap. 2 §', '3 kap. 23 §'),
  },
  /** Off it by the next exit. */
  leaveMotorway: {
    look: by('3 kap. 23 §'),
    signal: by('3 kap. 65 §'),
    shoulder: by('3 kap. 43 §'),
    over: by('3 kap. 16 §', '3 kap. 23 §'),
    brake: [vagmarkesforordningen('2 kap. 8 §')],
  },
  /** Past somebody slow, and back to the right lane. */
  passSlower: {
    look: by('3 kap. 2 §'),
    shoulder: by('3 kap. 43 §', '3 kap. 65 §'),
    pass: by('3 kap. 37 §'),
    mirror: by('3 kap. 37 §', '3 kap. 43 §'),
    back: by('3 kap. 37 §', '3 kap. 65 §'),
  },
  /** Over to the left lane, where somebody comes fast from behind. */
  changeLanes: {
    look: by('3 kap. 43 §'),
    wait: by('3 kap. 43 §'),
    shoulder: by('3 kap. 43 §', '3 kap. 65 §'),
    over: by('3 kap. 16 §', '3 kap. 43 §'),
  },
  /** Room for who comes on the slip road beside. */
  letIn: {
    look: by('3 kap. 43 §'),
    room: by('3 kap. 43 §'),
    comes: by('3 kap. 16 §', '3 kap. 43 §'),
    distance: by('3 kap. 2 §'),
  },
  /** Through a roundabout, straight on. */
  driveInRing: {
    slow: by('3 kap. 22 §'),
    wait: by('3 kap. 22 §'),
    enter: by('3 kap. 16 §', '3 kap. 22 §'),
    signal: by('3 kap. 65 §'),
    out: by('3 kap. 65 §'),
  },
} as const satisfies Readonly<Record<string, Readonly<Record<string, readonly CitedProvision[]>>>>;

/** What an introduction shows. */
export type Introduction = keyof typeof steps;
/** Those in which one drives on a long road. */
export type RoadIntroduction = Exclude<Introduction, 'driveInRing'>;
/** The steps of an introduction, or of any of them. */
export type IntroductionStep<Shown extends Introduction = Introduction> = Shown extends Introduction
  ? keyof (typeof steps)[Shown]
  : never;

export const introductions = Object.keys(steps) as readonly Introduction[];

/** The steps of an introduction, in their order. */
export const stepsOf = <Shown extends Introduction>(
  introduction: Shown,
): readonly IntroductionStep<Shown>[] =>
  Object.keys(steps[introduction]) as unknown as readonly IntroductionStep<Shown>[];

/** What a step of an introduction rests on. */
export const provisionsOfStep = <Shown extends Introduction>(
  introduction: Shown,
  step: IntroductionStep<Shown>,
): readonly CitedProvision[] => {
  const all: Readonly<Partial<Record<IntroductionStep, readonly CitedProvision[]>>> =
    steps[introduction];
  return all[step] ?? [];
};

const onRoad: Readonly<Partial<Record<Asks, RoadIntroduction>>> = {
  on: 'joinMotorway',
  off: 'leaveMotorway',
  pass: 'passSlower',
  over: 'changeLanes',
  along: 'letIn',
};
/** The introduction to what happens in a drive on a long road, when there is one. */
export const introductionTo = (event: RoadEvent): RoadIntroduction | undefined =>
  onRoad[asksIn(event)];
