// What the app says in a drive on a motorway: the teacher's lines, what one can
// do in the list, and what the teacher saw (SWR-APP-443, SWR-APP-444,
// SWR-APP-446, SWR-APP-447). The engine says what it is, and the interface
// texts have the words, as in a roundabout (driveWords.ts).
import type { SourceReference } from '@teoriproffs/content-schema';
import {
  asksForOnRoad,
  provisionOfRoadRemark,
  type MotorwayEvent,
  type RoadChoice,
  type RoadJudged,
  type RoadLine,
  type RoadSaying,
} from '@teoriproffs/simulator';
import type { TFunction } from 'i18next';

import { nameOf, type TeachersWords } from './driveWords';

/** The lines that a drive in a roundabout has too. */
const shared = ['driveOn', 'hadToSlow', 'hadToBrake', 'stop'] as const;
type Shared = (typeof shared)[number];
const isShared = (says: RoadSaying): says is Shared => shared.some((one) => one === says);

export class RoadWords implements TeachersWords {
  readonly asks: RoadLine;
  private readonly t: TFunction;

  constructor(t: TFunction, event: MotorwayEvent) {
    this.t = t;
    this.asks = asksForOnRoad(event);
  }

  line({ says, who }: RoadLine): string {
    const { t } = this;
    // Whoever had to brake stands first in the sentence, and everyone else inside it.
    if (isShared(says)) {
      return t(
        `simulator.driving.says.${says}`,
        who === undefined ? {} : { who: nameOf(t, who, 'names') },
      );
    }
    return t(
      `simulator.driving.road.says.${says}`,
      who === undefined ? {} : { who: nameOf(t, who, 'inside') },
    );
  }

  decides({ decides }: { readonly decides: MotorwayEvent }): string {
    return this.t(`simulator.driving.road.decides.${decides}`);
  }

  choice(choice: RoadChoice): string {
    return this.t(`simulator.driving.road.choices.${choice}`);
  }

  saw(seen: RoadJudged): string {
    const { t } = this;
    const { who } = seen;
    const named =
      who === undefined ? {} : { who: nameOf(t, who, 'names'), inside: nameOf(t, who, 'inside') };
    switch (seen.subject) {
      case 'speed':
        return t(`simulator.driving.road.saw.speed.${seen.why}`);
      case 'lane':
        return t(`simulator.driving.road.saw.lane.${seen.why}`, named);
      case 'distance':
        return t(`simulator.driving.road.saw.distance.${seen.why}`, named);
      case 'signals':
        return t(`simulator.driving.road.saw.signals.${seen.why}`);
      case 'flow':
        return t(`simulator.driving.road.saw.flow.${seen.why}`, named);
      case 'exit':
        return t(`simulator.driving.road.saw.exit.${seen.why}`);
    }
  }

  source(seen: RoadJudged): SourceReference | undefined {
    return provisionOfRoadRemark(seen);
  }
}
