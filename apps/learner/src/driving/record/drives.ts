// The drives that the phone has recorded (EP-024), in a database of their own.
// Where somebody drove and how fast is personal, and a speed over the limit at
// a place can be data about an offence. So nothing here goes to the server, to
// the sync or to a log, and each drive can be deleted.
import type { Felt, Fix } from '@teoriproffs/simulator/route';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { parts, sumLasts, type Row } from './turns';

/** What the phone said of its place at a moment of a drive. */
export interface Heard {
  /** In milliseconds from the start of the drive. */
  readonly ms: number;
  /** In degrees. */
  readonly north: number;
  readonly east: number;
  /** How far away the phone may be from there, in metres. */
  readonly accuracy: number;
  /** In metres a second, and in degrees with the clock from the north, or nothing when the phone does not know. */
  readonly speed: number | null;
  readonly heading: number | null;
}

export interface Drive {
  /** When it began, in milliseconds since 1970, which is its number too. */
  readonly id: number;
  /** For how long the phone recorded it, in seconds, and how far they drove, in metres. */
  readonly lasted: number;
  readonly metres: number;
  /** What they call it, or nothing while it only has its time. */
  readonly name: string | undefined;
  /** The way as a small picture: its corners in a square of 100, the first one where they began. */
  readonly shape: readonly (readonly [x: number, y: number])[];
}

export const drivesFile = 'drives.db';

let open: SQLiteDatabase | undefined;

/** The database, which also has what the two in the car have said of their drives (answers.ts). */
export function drives(): SQLiteDatabase {
  if (open === undefined) {
    open = openDatabaseSync(drivesFile);
    // Each place is kept as it comes, so a phone that dies has the drive until then.
    open.execSync(`CREATE TABLE IF NOT EXISTS places (
      drive INTEGER NOT NULL,
      ms INTEGER NOT NULL,
      north REAL NOT NULL,
      east REAL NOT NULL,
      accuracy REAL NOT NULL,
      speed REAL,
      heading REAL,
      PRIMARY KEY (drive, ms)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS turns (
      drive INTEGER NOT NULL,
      ms INTEGER NOT NULL,
      felt TEXT NOT NULL,
      PRIMARY KEY (drive, ms)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS rounds (
      drive INTEGER PRIMARY KEY,
      name TEXT,
      metres REAL NOT NULL,
      shape TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS denied (
      drive INTEGER NOT NULL,
      notice TEXT NOT NULL,
      PRIMARY KEY (drive, notice)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS lanes (
      drive INTEGER NOT NULL,
      at REAL NOT NULL,
      lane TEXT NOT NULL,
      PRIMARY KEY (drive, at)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS signs (
      north REAL NOT NULL,
      east REAL NOT NULL,
      stands INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rings (
      north REAL NOT NULL,
      east REAL NOT NULL,
      lanes INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS results (
      drive INTEGER PRIMARY KEY,
      by INTEGER NOT NULL,
      found TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pictures (
      drive INTEGER NOT NULL,
      place TEXT NOT NULL,
      by TEXT NOT NULL,
      picture TEXT NOT NULL,
      PRIMARY KEY (drive, place)
    )`);
  }
  return open;
}

/** Lets go of the database, for a test that deletes it. */
export function closeDrives(): void {
  open?.closeSync();
  open = undefined;
}

export function keep(drive: number, heard: Heard): void {
  const { ms, north, east, accuracy, speed, heading } = heard;
  drives().runSync(
    'INSERT OR IGNORE INTO places (drive, ms, north, east, accuracy, speed, heading) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [drive, ms, north, east, accuracy, speed, heading],
  );
}

/** Keeps some sums of how the car turned, the first of which ended at a time since 1970. */
export function keepTurns(drive: number, { ms, felt }: Row): void {
  drives().runSync('INSERT OR IGNORE INTO turns (drive, ms, felt) VALUES (?, ?, ?)', [
    drive,
    ms - drive,
    felt.join(' '),
  ]);
}

/** Deletes a drive with all its places. */
export function forget(drive: number): void {
  for (const table of ['places', 'turns', 'rounds', 'denied', 'lanes', 'results', 'pictures']) {
    drives().runSync(`DELETE FROM ${table} WHERE drive = ?`, [drive]);
  }
}

/** What they call a drive. Without a word it has its time again. */
export function rename(drive: number, name: string): void {
  const given = name.trim();
  drives().runSync('UPDATE rounds SET name = ? WHERE drive = ?', [
    given === '' ? null : given,
    drive,
  ]);
}

/** How far they drove, once the app has read the way on its map. */
export function measured(drive: number, metres: number): void {
  drives().runSync('UPDATE rounds SET metres = ? WHERE drive = ?', [metres, drive]);
}

/** Every drive on the phone, the newest first. The one that is being recorded waits until it has ended. */
export function recordedDrives(recording?: number): readonly Drive[] {
  return drives()
    .getAllSync<{
      id: number;
      ms: number;
      name: string | null;
      metres: number | null;
      shape: string | null;
    }>(
      `SELECT places.drive AS id, MAX(places.ms) AS ms, rounds.name, rounds.metres, rounds.shape
       FROM places LEFT JOIN rounds ON rounds.drive = places.drive
       GROUP BY places.drive ORDER BY places.drive DESC`,
      [],
    )
    .filter(({ id }) => id !== recording)
    .map(({ id, ms, name, metres, shape }) => ({
      id,
      lasted: ms / 1000,
      name: name ?? undefined,
      ...(metres === null || shape === null ? summed(id) : { metres, shape: shapeIn(shape) }),
    }));
}

/** Works out how far a drive went and its small picture, once, and keeps them. */
function summed(drive: number): Pick<Drive, 'metres' | 'shape'> {
  const heard = drives().getAllSync<Pick<Heard, 'north' | 'east'>>(
    'SELECT north, east FROM places WHERE drive = ? AND accuracy < 60 ORDER BY ms',
    [drive],
  );
  const trace: Pick<Heard, 'north' | 'east'>[] = [];
  let metres = 0;
  for (const place of heard) {
    const last = trace.at(-1);
    const moved = last === undefined ? Infinity : metresBetween(last, place);
    if (moved < settings.step) continue;
    if (last !== undefined) metres += moved;
    trace.push(place);
  }
  const shape = shapeOf(trace);
  drives().runSync('INSERT OR REPLACE INTO rounds (drive, metres, shape) VALUES (?, ?, ?)', [
    drive,
    metres,
    shape.flat().join(' '),
  ]);
  return { metres, shape };
}

/** Closer than so many metres to the place before, a place is a car that stands still. The small picture has at most so many corners. */
const settings = { step: 15, corners: 60 };

/** The way in a square of 100, with the north up. */
function shapeOf(trace: readonly Pick<Heard, 'north' | 'east'>[]): Drive['shape'] {
  const each = Math.max(1, Math.ceil(trace.length / settings.corners));
  const kept = trace.filter((_, i) => i % each === 0 || i === trace.length - 1);
  const wide = Math.cos(((kept[0]?.north ?? 0) * Math.PI) / 180);
  const spots = kept.map(({ north, east }) => [east * wide, -north] as const);
  const [across, down] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [top, bottom] = [Math.min(...down), Math.max(...down)];
  const size = Math.max(right - left, bottom - top, 1e-9);
  return spots.map(([x, y]) => [
    Math.round(50 + (100 * (x - (left + right) / 2)) / size),
    Math.round(50 + (100 * (y - (top + bottom) / 2)) / size),
  ]);
}

function shapeIn(text: string): Drive['shape'] {
  const numbers = text === '' ? [] : text.split(' ').map(Number);
  return numbers.flatMap((x, i) => (i % 2 === 0 ? [[x, numbers[i + 1] ?? 0] as const] : []));
}

/** What the phone said during a drive, as the analysis reads it. */
export function fixesOf(drive: number): readonly Fix[] {
  const heard = drives().getAllSync<Heard>(
    'SELECT ms, north, east, accuracy, speed, heading FROM places WHERE drive = ? ORDER BY ms',
    [drive],
  );
  return heard.map(({ ms, north, east, accuracy, speed, heading }, i) => ({
    at: ms / 1000,
    north,
    east,
    accuracy,
    speed: speed === 0 && hasMoved(heard[i - 1], heard[i]) ? undefined : (speed ?? undefined),
    // Android says exactly 0 when it does not know, and nobody drives exactly north.
    heading: heading === null || heading === 0 ? undefined : heading,
  }));
}

/** How the phone felt the car turn during a drive, or nothing on a drive from before the app asked it. */
export function feltOf(drive: number): readonly Felt[] {
  return drives()
    .getAllSync<{
      ms: number;
      felt: string;
    }>('SELECT ms, felt FROM turns WHERE drive = ? ORDER BY ms', [drive])
    .flatMap(({ ms, felt }) =>
      felt.split(' ').map((turned, i) => ({
        at: (ms + i * sumLasts) / 1000,
        turned: Number(turned) / parts,
      })),
    );
}

/** Whether the car clearly went on between two places, although the phone gave no speed. */
function hasMoved(one: Heard | undefined, other: Heard | undefined): boolean {
  if (one === undefined || other === undefined) return false;
  const seconds = Math.max((other.ms - one.ms) / 1000, 0.5);
  return metresBetween(one, other) / seconds > 2.5;
}

/** The metres between two places that lie near each other. */
export function metresBetween(
  one: Pick<Heard, 'north' | 'east'>,
  other: Pick<Heard, 'north' | 'east'>,
): number {
  const degree = 111_320;
  const up = (other.north - one.north) * degree;
  const right = (other.east - one.east) * degree * Math.cos((one.north * Math.PI) / 180);
  return Math.hypot(up, right);
}
