// The Home with the signpost (WP-258): where everything stands on a phone, how
// a card goes from its sign to the whole screen, and the greeting of the hour.
import { describe, expect, it } from '@jest/globals';

import { greetingAt } from './greeting';
import { inCard } from './growth';
import { layoutOf, signs, type Place } from './layout';

const bars = { top: 32, bottom: 24 };
/** From a small phone to a tablet, in dp. */
const screens = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 393, height: 852 },
  { width: 411, height: 914 },
  { width: 480, height: 1040 },
  { width: 800, height: 1280 },
];
const lower = ({ y, height }: Place) => y + height;
const right = ({ x, width }: Place) => x + width;

describe.each(screens)('the signpost on a screen of $width by $height', (screen) => {
  const layout = layoutOf(screen, bars);
  const faces = signs.map((sign) => layout.signs[sign].face);

  it('has air between the signs, from the greeting down to the buttons', () => {
    const rows = [layout.head, ...faces, layout.plan];
    for (const [index, row] of rows.entries()) {
      const next = rows[index + 1];
      if (next !== undefined) expect(next.y - lower(row)).toBeGreaterThan(4);
    }
    expect(layout.head.y).toBeGreaterThanOrEqual(bars.top);
    expect(lower(layout.plan)).toBeLessThanOrEqual(screen.height - bars.bottom);
  });

  it('has signs of one length and height, and everything on the screen', () => {
    for (const face of faces) {
      expect(face.width / layout.signScale).toBeCloseTo(350, -1);
      expect(face.height).toBeCloseTo(faces[0]?.height ?? 0, 0);
      // The least that a finger finds.
      expect(face.height).toBeGreaterThanOrEqual(43);
    }
    for (const place of [...faces, layout.head, layout.plan, layout.start]) {
      expect(place.x).toBeGreaterThan(-0.01);
      expect(right(place)).toBeLessThan(screen.width + 0.01);
    }
    expect(layout.start.x).toBeGreaterThan(right(layout.plan));
  });

  it('lets a card grow from its sign over the whole screen, and never back', () => {
    for (const from of [...faces, layout.plan, layout.start]) {
      const opening = { from, round: 6, screen, colour: '#205589', page: '#dcebba' };
      const edges = (at: number) => {
        const { scale, x, y, edge } = inCard(opening, at);
        const [width, height] = [screen.width * scale, screen.height * scale];
        const [left, top] = [(screen.width - width) / 2 + x, (screen.height - height) / 2 + y];
        return { left, top, right: left + width, bottom: top + height + edge * scale };
      };
      const first = edges(0);
      expect(first.left).toBeCloseTo(from.x);
      expect(first.top).toBeCloseTo(from.y);
      expect(first.right).toBeCloseTo(right(from));
      expect(first.bottom).toBeCloseTo(lower(from));
      const last = edges(1);
      expect(last.left).toBeLessThanOrEqual(0);
      expect(last.top).toBeLessThanOrEqual(0);
      expect(last.right).toBeGreaterThanOrEqual(screen.width);
      expect(last.bottom).toBeGreaterThanOrEqual(screen.height);
      // What is under the screen does not show.
      const seen = (step: number) => Math.min(screen.height, edges(step / 50).bottom);
      for (let step = 1; step <= 50; step += 1) {
        expect(seen(step)).toBeGreaterThanOrEqual(seen(step - 1));
      }
    }
  });
});

describe('the greeting', () => {
  it.each([
    [4, 'night'],
    [5, 'morning'],
    [9, 'morning'],
    [10, 'day'],
    [17, 'day'],
    [18, 'evening'],
    [22, 'evening'],
    [23, 'night'],
  ] as const)('at %i is %s', (hour, greeting) => {
    expect(greetingAt(hour)).toBe(greeting);
  });
});
