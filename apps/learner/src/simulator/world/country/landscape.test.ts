// The deeper forest beside the country road, which one only sees from above.
import { describe, expect, it } from '@jest/globals';
import { countryRoad, railways } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { showFrom, type Piece } from '../pieces';

import { deepForest } from './landscape';

describe('the deeper forest beside the country road (SWR-APP-497)', () => {
  const { line } = countryRoad();
  const squares = deepForest();

  it('TC-APP-381 has room for the road and the railways between its trees', () => {
    expect(squares.length).toBeGreaterThan(300);
    const away = (x: number, y: number, s: number, d: number): number => {
      const place = line.at(s, d);
      return Math.hypot(x - place.x, y - place.y);
    };
    const along = Array.from({ length: 330 }, (_, step) => step * 10);
    const out = Array.from({ length: 170 }, (_, step) => 2 * step - 170);
    for (const {
      at: [x, y],
    } of squares) {
      // A square reaches 17 metres out to its corners, and the forest begins behind the ditch.
      expect(Math.min(...along.map((s) => away(x, y, s, 0)))).toBeGreaterThan(38);
      for (const { at } of Object.values(railways)) {
        expect(Math.min(...out.map((d) => away(x, y, at, d)))).toBeGreaterThan(19);
      }
    }
  });

  it('TC-APP-381 has no gap in the forest beside the bend', () => {
    // From above one looks into it over the road, so every place there has trees near it.
    for (let s = 700; s < 900; s += 10) {
      const { x, y } = line.at(s, -60);
      const nearest = Math.min(...squares.map(({ at }) => Math.hypot(x - at[0], y - at[1])));
      expect(nearest).toBeLessThan(20);
    }
  });

  it('TC-APP-381 is only drawn from above, and the picture of a forest only from the road', () => {
    const [all, low, high] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()];
    const at = new THREE.Vector3(0, 0, 0);
    const piece: Piece = { at, all: [all], near: [], far: [], low: [low], high: [high] };
    const seen = (z: number, haze = 400): boolean[] => {
      showFrom([piece], new THREE.Vector3(0, 0, z), haze);
      return [all, low, high].map(({ visible }) => visible);
    };
    expect(seen(1.2)).toEqual([true, true, false]);
    expect(seen(40)).toEqual([true, false, true]);
    // In the haze there is nothing.
    showFrom([piece], new THREE.Vector3(900, 0, 40), 400);
    expect([all, low, high].map(({ visible }) => visible)).toEqual([false, false, false]);
  });
});
