// The main kinds of what a drive has, with their types under them (EP-024). One
// has first gone through a roundabout, and then it had one lane or two (the PO,
// 2026-12-28). The ways on to a road and off it are a kind of their own, because
// nobody looked for them under the motorway (the PO, 2026-12-30).
import type { MomentKind, Tally } from './lessons';

/** In the order of the page. */
export const groups = [
  { id: 'speed', types: ['speed'] },
  { id: 'braking', types: ['braking'] },
  { id: 'rings', types: ['ring', 'ringTwo', 'ringSmall'] },
  { id: 'crossings', types: ['rightHand', 'tRight', 'giveWay', 'stop', 'signals', 'mainRoad'] },
  { id: 'turns', types: ['right', 'left'] },
  { id: 'lanes', types: ['changesLane'] },
  { id: 'slips', types: ['joins', 'leaves'] },
  { id: 'great', types: ['motorway', 'motorwayEnds'] },
  { id: 'people', types: ['walkers', 'cyclists'] },
  { id: 'rail', types: ['rail'] },
  { id: 'along', types: ['busStop', 'hump', 'camera', 'park'] },
] as const satisfies readonly { readonly id: string; readonly types: readonly MomentKind[] }[];
export type GroupId = (typeof groups)[number]['id'];

const groupOf = new Map<MomentKind, GroupId>(
  groups.flatMap(({ id, types }) => types.map((kind) => [kind, id] as const)),
);

/** Whether a moment is of a main kind. */
export const isIn = (group: GroupId, kind: MomentKind): boolean => groupOf.get(kind) === group;

/** The moments under their main kinds. */
export function grouped<One extends Pick<Tally, 'kind'>>(
  moments: readonly One[],
): readonly { readonly id: GroupId; readonly moments: readonly [One, ...One[]] }[] {
  return groups.flatMap(({ id }) => {
    const [first, ...others] = moments.filter(({ kind }) => isIn(id, kind));
    return first === undefined ? [] : [{ id, moments: [first, ...others] as const }];
  });
}
