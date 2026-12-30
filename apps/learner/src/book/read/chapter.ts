// A lesson as a chapter of a book (S40, D-242): what opens each part, its picture and what
// one reads beside it, one thing at a time, and the sources of the part together at its end.
import { formatSourceReference, type SourceReference } from '@teoriproffs/content-schema';
import type { StoredLesson } from '@teoriproffs/local-store';

import { textIn, type ShownText } from '../../i18n/contentText';
import type { Language } from '../../i18n/languages';

export interface NamedLine {
  readonly name: ShownText;
  readonly line: ShownText;
}

/** Whether the names are letters or short numbers, so that each fits in a round. */
export const areLetters = (rows: readonly NamedLine[]): boolean =>
  rows.every(({ name }) => name.text.length <= 3);

/** Words to read, the one sentence to take along, or an advice that no provision demands (D-230). */
export interface Passage {
  readonly kind: 'words' | 'key' | 'advice';
  readonly title: ShownText | undefined;
  readonly text: ShownText;
  readonly rows: readonly NamedLine[];
  /** The road signs that it speaks of, by their IDs. */
  readonly signs: readonly string[];
}

export interface Part {
  readonly title: ShownText;
  /** What one reads before the picture comes. */
  readonly opens: readonly Passage[];
  /** What the picture shows, for screen readers, and the name of its scene. */
  readonly scene: { readonly name: string; readonly alt: ShownText } | undefined;
  /** What one reads beside the picture: each step begins with a title. */
  readonly steps: readonly (readonly Passage[])[];
  readonly sources: readonly SourceReference[];
}

export interface Chapter {
  readonly title: ShownText;
  readonly intro: ShownText | undefined;
  readonly parts: readonly Part[];
  readonly remember: readonly ShownText[];
}

type Paragraph = Extract<StoredLesson['blocks'][number], { type: 'paragraph' }>;

/** A part while its blocks come one after the other. */
interface Draft {
  title: ShownText;
  opens: Passage[];
  scene: Part['scene'];
  steps: Passage[][];
  sources: Map<string, SourceReference>;
}

export function chapterOf(lesson: StoredLesson, language: Language): Chapter {
  const say = (text: Parameters<typeof textIn>[0]) => textIn(text, language);
  const passageOf = (block: Paragraph): Passage => ({
    kind: block.key === true ? 'key' : block.advice === true ? 'advice' : 'words',
    title: block.title === undefined ? undefined : say(block.title),
    text: say(block.text),
    rows: (block.rows ?? []).map(({ name, value }) => ({ name: say(name), line: say(value) })),
    signs: [],
  });
  const parts: Draft[] = [];
  let remember: readonly ShownText[] = [];
  for (const block of lesson.blocks) {
    if (block.type === 'heading') {
      parts.push({
        title: say(block.text),
        opens: [],
        scene: undefined,
        steps: [],
        sources: new Map(),
      });
    }
    if (block.type === 'remember') remember = block.points.map(say);
    const part = parts.at(-1);
    if (part === undefined) continue;
    if (block.type === 'scene') part.scene = { name: block.scene, alt: say(block.alt) };
    if (block.type === 'signs') {
      // Signs belong to the words over them.
      const words = part.steps.at(-1) ?? part.opens;
      const last = words.pop();
      if (last !== undefined) words.push({ ...last, signs: block.signs });
    }
    if (block.type !== 'paragraph') continue;
    for (const source of block.sources) part.sources.set(formatSourceReference(source), source);
    // A title begins a step of the picture, and what comes without one goes on with it.
    if (part.scene === undefined) part.opens.push(passageOf(block));
    else if (block.title !== undefined || part.steps.length === 0)
      part.steps.push([passageOf(block)]);
    else part.steps.at(-1)?.push(passageOf(block));
  }
  return {
    title: say(lesson.title),
    intro: lesson.intro === undefined ? undefined : say(lesson.intro),
    parts: parts.map(({ sources, ...part }) => ({ ...part, sources: [...sources.values()] })),
    remember,
  };
}
