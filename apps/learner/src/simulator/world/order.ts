// Vem kör först? in the scene: everyone at the line while the learner gives
// the order, the drive in that order, and what a mistake leads to.
import {
  RightOfWay,
  isLongRoad,
  learner,
  momentsAt,
  momentsAtTheLine,
  playMistake,
  playOrder,
  type Duty,
  type Moment,
  type Playback,
  type Waiting,
} from '@teoriproffs/simulator';
import * as THREE from 'three';

import { wholeOf, type Part } from '../fromAbove';

import type { Act } from './act';
import type { Label } from './labels';
import { marksOf } from './marks';
import { labelsOver } from './over';
import type { StageProps } from './stage';

/** Whether everyone stands at the line. A still picture of the right order shows where they have come instead. */
const atTheLine = ({ phase, still }: StageProps): boolean =>
  phase === 'ask' || (phase === 'solved' && !still);

/** A drive in the order that the learner gave: to the end when the rules allow it, and otherwise until two almost touch. */
interface Drive {
  readonly play: Playback;
  readonly mistake: Duty | undefined;
}

export class OrderAct implements Act {
  readonly cast: readonly Waiting[];
  readonly marks = new THREE.Group();
  readonly part: Part;
  readonly under = 0;
  now: readonly Moment[];
  private readonly task: RightOfWay;
  /** Those whom the learner waits for, and how far each has come when it is out of the way. */
  private readonly waitedFor: ReadonlyMap<string, number>;
  private readonly onEnd: () => void;
  private props: StageProps;
  private drive: Drive | null = null;
  /** What stands over the scene, until the app says something else. */
  private stands: readonly Label[] | null = null;
  /** Seconds into the drive. */
  private time = 0;
  private ended = false;

  /** `onEnd` is called when everyone has driven, or two almost touch. */
  constructor(props: StageProps, onEnd: () => void) {
    const { place } = props.scene;
    if (isLongRoad(place)) throw new Error('Nobody waits for others at a line on a long road.');
    const task = new RightOfWay({ ...props.scene, place });
    this.task = task;
    this.cast = task.waiting;
    this.waitedFor = new Map(
      task.duties.filter(({ who }) => who === learner).map((duty) => [duty.to, task.clears(duty)]),
    );
    this.part = wholeOf(place);
    this.now = momentsAtTheLine(task);
    this.onEnd = onEnd;
    this.props = props;
    // The app may be in the middle of an answer, when the phone had lost the scene.
    this.enter();
  }

  get drives(): boolean {
    return this.props.phase === 'drive' && !this.props.holds;
  }

  get right(): boolean {
    const { phase } = this.props;
    return phase === 'solved' || (phase === 'drive' && this.driven().mistake === undefined);
  }

  follow(props: StageProps): void {
    const before = this.props;
    this.props = props;
    this.stands = null;
    if (props.order.join() !== before.order.join()) {
      this.drive = null;
      // The drive is worked out while the learner looks at the last number, and not when Kör is pressed.
      if (props.order.length === this.cast.length) {
        setTimeout(() => {
          if (this.props.order.join() === props.order.join()) this.driven();
        }, 60);
      }
    }
    if (props.phase !== before.phase || props.run !== before.run) this.enter();
  }

  /** Begins a phase: how far everyone has driven, and the marks where two almost touch. */
  private enter(): void {
    const { props, marks } = this;
    marks.clear();
    this.ended = false;
    this.time = 0;
    if (atTheLine(props)) return;
    const { play, mistake } = this.driven();
    const almost = props.phase === 'mistake';
    if (almost || props.still) this.time = play.seconds;
    if (!almost || mistake === undefined) return;
    const [waits, first] = [mistake.who, mistake.to].map((id) =>
      this.cast.findIndex((mover) => mover.id === id),
    ) as [number, number];
    marks.add(
      marksOf(this.cast[waits]!, this.cast[first]!, [play.movers[waits]!, play.movers[first]!]),
    );
  }

  private driven(): Drive {
    if (this.drive === null) {
      const { task } = this;
      const { order } = this.props;
      const mistake = task.mistakeIn(order);
      const play = (mistake && playMistake(task, mistake)) ?? playOrder(task, order);
      this.drive = { play, mistake };
    }
    return this.drive;
  }

  works(): boolean {
    return false;
  }

  play(seconds: number): boolean {
    const { props, task } = this;
    if (atTheLine(props)) {
      const back = this.now.some(({ at }, index) => at !== this.cast[index]!.at);
      if (back) this.now = momentsAtTheLine(task);
      return back;
    }
    const { play } = this.driven();
    const before = this.time;
    if (this.drives) this.time = Math.min(play.seconds, before + seconds);
    this.now = momentsAt(play, this.time);
    if (props.phase === 'drive' && this.time >= play.seconds && !this.ended) {
      this.ended = true;
      this.onEnd();
    }
    return this.time !== before || seconds === 0;
  }

  /** The head turns to those who drive first, until they have passed (SWR-APP-356). */
  facing(): string | undefined {
    const { phase, order } = this.props;
    if (phase !== 'drive') return undefined;
    return order.find((id) => {
      const passed = this.waitedFor.get(id);
      const who = this.cast.findIndex((mover) => mover.id === id);
      const now = this.now[who];
      if (passed === undefined || now === undefined) return false;
      return !now.gone && now.at - this.cast[who]!.size.rear < passed;
    });
  }

  labels(): readonly Label[] {
    const { props, task } = this;
    const drives = props.phase === 'drive' || props.phase === 'mistake';
    return (this.stands ??= labelsOver(props, task, drives ? this.driven().mistake : undefined));
  }
}
