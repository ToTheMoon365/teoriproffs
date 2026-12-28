// The replay of one turn (EP-024). First its chapters: what the learner did,
// where they never looked, who could have been there, and how one does it. The
// scene plays them in one take (world/replay-chapters.ts). Then the learner
// drives the turn once more with looks of their own (world/replay-try.ts). The
// app shows the words and the chain over both.
import type { Look, LookTarget, RightTurn } from '@teoriproffs/simulator';

export interface Chapter {
  readonly id: 'yours' | 'signal' | 'missed' | 'someone' | 'teacher';
  /** Whose drive the scene shows: the learner's, the same with somebody there, or that of the teacher. */
  readonly drive: 'yours' | 'someone' | 'teacher';
  /** From and to which second of the drive, and for how long the chapter lasts. When the drive is shorter, its last picture stands. */
  readonly from: number;
  readonly to: number;
  readonly lasts: number;
  /** For how long time goes back at first, in seconds. */
  readonly back?: number;
  /** The looks that never came, when the chapter is about them. */
  readonly missed?: readonly LookTarget[];
  /** How far away the camera has come when it ends, where 1 is as usual, and how far round, in radians. */
  readonly far: number;
  readonly turn: number;
}

/**
 * Where the learner looked before the turn, and where one looks, in seconds. A
 * phone would have written down the first one. Here it is an example.
 */
export const looksOf: Readonly<Record<'yours' | 'teacher', readonly Look[]>> = {
  yours: [{ at: 'mirror', from: 3, until: 4 }],
  teacher: [
    { at: 'mirror', from: 2.4, until: 3.3 },
    { at: 'sideRight', from: 3.7, until: 4.6 },
    { at: 'blindRight', from: 4.9, until: 5.9 },
    // Just before the turn once more, because somebody may have come up since.
    { at: 'blindRight', from: 8.5, until: 9.5 },
  ],
};

export const chapters: readonly [Chapter, ...Chapter[]] = [
  { id: 'yours', drive: 'yours', from: 1.3, to: 5.6, lasts: 4.3, far: 1.05, turn: 0 },
  { id: 'signal', drive: 'yours', from: 5.6, to: 8.9, lasts: 3.5, far: 0.95, turn: 0.04 },
  {
    id: 'missed',
    drive: 'yours',
    from: 8.9,
    to: 8.9,
    lasts: 4.8,
    missed: ['sideRight', 'blindRight'],
    far: 0.8,
    turn: 0.12,
  },
  { id: 'someone', drive: 'someone', from: 8.9, to: 12, lasts: 5.4, far: 0.68, turn: 0.3 },
  {
    id: 'teacher',
    drive: 'teacher',
    from: 2,
    to: 16.6,
    lasts: 17,
    back: 2.4,
    far: 1.1,
    turn: 0,
  },
];

/** The links of the chain in their order, and how each one stands. */
export const chainLinks = ['mirror', 'side', 'blind', 'signal'] as const;
export type LinkState = 'waits' | 'done' | 'missed';

/** What stands over the scene. */
export type ReplayNames = Readonly<Record<'mirror' | 'side' | 'blind' | 'cyclist', string>>;

interface Orders {
  /** Another one for each time that it begins. */
  readonly run: number;
  readonly plays: boolean;
  readonly names: ReplayNames;
}
export interface StoryOrders extends Orders {
  readonly kind: 'story';
  /** Goes up by one each time that the learner goes to a chapter, and which one it is. */
  readonly jumps: number;
  readonly chapter: number;
}
export interface TryOrders extends Orders {
  readonly kind: 'try';
  /** What the learner looks at now, and whether they have put the turn signal on. */
  readonly look: LookTarget;
  readonly signals: boolean;
}
/** What the app says of a replay. */
export type ReplayOrders = StoryOrders | TryOrders;

export interface StoryState {
  readonly kind: 'story';
  readonly jumps: number;
  readonly chapter: number;
  readonly chain: readonly LinkState[];
  readonly over: boolean;
}
export interface TryState {
  readonly kind: 'try';
  readonly run: number;
  readonly chain: readonly LinkState[];
  /** Whether the learner's eyes have found the cyclist, and how the turn ended, once it has. */
  readonly knows: boolean;
  readonly ended?: RightTurn['ended'];
  /** Whether the scene has shown all that it has to say of the end. */
  readonly over: boolean;
}
/** How the learner's own turn went, once it is over. */
export type TryResult = 'whole' | 'noSignal' | 'almost' | 'stopped' | 'early';
export function resultOf({ ended, chain }: TryState): TryResult | undefined {
  if (ended === undefined) return undefined;
  const looked = chain.slice(0, 3).every((state) => state === 'done');
  // Who has looked at everything and still came too near looked long before the turn.
  if (ended === 'stopped') return looked ? 'early' : 'stopped';
  if (!looked) return 'almost';
  return chain[3] === 'done' ? 'whole' : 'noSignal';
}
/** What a replay has come to. */
export type ReplayState = StoryState | TryState;
