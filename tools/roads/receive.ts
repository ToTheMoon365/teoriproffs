// Takes the drives that a tester sends from the phone over the home network
// (apps/learner/src/tester/toComputer.ts), so that what the app says of a drive can
// be held against where it went:
//   node tools/roads/receive.ts <a folder outside the repository>
// The tester presses a button for each drive. It stays on this computer, and
// never comes into the repository, a test, an issue or a map service (README.md).
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const port = 8094;
/** A drive of four hours has some 15 000 places, which is less than this in bytes. */
const most = 8_000_000;

/** Whether an address is this computer or another one at home. */
export function isAtHome(address = ''): boolean {
  const plain = address.replace(/^::ffff:/u, '');
  return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/u.test(plain) || plain === '::1';
}

/** The number of a drive that the phone sent, or nothing when it is no drive. */
export function driveIn(text: string): number | undefined {
  try {
    const { drive, fixes } = JSON.parse(text) as { drive?: unknown; fixes?: unknown };
    return Number.isSafeInteger(drive) && Array.isArray(fixes) ? (drive as number) : undefined;
  } catch {
    return undefined;
  }
}

/** Whether a folder that is there lies in the repository, which a real drive never comes into. */
export function isInRepository(folder: string): boolean {
  const repository = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
  const inside = path.relative(repository, realpathSync(folder));
  return !inside.startsWith('..') && !path.isAbsolute(inside);
}

async function textOf(asks: IncomingMessage): Promise<string | undefined> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of asks as AsyncIterable<Buffer>) {
    size += part.length;
    if (size > most) return undefined;
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [folder] = process.argv.slice(2);
  if (folder === undefined) throw new Error('usage: node tools/roads/receive.ts <folder>');
  mkdirSync(folder, { recursive: true });
  if (isInRepository(folder)) {
    throw new Error('A real drive never comes into the repository. Name a folder outside it.');
  }
  createServer((asks, answer) => {
    const ends = (status: number) => {
      // The app in a browser on this computer asks from another port.
      answer.writeHead(status, { 'access-control-allow-origin': '*' }).end();
    };
    if (!isAtHome(asks.socket.remoteAddress) || asks.method !== 'POST' || asks.url !== '/drive') {
      ends(404);
      return;
    }
    void textOf(asks).then((text) => {
      const drive = text === undefined ? undefined : driveIn(text);
      if (text === undefined || drive === undefined) {
        ends(400);
        return;
      }
      writeFileSync(path.join(folder, `${String(drive)}.json`), text);
      console.log(`a drive came, ${String(Math.round(text.length / 1000))} kB`);
      ends(204);
    });
  }).listen(port, '0.0.0.0', () => {
    console.log(`waits for drives on port ${String(port)}`);
  });
}
