// The official pictures of the signs along a road (EP-024), as text, by their
// codes in vägmärkesförordningen. signFaces.json has the files of
// content/se-b/media letter for letter, and a test holds them equal. A sign that
// points the other way, and one with a number that only the place knows, is made
// of the parts of its own file.
import faces from './signFaces.json';

export type Face = keyof typeof faces;
export const isFace = (code: string): code is Face => code in faces;

/** The two edges of the red bar on the sign of a forbidden turn, and its arrow without the gap for the bar. */
const turn = {
  bar: 'M76.89 78.87L96.44 62.47L263.26 261.29L243.72 277.69z',
  arrow:
    'M54.24 131.72l31.18-31.18v11.33h106.35c26.3 0 47.63 21.33 47.63 47.63v116.41h-39.69v-116.41c0-4.39-3.55-7.94-7.94-7.94h-106.35v11.34z',
};

/** Which way the arrow or the bend of a sign points in its file. */
const points: Readonly<Record<string, 'left' | 'right'>> = {
  ...{ a1: 'left', a2: 'left', c25: 'left', e16: 'right' },
};

/** The picture of a sign by its code, such as a19, or c25-right where it has a side. */
export function faceOf(sign: string): string | undefined {
  const [code = '', side] = sign.split('-');
  if (!isFace(code)) return undefined;
  const face = faces[code];
  if (code === 'a3' || code === 'a4') return withoutNumber(face);
  if (side === undefined || side === points[code]) return face;
  return code === 'c25' ? forbidsRight(face) : mirrored(face);
}

const wideOf = (face: string) => /viewBox="0 0 ([\d.]+)/u.exec(face)?.[1] ?? '0';
const partsOf = (face: string) => face.match(/<path [^>]+>/gu) ?? [];
const headOf = (face: string) => face.slice(0, face.indexOf('<path'));
const turnedAround = (parts: string, face: string) =>
  `<g transform="translate(${wideOf(face)}) scale(-1 1)">${parts}</g>`;

const mirrored = (face: string) =>
  `${headOf(face)}${turnedAround(partsOf(face).join(''), face)}</svg>`;

/** Its bar leans the same way as that of the other turn. */
function forbidsRight(face: string): string {
  const arrow = `<path d="${turn.arrow}" fill="#000000"/>`;
  const bar = `<path d="${turn.bar}" fill="#ee3a42"/>`;
  return `${headOf(face)}${partsOf(face).slice(0, 3).join('')}${turnedAround(arrow, face)}${bar}</svg>`;
}

/** A hill without how steep it is, which no photograph says: the triangle, its ground and the slope. */
const withoutNumber = (face: string) =>
  `${headOf(face)}${[0, 1, 5].map((part) => partsOf(face)[part] ?? '').join('')}</svg>`;
