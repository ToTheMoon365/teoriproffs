// What a picture of the world costs: a script that counts in the page, and the
// sums of what it has counted.

/** What one picture took: the drawings and triangles, and the time of the processor and the graphics chip in milliseconds. */
export interface Picture {
  readonly at: number;
  readonly drawings: number;
  readonly triangles: number;
  readonly processor: number;
  /** Missing where Chrome cannot time the graphics chip. Where the processor draws, it is the time of that. */
  readonly graphics?: number;
}

/**
 * Runs in the page before the world does. It counts every drawing between two
 * pictures, and asks the graphics chip how long it took. With `meter.waits` it
 * waits for each picture instead, which is how long the processor drew it.
 */
export const meterScript = `(() => {
  const meter = (window.meter = { on: false, waits: false, pictures: [], asked: [] });
  let drawings = 0;
  let triangles = 0;
  const trianglesOf = (mode, points) =>
    mode === 4 ? points / 3 : mode === 5 || mode === 6 ? points - 2 : 0;
  const counts = {
    drawArrays: (mode, first, points) => trianglesOf(mode, points),
    drawElements: (mode, points) => trianglesOf(mode, points),
    drawArraysInstanced: (mode, first, points, times) => trianglesOf(mode, points) * times,
    drawElementsInstanced: (mode, points, type, from, times) => trianglesOf(mode, points) * times,
  };
  for (const [name, count] of Object.entries(counts)) {
    const draw = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...given) {
      drawings += 1;
      triangles += count(...given);
      return draw.apply(this, given);
    };
  }
  let gl;
  let timer;
  const { asked } = meter;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...given) {
    const made = getContext.call(this, kind, ...given);
    if (kind === 'webgl2' && made && !gl) {
      gl = made;
      timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    }
    return made;
  };
  const next = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (draw) =>
    next((now) => {
      drawings = 0;
      triangles = 0;
      const query = meter.on && timer && !meter.waits ? gl.createQuery() : null;
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      const from = performance.now();
      draw(now);
      const processor = performance.now() - from;
      if (query) gl.endQuery(timer.TIME_ELAPSED_EXT);
      if (meter.on && drawings > 0) {
        const picture = { at: now, drawings, triangles, processor };
        if (meter.waits) {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
          picture.graphics = performance.now() - from - processor;
        }
        meter.pictures.push(picture);
        if (query) asked.push([query, picture]);
      }
      while (asked.length > 0 && gl.getQueryParameter(asked[0][0], gl.QUERY_RESULT_AVAILABLE)) {
        const [answered, picture] = asked.shift();
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
          picture.graphics = gl.getQueryParameter(answered, gl.QUERY_RESULT) / 1e6;
        }
        gl.deleteQuery(answered);
      }
    });
})();`;

/** The value that so large a part of a list lies under: 0.5 is the middle one. */
export function partOf(values: readonly number[], part: number): number | undefined {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))];
}

/** The time that 10, 50 and 95 % of the pictures keep to. The first is the surest: a slow picture also waits for the screen. */
const times = (values: readonly number[]): string =>
  `${[0.1, 0.5, 0.95].map((part) => (partOf(values, part) ?? 0).toFixed(1)).join(' / ')} ms`;

/** One row about many pictures of the same view. */
export function costOf(pictures: readonly Picture[]): string {
  const [first, last] = [pictures[0], pictures.at(-1)];
  if (first === undefined || last === undefined) return 'no pictures, because nothing changed';
  const middle = (values: readonly number[]): string =>
    Math.round(partOf(values, 0.5) ?? 0).toString();
  const graphics = pictures.flatMap(({ graphics: took }) => (took === undefined ? [] : [took]));
  const each = pictures.length > 1 ? (1000 * (pictures.length - 1)) / (last.at - first.at) : 0;
  return [
    `${each.toFixed(0).padStart(3)} pictures/s`,
    `processor ${times(pictures.map(({ processor }) => processor))}`,
    graphics.length === 0 ? 'graphics unknown' : `graphics ${times(graphics)}`,
    `${middle(pictures.map(({ drawings }) => drawings))} drawings`,
    `${middle(pictures.map(({ triangles }) => triangles))} triangles`,
  ].join(' | ');
}
