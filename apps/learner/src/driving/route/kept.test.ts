// What the phone keeps of a drive (EP-024): what the app found on it, the pictures
// of its map, and nothing at all once they have deleted it.
import { afterEach, beforeEach, expect, test } from '@jest/globals';

import { deleteStoresFromDevice } from '../../store/StoreProvider';
import { must } from '../../test/must';
import { answersOf, keepDenied, keepLane, keepRing, keepSign } from '../record/answers';
import {
  closeDrives,
  drives,
  drivesFile,
  forget,
  keep,
  recordedDrives,
  rename,
} from '../record/drives';

import { hasMap, keepMap, keptMap } from './keptMaps';
import { exampleDrive, keptResult, readResult } from './results';

const size = { width: 244, height: 244 };

beforeEach(() => {
  closeDrives();
  deleteStoresFromDevice([drivesFile]);
});
afterEach(closeDrives);

const found = () => must(readResult(exampleDrive));

test('TC-APP-454 A drive is read once, and again after a change that can say more or something else', () => {
  expect(keptResult(exampleDrive)).toBeUndefined();
  const result = found();
  expect(keptResult(exampleDrive)).toEqual(result);

  // New rules of the judging, another map of the area, and a sign that they have seen.
  drives().runSync('UPDATE results SET by = by - 1', []);
  expect(keptResult(exampleDrive)).toBeUndefined();
  found();
  drives().runSync('UPDATE results SET found = ?', [
    JSON.stringify({ ...result, day: '2020-01-01' }),
  ]);
  expect(keptResult(exampleDrive)).toBeUndefined();
  found();
  keepSign({ north: 57.6, east: 11.9, stands: true });
  expect(keptResult(exampleDrive)).toBeUndefined();
});

test('TC-APP-454 The 20 newest drives have the pictures of their maps', () => {
  const result = found();
  for (let drive = 1; drive <= 22; drive += 1) keepMap(drive, 'round', result, size, 'data:,');
  const kept = Array.from({ length: 22 }, (_, i) => keptMap(i + 1, 'round', result, size));
  expect(kept.map((picture) => picture !== undefined)).toEqual([
    ...[false, false],
    ...Array.from({ length: 20 }, () => true),
  ]);
  // A map that looks different or has another size is drawn again.
  expect(keptMap(22, 'round', { ...result, day: '2020-01-01' }, size)).toBeUndefined();
  expect(keptMap(22, 'round', result, { ...size, width: 300 })).toBeUndefined();
});

test('TC-APP-479 A long list has all its small maps, and they take no room from the large ones', () => {
  const result = found();
  keepMap(1, 'round', result, size, 'data:,');
  const small = { width: 72, height: 72 };
  for (let drive = 1; drive <= 60; drive += 1) keepMap(drive, 'small', result, small, 'data:,');
  const all = Array.from({ length: 60 }, (_, i) => hasMap(i + 1, 'small', result, small));
  expect(all).not.toContain(false);
  expect(hasMap(1, 'round', result, size)).toBe(true);
  // On another phone, and over a new map of the area, they are drawn again.
  expect(hasMap(1, 'small', result, { width: 80, height: 80 })).toBe(false);
  expect(hasMap(1, 'small', { ...result, day: '2020-01-01' }, small)).toBe(false);
});

test('TC-APP-471 Their last word of a roundabout counts, on its own drive', () => {
  keepLane(1, { at: 878.2, lane: 'inner' });
  keepLane(1, { at: 212, lane: 'inner' });
  // A new map can move the time a little.
  keepLane(1, { at: 879, lane: 'outer' });
  keepLane(2, { at: 879, lane: 'inner' });
  const lanesOf = (drive: number) => answersOf(drive).lanes.map(({ at, lane }) => [at, lane]);
  expect(lanesOf(1)).toEqual([
    [212, 'inner'],
    [879, 'outer'],
  ]);
  expect(lanesOf(2)).toEqual([[879, 'inner']]);
});

test('TC-APP-473 Their last word on how many lanes a roundabout has counts on every drive', () => {
  const [north, east] = [57.6, 11.9];
  keepRing({ north, east, lanes: 1 });
  keepRing({ north: north + 0.001, east, lanes: 1 });
  found();
  // On a new map its middle can lie a few metres away.
  keepRing({ north: north + 0.0001, east, lanes: 2 });
  for (const drive of [1, 2]) {
    expect(answersOf(drive).rings.map(({ lanes }) => lanes)).toEqual([1, 2]);
  }
  expect(keptResult(exampleDrive)).toBeUndefined();
});

test('TC-APP-432 Nothing of a drive is left on the phone when they have deleted it', () => {
  const [gone, stays] = [Date.parse('2027-03-10T10:00:00Z'), Date.parse('2027-03-11T10:00:00Z')];
  const result = found();
  for (const drive of [gone, stays]) {
    for (let ms = 0; ms < 60_000; ms += 1_000) {
      const north = 57.6 + ms / 5_000_000;
      keep(drive, { ms, north, east: 11.9, accuracy: 4, speed: 20, heading: 1 });
    }
    // The list works out how far it was, and the drive has its row for the name.
    recordedDrives();
    rename(drive, 'Till mormor');
    keepDenied(drive, 'fast 12');
    keepLane(drive, { at: 878, lane: 'inner' });
    keepMap(drive, 'page', result, size, 'data:,');
    drives().runSync('INSERT INTO results (drive, by, found) VALUES (?, 1, ?)', [drive, '{}']);
  }
  // Every table that knows a drive, also one that comes later.
  const tables = drives()
    .getAllSync<{ name: string }>(
      "SELECT m.name FROM sqlite_master m JOIN pragma_table_info(m.name) c WHERE m.type = 'table' AND c.name = 'drive'",
      [],
    )
    .map(({ name }) => name);
  expect(tables).toEqual(
    expect.arrayContaining(['places', 'rounds', 'denied', 'lanes', 'results', 'pictures']),
  );
  const rowsOf = (drive: number) =>
    tables.map((table) => ({
      table,
      rows: drives().getAllSync(`SELECT drive FROM ${table} WHERE drive = ?`, [drive]).length,
    }));
  const before = rowsOf(stays);
  forget(gone);
  expect(rowsOf(gone)).toEqual(tables.map((table) => ({ table, rows: 0 })));
  expect(rowsOf(stays)).toEqual(before);
});
