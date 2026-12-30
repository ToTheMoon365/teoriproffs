// Where the signs stand on the map of a drive (EP-024).
import { describe, expect, test } from '@jest/globals';

import { Track as Way } from '../../../simulator/world/round/track';
import { must } from '../../../test/must';
import { noAnswers } from '../../record/answers';
import { follow, judged } from '../round';
import { stopsOf } from '../stops';

import { isRing, isSlip, spotOf, standOf } from './stand';
import { wideBends } from './tour';
import { trackOf } from './trackOf';

const round = judged(follow(undefined), noAnswers);
const track = trackOf(round, 'example');
const way = new Way(track.ways, wideBends);
const stops = stopsOf(round);
const rings = stops.filter(isRing);
/** How far beside the way the signs stand if they may, in metres, as from near by. */
const beside = 2.4;

describe('TC-APP-468 the sign of a roundabout', () => {
  test('stands in the middle of its island, and the car passes it where it drives in', () => {
    // With one lane or with two, each of them has its sign.
    expect(rings).toHaveLength(track.rings.length);
    expect(rings.map(({ picture }) => picture)).toContain('ringTwo');
    rings.forEach((stop) => {
      const ring = must(
        // Its sign can tell of a crossing just before it too.
        track.rings.find(
          ({ begins, ends }) => stop.along >= begins - 30 && stop.along <= ends + 30,
        ),
      );
      const stand = standOf(stop, way, track);
      expect(spotOf(stand, beside)).toEqual([...ring.middle]);
      expect(stand.along).toBeCloseTo(way.on(ring.way, ring.begins));
      expect(stand.island).toBeCloseTo(ring.radius - ring.wide / 2);
    });
  });

  test('stands beside the way where the map has only a point', () => {
    const [stop] = rings;
    const { island, least } = standOf(must(stop), way, { lanes: [], rings: [], slips: [] });
    expect([island, least]).toEqual([undefined, 0]);
  });
});

describe('TC-APP-460 the signs where one sees the lanes', () => {
  test('stand outside the asphalt, on the right, and on the left what is about the car', () => {
    const road = must(track.lanes[0]);
    const along = (road.from + road.to) / 2;
    const at = way.on(road.way, along);
    const right = (picture: 'walkers' | 'braking' | 'limit-60', practise = false) => {
      const stand = standOf({ picture, practise, way: road.way, along }, way, track);
      const [x, y] = spotOf(stand, beside);
      const [one, other] = [way.beside(at, 0), way.beside(at, 1)];
      return (x - one.x) * (other.x - one.x) + (y - one.y) * (other.y - one.y);
    };
    const edge = (road.halves / 2) * 3.5;
    expect(right('walkers')).toBeGreaterThan(edge + 1);
    expect(right('limit-60')).toBeGreaterThan(edge + 1);
    // They drove too fast there, or braked hard.
    expect(right('limit-60', true)).toBeLessThan(edge - road.count * 3.5 - 1);
    expect(right('braking', true)).toBeLessThan(edge - road.count * 3.5 - 1);
  });
});

describe('TC-APP-475 the sign of a slip road', () => {
  test('stands to the right of the lane, outside the asphalt', () => {
    const slips = stops.filter(isSlip);
    expect(slips).toHaveLength(track.slips.length);
    for (const stop of slips) {
      const slip = must(track.slips.find(({ along }) => Math.abs(along - stop.along) < 1));
      const [, edge] = must(slip.lane.find(([at]) => at >= stop.along) ?? slip.lane.at(-1));
      const stand = standOf(stop, way, track);
      const at = way.on(stop.way, stop.along);
      const [x, y] = spotOf(stand, beside);
      const [one, other] = [way.beside(at, 0), way.beside(at, 1)];
      const right = (x - one.x) * (other.x - one.x) + (y - one.y) * (other.y - one.y);
      expect(right).toBeGreaterThan(edge + 1);
    }
  });
});
