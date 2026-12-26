// Long work in short turns, so that the page can draw and answer a finger
// between them.
const waiting: (() => void)[] = [];
const bell = new MessageChannel();
bell.port1.onmessage = () => {
  waiting.shift()?.();
};
let since = performance.now();

/** Rests when the work has gone on for as long as `most` milliseconds. */
export async function rest(most = 7): Promise<void> {
  if (performance.now() - since < most) return;
  await new Promise<void>((next) => {
    waiting.push(next);
    bell.port2.postMessage(0);
  });
  since = performance.now();
}
