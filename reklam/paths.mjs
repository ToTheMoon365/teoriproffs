// Where things are for the film, on any computer.
import { execFileSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const here = fileURLToPath(new URL('.', import.meta.url));
export const root = fileURLToPath(new URL('..', import.meta.url));
/** The bold letters of the app. */
export const font = createRequire(`${root}apps/learner/package.json`).resolve(
  '@expo-google-fonts/readex-pro/700Bold/ReadexPro_700Bold.ttf',
);
/** ffmpeg from the variable FFMPEG, from the path, or from where WinGet puts it on Windows. */
export const findFfmpeg = () => {
  const home = homedir().replaceAll('\\', '/');
  const winget = globSync(
    `${home}/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg*/*/bin/ffmpeg.exe`,
  );
  for (const each of [process.env.FFMPEG, 'ffmpeg', ...winget]) {
    if (!each) continue;
    try {
      execFileSync(each, ['-version'], { stdio: 'ignore' });
      return each;
    } catch {
      // Not there. The next one may be.
    }
  }
  throw new Error('ffmpeg is missing. Install it, or give its path in the variable FFMPEG.');
};
