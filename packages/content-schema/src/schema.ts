import {
  countryEvents,
  lights,
  longRoads,
  motorwayEvents,
  prioritySigns,
  roadUserKinds,
  roads,
  traffics,
  walkedWays,
  weathers,
} from '@teoriproffs/simulator';
import { z } from 'zod';

import { contentLanguages, type ContentLanguage } from './languages.ts';

// Building blocks.

/** Text with at least one character that is not white space. */
const text = z.string().regex(/\S/, { error: 'must not be empty' });

/** Lowercase letters and digits in groups joined by single hyphens, for example `area-1`. */
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
  error: 'must be lowercase letters and digits, joined by single hyphens',
});

const count = z.int({ error: 'must be a whole number' });

/** A place in an order, or the number of a point or a dash, which counts from 1. */
const place = count.min(1, { error: 'must be 1 or more' });

/** A file in the media folder of the package. The schema checks the name, not that the file exists. */
const imageFile = z.string().regex(/^media\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:avif|jpg|png|svg|webp)$/, {
  error: 'must be an image in the media folder, for example media/sign-a1.svg',
});
const videoFile = z.string().regex(/^media\/[a-z0-9]+(?:-[a-z0-9]+)*\.mp4$/, {
  error: 'must be an MP4 video in the media folder, for example media/overtaking.mp4',
});

/**
 * A text in the content languages. The Swedish original is always there. The
 * translations may be missing while an item is a draft, and the content checks
 * require them from the state verified on (SWR-CMS-013).
 */
const localizedTextSchema = z.strictObject({
  sv: text,
  en: text.optional(),
  ar: text.optional(),
  so: text.optional(),
} satisfies Record<ContentLanguage, z.ZodType>);

/** A provision that an item is based on (SWR-CMS-003). */
const sourceReferenceSchema = z.strictObject({
  /** The name of the statute, regulation or syllabus, for example Trafikförordningen. */
  name: text,
  /** Its number in the code of statutes or in the authority's series, for example 1998:1276. */
  number: text,
  /** The chapter and section, for example 3 kap. 18 §. */
  section: text,
});

/** Whether an item is original work or comes from a named free source, and whether AI took part in writing it (SWR-CMS-032). */
const originSchema = z.discriminatedUnion('work', [
  z.strictObject({ work: z.literal('original'), ai: z.boolean() }),
  z.strictObject({ work: z.literal('free-source'), source: text, ai: z.boolean() }),
]);

/** The states of the verification flow of D-037 (SWR-CMS-025). */
export const contentStates = ['draft', 'verified', 'approved', 'withdrawn'] as const;

/** The value of `against` in a verification of a translation against the Swedish original. */
export const againstOriginal = 'original';

/** One verification of one language version of one item version (SWR-CMS-029). */
const verificationRecordSchema = z.strictObject({
  /** The item version that was verified. */
  version: count.min(1),
  /** The language version that was verified. */
  language: z.enum(contentLanguages),
  /**
   * What the language version was verified against: `original` for a
   * translation that was compared with the Swedish original, or a cited
   * provision as formatSourceReference writes it.
   */
  against: text,
  result: z.enum(['passed', 'failed']),
  /** A named person, or an AI agent with the model that it ran on. */
  verifier: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('person'), name: text }),
    z.strictObject({ kind: z.literal('agent'), name: text, model: text }),
  ]),
  /** The time of the verification in ISO 8601 with an offset, for example 2026-12-01T12:00:00Z. */
  at: z.iso.datetime({ offset: true, error: 'must be a time such as 2026-12-01T12:00:00Z' }),
});

/** The fields that every content item has. */
const itemFields = {
  id: slug,
  /** The ID of the package that the item belongs to. */
  package: slug,
  /** Grows by one with each change of the item (SWR-CMS-033). */
  version: count.min(1),
  state: z.enum(contentStates),
  sources: z.array(sourceReferenceSchema).min(1, { error: 'needs at least one source reference' }),
  origin: originSchema,
  verifications: z.array(verificationRecordSchema).default([]),
};

// Questions.

/** The image or video of a question. Video comes later (SWR-CMS-012), but the test package has one. */
const questionMediaSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('image'),
    file: imageFile,
    neededToAnswer: z.boolean(),
    alt: localizedTextSchema.optional(),
  }),
  z.strictObject({
    type: z.literal('video'),
    file: videoFile,
    neededToAnswer: z.boolean(),
    alt: localizedTextSchema.optional(),
  }),
]);

const answerOptionSchema = z.strictObject({
  /** Stays the same across versions, because the app stores the chosen option with each answer. */
  id: z.string().regex(/^[a-z]$/, { error: 'must be one lowercase letter' }),
  text: localizedTextSchema.optional(),
  image: z.strictObject({ file: imageFile, alt: localizedTextSchema }).optional(),
  correct: z.boolean().default(false),
  explanation: localizedTextSchema.optional(),
});

/** A question with everything that SWR-CMS-023 lists. */
export const questionSchema = z.strictObject({
  kind: z.literal('question'),
  ...itemFields,
  testArea: slug,
  /** The single fact or rule that the question tests (SyRS, section 5). */
  knowledgePoint: slug,
  text: localizedTextSchema,
  media: questionMediaSchema.optional(),
  options: z.array(answerOptionSchema),
});

// Road signs and theory.

/** A road sign with everything that SWR-CMS-049 lists. */
export const roadSignSchema = z.strictObject({
  kind: z.literal('road-sign'),
  ...itemFields,
  /** The sign's code in the regulation, for example A1. */
  code: text,
  /** The ID of one of the package's road sign categories (SWR-CMS-050). */
  category: slug,
  name: localizedTextSchema,
  /** What the sign warns of, forbids, requires or tells. */
  meaning: localizedTextSchema,
  /** The sign itself. Its name serves as the text alternative. */
  image: imageFile,
  /**
   * The IDs of the signs that a learner easily takes this one for (SWR-CMS-062).
   * One of two such signs names the other, and it holds for both.
   */
  similar: z.array(slug).default([]),
});

/**
 * A theory section of a test area. The lesson of a moment replaced it in the
 * pilot (SWR-CMS-010), and it stays for the releases that hold it.
 */
export const theorySectionSchema = z.strictObject({
  kind: z.literal('theory-section'),
  ...itemFields,
  testArea: slug,
  title: localizedTextSchema,
  text: localizedTextSchema,
  images: z.array(z.strictObject({ file: imageFile, alt: localizedTextSchema })).default([]),
});

// Moments and the course plan.

/**
 * A moment with everything that SWR-CMS-055 lists: what the learner studies
 * at one time, one topic of one test area with the knowledge points that its
 * questions test. The book shows the moments of each test area by their place
 * in the book, and Din plan takes all of them by their place in the plan
 * (D-154, D-155).
 */
export const momentSchema = z.strictObject({
  kind: z.literal('moment'),
  ...itemFields,
  testArea: slug,
  name: localizedTextSchema,
  /**
   * The place of the moment among the moments of its test area, from 1. The
   * test areas are the chapters of the book, in the order of the package
   * definition.
   */
  book: place,
  /** The place of the moment in the plan, from 1, which starts with what a beginner needs first. */
  plan: place,
  /** The knowledge points that the moment teaches. The knowledge point of a question belongs to one moment (SWR-CMS-011). */
  knowledgePoints: z.array(slug).min(1, { error: 'needs at least one knowledge point' }),
  /** The IDs of the goals of the package's course plan that the moment covers (SWR-CMS-056). */
  goals: z.array(slug).default([]),
});

// Lessons.

/** A picture of the package's own, with its text alternative. */
const pictureSchema = z.strictObject({ file: imageFile, alt: localizedTextSchema });

/**
 * A scene of the book by a slug that the app knows, with its text alternative:
 * a picture that the book draws itself (D-241). The app shows the text
 * alternative in place of a scene that it does not know.
 */
const sceneSchema = z.strictObject({ scene: slug, alt: localizedTextSchema });

/** A row of a paragraph: what it is about, such as 50 km/h, and its value, such as 14 metres. */
const lessonRowSchema = z.strictObject({ name: localizedTextSchema, value: localizedTextSchema });

/**
 * One block of a lesson. The content checks say which of them need a source
 * (SWR-CMS-060).
 */
const lessonBlockSchema = z.discriminatedUnion('type', [
  /** The heading of a point of the lesson, over the blocks that teach it. */
  z.strictObject({ type: z.literal('heading'), text: localizedTextSchema }),
  /** A few short sentences, maybe with points or rows under them, and the sources that back them all. */
  z.strictObject({
    type: z.literal('paragraph'),
    /** What it is about, in a few words over it: a step of the scene before it, in a lesson that is read with one (D-242). */
    title: localizedTextSchema.optional(),
    text: localizedTextSchema,
    points: z.array(localizedTextSchema).min(2, { error: 'needs at least two points' }).optional(),
    rows: z.array(lessonRowSchema).min(2, { error: 'needs at least two rows' }).optional(),
    /** Whether it is the one sentence to take along from what stands before it (D-242). */
    key: z.literal(true).optional(),
    /** Whether it is advice that no provision demands. The app says so (D-230). */
    advice: z.literal(true).optional(),
    sources: z.array(sourceReferenceSchema).default([]),
  }),
  z.strictObject({ type: z.literal('picture'), ...pictureSchema.shape }),
  /** A scene, and what its numbers point at, in their order from 1. */
  z.strictObject({
    type: z.literal('scene'),
    ...sceneSchema.shape,
    legend: z.array(localizedTextSchema).min(1, { error: 'needs at least one text' }).optional(),
  }),
  /** Road signs of the package, by the IDs of their items, side by side with their names. */
  z.strictObject({
    type: z.literal('signs'),
    signs: z
      .array(slug)
      .min(1, { error: 'needs at least one road sign' })
      .max(6, { error: 'has more than six road signs' }),
  }),
  /** What to remember of the lesson, in a few short points that its paragraphs have said. */
  z.strictObject({
    type: z.literal('remember'),
    points: z.array(localizedTextSchema).min(2, { error: 'needs at least two points' }),
  }),
]);

/** An answer option of a check question. Its ID stays the same across versions, as a question's does. */
const checkOptionSchema = z.strictObject({
  id: z.string().regex(/^[a-z]$/, { error: 'must be one lowercase letter' }),
  text: localizedTextSchema,
  correct: z.boolean().default(false),
});

/**
 * A question of a moment's check (SWR-CMS-058): its text, maybe a picture or
 * a scene, its answer options with the right one, and one explanation of the
 * right answer with its sources. Check questions stay apart from the question
 * bank, and their answers stay out of the estimates of the test.
 */
const checkQuestionSchema = z.strictObject({
  /** Stays the same across versions, because the app stores the answers of the check with it. */
  id: slug,
  text: localizedTextSchema,
  picture: pictureSchema.optional(),
  scene: sceneSchema.optional(),
  options: z.array(checkOptionSchema),
  explanation: localizedTextSchema,
  sources: z.array(sourceReferenceSchema).min(1, { error: 'needs at least one source reference' }),
});

/**
 * The lesson of a moment (SWR-CMS-010): Teoriproffs' own theory of the moment in
 * blocks, with a heading over each point, paragraphs, pictures, road signs and
 * what to remember, and the check of three to five questions that ends it
 * (SWR-CMS-058, SWR-CMS-059, D-152). The item's sources
 * list every source that a paragraph or a check question references, so that
 * the verifications cover each one (SWR-CMS-026).
 */
export const lessonSchema = z.strictObject({
  kind: z.literal('lesson'),
  ...itemFields,
  /** The ID of the moment that the lesson teaches. A moment has one lesson. */
  moment: slug,
  title: localizedTextSchema,
  /** What the lesson is about, in a sentence or two under its title. It teaches nothing on its own, so it has no source (D-242). */
  intro: localizedTextSchema.optional(),
  blocks: z.array(lessonBlockSchema).min(1, { error: 'needs at least one paragraph' }),
  check: z.array(checkQuestionSchema),
});

// Traffic situations.

/** How many quarters the houses and gardens round a place are turned, so that the same one looks like another. */
const turned = count.min(0).max(3).default(0);

/** A crossing. A place whose kind is left out is one (SWR-CMS-082). */
const crossingSchema = z.strictObject({
  kind: z.literal('crossing').optional(),
  /** The sign at the crossing on each road that has one, by its code. */
  signs: z.partialRecord(z.enum(roads), z.enum(prioritySigns)).default({}),
  turned,
  /** The roads that one can walk over at a crossing with stripes, and those that one can cycle over beside it (SWR-CMS-090). */
  walks: z.array(z.enum(roads)).optional(),
  cycles: z.array(z.enum(roads)).optional(),
});

/** A roundabout with one lane where four roads meet. All of them have the same signs. */
const roundaboutSchema = z.strictObject({ kind: z.literal('roundabout'), turned });

/** A road user of a situation, who comes to the place on one road and leaves it by another. */
const roadUserSchema = z.strictObject({
  /** The learner's own car has the ID you. */
  id: slug,
  kind: z.enum(roadUserKinds),
  from: z.enum(roads),
  to: z.enum(roads),
  /** Whether it is in the roundabout already, just before the road ahead of its own (SWR-CMS-083). */
  inRing: z.boolean().optional(),
  /** The road that somebody walks or cycles over, from its side at the one road to its side at the other (SWR-CMS-090). */
  over: z.enum(roads).optional(),
});

/** What every traffic situation has, whatever the learner does in it. */
const situationFields = {
  kind: z.literal('situation'),
  ...itemFields,
  /** The ID of the exercise of one of the package's places that the situation belongs to (SWR-CMS-077), such as a left turn. */
  exercise: slug,
  /** The place of the situation among those of its exercise, from 1, which starts with the easiest. */
  number: place,
  /** The knowledge point that the situation trains. It belongs to a moment, as that of a question does. */
  knowledgePoint: slug,
  /**
   * The scene in one sentence, for example Somebody comes from the right. It
   * names a cyclist, but never a taxi, a bus or a truck, because the situation
   * can come back with other vehicles in it (SWR-CMS-080). A truck that the
   * learner catches up with on a motorway is there every time, and has its name.
   */
  summary: localizedTextSchema,
  light: z.enum(lights).default('day'),
  weather: z.enum(weathers).default('dry'),
};

/** The learner says who drives first, and who after that. */
const rightOfWaySituationSchema = z.strictObject({
  ...situationFields,
  task: z.literal('order'),
  place: z.discriminatedUnion('kind', [crossingSchema, roundaboutSchema]),
  roadUsers: z.array(roadUserSchema).min(2, { error: 'needs at least two road users' }),
  /** An order in which the road users may drive, by their IDs (SWR-CMS-068). */
  order: z.array(slug),
});

/** The learner drives, with a teacher in the seat beside (SWR-CMS-084). */
const driveSituationSchema = z.strictObject({
  ...situationFields,
  task: z.literal('drive'),
  place: roundaboutSchema,
  /** The road out that the teacher asks for. The learner comes from the south, so south is to turn back. */
  to: z.enum(roads),
  /** The kind of traffic. Its vehicles differ from drive to drive, so they have no place here. */
  traffic: z.enum(traffics),
  /**
   * Where somebody walks over the learner's road as the car comes: on the way in, on the way out, or both
   * (SWR-CMS-091). Who it is differs from drive to drive.
   */
  walks: z.enum(walkedWays).optional(),
});

/** The learner drives along a motorway or a country road, with a teacher in the seat beside (SWR-CMS-087). */
const roadSituationSchema = z.strictObject({
  ...situationFields,
  task: z.literal('road'),
  place: z.strictObject({ kind: z.enum(longRoads) }),
  /**
   * What happens there, which says where on the road it is and what the teacher
   * asks for. Who comes differs from drive to drive.
   */
  event: z.enum([...motorwayEvents, ...countryEvents]),
});

/**
 * A traffic situation of the simulator (SWR-CMS-067): a scene as a
 * description, which the app draws in 3D (ADR-013), and what the learner does
 * in it. The content checks play each question with the same rules as the app.
 */
export const situationSchema = z.discriminatedUnion('task', [
  rightOfWaySituationSchema,
  driveSituationSchema,
  roadSituationSchema,
]);

/** A goal of a course plan with the chapter and the section that it comes from (SWR-CMS-056). */
const coursePlanGoalSchema = z.strictObject({
  /**
   * For example 2-2-1-3: the chapter, the section, and the point and the dash
   * in it, where the section has them.
   */
  id: slug,
  /** The chapter and the section, for example 2 kap. 2 §. */
  section: text,
  /** The number of the point in the section, where the section numbers its goals. */
  point: place.optional(),
  /** The place of the dash in the point or the section, where the goal is one of a list of dashes. */
  dash: place.optional(),
  /** The official wording of the goal, in the language of the course plan. */
  wording: text,
});

/**
 * The authority's course plan for the licence of a package, whose goals the
 * moments cover (SWR-CMS-056, SWR-CMS-057). Like a provision, it holds the
 * official text with its source. Like the record of the format check, it
 * stays in the content folder and never goes into a release: the content
 * checks need it, and the app does not.
 */
export const coursePlanSchema = z.strictObject({
  kind: z.literal('course-plan'),
  id: slug,
  package: slug,
  /** The title of the regulation, for example Transportstyrelsens föreskrifter om kursplan, behörighet B. */
  name: text,
  /** Its number in the authority's series, for example TSFS 2011:20. */
  number: text,
  /** The web address that the goals were copied from. */
  source: z.url({ protocol: /^https$/, error: 'must be the https address of the source' }),
  /** The day the goals were copied, for example 2026-12-21. */
  retrieved: z.iso.date({ error: 'must be a date such as 2026-12-21' }),
  goals: z.array(coursePlanGoalSchema).min(1, { error: 'needs at least one goal' }),
});

// Provisions.

/**
 * The wording of a provision that items cite, which each release carries
 * (SWR-CMS-004). Statutes, regulations and official syllabi may be used as
 * they are. A provision is matched to the source references of the items by
 * its name, number and section.
 */
export const provisionSchema = z.strictObject({
  kind: z.literal('provision'),
  id: slug,
  package: slug,
  ...sourceReferenceSchema.shape,
  /**
   * The short name by which a lesson names a source with a long name, such as
   * Unece 121 (SWR-CMS-061, D-160). The wording keeps the full name.
   */
  short: text.optional(),
  /** The official wording, in the language of the statute. */
  wording: text,
  /** The web address that the wording was copied from. */
  source: z.url({ protocol: /^https$/, error: 'must be the https address of the source' }),
  /** The day the wording was copied, for example 2026-12-01. */
  retrieved: z.iso.date({ error: 'must be a date such as 2026-12-01' }),
});

// Packages.

/** The format of the exam simulation (SYS-012, SWR-CMS-005). */
const examFormatSchema = z.strictObject({
  questions: count.min(1),
  scored: count.min(1),
  /** The number of correct scored answers needed to pass. */
  passMark: count.min(1),
  timeLimitMinutes: count.min(1),
  /** The longer time limits that a learner may be granted (SWR-CMS-008). */
  extendedTimeLimitsMinutes: z.array(count.min(1)).default([]),
  /** The number of questions that each test area contributes, by test area ID. */
  questionsPerTestArea: z.record(slug, count.min(0)),
});

/**
 * The record of a check of the exam format against the authority's current
 * format (SWR-CMS-007). The content build asks for one with the first release
 * of a package and with every release that changes its format. It stays in
 * the content folder and never goes into a release, so the release format
 * stays the same.
 */
const examFormatCheckSchema = z.strictObject({
  /** The day of the check, for example 2026-12-13. */
  checkedOn: z.iso.date({ error: 'must be a date such as 2026-12-13' }),
  /** The authority's pages that the format was compared with. */
  sources: z
    .array(z.url({ protocol: /^https$/, error: 'must be the https address of the source' }))
    .min(1, { error: 'needs at least one source' }),
});

/**
 * The free tier of a package (SWR-CMS-038): the questions that a learner may
 * practise without an account, and a fixed exam simulation of other questions
 * with an exam format of its own (SWR-CMS-053). The content checks require the
 * exam to match its format and every question to be in the release.
 */
const freeTierSchema = z.strictObject({
  /** The IDs of the free practice questions. */
  practiceQuestions: z.array(slug).min(1, { error: 'needs at least one question' }),
  /** The IDs of the questions of the free exam simulation, which are always these. */
  examQuestions: z.array(slug).min(1, { error: 'needs at least one question' }),
  /** The format of the free exam simulation, which the checks of SWR-CMS-005 cover too. */
  examFormat: examFormatSchema,
});

/**
 * The kinds of accidents in which somebody dies on a road, as Trafikanalys
 * counts them: by the crash that hit hardest, between those who were in it.
 */
export const accidentKinds = [
  'single',
  'overtaking',
  'rear-end',
  'head-on',
  'turning',
  'crossing',
  'moped',
  'cyclist',
  'walker',
  'wildlife',
] as const;

/** Something that an authority has published and that the app names as a source. */
const publicationSchema = z.strictObject({
  /** Who published it, what it is called, and where in it one finds what the app says. */
  name: text,
  work: text,
  part: text,
  address: z.url({ protocol: /^https$/, error: 'must be the https address of the source' }),
  /** The day it was compared with what the app says, for example 2026-12-27. */
  checkedOn: z.iso.date({ error: 'must be a date such as 2026-12-27' }),
});

/**
 * How many died on the roads in one year, for the places of the simulator
 * (SWR-CMS-089). Every number stands in one table of the official statistics,
 * because whoever works them up may not name Trafikanalys as the source.
 */
const accidentsSchema = z.strictObject({
  /** The year in which they died. */
  year: z.int().min(2000, { error: 'must be a year such as 2025' }),
  source: publicationSchema,
  places: z
    .array(
      z.strictObject({
        /** The ID of a place of the simulator. */
        place: slug,
        /** Where they died, as it stands after "44 dog", such as "på 80-vägar". */
        where: localizedTextSchema,
        /** What a teacher says about it, in one short sentence, and where that stands when the numbers do not say it. */
        says: localizedTextSchema,
        source: publicationSchema.optional(),
        killed: count.min(1),
        /** The most common kinds of accidents there, the most common first, each with the IDs of the exercises or places where one practises against it. */
        kinds: z
          .array(
            z.strictObject({
              kind: z.enum(accidentKinds),
              killed: count.min(1),
              practise: z.array(slug).default([]),
            }),
          )
          .default([]),
      }),
    )
    .min(1, { error: 'needs at least one place' }),
});

/**
 * How many people died in five years in the kind of accident that each exercise
 * of the simulator is about, at such a place (SWR-CMS-094). The app never shows
 * the number: it is added up from the official statistics, and whoever does that
 * may not name their source (D-231). It gives the grade of the risk, whose scale
 * is our own.
 */
const risksSchema = z.strictObject({
  /** The day the numbers were compared with the statistics, for example 2026-12-28. */
  checkedOn: z.iso.date({ error: 'must be a date such as 2026-12-28' }),
  exercises: z
    .array(z.strictObject({ exercise: slug, killed: count.min(0) }))
    .min(1, { error: 'needs at least one exercise' }),
});

/** A package as SWR-CMS-036 defines it. */
export const packageSchema = z.strictObject({
  kind: z.literal('package'),
  id: slug,
  /** ISO 3166-1 alpha-2, for example SE. */
  country: z
    .string()
    .regex(/^[A-Z]{2}$/, { error: 'must be a two-letter country code, for example SE' }),
  /** For example B or AM. */
  licenceCategory: z.string().regex(/^[A-Z][A-Z0-9]*$/, {
    error: 'must be a licence category in capitals, for example B or AM',
  }),
  contentLanguages: z
    .array(z.enum(contentLanguages))
    .min(1, { error: 'needs at least one language' }),
  testAreas: z
    .array(z.strictObject({ id: slug, name: localizedTextSchema }))
    .min(1, { error: 'needs at least one test area' }),
  /**
   * The road sign categories in the order in which the app shows them
   * (SWR-CMS-050). Countries group their signs differently, so each package
   * defines its own.
   */
  roadSignCategories: z
    .array(
      z.strictObject({
        id: slug,
        name: localizedTextSchema,
        /** How to know the signs of the category, such as by their shape and colours (SWR-CMS-063). */
        about: localizedTextSchema,
        /** The ID of the moment that teaches the signs, if one does (SWR-CMS-064). */
        moment: slug.optional(),
        /** The ID of the sign that stands for the category, one of its own with its shape and colours (SWR-CMS-066). */
        sign: slug,
      }),
    )
    .default([]),
  /**
   * The places of the simulator in the order in which the app shows them, such
   * as crossings and roundabouts, each with its exercises in the order in which
   * one learns them (SWR-CMS-076). A place without exercises is one that is
   * still to come, and the app only names it.
   */
  simulatorPlaces: z
    .array(
      z.strictObject({
        id: slug,
        name: localizedTextSchema,
        /** What one practises at the place, in two short sentences. */
        about: localizedTextSchema.optional(),
        exercises: z.array(z.strictObject({ id: slug, name: localizedTextSchema })).default([]),
      }),
    )
    .default([]),
  accidents: accidentsSchema.optional(),
  risks: risksSchema.optional(),
  examFormat: examFormatSchema,
  examFormatCheck: examFormatCheckSchema.optional(),
  /**
   * A package folder may lack its free tier while its questions are written,
   * but the release build requires one (SWR-CMS-038).
   */
  freeTier: freeTierSchema.optional(),
});

// Content files.

export const contentItemSchema = z.discriminatedUnion('kind', [
  questionSchema,
  roadSignSchema,
  theorySectionSchema,
  momentSchema,
  lessonSchema,
  situationSchema,
]);

/** Everything that a content file can hold: one item, a provision, the course plan or the package definition. */
export const contentFileSchema = z.discriminatedUnion('kind', [
  questionSchema,
  roadSignSchema,
  theorySectionSchema,
  momentSchema,
  lessonSchema,
  situationSchema,
  provisionSchema,
  coursePlanSchema,
  packageSchema,
]);

export type LocalizedText = z.output<typeof localizedTextSchema>;
export type SourceReference = z.output<typeof sourceReferenceSchema>;
export type Origin = z.output<typeof originSchema>;
export type ContentState = (typeof contentStates)[number];
export type VerificationRecord = z.output<typeof verificationRecordSchema>;
export type QuestionMedia = z.output<typeof questionMediaSchema>;
export type AnswerOption = z.output<typeof answerOptionSchema>;
export type Question = z.output<typeof questionSchema>;
export type RoadSign = z.output<typeof roadSignSchema>;
export type TheorySection = z.output<typeof theorySectionSchema>;
export type Moment = z.output<typeof momentSchema>;
export type Lesson = z.output<typeof lessonSchema>;
export type LessonBlock = z.output<typeof lessonBlockSchema>;
export type CheckQuestion = z.output<typeof checkQuestionSchema>;
export type Situation = z.output<typeof situationSchema>;
export type RightOfWaySituation = Extract<Situation, { task: 'order' }>;
export type DriveSituation = Extract<Situation, { task: 'drive' }>;
export type RoadSituation = Extract<Situation, { task: 'road' }>;
export type CoursePlan = z.output<typeof coursePlanSchema>;
export type CoursePlanGoal = z.output<typeof coursePlanGoalSchema>;
export type ExamFormat = z.output<typeof examFormatSchema>;
export type Accidents = z.output<typeof accidentsSchema>;
export type Risks = z.output<typeof risksSchema>;
export type AccidentKind = (typeof accidentKinds)[number];
export type FreeTier = z.output<typeof freeTierSchema>;
export type ContentPackage = z.output<typeof packageSchema>;
export type Provision = z.output<typeof provisionSchema>;
export type ContentItem = z.output<typeof contentItemSchema>;
export type ContentFile = z.output<typeof contentFileSchema>;

/** A content file as it is written, before defaults are filled in. */
export type ContentFileInput = z.input<typeof contentFileSchema>;
