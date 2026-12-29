import { describe, expect, it } from '@jest/globals';
import { flightOf, glide, goes, poseAt, rests, times, valueAt } from './timeline';

const wide = { x: 0.5, y: 0.5, zoom: 1 };
const close = { x: 0.3, y: 0.4, zoom: 2.5 };

describe('the camera of a take (D-242)', () => {
  it('begins where it is and comes to where it goes', () => {
    const flight = flightOf(wide, close);
    expect(poseAt(flight, 0)).toEqual(wide);
    const there = poseAt(flight, times.goes);
    expect(there.x).toBeCloseTo(close.x, 3);
    expect(there.y).toBeCloseTo(close.y, 3);
    expect(there.zoom).toBeCloseTo(close.zoom, 3);
  });

  it('never steps: each picture of the phone is near the one before', () => {
    const flight = flightOf(close, { x: 0.7, y: 0.4, zoom: 2.5 });
    let last = poseAt(flight, 0);
    for (let moment = 8; moment <= times.goes + times.drifts; moment += 8) {
      const now = poseAt(flight, moment);
      expect(Math.abs(now.x - last.x) * now.zoom).toBeLessThan(0.035);
      expect(Math.abs(now.zoom / last.zoom - 1)).toBeLessThan(0.03);
      last = now;
    }
  });

  it('draws back on its way past, and drifts closer when it is there', () => {
    const flight = flightOf(close, { x: 0.7, y: 0.4, zoom: 2.5 });
    const zooms = Array.from({ length: 20 }, (_, i) => poseAt(flight, (i / 19) * times.goes).zoom);
    expect(Math.min(...zooms)).toBeLessThan(2.5);
    expect(poseAt(flight, times.goes + times.drifts).zoom).toBeGreaterThan(2.5);
  });

  it('goes off at once and rests softly', () => {
    expect(glide(0)).toBe(0);
    expect(glide(1)).toBe(1);
    expect(glide(0.3)).toBeGreaterThan(0.3);
    expect(1 - glide(0.95)).toBeLessThan(0.01);
  });

  it('keeps a value until its time, and after it', () => {
    const track = goes(0, 1, 0.5, 1);
    expect(valueAt(track, 0)).toBe(0);
    expect(valueAt(track, times.goes * 0.49)).toBe(0);
    expect(valueAt(track, times.goes * 0.75)).toBeCloseTo(0.5, 1);
    expect(valueAt(track, times.goes * 3)).toBe(1);
    expect(valueAt(rests(0.4), 5000)).toBe(0.4);
  });

  it('has moments that only grow, as the phone needs them', () => {
    for (const { at } of [flightOf(wide, close), goes(0, 1, 0, 0.4), goes(1, 0, 0.3, 0.8)])
      at.slice(1).forEach((time, i) => {
        expect(time).toBeGreaterThan(at[i] ?? 0);
      });
  });
});
