// The lanes of a road from the tags of the open map (EP-024): how many there are
// for each way along it, which of them only lead off it, on to it or into a turn,
// and where the line of the map lies among them. The tags are described at
// https://wiki.openstreetmap.org/wiki/Lanes and .../wiki/Key:placement.

type Tags = Readonly<Partial<Record<string, string>>>;

/** How a lane goes on that only leads off the road, and one that ends beside another. */
const leadsOff = /^(slight_|sharp_)?(left|right)$|^exit/u;

/**
 * Eight numbers for the file of the phone: how many lanes, how many of them that
 * lead on, off or into a turn at the right and at the left, and how many halves of
 * a lane lie to the right of the line, first for the way that the road is written
 * and then against it. Nothing where no way has more than one lane.
 */
export function lanesOf(
  tags: Tags,
  { oneWay, back }: { readonly oneWay: boolean; readonly back: boolean },
): readonly number[] | undefined {
  const all = whole(tags.lanes);
  if (oneWay) {
    if (all === undefined || all < 2) return undefined;
    const way = back ? 'backward' : 'forward';
    const turns = tags['turn:lanes'] ?? tags[`turn:lanes:${way}`];
    const line = tags.placement ?? tags[`placement:${way}`];
    const [right, left] = leadsAway(turns, all);
    return [all, right, left, halvesRight(line, all) ?? all, 0, 0, 0, 0];
  }
  // A road for both ways has as many lanes for each when the map says no more, and one in the middle is for nobody.
  const both = all !== undefined && all % 2 === 0 ? all / 2 : undefined;
  const [as, against] = [
    whole(tags['lanes:forward']) ?? rest(all, whole(tags['lanes:backward'])) ?? both,
    whole(tags['lanes:backward']) ?? rest(all, whole(tags['lanes:forward'])) ?? both,
  ];
  if (as === undefined || against === undefined || Math.max(as, against) < 2) return undefined;
  const told = (count: number, way: string): readonly number[] => {
    if (count < 2) return [0, 0, 0, 0];
    const [right, left] = leadsAway(tags[`turn:lanes:${way}`], count);
    const halves = halvesRight(tags[`placement:${way}`], count) ?? as + against;
    return [count, right, left, halves];
  };
  return [...told(as, 'forward'), ...told(against, 'backward')];
}

/** How many halves of a lane lie to the right of the line of the map. */
function halvesRight(placement: string | undefined, count: number): number | undefined {
  const [, side, number] = /^(left_of|middle_of|right_of):(\d+)$/u.exec(placement ?? '') ?? [];
  if (side === undefined || number === undefined) return undefined;
  const from = { left_of: 2, middle_of: 1, right_of: 0 }[side] ?? 0;
  const halves = 2 * (count - Number(number)) + from;
  return halves >= 0 && halves <= 2 * count ? halves : undefined;
}

/** How many lanes at the right and at the left do not go on with the road. */
function leadsAway(turns: string | undefined, count: number): readonly [number, number] {
  const lanes = turns?.split('|') ?? [];
  if (lanes.length !== count) return [0, 0];
  const isAside = lanes.map((lane) => {
    const goes = lane.split(';');
    return goes.every((one) => leadsOff.test(one));
  });
  // A lane that ends at the right was one to join by. One that ends at the left is the lane in which others overtook.
  if (lanes.at(-1) === 'merge_to_left') isAside[count - 1] = true;
  const rest = isAside.lastIndexOf(false);
  if (rest < 0) return [0, 0];
  return [count - 1 - rest, isAside.indexOf(false)];
}

function whole(text: string | undefined): number | undefined {
  return /^[1-9]$/u.test(text ?? '') ? Number(text) : undefined;
}

const rest = (all: number | undefined, others: number | undefined): number | undefined =>
  all === undefined || others === undefined || others >= all ? undefined : all - others;
