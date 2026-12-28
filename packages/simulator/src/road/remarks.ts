// What the teacher beside the learner sees in a drive on a road, and the
// provision behind it. The app has the words.
import { trafikforordningen, vagmarkesforordningen, type CitedProvision } from '../provisions.ts';
import type { Grade } from '../teacher.ts';

import { isLeftTurn, isOnCountryRoad, type CountryEvent, type RoadEvent } from './events.ts';

/**
 * What the teacher judges: the speed, the lane, the distance, the turn signals,
 * the traffic and the exit, and on a country road also how one drives past
 * somebody, turns left, drives over a railway and where there are animals.
 */
export type RoadSubject = RoadRemark['subject'];

/** What the teacher saw of a subject. */
export type RoadRemark =
  | {
      readonly subject: 'speed';
      readonly why:
        | 'theirs'
        | 'slow'
        | 'inExit'
        | 'early'
        | 'sign'
        /** Before the sharp bend, too fast in it, and slowing down when one is in it already. */
        | 'beforeBend'
        | 'bend'
        | 'inBend'
        /** The new speed at the sign of the village, or too fast past it. */
        | 'atSign'
        | 'pastSign'
        /** Too fast to turn off at a corner. */
        | 'corner';
    }
  | {
      readonly subject: 'lane';
      readonly why: 'room' | 'back' | 'cutIn' | 'held' | 'beside' | 'ended' | 'stayed' | 'never';
    }
  | {
      readonly subject: 'distance';
      /** `longer` is a longer distance ahead, because somebody drives close behind. */
      readonly why: 'kept' | 'longer' | 'close' | 'braked';
    }
  | { readonly subject: 'signals'; readonly why: 'inTime' | 'late' | 'told' }
  | {
      readonly subject: 'flow';
      readonly why:
        | 'madeRoom'
        | 'kept'
        | 'noRoom'
        | 'slowed'
        | 'lingered'
        /** Stood on the motorway, or on another road although it was free. */
        | 'stood'
        | 'stoodFree'
        /** Slowed down softly, or braked hard, for somebody whom one saw in time. */
        | 'soft'
        | 'hard';
    }
  | { readonly subject: 'exit'; readonly why: 'asked' | 'late' | 'missed' | 'other' }
  | {
      readonly subject: 'passing';
      /**
       * Past somebody when it was free, or behind them until they were gone;
       * back too late for who came towards; wanted out before somebody; the
       * teacher had to take the car out of the way; and never drove past
       * although it was free for long.
       */
      readonly why:
        | 'free'
        | 'waited'
        | 'tight'
        | 'held'
        | 'saved'
        | 'stayed'
        /** Waited until the line was broken, or wanted out where it is whole or is so soon. */
        | 'afterLine'
        | 'line'
        /** Let somebody behind drive past first, or wanted out when they had begun. */
        | 'letFirst'
        | 'behind'
        /** Stayed behind somebody who turned left, or wanted past them. */
        | 'stayedBehind'
        | 'turns'
        /** Did not speed up while somebody drove past, or did. */
        | 'letPast'
        | 'spedUp';
    }
  | {
      readonly subject: 'turn';
      readonly why:
        /** Turned left when nobody came, let those who came towards go first, or waited until one saw behind the lorry. */
        | 'free'
        | 'waited'
        | 'looked'
        /** Let somebody drive past from behind first, or drove on in place of stopping a queue. */
        | 'letPast'
        | 'droveOn'
        /** Somebody who came had to brake, or the teacher braked for who came towards or from behind. */
        | 'tight'
        | 'braked'
        | 'behind'
        /** Stopped a queue on the road, or never turned although one could. */
        | 'queue'
        | 'missed';
    }
  | {
      readonly subject: 'rails';
      /**
       * Waited for the lights, slowed down to look, or waited for room behind
       * the rails; came too fast to stop, so that the teacher had to brake or
       * would have had to; and drove before it was over, or without room.
       */
      readonly why: 'waited' | 'slowed' | 'room' | 'fast' | 'braked' | 'early' | 'noRoom';
    }
  | {
      readonly subject: 'animal';
      /** Slowed down and waited for more of them; held the speed; went on too soon; and the teacher braked. */
      readonly why: 'waited' | 'fast' | 'early' | 'braked';
    };

/** A remark with its grade, and the moment and the road user that it is about. */
export type RoadJudged = RoadRemark & {
  readonly grade: Grade;
  /** When it was, in seconds from the start of the drive. What went well has no moment. */
  readonly at?: number;
  readonly who?: string;
};

/** The sign with the highest speed, C31. */
const signs = vagmarkesforordningen('2 kap. 8 §');

const onMotorway: readonly CitedProvision[] = [
  ...[
    '3 kap. 2 §',
    '3 kap. 16 §',
    '3 kap. 23 §',
    '3 kap. 37 §',
    '3 kap. 43 §',
    '3 kap. 65 §',
    '9 kap. 1 §',
  ].map(trafikforordningen),
  signs,
];
/** What every drive on a country road can be about, whatever happens there. */
const onCountryRoad = [
  '3 kap. 2 §',
  '3 kap. 11 §',
  '3 kap. 16 §',
  '3 kap. 36 §',
  '3 kap. 37 §',
  '3 kap. 43 §',
  '3 kap. 65 §',
].map(trafikforordningen);
/** Whoever turns left hinders nobody who comes towards, and nobody behind (3 kap. 24 and 26 §§). */
const towardsYou = trafikforordningen('3 kap. 24 §');
const behindYou = trafikforordningen('3 kap. 26 §');
const inTime = trafikforordningen('3 kap. 15 §');
const onLeftTurn: readonly CitedProvision[] = [
  trafikforordningen('3 kap. 2 §'),
  inTime,
  trafikforordningen('3 kap. 16 §'),
  towardsYou,
  behindYou,
  trafikforordningen('3 kap. 65 §'),
];
const overRails = trafikforordningen('2 kap. 7 §');
/** Nobody drives past when somebody behind has begun to, or to the left of somebody who goes there. */
const notNow = trafikforordningen('3 kap. 32 §');
/** What it is about besides, by what happens there. */
const own: Readonly<Partial<Record<CountryEvent, CitedProvision>>> = {
  bend: inTime,
  village: signs,
  barriers: overRails,
  queueAtRails: overRails,
  openRails: overRails,
  deer: trafikforordningen('3 kap. 14 §'),
  passedFirst: notNow,
  turnsLeft: notNow,
  overtaken: trafikforordningen('3 kap. 38 §'),
};

/** Every provision that the teacher can name in a drive on a road. */
export function provisionsOnRoad(event: RoadEvent): readonly CitedProvision[] {
  if (!isOnCountryRoad(event)) return onMotorway;
  if (isLeftTurn(event)) return onLeftTurn;
  const { [event]: one } = own;
  // Whoever is driven past can want out themselves then.
  const more = one === undefined ? [] : event === 'overtaken' ? [notNow, one] : [one];
  return [...onCountryRoad, ...more];
}

/**
 * The provision behind a remark. To drive past the exit, or off by another one,
 * breaks none, and neither does it to stay behind somebody slow or to drive on
 * where one could turn.
 */
export function provisionOfRoadRemark(remark: RoadRemark): CitedProvision | undefined {
  switch (remark.subject) {
    case 'speed':
      return ofSpeed(remark.why);
    case 'lane':
      if (remark.why === 'ended') return trafikforordningen('3 kap. 23 §');
      if (remark.why === 'never') return undefined;
      return trafikforordningen(
        remark.why === 'back' || remark.why === 'stayed' ? '3 kap. 37 §' : '3 kap. 43 §',
      );
    case 'distance':
      return trafikforordningen('3 kap. 2 §');
    case 'signals':
      return trafikforordningen('3 kap. 65 §');
    case 'flow':
      // Nobody stops on a motorway. On any other road one hinders the others.
      if (remark.why === 'stood') return trafikforordningen('9 kap. 1 §');
      return trafikforordningen(
        remark.why === 'madeRoom' || remark.why === 'noRoom' ? '3 kap. 43 §' : '3 kap. 16 §',
      );
    case 'exit':
      return remark.why === 'late' || remark.why === 'asked'
        ? trafikforordningen('3 kap. 23 §')
        : undefined;
    case 'passing':
      return ofPassing(remark.why);
    case 'turn':
      return ofTurn(remark.why);
    case 'rails':
      return trafikforordningen('2 kap. 7 §');
    case 'animal':
      return trafikforordningen('3 kap. 14 §');
  }
}

function ofPassing(
  why: (RoadRemark & { readonly subject: 'passing' })['why'],
): CitedProvision | undefined {
  switch (why) {
    case 'stayed':
      return undefined;
    case 'afterLine':
    case 'line':
      return trafikforordningen('3 kap. 11 §');
    case 'letFirst':
    case 'behind':
    case 'stayedBehind':
    case 'turns':
      return notNow;
    case 'letPast':
    case 'spedUp':
      return trafikforordningen('3 kap. 38 §');
    case 'free':
    case 'waited':
    case 'tight':
    case 'held':
    case 'saved':
      return trafikforordningen('3 kap. 36 §');
  }
}

function ofTurn(
  why: (RoadRemark & { readonly subject: 'turn' })['why'],
): CitedProvision | undefined {
  switch (why) {
    case 'missed':
      return undefined;
    case 'free':
    case 'waited':
    case 'looked':
    case 'tight':
    case 'braked':
      return towardsYou;
    case 'letPast':
    case 'behind':
    case 'droveOn':
    case 'queue':
      return behindYou;
  }
}

function ofSpeed(why: (RoadRemark & { readonly subject: 'speed' })['why']): CitedProvision {
  switch (why) {
    case 'sign':
    case 'atSign':
    case 'pastSign':
      return signs;
    // Whoever brakes on the motorway itself hinders those behind.
    case 'early':
      return trafikforordningen('3 kap. 16 §');
    case 'beforeBend':
    case 'bend':
    case 'inBend':
    case 'corner':
      return inTime;
    case 'theirs':
    case 'slow':
    case 'inExit':
      return trafikforordningen('3 kap. 23 §');
  }
}
