// What the layers have in common that the app draws on the map itself (EP-024):
// a program for the graphics chip, and the numbers of its corners.

/** The numbers of a corner, by their names in the program. */
export type Parts = readonly (readonly [name: string, count: number])[];

/** How many numbers a corner has. */
export const drawn = (parts: Parts): number => parts.reduce((sum, [, count]) => sum + count, 0);

export interface Program {
  readonly program: WebGLProgram;
  /** Where the corners lie, and how the program reads them. */
  readonly buffer: WebGLBuffer;
  readonly corners: WebGLVertexArrayObject;
}

/** Gets a program ready that draws corners with these numbers. */
export function programOf(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
  parts: Parts,
): Program {
  const program = gl.createProgram();
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  parts.forEach(([name], i) => {
    gl.bindAttribLocation(program, i, name);
  });
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'The layer has no program.');
  }
  const [buffer, corners] = [gl.createBuffer(), gl.createVertexArray()];
  gl.bindVertexArray(corners);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let from = 0;
  parts.forEach(([, count], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, count, gl.FLOAT, false, drawn(parts) * 4, from * 4);
    from += count;
  });
  gl.bindVertexArray(null);
  return { program, buffer, corners };
}

/** A colour of the map in three numbers from 0 to 1. */
export function rgbOf(colour: string): readonly number[] {
  const number = Number.parseInt(colour.slice(1), 16);
  return [16, 8, 0].map((by) => ((number >> by) & 255) / 255);
}
