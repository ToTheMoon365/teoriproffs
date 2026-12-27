/**
 * The interface texts of the learner app that wait for their translation: new
 * texts are written in Swedish only for now, as the PO asked (D-219). Until
 * then the app shows them in Swedish in every language. WP-180 translates them
 * and empties this list, before the first build of the pilot.
 *
 * Each entry is a text, or a group of texts.
 */
export const waitingForTranslation: readonly string[] = [
  'freeVersion.situations',
  'home.doors.simKnown',
  'home.doors.simSolved',
  'lock.situations',
  'purchase.goOn.sim',
  'purchase.part.sim',
  'simulator.count',
  'simulator.driving',
  'simulator.end',
  'simulator.exits',
  'simulator.freeToTry',
  'simulator.inside.tractor',
  'simulator.introduction',
  'simulator.marks.roundabout',
  'simulator.mistakes.roundabout',
  'simulator.names.tractor',
  'simulator.none',
  'simulator.page',
  'simulator.place',
  'simulator.reasons.inTheRing',
  'simulator.reasons.roundabout',
  'simulator.ringClues',
  'simulator.ringWays',
  'simulator.round',
  'simulator.states',
  'simulator.tally',
  'simulator.unlockAll',
];
