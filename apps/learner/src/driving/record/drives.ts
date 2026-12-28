// The drives that the phone has recorded (EP-024), in a database of their own.
// Where somebody drove and how fast is personal, and a speed over the limit at
// a place can be data about an offence. So nothing here goes to the server, to
// the sync or to a log, and each drive can be deleted.
import type { Fix } from '@teoriproffs/simulator/route';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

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
  /** For how long the phone recorded it, in seconds. */
  readonly lasted: number;
}

export const drivesFile = 'drives.db';

let open: SQLiteDatabase | undefined;

function drives(): SQLiteDatabase {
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
    ) WITHOUT ROWID`);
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

/** Deletes a drive with all its places. */
export function forget(drive: number): void {
  drives().runSync('DELETE FROM places WHERE drive = ?', [drive]);
}

/** Every drive on the phone, the newest first. */
export function recordedDrives(): readonly Drive[] {
  return drives()
    .getAllSync<{ id: number; ms: number }>(
      'SELECT drive AS id, MAX(ms) AS ms FROM places GROUP BY drive ORDER BY drive DESC',
      [],
    )
    .map(({ id, ms }) => ({ id, lasted: ms / 1000 }));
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
