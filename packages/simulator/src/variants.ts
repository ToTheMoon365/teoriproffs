// The same situation with others in it. Who got a situation wrong meets it
// again, and then the rule should be what helps, and not the memory of a
// picture (SYS-187). Everyone keeps its road and its way, so the rules stay the
// same, and with them what there is to learn.
import {
  isRoundabout,
  turnOf,
  type Place,
  type RoadUser,
  type RoadUserKind,
  type RoundaboutPlace,
} from './scene.ts';

/** The vehicles that can take each other's place. A cyclist stays, because the situation is about one. */
const vehicles = ['taxi', 'truck', 'bus'] as const satisfies readonly RoadUserKind[];
type Vehicle = (typeof vehicles)[number];

const isVehicle = (kind: RoadUserKind): kind is Vehicle =>
  (vehicles as readonly RoadUserKind[]).includes(kind);

/** What the variants of a situation need to know of it. */
interface Situation {
  readonly place: Place | RoundaboutPlace;
  readonly roadUsers: readonly RoadUser[];
}

/**
 * Whether a bus can go the way of a road user. A crossing is too tight for its
 * turn, so there it only drives straight on. In a roundabout only the first
 * road out is too tight.
 */
const busFits = (place: Situation['place'], user: RoadUser): boolean =>
  isRoundabout(place) ? turnOf(user) !== 'right' : turnOf(user) === 'straight';

/** Whether a long vehicle that waits at its line would stand where one walks or cycles over the road. */
export const standsWhereOneWalks = (place: Situation['place'], { from }: RoadUser): boolean =>
  !isRoundabout(place) && [...(place.walks ?? []), ...(place.cycles ?? [])].includes(from);

const fits = (kind: Vehicle, place: Situation['place'], user: RoadUser): boolean =>
  kind === 'taxi' ||
  (!standsWhereOneWalks(place, user) && (kind === 'truck' || busFits(place, user)));

/** Every way to give some road users a vehicle each, all of them different. */
function castings(
  place: Situation['place'],
  users: readonly RoadUser[],
  left: readonly Vehicle[] = vehicles,
): Vehicle[][] {
  const [user, ...others] = users;
  if (user === undefined) return [[]];
  return left
    .filter((kind) => fits(kind, place, user))
    .flatMap((kind) =>
      castings(
        place,
        others,
        left.filter((vehicle) => vehicle !== kind),
      ).map((rest) => [kind, ...rest]),
    );
}

/**
 * The situation with other vehicles and with the houses and the gardens turned,
 * from the one that differs the most. A situation with nobody to change, such
 * as one with a cyclist alone, has one variant, in which only the houses and
 * the gardens differ. An ID follows its kind, as in the content.
 */
export function variantsOf<One extends Situation>(situation: One): One[] {
  const { place, roadUsers } = situation;
  const changing = roadUsers.filter(({ kind }) => isVehicle(kind));
  const changes = (casting: readonly Vehicle[]): number =>
    casting.filter((kind, index) => kind !== changing[index]?.kind).length;
  const others = castings(place, changing)
    .filter((casting) => changes(casting) > 0)
    .sort((one, other) => changes(other) - changes(one));
  return (others.length === 0 ? [changing.map(({ kind }) => kind)] : others).map(
    (casting, index) => ({
      ...situation,
      place: { ...place, turned: (place.turned + 1 + (index % 3)) % 4 },
      roadUsers: roadUsers.map((user) => {
        const kind = casting[changing.indexOf(user)];
        return kind === undefined ? user : { ...user, id: kind, kind };
      }),
    }),
  );
}
