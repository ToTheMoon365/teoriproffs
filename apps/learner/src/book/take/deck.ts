// A lesson as steps (S40, D-242): one thing at a time, in the order in which its
// blocks teach it. A heading begins a part. Its first paragraph opens the part, and
// what the numbers of its picture point at, and its rows, get a step each. Every
// paragraph after that is a step whose first sentence is its headline.
import type { SourceReference } from '@teoriproffs/content-schema';
import type { StoredLesson } from '@teoriproffs/local-store';

import { textIn, type ShownText } from '../../i18n/contentText';
import type { Language } from '../../i18n/languages';

/** Where the words of a step come from, and whether they are advice that no provision demands (D-230). */
interface Backing {
  readonly sources: readonly SourceReference[];
  readonly advice: boolean;
}

export interface NamedLine {
  readonly name: ShownText;
  readonly line: ShownText;
}

export type Beat = {
  /** The part that it belongs to, from 0. The cover belongs to none. */
  readonly part: number;
} & (
  | { readonly kind: 'cover'; readonly title: ShownText }
  | ({
      /** What opens a part, with a few short rows that one sees together, or a paragraph of it. */
      readonly kind: 'opens' | 'says';
      readonly title: ShownText;
      readonly text: ShownText | undefined;
      readonly rows: readonly NamedLine[];
      /** What the picture shows, for screen readers. */
      readonly alt: ShownText | undefined;
    } & Backing)
  | ({
      /** One of several things, with its number when they have an order. */
      readonly kind: 'point';
      readonly number: number | undefined;
      readonly title: ShownText;
      readonly text: ShownText;
    } & Backing)
  | ({
      /** Things to know by their looks, all at once. */
      readonly kind: 'names';
      readonly title: ShownText;
      readonly text: ShownText;
      readonly names: readonly ShownText[];
    } & Backing)
  | { readonly kind: 'remember'; readonly points: readonly ShownText[] }
);

/** A name and what it says, as in "Stolen: nå pedalerna med böjda knän". */
function split({ text, language }: ShownText): NamedLine | undefined {
  const [, name, line] = /^([^:]+): (.+)$/su.exec(text) ?? [];
  if (name === undefined || line === undefined) return undefined;
  const begins = line.charAt(0).toLocaleUpperCase(language) + line.slice(1);
  return { name: { text: name, language }, line: { text: begins, language } };
}

/** The first sentence as a headline, and the rest of the words under it. */
function headline({ text, language }: ShownText): { title: ShownText; text?: ShownText } {
  const [, first = text, end = '', rest] = /^(.+?)([.?!؟])\s+(\S.*)$/su.exec(text) ?? [];
  const title = { text: end === '.' ? first : first + end, language };
  return rest === undefined
    ? { title: { text: text.replace(/\.$/u, ''), language } }
    : { title, text: { text: rest, language } };
}

/** The names of so few letters stand together as rows, such as P, R, N and D. */
const shortName = 2;
/** So many things in one picture are a step of their own, with all their names. */
const manyNames = 6;

/** A line that stands alone ends as a sentence does. */
const ended = ({ text, language }: ShownText): ShownText => ({
  text: /[.?!؟]$/u.test(text) ? text : `${text}.`,
  language,
});

export function deckOf(lesson: StoredLesson, language: Language): readonly Beat[] {
  const say = (text: Parameters<typeof textIn>[0]) => textIn(text, language);
  const beats: Beat[] = [{ kind: 'cover', part: -1, title: say(lesson.title) }];
  let part = -1;
  let heading: ShownText | undefined;
  let alt: ShownText | undefined;
  let legend: readonly ShownText[] = [];
  for (const block of lesson.blocks) {
    if (block.type === 'heading') {
      part += 1;
      heading = say(block.text);
      alt = undefined;
      legend = [];
    } else if (block.type === 'scene') {
      alt = say(block.alt);
      legend = (block.legend ?? []).map(say);
    } else if (block.type === 'remember') {
      beats.push({ kind: 'remember', part: part + 1, points: block.points.map(say) });
    } else if (block.type === 'paragraph') {
      const backing = { sources: block.sources, advice: block.advice === true };
      const text = say(block.text);
      const rows = (block.rows ?? []).map(({ name, value }) => {
        const shown = say(name);
        // On this page nothing needs a number to be found.
        const bare = shown.text.replace(/ \(\d\)$/u, '');
        return { name: { ...shown, text: bare }, line: say(value) };
      });
      const together = rows.every(({ name }) => name.text.length <= shortName);
      const points = legend.flatMap((entry) => split(entry) ?? []);
      if (heading !== undefined && points.length === 0 && legend.length >= manyNames) {
        beats.push({ kind: 'names', part, title: heading, text, names: legend, ...backing });
      } else {
        const words = heading === undefined ? headline(text) : { title: heading, text };
        beats.push({
          kind: heading === undefined ? 'says' : 'opens',
          part,
          title: words.title,
          text: words.text,
          rows: together ? rows : [],
          alt,
          ...backing,
        });
        const each = (named: readonly NamedLine[], numbered: boolean) => {
          named.forEach(({ name, line }, i) => {
            const number = numbered ? i + 1 : undefined;
            beats.push({ kind: 'point', part, number, title: name, text: ended(line), ...backing });
          });
        };
        each(points, true);
        if (!together) each(rows, false);
      }
      heading = undefined;
      alt = undefined;
      legend = [];
    }
  }
  return beats;
}

/** How many steps each part has, in their order. */
export function partsOf(beats: readonly Beat[]): readonly number[] {
  const parts: number[] = [];
  for (const { part } of beats) if (part >= 0) parts[part] = (parts[part] ?? 0) + 1;
  return parts;
}
