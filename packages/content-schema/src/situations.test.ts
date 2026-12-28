import * as simulator from '@teoriproffs/simulator';
import {
  countryEvents,
  isRoundabout,
  motorwayEvents,
  ordersOf,
  provisionOf,
  provisionOfRemark,
  provisionsOnRoad,
  walkedWays,
  type CitedProvision,
  type RoadEvent,
  type YieldRule,
} from '@teoriproffs/simulator';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { crossings } from '../../simulator/test/crossings.ts';
import { roundabouts } from '../../simulator/test/roundabouts.ts';
import { approvedSituation, changed, passedRecords, removed, source } from './fixtures.ts';
import { formatProblem, formatSourceReference, validateContent } from './index.ts';

// The engine plays every crossing that the schema allows without a fault, so
// what the check does with a faulty playback is told to it here.
vi.mock('@teoriproffs/simulator', { spy: true });

afterEach(() => {
  vi.mocked(simulator.playOrder).mockReset();
  vi.mocked(simulator.showsWhy).mockReset();
});

/** The problems of a content file, as the content build prints them. */
function problemsOf(input: unknown): string[] {
  return validateContent(input).problems.map(formatProblem);
}

/** A situation in the state approved in which the learner drives, which cites those provisions. */
function drivenSituation(scene: object, sources: readonly CitedProvision[]): object {
  const { order, roadUsers, ...fields } = approvedSituation() as Record<string, unknown>;
  expect([order, roadUsers]).not.toContain(undefined);
  return { ...fields, sources, verifications: passedRecords(1, [...sources]), ...scene };
}

/** A situation in the state approved with another scene, which cites the provisions of some rules. */
function situationWith(scene: object, rules: readonly YieldRule[]): object {
  const sources = rules.map((rule) => provisionOf[rule]);
  return {
    ...approvedSituation(),
    ...scene,
    sources,
    verifications: passedRecords(1, sources),
  };
}

describe('traffic situations', () => {
  it('TC-CMS-040 accepts a complete situation, and names each field that a copy lacks', () => {
    expect(problemsOf(approvedSituation())).toEqual([]);
    for (const field of ['knowledgePoint', 'task', 'summary', 'place', 'roadUsers']) {
      expect(problemsOf(removed(approvedSituation(), field)).at(0)).toMatch(
        new RegExp(`^situation-1: ${field}: .*\\(SWR-CMS-067\\)$`),
      );
    }
    expect(problemsOf(removed(approvedSituation(), 'order'))).toEqual([
      'situation-1: order: is required (SWR-CMS-068)',
    ]);
    for (const field of ['exercise', 'number']) {
      expect(problemsOf(removed(approvedSituation(), field))).toEqual([
        `situation-1: ${field}: is required (SWR-CMS-077)`,
      ]);
    }
    expect(problemsOf(changed(approvedSituation(), ['number'], 0))).toEqual([
      'situation-1: number: must be 1 or more (SWR-CMS-077)',
    ]);
    // Daylight and dry weather go without saying.
    const { content } = validateContent(removed(removed(approvedSituation(), 'light'), 'weather'));
    expect(content).toMatchObject({ light: 'day', weather: 'dry' });
  });

  it('TC-CMS-040 names a road user that the app could not draw or name', () => {
    const roadUsers = (index: number, field: string, value: string): unknown =>
      changed(approvedSituation(), ['roadUsers', index, field], value);
    expect(problemsOf(roadUsers(1, 'from', 'up'))[0]).toMatch(
      /^situation-1: roadUsers\[1\]\.from: .*\(SWR-CMS-067\)$/,
    );
    expect(problemsOf(roadUsers(1, 'from', 'west'))).toContain(
      'situation-1: roadUsers: has two road users who come from the west (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(1, 'to', 'east'))).toContain(
      'situation-1: roadUsers: has taxi leave by the east, where it came from (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(1, 'kind', 'truck'))).toContain(
      'situation-1: roadUsers: has two of the kind truck, which the texts cannot tell apart (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(1, 'kind', 'car'))).toContain(
      'situation-1: roadUsers: has taxi of the kind car, but only the learner has a car (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(0, 'id', 'me'))).toContain(
      "situation-1: roadUsers: lacks you, the learner's own car (SWR-CMS-067)",
    );
    const turned = changed(
      changed(approvedSituation(), ['roadUsers', 0, 'from'], 'north'),
      ['roadUsers', 0, 'to'],
      'south',
    );
    expect(problemsOf(turned)).toContain(
      'situation-1: roadUsers: has you come from the north, but the learner comes from the south (SWR-CMS-067)',
    );
  });

  it('TC-CMS-040 requires the order to have each road user once, and the sentence in every language', () => {
    for (const order of [
      ['taxi', 'you'],
      ['taxi', 'you', 'you'],
      ['taxi', 'you', 'bus'],
    ]) {
      expect(problemsOf(changed(approvedSituation(), ['order'], order))).toEqual([
        'situation-1: order: does not have each road user once (SWR-CMS-068)',
      ]);
    }
    const verified = changed(approvedSituation(), ['state'], 'verified');
    expect(problemsOf(removed(verified, 'summary', 'so'))).toEqual([
      'situation-1: summary.so: the scene in one sentence lacks Somali (SWR-CMS-013)',
    ]);
    const draft = changed(approvedSituation(), ['state'], 'draft');
    expect(problemsOf(removed(draft, 'summary', 'so'))).toEqual([]);
  });

  it('TC-CMS-041 rejects each order that the rules do not allow, and names who has to wait for whom', () => {
    const others = ordersOf(['taxi', 'you', 'truck']).slice(1);
    expect(others).toHaveLength(5);
    for (const order of others) {
      const [first] = problemsOf(changed(approvedSituation(), ['order'], order));
      const waits = order.indexOf('truck') < order.indexOf('you') ? 'truck' : 'you';
      const goes = waits === 'truck' ? 'you' : 'taxi';
      // The first who drives too early is named, and the learner may be the first of two.
      if (order.indexOf('you') < order.indexOf('truck') || order[0] === 'truck') {
        expect(first).toBe(
          `situation-1: order: has ${waits} drive before ${goes}, but ${waits} yields to ${goes} by 3 kap. 18 § (SWR-CMS-069)`,
        );
      }
      expect(first).toMatch(/\(SWR-CMS-069\)$/);
    }
  });

  it('TC-CMS-041 rejects a scene in which the rules leave nobody to begin', () => {
    const scene = {
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
        { id: 'bus', kind: 'bus', from: 'north', to: 'south' },
        { id: 'truck', kind: 'truck', from: 'west', to: 'east' },
      ],
      order: ['taxi', 'you', 'truck', 'bus'],
    };
    expect(problemsOf(situationWith(scene, ['rightHand']))).toEqual([
      'situation-1: roadUsers: has everyone yield to somebody, so the rules leave nobody to begin (SWR-CMS-069)',
    ]);
  });

  it('TC-CMS-046 rejects a crossing whose signs make every road wait, because no provision says who begins', () => {
    const signs = { south: 'B2', east: 'B2', north: 'B2', west: 'B2' };
    expect(problemsOf(changed(approvedSituation(), ['place', 'signs'], signs))).toEqual([
      'situation-1: place.signs: has signs that make every road wait, and no provision says who begins then (SWR-CMS-079)',
    ]);
  });

  it('TC-CMS-042 requires the provision of each rule that makes someone wait', () => {
    const example = crossings['a main road, and the others have a stop sign'];
    const scene = { ...example, duties: undefined, right: undefined, order: example?.right[0] };
    const kept = JSON.parse(JSON.stringify(scene)) as object;
    expect(problemsOf(situationWith(kept, ['leftTurn', 'stop']))).toEqual([]);
    expect(problemsOf(situationWith(kept, ['stop']))).toEqual([
      'situation-1: sources: lacks Trafikförordningen (1998:1276) 3 kap. 24 §, which decides the order (SWR-CMS-070)',
    ]);
    expect(problemsOf(situationWith(kept, ['leftTurn']))).toEqual([
      'situation-1: sources: lacks Trafikförordningen (1998:1276) 3 kap. 19 §, which decides the order (SWR-CMS-070)',
    ]);
  });

  it('TC-CMS-043 rejects a situation in which nobody yields', () => {
    const scene = {
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'north', to: 'south' },
      ],
      order: ['you', 'taxi'],
    };
    expect(problemsOf(situationWith(scene, ['rightHand']))).toEqual([
      'situation-1: roadUsers: has nobody who yields, so every order is right (SWR-CMS-075)',
    ]);
  });

  it.each(Object.entries({ ...crossings, ...roundabouts }))(
    'TC-CMS-043 plays and accepts a crossing or a roundabout: %s',
    (_, example) => {
      const { place, roadUsers, duties, right } = example;
      const rules = [...new Set(duties.map(({ by }) => by))];
      for (const order of right) {
        expect(problemsOf(situationWith({ place, roadUsers, order }, rules))).toEqual([]);
      }
    },
  );

  it('TC-CMS-043 rejects a situation in which two touch in an order that the rules allow', () => {
    vi.mocked(simulator.playOrder).mockReturnValue({
      seconds: 3,
      through: 3,
      movers: [],
      touched: true,
      frames: [],
    });
    expect(problemsOf(approvedSituation())).toEqual([
      'situation-1: roadUsers: has two who touch in the order taxi, you, truck, which the rules allow (SWR-CMS-071)',
    ]);
  });

  it('TC-CMS-043 rejects a situation with a mistake in which nobody comes near anybody', () => {
    vi.mocked(simulator.showsWhy).mockImplementation((_, { who }) => who !== 'truck');
    expect(problemsOf(approvedSituation())).toEqual([
      'situation-1: roadUsers: shows nothing when truck drives before you, because they never come near each other (SWR-CMS-072)',
    ]);
  });

  it('TC-CMS-047 rejects a situation when a variant of it does not play as it should', () => {
    const hasBus = (task: simulator.RightOfWay): boolean =>
      task.waiting.some(({ id }) => id === 'bus');
    // The situation itself has a taxi and a truck. In two of its variants a bus comes in place of the taxi.
    vi.mocked(simulator.playOrder).mockImplementation((task, order) => ({
      seconds: 3,
      through: 3,
      movers: [],
      touched: hasBus(task) && order[0] === 'bus',
      frames: [],
    }));
    expect(problemsOf(approvedSituation())).toEqual([
      'situation-1: roadUsers: with bus and taxi in it, has two who touch in the order bus, you, taxi, which the rules allow (SWR-CMS-080)',
      'situation-1: roadUsers: with bus and truck in it, has two who touch in the order bus, you, truck, which the rules allow (SWR-CMS-080)',
    ]);
    vi.mocked(simulator.playOrder).mockReset();
    vi.mocked(simulator.showsWhy).mockImplementation((_, { who }) => who !== 'bus');
    expect(problemsOf(approvedSituation())).toEqual([
      'situation-1: roadUsers: with truck and bus in it, shows nothing when bus drives before you, because they never come near each other (SWR-CMS-080)',
      'situation-1: roadUsers: with taxi and bus in it, shows nothing when bus drives before you, because they never come near each other (SWR-CMS-080)',
    ]);
  });

  it('TC-CMS-049 tells a crossing from a roundabout, and who is in the roundabout already', () => {
    const { content } = validateContent(approvedSituation());
    if (content?.kind !== 'situation') throw new Error('The situation does not match the schema.');
    expect(isRoundabout(content.place)).toBe(false);

    const scene = {
      place: { kind: 'roundabout' },
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'west', to: 'east', inRing: true },
      ],
      order: ['taxi', 'you'],
    };
    const ring = situationWith(scene, ['roundabout']);
    const valid = validateContent(ring);
    expect(valid.problems).toEqual([]);
    expect(valid.content).toMatchObject({
      place: { kind: 'roundabout', turned: 0 },
      roadUsers: [{ id: 'you' }, { id: 'taxi', inRing: true }],
    });
    // One can turn back in a roundabout, and not in a crossing.
    expect(problemsOf(changed(ring, ['roadUsers', 0, 'to'], 'south'))).toEqual([]);

    expect(problemsOf(changed(ring, ['place', 'signs'], { south: 'B1' }))[0]).toMatch(
      /^situation-1: place: .*signs.* \(SWR-CMS-067\)$/,
    );
    expect(problemsOf(changed(ring, ['place', 'kind'], 'square'))[0]).toMatch(
      /^situation-1: place\.kind: .* \(SWR-CMS-082\)$/,
    );
    expect(problemsOf(changed(approvedSituation(), ['roadUsers', 1, 'inRing'], true))).toEqual([
      'situation-1: roadUsers[1].inRing: has taxi in a roundabout, but the place is a crossing (SWR-CMS-083)',
    ]);
  });

  it('TC-CMS-055 lets somebody walk or cycle over a road only where the place has a crossing for it', () => {
    const you = { id: 'you', kind: 'car', from: 'south', to: 'east' };
    const walker = { id: 'walker', kind: 'walker', from: 'south', to: 'north', over: 'east' };
    const bike = { id: 'bike', kind: 'bike', from: 'south', to: 'north', over: 'east' };
    const place = { signs: {}, turned: 0, walks: ['east'], cycles: ['east'] };
    const meets = (
      other: object,
      changes: object = {},
      own: object = you,
      order = [(other as { id: string }).id, 'you'],
    ): object =>
      situationWith({ place: { ...place, ...changes }, roadUsers: [own, other], order }, [
        'walker',
      ]);
    expect(problemsOf(meets(walker))).toEqual([]);
    expect(problemsOf(meets(bike))).toEqual([]);

    const says = (input: object): string[] =>
      problemsOf(input).filter((problem) => problem.includes('SWR-CMS-090'));
    expect(says(meets(walker, { walks: [] }))).toEqual([
      'situation-1: roadUsers: has walker go over the east road, which has no crossing for that (SWR-CMS-090)',
    ]);
    expect(says(meets(removed(walker, 'over') as object))).toEqual([
      'situation-1: roadUsers: has walker walk over no road (SWR-CMS-090)',
    ]);
    expect(says(meets({ ...walker, to: 'east' }))).toEqual([
      'situation-1: roadUsers: has walker go over the east road from the south to the east (SWR-CMS-090)',
    ]);
    expect(says(meets({ ...walker, id: 'taxi', kind: 'taxi' }))).toEqual([
      'situation-1: roadUsers: has taxi of the kind taxi go over the east road, where one walks or cycles (SWR-CMS-090)',
    ]);
    // A truck would wait on the stripes.
    const truck = { id: 'truck', kind: 'truck', from: 'north', to: 'south' };
    expect(says(meets(truck, { walks: ['north'] }))).toEqual([
      'situation-1: roadUsers: has truck wait where one goes over the north road (SWR-CMS-090)',
    ]);
    // Who drives straight on has not turned, so the paragraph on a cycle passage says something else.
    const ahead = { id: 'bike', kind: 'bike', from: 'east', to: 'west', over: 'north' };
    expect(says(meets(ahead, { cycles: ['north'] }, { ...you, to: 'north' }))).toEqual([
      'situation-1: roadUsers: has you meet bike without a turn, and no provision says who is first (SWR-CMS-090)',
    ]);
    const ring = situationWith(
      {
        place: { kind: 'roundabout', turned: 0 },
        roadUsers: [you, walker],
        order: ['walker', 'you'],
      },
      ['walker'],
    );
    expect(says(ring)).toEqual([
      'situation-1: roadUsers: has walker go over a road, but the place is a roundabout (SWR-CMS-090)',
    ]);
  });

  /** What the teacher cites in every drive through a roundabout, and what it cites about those who walk. */
  const { walkers: aboutWalkers, ...always } = provisionOfRemark;
  const drive = (
    changes: object = {},
    sources: readonly CitedProvision[] = Object.values(always),
  ): object =>
    drivenSituation(
      {
        task: 'drive',
        place: { kind: 'roundabout', turned: 1 },
        to: 'west',
        traffic: 'busy',
        ...changes,
      },
      sources,
    );

  it('TC-CMS-050 takes a drive with its road out, its traffic and what the teacher cites', () => {
    const { content, problems } = validateContent(drive());
    expect(problems).toEqual([]);
    expect(content).toMatchObject({ task: 'drive', to: 'west', traffic: 'busy' });

    expect(problemsOf(removed(drive(), 'to'))).toEqual([
      'situation-1: to: is required (SWR-CMS-084)',
    ]);
    expect(problemsOf(drive({ traffic: 'rush' }))[0]).toMatch(
      /^situation-1: traffic: .* \(SWR-CMS-084\)$/,
    );
    expect(problemsOf(drive({ roadUsers: [] }))[0]).toMatch(/roadUsers.* \(SWR-CMS-067\)$/);
    expect(problemsOf(drive({ place: { signs: {} } }))[0]).toMatch(
      /^situation-1: place\.kind: .* \(SWR-CMS-082\)$/,
    );
    const { yielding, signals } = provisionOfRemark;
    expect(problemsOf(drive({}, [yielding, signals]))).toEqual([
      'situation-1: sources: lacks Trafikförordningen (1998:1276) 3 kap. 16 §, which the teacher names (SWR-CMS-086)',
    ]);
  });

  it('TC-CMS-056 takes a drive in which somebody walks over the road, with the provision on them', () => {
    for (const walks of walkedWays) {
      const { content, problems } = validateContent(
        drive({ walks }, [...Object.values(always), aboutWalkers]),
      );
      expect(problems).toEqual([]);
      expect(content).toMatchObject({ task: 'drive', walks });
      expect(problemsOf(drive({ walks }))).toEqual([
        'situation-1: sources: lacks Trafikförordningen (1998:1276) 3 kap. 61 §, which the teacher names (SWR-CMS-086)',
      ]);
    }
    expect(problemsOf(drive({ walks: 'beside' }))[0]).toMatch(
      /^situation-1: walks: .* \(SWR-CMS-091\)$/,
    );
  });

  it('TC-CMS-051 rejects two who wait to drive into a roundabout where their ways meet', () => {
    const scene = {
      place: { kind: 'roundabout' },
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'west' },
        { id: 'taxi', kind: 'taxi', from: 'east', to: 'south' },
      ],
      order: ['you', 'taxi'],
    };
    expect(problemsOf(situationWith(scene, ['roundabout']))).toEqual([
      'situation-1: roadUsers: has you and taxi wait to drive into the roundabout where their ways meet, and no provision says who begins then (SWR-CMS-085)',
    ]);
  });

  it('TC-CMS-052 takes a drive on a motorway with what happens there and what the teacher cites', () => {
    const cited = provisionsOnRoad('onInRow');
    const drive = (changes: object = {}, sources = [...cited]): object =>
      drivenSituation(
        { task: 'road', place: { kind: 'motorway' }, event: 'onInRow', ...changes },
        sources,
      );
    const { content, problems } = validateContent(drive());
    expect(problems).toEqual([]);
    expect(content).toMatchObject({ task: 'road', event: 'onInRow' });

    expect(problemsOf(removed(drive(), 'event'))).toEqual([
      'situation-1: event: is required (SWR-CMS-087)',
    ]);
    expect(problemsOf(drive({ event: 'uTurn' }))[0]).toMatch(
      /^situation-1: event: .* \(SWR-CMS-087\)$/,
    );
    // Who comes and where it begins follow from what happens there.
    expect(problemsOf(drive({ roadUsers: [] }))[0]).toMatch(/roadUsers.* \(SWR-CMS-067\)$/);
    expect(problemsOf(drive({ to: 'north' }))[0]).toMatch(/to.* \(SWR-CMS-067\)$/);
    expect(problemsOf(drive({ place: { kind: 'roundabout', turned: 0 } }))[0]).toMatch(
      /^situation-1: place\.kind: .* \(SWR-CMS-082\)$/,
    );
    cited.forEach((provision) => {
      const others = cited.filter((other) => other !== provision);
      expect(problemsOf(drive({}, others))).toEqual([
        `situation-1: sources: lacks ${formatSourceReference(provision)}, which the teacher names (SWR-CMS-086)`,
      ]);
    });
  });

  it('TC-CMS-053 takes a drive on a country road with what the teacher cites there', () => {
    for (const event of countryEvents) {
      const cited = provisionsOnRoad(event);
      const drive = (sources: readonly CitedProvision[]): object =>
        drivenSituation({ task: 'road', place: { kind: 'countryRoad' }, event }, sources);
      expect([event, problemsOf(drive(cited))]).toEqual([event, []]);
      // What this place is about is the last one.
      const lacks = cited.slice(-1).map((last) => formatSourceReference(last));
      expect(problemsOf(drive(cited.slice(0, -1)))).toEqual(
        lacks.map(
          (last) => `situation-1: sources: lacks ${last}, which the teacher names (SWR-CMS-086)`,
        ),
      );
      expect(lacks).toHaveLength(1);
    }
  });

  it('TC-CMS-053 rejects what does not happen on the road of its place', () => {
    const drive = (kind: string, event: RoadEvent): string[] =>
      problemsOf(
        drivenSituation({ task: 'road', place: { kind }, event }, provisionsOnRoad(event)),
      );
    const wrong = ['situation-1: event: happens on another road than its place (SWR-CMS-088)'];
    for (const event of countryEvents)
      expect([event, drive('motorway', event)]).toEqual([event, wrong]);
    for (const event of motorwayEvents)
      expect([event, drive('countryRoad', event)]).toEqual([event, wrong]);
  });

  it('keeps the rule about the source of the fixture in step with the rules', () => {
    expect(provisionOf.rightHand).toEqual(source);
  });
});
