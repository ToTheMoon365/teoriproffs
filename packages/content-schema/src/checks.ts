import {
  RightOfWay,
  everyRoadWaits,
  isRoundabout,
  learner,
  longRoadOf,
  ordersOf,
  playOrder,
  provisionOf,
  provisionOfRemark,
  provisionsOnRoad,
  quarters,
  roadAt,
  showsWhy,
  standsWhereOneWalks,
  turnOf,
  variantsOf,
  type CitedProvision,
  type Duty,
} from '@teoriproffs/simulator';

import {
  contentLanguages,
  languageNames,
  originalLanguage,
  type ContentLanguage,
} from './languages.ts';
import type { ContentProblem } from './problems.ts';
import {
  againstOriginal,
  type Accidents,
  type ContentItem,
  type ContentPackage,
  type ContentState,
  type CoursePlan,
  type DriveSituation,
  type ExamFormat,
  type FreeTier,
  type Lesson,
  type LessonBlock,
  type LocalizedText,
  type Moment,
  type Provision,
  type SourceReference,
  type Question,
  type RightOfWaySituation,
  type Risks,
  type RoadSign,
  type Situation,
  type TheorySection,
  type VerificationRecord,
} from './schema.ts';
import { formatSourceReference } from './sources.ts';

type Report = (path: string, message: string, requirement: string) => void;

/**
 * Items in these states must be complete and verified: a verified item waits
 * for approval, and an approved item goes into the next content release.
 * Drafts may be incomplete, and withdrawn items stay out of releases
 * (SWR-CMS-034).
 */
function mustBeComplete(state: ContentState): boolean {
  return state === 'verified' || state === 'approved';
}

/** The checks on a single item that the schema cannot express. */
export function checkItem(item: ContentItem): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const report: Report = (path, message, requirement) => {
    problems.push({ item: item.id, path, message, requirement });
  };
  switch (item.kind) {
    case 'question':
      checkQuestion(item, report);
      break;
    case 'road-sign':
      checkRoadSign(item, report);
      break;
    case 'theory-section':
      checkTheorySection(item, report);
      break;
    case 'moment':
      checkMoment(item, report);
      break;
    case 'lesson':
      checkLesson(item, report);
      break;
    case 'situation':
      checkSituation(item, report);
      break;
  }
  if (mustBeComplete(item.state)) checkVerifications(item, report);
  return problems;
}

function checkQuestion(question: Question, report: Report): void {
  const { options } = question;
  if (options.length < 2 || options.length > 5) {
    report(
      'options',
      `a question needs 2 to 5 answer options, not ${String(options.length)}`,
      'SWR-CMS-001',
    );
  }
  const correct = options.filter((option) => option.correct).length;
  if (correct !== 1) {
    report(
      'options',
      `a question needs exactly one correct option, not ${String(correct)}`,
      'SWR-CMS-001',
    );
  }

  const ids = new Set<string>();
  options.forEach((option, index) => {
    const at = `options[${String(index)}]`;
    if (ids.has(option.id)) report(`${at}.id`, `option ${option.id} appears twice`, 'SWR-CMS-023');
    ids.add(option.id);
    if (option.text === undefined && option.image === undefined) {
      report(at, `option ${option.id} needs a text or an image`, 'SWR-CMS-023');
    }
  });

  const { media } = question;
  if (media?.neededToAnswer === true && media.alt === undefined) {
    report(
      'media.alt',
      `the ${media.type} is needed to answer but has no text alternative`,
      'SWR-CMS-015',
    );
  }

  if (!mustBeComplete(question.state)) return;
  requireAllLanguages(question.text, 'text', 'the question text', 'SWR-CMS-013', report);
  options.forEach((option, index) => {
    const at = `options[${String(index)}]`;
    if (option.text !== undefined) {
      requireAllLanguages(
        option.text,
        `${at}.text`,
        `the text of option ${option.id}`,
        'SWR-CMS-013',
        report,
      );
    }
    if (option.image !== undefined) {
      const what = `the text alternative of the image of option ${option.id}`;
      requireAllLanguages(option.image.alt, `${at}.image.alt`, what, 'SWR-CMS-015', report);
    }
    if (option.explanation === undefined) {
      report(`${at}.explanation`, `option ${option.id} has no explanation`, 'SWR-CMS-002');
    } else {
      const what = `the explanation of option ${option.id}`;
      requireAllLanguages(option.explanation, `${at}.explanation`, what, 'SWR-CMS-002', report);
    }
  });
  if (media?.alt !== undefined) {
    const requirement = media.neededToAnswer ? 'SWR-CMS-015' : 'SWR-CMS-013';
    requireAllLanguages(
      media.alt,
      'media.alt',
      `the text alternative of the ${media.type}`,
      requirement,
      report,
    );
  }
}

function checkRoadSign(sign: RoadSign, report: Report): void {
  for (const other of duplicates(sign.similar)) {
    report('similar', `lists road sign ${other} twice`, 'SWR-CMS-062');
  }
  if (sign.similar.includes(sign.id)) {
    report('similar', 'names the sign itself', 'SWR-CMS-062');
  }
  if (!mustBeComplete(sign.state)) return;
  requireAllLanguages(sign.name, 'name', 'the name', 'SWR-CMS-013', report);
  requireAllLanguages(sign.meaning, 'meaning', 'the meaning', 'SWR-CMS-013', report);
}

function checkTheorySection(section: TheorySection, report: Report): void {
  if (!mustBeComplete(section.state)) return;
  requireAllLanguages(section.title, 'title', 'the title', 'SWR-CMS-013', report);
  requireAllLanguages(section.text, 'text', 'the text', 'SWR-CMS-013', report);
  section.images.forEach((image, index) => {
    const what = `the text alternative of image ${String(index + 1)}`;
    requireAllLanguages(image.alt, `images[${String(index)}].alt`, what, 'SWR-CMS-013', report);
  });
}

/**
 * A moment names each of its knowledge points and goals once (SWR-CMS-055,
 * SWR-CMS-056), and from the state verified on, its name is in every
 * language. The release build checks the moments against each other, the
 * questions and the course plan.
 */
function checkMoment(moment: Moment, report: Report): void {
  for (const point of duplicates(moment.knowledgePoints)) {
    report('knowledgePoints', `lists knowledge point ${point} twice`, 'SWR-CMS-055');
  }
  for (const goal of duplicates(moment.goals)) {
    report('goals', `lists goal ${goal} twice`, 'SWR-CMS-056');
  }
  if (!mustBeComplete(moment.state)) return;
  requireAllLanguages(moment.name, 'name', 'the name', 'SWR-CMS-013', report);
}

/** Every text of a block of a lesson, with its path in the block and its name in a problem. */
function textsOfBlock(block: LessonBlock): { text: LocalizedText; path: string; what: string }[] {
  const numbered = (texts: readonly LocalizedText[] | undefined, path: string, what: string) =>
    (texts ?? []).map((text, index) => ({
      text,
      path: `${path}[${String(index)}]`,
      what: `${what} ${String(index + 1)}`,
    }));
  switch (block.type) {
    case 'heading':
      return [{ text: block.text, path: 'text', what: 'the text' }];
    case 'paragraph':
      return [
        ...(block.title === undefined
          ? []
          : [{ text: block.title, path: 'title', what: 'the title' }]),
        { text: block.text, path: 'text', what: 'the text' },
        ...numbered(block.points, 'points', 'point'),
        ...(block.rows ?? []).flatMap(({ name, value }, index) => [
          {
            text: name,
            path: `rows[${String(index)}].name`,
            what: `the name of row ${String(index + 1)}`,
          },
          {
            text: value,
            path: `rows[${String(index)}].value`,
            what: `the value of row ${String(index + 1)}`,
          },
        ]),
      ];
    case 'picture':
      return [{ text: block.alt, path: 'alt', what: 'the text alternative' }];
    case 'scene':
      return [
        { text: block.alt, path: 'alt', what: 'the text alternative' },
        ...numbered(block.legend, 'legend', 'number'),
      ];
    case 'signs':
      return [];
    case 'remember':
      return numbered(block.points, 'points', 'point');
  }
}

/**
 * A lesson backs every paragraph with a source (SWR-CMS-060), unless it says
 * that the paragraph is advice (D-230), and lists every source of its
 * paragraphs and check questions among its own, so that its verifications
 * cover each one (SWR-CMS-026). Its check has three to five
 * questions (SWR-CMS-059), each with one right answer of two to five options
 * (SWR-CMS-058). From the state verified on, every text is in every language
 * (SWR-CMS-013).
 */
function checkLesson(lesson: Lesson, report: Report): void {
  const listed = new Set(lesson.sources.map(formatSourceReference));
  const requireListed = (sources: SourceReference[], path: string, what: string): void => {
    for (const source of sources) {
      const name = formatSourceReference(source);
      if (!listed.has(name)) {
        report(
          path,
          `${what} cites ${name}, which the lesson's sources do not list`,
          'SWR-CMS-003',
        );
      }
    }
  };

  let paragraph = 0;
  lesson.blocks.forEach((block, index) => {
    if (block.type !== 'paragraph') return;
    paragraph += 1;
    const path = `blocks[${String(index)}].sources`;
    if (block.sources.length === 0 && block.advice !== true) {
      report(path, `paragraph ${String(paragraph)} references no source`, 'SWR-CMS-060');
    }
    requireListed(block.sources, path, `paragraph ${String(paragraph)}`);
  });
  if (!lesson.blocks.some(({ type }) => type === 'paragraph')) {
    report('blocks', 'the lesson has no paragraph', 'SWR-CMS-010');
  }

  const { check } = lesson;
  if (check.length < 3 || check.length > 5) {
    report('check', `a check needs 3 to 5 questions, not ${String(check.length)}`, 'SWR-CMS-059');
  }
  for (const id of duplicates(check.map((question) => question.id))) {
    report('check', `has question ${id} twice`, 'SWR-CMS-058');
  }
  check.forEach((question, index) => {
    const at = `check[${String(index)}]`;
    const { options } = question;
    if (options.length < 2 || options.length > 5) {
      const message = `question ${question.id} needs 2 to 5 answer options, not ${String(options.length)}`;
      report(`${at}.options`, message, 'SWR-CMS-058');
    }
    const correct = options.filter((option) => option.correct).length;
    if (correct !== 1) {
      const message = `question ${question.id} needs exactly one right answer, not ${String(correct)}`;
      report(`${at}.options`, message, 'SWR-CMS-058');
    }
    for (const id of duplicates(options.map((option) => option.id))) {
      report(`${at}.options`, `question ${question.id} has option ${id} twice`, 'SWR-CMS-058');
    }
    requireListed(question.sources, `${at}.sources`, `question ${question.id}`);
  });

  if (!mustBeComplete(lesson.state)) return;
  requireAllLanguages(lesson.title, 'title', 'the title', 'SWR-CMS-013', report);
  if (lesson.intro !== undefined) {
    requireAllLanguages(lesson.intro, 'intro', 'the introduction', 'SWR-CMS-013', report);
  }
  lesson.blocks.forEach((block, index) => {
    for (const { text, path, what } of textsOfBlock(block)) {
      const at = `blocks[${String(index)}].${path}`;
      const name = `${what} of block ${String(index + 1)}`;
      requireAllLanguages(text, at, name, 'SWR-CMS-013', report);
    }
  });
  check.forEach((question, index) => {
    const at = `check[${String(index)}]`;
    const name = `question ${question.id}`;
    requireAllLanguages(question.text, `${at}.text`, `the text of ${name}`, 'SWR-CMS-013', report);
    requireAllLanguages(
      question.explanation,
      `${at}.explanation`,
      `the explanation of ${name}`,
      'SWR-CMS-013',
      report,
    );
    question.options.forEach((option, place) => {
      const what = `option ${option.id} of ${name}`;
      requireAllLanguages(
        option.text,
        `${at}.options[${String(place)}].text`,
        what,
        'SWR-CMS-013',
        report,
      );
    });
    for (const media of [question.picture, question.scene]) {
      if (media === undefined) continue;
      const path = `${at}.${'file' in media ? 'picture' : 'scene'}.alt`;
      requireAllLanguages(
        media.alt,
        path,
        `the text alternative of the picture of ${name}`,
        'SWR-CMS-013',
        report,
      );
    }
  });
}

/**
 * A traffic situation has one sentence about its scene, in every language from
 * the state verified on, and what its own kind needs.
 */
function checkSituation(situation: Situation, report: Report): void {
  if (situation.task === 'road' && longRoadOf(situation.event) !== roadAt(situation.place)) {
    report('event', 'happens on another road than its place', 'SWR-CMS-088');
  }
  if (situation.task === 'order') checkOrder(situation, report);
  else {
    // The learner opens the wording of a provision from the teacher's remark.
    const named =
      situation.task === 'drive' ? provisionsInRing(situation) : provisionsOnRoad(situation.event);
    requireSources(situation, named, (provision) => {
      report('sources', `lacks ${provision}, which the teacher names`, 'SWR-CMS-086');
    });
  }
  if (!mustBeComplete(situation.state)) return;
  requireAllLanguages(
    situation.summary,
    'summary',
    'the scene in one sentence',
    'SWR-CMS-013',
    report,
  );
}

/** The provisions that the teacher can name in a drive through a roundabout. That on those who walk belongs to a drive in which somebody does. */
function provisionsInRing({ walks }: DriveSituation): CitedProvision[] {
  const { walkers, ...always } = provisionOfRemark;
  return [...Object.values(always), ...(walks === undefined ? [] : [walkers])];
}

/** Calls back with each provision that the item does not cite. */
function requireSources(
  { sources }: Pick<ContentItem, 'sources'>,
  provisions: readonly CitedProvision[],
  lacks: (provision: string) => void,
): void {
  const cited = new Set(sources.map(formatSourceReference));
  for (const provision of new Set(provisions.map(formatSourceReference))) {
    if (!cited.has(provision)) lacks(provision);
  }
}

/**
 * A right-of-way situation has road users that the app can draw and name. The
 * rules of the simulator then say whether its order is right, and play it.
 */
function checkOrder(situation: RightOfWaySituation, report: Report): void {
  const faults = roadUserFaults(situation);
  for (const { path, message } of faults) report(path, message, 'SWR-CMS-067');
  const ring = isRoundabout(situation.place);
  situation.roadUsers.forEach(({ id, inRing }, index) => {
    if (inRing !== true || ring) return;
    const message = `has ${id} in a roundabout, but the place is a crossing`;
    report(`roadUsers[${String(index)}].inRing`, message, 'SWR-CMS-083');
  });
  const over = overFaults(situation);
  for (const message of over) report('roadUsers', message, 'SWR-CMS-090');
  const ids = situation.roadUsers.map(({ id }) => id);
  const complete =
    situation.order.length === ids.length && ids.every((id) => situation.order.includes(id));
  if (!complete) report('order', 'does not have each road user once', 'SWR-CMS-068');
  // The rules can only play a scene whose road users are sound.
  if (faults.length === 0 && over.length === 0 && complete) checkRightOfWay(situation, report);
}

/**
 * Who goes over a road does it where the place has a crossing for that, from one side of the road to the
 * other. No bus or truck waits where one walks or cycles over its road. Whoever lets a cyclist pass has
 * turned, because no provision gives the cyclist that of who drives straight on.
 */
function overFaults({ place, roadUsers }: RightOfWaySituation): string[] {
  if (isRoundabout(place)) {
    return roadUsers
      .filter(({ kind, over }) => kind === 'walker' || over !== undefined)
      .map(({ id }) => `has ${id} go over a road, but the place is a roundabout`);
  }
  const { walks = [], cycles = [] } = place;
  return [
    ...roadUsers.flatMap(({ id, kind, from, to, over }): string[] => {
      if (over === undefined) return kind === 'walker' ? [`has ${id} walk over no road`] : [];
      if (kind !== 'walker' && kind !== 'bike') {
        return [
          `has ${id} of the kind ${kind} go over the ${over} road, where one walks or cycles`,
        ];
      }
      if (from === over || to === over || quarters(from, to) !== 2) {
        return [`has ${id} go over the ${over} road from the ${from} to the ${to}`];
      }
      if ((kind === 'walker' ? walks : cycles).includes(over)) return [];
      return [`has ${id} go over the ${over} road, which has no crossing for that`];
    }),
    ...roadUsers
      .filter((user) => user.kind === 'truck' || user.kind === 'bus')
      .filter((user) => user.over === undefined && standsWhereOneWalks(place, user))
      .map(({ id, from }) => `has ${id} wait where one goes over the ${from} road`),
    ...roadUsers
      .filter(({ kind, over }) => kind === 'bike' && over !== undefined)
      .flatMap(({ id, over }) =>
        roadUsers
          .filter(
            (user) => user.over === undefined && user.to === over && turnOf(user) === 'straight',
          )
          .map(
            (user) =>
              `has ${user.id} meet ${id} without a turn, and no provision says who is first`,
          ),
      ),
  ];
}

/** What the app could not draw or name: the learner is there, each road has one road user, and no two have the same name. */
function roadUserFaults({ place, roadUsers }: RightOfWaySituation): {
  path: string;
  message: string;
}[] {
  const at = (message: string): { path: string; message: string } => ({
    path: 'roadUsers',
    message,
  });
  const you = roadUsers.find(({ id }) => id === learner);
  return [
    ...(you === undefined ? [at(`lacks ${learner}, the learner's own car`)] : []),
    ...(you !== undefined && you.from !== 'south'
      ? [at(`has ${learner} come from the ${you.from}, but the learner comes from the south`)]
      : []),
    ...duplicates(roadUsers.map(({ id }) => id)).map((id) => at(`has road user ${id} twice`)),
    // Who goes over a road stands beside those who drive.
    ...duplicates(roadUsers.filter(({ over }) => over === undefined).map(({ from }) => from)).map(
      (from) => at(`has two road users who come from the ${from}`),
    ),
    // The texts call each one by its kind, and only the learner drives a plain car.
    ...duplicates(roadUsers.map(({ kind }) => kind)).map((kind) =>
      at(`has two of the kind ${kind}, which the texts cannot tell apart`),
    ),
    ...roadUsers
      .filter(({ id, kind }) => (id === learner) !== (kind === 'car'))
      .map(({ id, kind }) => at(`has ${id} of the kind ${kind}, but only the learner has a car`)),
    // One can only turn back in a roundabout.
    ...roadUsers
      .filter(({ from, to }) => from === to && !isRoundabout(place))
      .map(({ id, from }) => at(`has ${id} leave by the ${from}, where it came from`)),
  ];
}

/**
 * The rules of the simulator decide the order of a situation (SWR-CMS-069),
 * each rule that makes someone wait is cited (SWR-CMS-070), nobody touches
 * anybody in an order that is right (SWR-CMS-071), and every mistake shows
 * why it is one (SWR-CMS-072). All of it holds in every variant too, in which
 * the situation can come back (SWR-CMS-080).
 */
function checkRightOfWay(situation: RightOfWaySituation, report: Report): void {
  const { place } = situation;
  if (!isRoundabout(place) && everyRoadWaits(place.signs)) {
    const message = 'has signs that make every road wait, and no provision says who begins then';
    report('place.signs', message, 'SWR-CMS-079');
    return;
  }
  const task = new RightOfWay(situation);
  const undecided = task.undecided();
  if (undecided !== undefined) {
    const message = `has ${undecided.join(' and ')} wait to drive into the roundabout where their ways meet, and no provision says who begins then`;
    report('roadUsers', message, 'SWR-CMS-085');
    return;
  }
  if (task.duties.length === 0) {
    report('roadUsers', 'has nobody who yields, so every order is right', 'SWR-CMS-075');
    return;
  }
  if (task.order === undefined) {
    const message = 'has everyone yield to somebody, so the rules leave nobody to begin';
    report('roadUsers', message, 'SWR-CMS-069');
    return;
  }
  const wrong = task.mistakeIn(situation.order);
  if (wrong !== undefined) {
    const { section } = provisionOf[wrong.by];
    const message = `has ${wrong.who} drive before ${wrong.to}, but ${wrong.who} yields to ${wrong.to} by ${section}`;
    report('order', message, 'SWR-CMS-069');
  }

  const rules = task.duties.map(({ by }) => provisionOf[by]);
  requireSources(situation, rules, (provision) => {
    report('sources', `lacks ${provision}, which decides the order`, 'SWR-CMS-070');
  });

  const faults = playbackFaults(task);
  for (const { message, requirement } of faults) report('roadUsers', message, requirement);
  if (faults.length > 0) return;
  for (const variant of variantsOf(situation)) {
    const kinds = variant.roadUsers.filter(({ id }) => id !== learner).map(({ kind }) => kind);
    for (const { message } of playbackFaults(new RightOfWay(variant))) {
      report('roadUsers', `with ${kinds.join(' and ')} in it, ${message}`, 'SWR-CMS-080');
    }
  }
}

/** What goes wrong when a scene plays: two who touch in an order that is right, or a mistake that shows nothing. */
function playbackFaults(task: RightOfWay): { message: string; requirement: string }[] {
  const faults: { message: string; requirement: string }[] = [];
  const mistakes = new Set<Duty>();
  for (const order of ordersOf(task.waiting.map(({ id }) => id))) {
    const mistake = task.mistakeIn(order);
    if (mistake !== undefined) mistakes.add(mistake);
    else if (playOrder(task, order).touched) {
      const message = `has two who touch in the order ${order.join(', ')}, which the rules allow`;
      faults.push({ message, requirement: 'SWR-CMS-071' });
    }
  }
  for (const mistake of mistakes) {
    if (showsWhy(task, mistake)) continue;
    const message = `shows nothing when ${mistake.who} drives before ${mistake.to}, because they never come near each other`;
    faults.push({ message, requirement: 'SWR-CMS-072' });
  }
  return faults;
}

/** The longest name of a source that a lesson writes as it is, and the longest short name (SWR-CMS-061). */
const longestSourceName = 24;

/**
 * A provision whose name is longer than a lesson's line of sources can hold
 * has a short name that it can (SWR-CMS-061, D-160).
 */
export function checkProvision(provision: Provision): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const limit = String(longestSourceName);
  if (provision.short === undefined && provision.name.length > longestSourceName) {
    problems.push({
      item: provision.id,
      path: 'short',
      message: `the name is longer than ${limit} characters, so it needs a short name`,
      requirement: 'SWR-CMS-061',
    });
  }
  if (provision.short !== undefined && provision.short.length > longestSourceName) {
    problems.push({
      item: provision.id,
      path: 'short',
      message: `is longer than ${limit} characters`,
      requirement: 'SWR-CMS-061',
    });
  }
  return problems;
}

/** The goals of a course plan have IDs of their own, so that a moment names each one without doubt (SWR-CMS-056). */
export function checkCoursePlan(coursePlan: CoursePlan): ContentProblem[] {
  return duplicates(coursePlan.goals.map(({ id }) => id)).map((goal) => ({
    item: coursePlan.id,
    path: 'goals',
    message: `has goal ${goal} twice`,
    requirement: 'SWR-CMS-056',
  }));
}

function requireAllLanguages(
  text: LocalizedText,
  path: string,
  what: string,
  requirement: string,
  report: Report,
): void {
  for (const language of contentLanguages) {
    if (text[language] === undefined) {
      report(`${path}.${language}`, `${what} lacks ${languageNames[language]}`, requirement);
    }
  }
}

/**
 * Every language version needs a passed verification against each cited
 * provision (SWR-CMS-026), and every translation also one against the Swedish
 * original (SWR-CMS-014), all for the item's current version.
 */
function checkVerifications(item: ContentItem, report: Report): void {
  const version = String(item.version);
  const text = mainText(item);
  for (const language of contentLanguages.filter((candidate) => text[candidate] !== undefined)) {
    const name = languageNames[language];
    if (language !== originalLanguage && !hasPassed(item, language, againstOriginal)) {
      const original = languageNames[originalLanguage];
      const message = `the ${name} version has no passed verification against the ${original} original of version ${version}`;
      report('verifications', message, 'SWR-CMS-014');
    }
    for (const source of item.sources) {
      const provision = formatSourceReference(source);
      if (!hasPassed(item, language, provision)) {
        const message = `the ${name} version has no passed verification against ${provision} for version ${version}`;
        report('verifications', message, 'SWR-CMS-026');
      }
    }
  }
}

/** The text whose language versions an item has: the question, the name of the sign or moment, the section's title, or the situation's scene. */
function mainText(item: ContentItem): LocalizedText {
  switch (item.kind) {
    case 'question':
      return item.text;
    case 'road-sign':
    case 'moment':
      return item.name;
    case 'theory-section':
    case 'lesson':
      return item.title;
    case 'situation':
      return item.summary;
  }
}

/** The latest record for the item version, language and what it was checked against decides. */
function hasPassed(item: ContentItem, language: ContentLanguage, against: string): boolean {
  let latest: VerificationRecord | undefined;
  for (const record of item.verifications) {
    const matches =
      record.version === item.version && record.language === language && record.against === against;
    if (matches && (latest === undefined || isLater(record, latest))) latest = record;
  }
  return latest?.result === 'passed';
}

/** A failed record wins a tie, so that a doubtful item is never released. */
function isLater(record: VerificationRecord, than: VerificationRecord): boolean {
  const difference = Date.parse(record.at) - Date.parse(than.at);
  return difference > 0 || (difference === 0 && record.result === 'failed');
}

/** The checks on a package definition that the schema cannot express. */
export function checkPackage(definition: ContentPackage): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const report = (path: string, message: string, requirement = 'SWR-CMS-036'): void => {
    problems.push({ item: definition.id, path, message, requirement });
  };
  const { contentLanguages: languages, testAreas, roadSignCategories, examFormat } = definition;
  const requireLanguages = (
    text: LocalizedText,
    path: string,
    what: string,
    requirement: string,
  ): void => {
    for (const language of languages) {
      if (text[language] === undefined) {
        report(`${path}.${language}`, `${what} lacks ${languageNames[language]}`, requirement);
      }
    }
  };

  if (!languages.includes(originalLanguage)) {
    report(
      'contentLanguages',
      `must include ${languageNames[originalLanguage]}, the language of the originals`,
    );
  }
  for (const language of duplicates(languages))
    report('contentLanguages', `lists ${language} twice`);
  for (const area of duplicates(testAreas.map(({ id }) => id)))
    report('testAreas', `lists ${area} twice`);

  testAreas.forEach(({ id, name }, index) => {
    const what = `the name of test area ${id}`;
    requireLanguages(name, `testAreas[${String(index)}].name`, what, 'SWR-CMS-036');
  });
  problems.push(...checkFormatAreas(definition, examFormat, 'examFormat', 'SWR-CMS-036'));
  for (const category of duplicates(roadSignCategories.map(({ id }) => id)))
    report('roadSignCategories', `lists ${category} twice`, 'SWR-CMS-050');
  roadSignCategories.forEach(({ id, name, about }, index) => {
    const at = `roadSignCategories[${String(index)}]`;
    const of = `of road sign category ${id}`;
    requireLanguages(name, `${at}.name`, `the name ${of}`, 'SWR-CMS-050');
    requireLanguages(about, `${at}.about`, `the description ${of}`, 'SWR-CMS-063');
  });

  const { simulatorPlaces } = definition;
  for (const place of duplicates(simulatorPlaces.map(({ id }) => id)))
    report('simulatorPlaces', `lists ${place} twice`, 'SWR-CMS-076');
  const exercises = simulatorPlaces.flatMap((place) => place.exercises.map(({ id }) => id));
  for (const exercise of duplicates(exercises))
    report('simulatorPlaces', `lists exercise ${exercise} twice`, 'SWR-CMS-076');
  simulatorPlaces.forEach(({ id, about, exercises: own }, index) => {
    if (about !== undefined || own.length === 0) return;
    const message = `place ${id} has exercises, but no description`;
    report(`simulatorPlaces[${String(index)}].about`, message, 'SWR-CMS-076');
  });
  if (definition.accidents !== undefined) {
    problems.push(...checkAccidents(definition, definition.accidents));
  }
  if (definition.risks !== undefined) {
    problems.push(...checkRisks(definition, definition.risks));
  }
  problems.push(...checkExamFormat(definition.id, examFormat, 'examFormat'));
  if (definition.freeTier !== undefined) {
    problems.push(...checkFreeTier(definition, definition.freeTier));
  }
  return problems;
}

/**
 * The accident statistics (SWR-CMS-089): each place and all that one practises is
 * in the simulator, no place and no kind of accident is there twice, the most
 * common kind comes first, and the kinds are no more than all who died there.
 */
function checkAccidents({ id, simulatorPlaces }: ContentPackage, { places }: Accidents) {
  const problems: ContentProblem[] = [];
  const known = new Set(simulatorPlaces.map((place) => place.id));
  const practised = new Set([
    ...known,
    ...simulatorPlaces.flatMap(({ exercises }) => exercises.map((one) => one.id)),
  ]);
  const report = (path: string, message: string): void => {
    problems.push({ item: id, path, message, requirement: 'SWR-CMS-089' });
  };
  for (const place of duplicates(places.map((one) => one.place)))
    report('accidents.places', `lists ${place} twice`);
  places.forEach(({ place, killed, kinds }, index) => {
    const at = `accidents.places[${String(index)}]`;
    if (!known.has(place)) report(`${at}.place`, `names ${place}, which is no place`);
    for (const kind of duplicates(kinds.map((one) => one.kind)))
      report(`${at}.kinds`, `lists ${kind} twice`);
    for (const what of kinds.flatMap(({ practise }) => practise)) {
      if (!practised.has(what))
        report(`${at}.kinds`, `names ${what}, which is no exercise and no place`);
    }
    if (kinds.some((one, which) => one.killed > (kinds[which - 1]?.killed ?? Infinity)))
      report(`${at}.kinds`, 'must have the most common kind first');
    const sum = kinds.reduce((all, one) => all + one.killed, 0);
    if (sum > killed)
      report(`${at}.kinds`, `add up to ${String(sum)}, but only ${String(killed)} died there`);
  });
  return problems;
}

/** The risks (SWR-CMS-094): one number for each exercise of the simulator, and none for something else. */
function checkRisks({ id, simulatorPlaces }: ContentPackage, { exercises }: Risks) {
  const own = simulatorPlaces.flatMap((place) => place.exercises.map((one) => one.id));
  const named = exercises.map(({ exercise }) => exercise);
  const report = (message: string): ContentProblem => ({
    item: id,
    path: 'risks.exercises',
    message,
    requirement: 'SWR-CMS-094',
  });
  return [
    ...duplicates(named).map((one) => report(`lists ${one} twice`)),
    ...named
      .filter((one) => !own.includes(one))
      .map((one) => report(`names ${one}, which is no exercise`)),
    ...own
      .filter((one) => !named.includes(one))
      .map((one) => report(`has no number for exercise ${one}`)),
  ];
}

/**
 * The free tier on its own (SWR-CMS-038, SWR-CMS-053): its exam format names
 * every test area of the package and fits together as the full one does, the
 * exam has as many questions as its format, and no question is listed twice,
 * also not as a practice question and an exam question (D-134). The release
 * build checks that the questions are in the release and match the test areas
 * of the format.
 */
function checkFreeTier(definition: ContentPackage, freeTier: FreeTier): ContentProblem[] {
  const { practiceQuestions, examQuestions, examFormat } = freeTier;
  const problems: ContentProblem[] = [];
  const report = (path: string, message: string, requirement: string): void => {
    problems.push({ item: definition.id, path: `freeTier.${path}`, message, requirement });
  };
  const at = 'freeTier.examFormat';
  problems.push(...checkFormatAreas(definition, examFormat, at, 'SWR-CMS-053'));
  problems.push(...checkExamFormat(definition.id, examFormat, at));
  if (examQuestions.length !== examFormat.questions) {
    const message = `lists ${String(examQuestions.length)} questions, but its format has ${String(examFormat.questions)}`;
    report('examQuestions', message, 'SWR-CMS-053');
  }
  for (const id of duplicates(practiceQuestions))
    report('practiceQuestions', `lists ${id} twice`, 'SWR-CMS-038');
  for (const id of duplicates(examQuestions))
    report('examQuestions', `lists ${id} twice`, 'SWR-CMS-038');
  for (const id of new Set(examQuestions)) {
    if (practiceQuestions.includes(id)) {
      report('examQuestions', `names ${id}, which is a free practice question too`, 'SWR-CMS-038');
    }
  }
  return problems;
}

/** An exam format gives a number, maybe 0, for each test area of the package, and names no other. */
function checkFormatAreas(
  definition: ContentPackage,
  format: ExamFormat,
  at: string,
  requirement: string,
): ContentProblem[] {
  const named = Object.keys(format.questionsPerTestArea);
  const areas = definition.testAreas.map(({ id }) => id);
  const report = (path: string, message: string): ContentProblem => ({
    item: definition.id,
    path,
    message,
    requirement,
  });
  return [
    ...areas
      .filter((area) => !named.includes(area))
      .map((area) => report(`${at}.questionsPerTestArea`, `has no number for test area ${area}`)),
    ...named
      .filter((area) => !areas.includes(area))
      .map((area) =>
        report(
          `${at}.questionsPerTestArea.${area}`,
          `names test area ${area}, which the package does not have`,
        ),
      ),
  ];
}

/**
 * The numbers of an exam format must fit together (SWR-CMS-005): the test
 * areas add up to the number of questions, and neither the scored questions
 * nor the pass mark exceed it. A pass mark above the scored questions could
 * never be reached, so it is rejected too.
 */
function checkExamFormat(item: string, format: ExamFormat, at: string): ContentProblem[] {
  const { questions, scored, passMark, questionsPerTestArea } = format;
  const problems: ContentProblem[] = [];
  const report = (field: string, message: string): void => {
    problems.push({ item, path: `${at}.${field}`, message, requirement: 'SWR-CMS-005' });
  };
  const total = Object.values(questionsPerTestArea).reduce((sum, count) => sum + count, 0);
  if (total !== questions) {
    report(
      'questionsPerTestArea',
      `adds up to ${String(total)}, but the format has ${String(questions)} questions`,
    );
  }
  if (scored > questions) {
    report('scored', `is ${String(scored)}, more than the ${String(questions)} questions`);
  }
  if (passMark > questions) {
    report('passMark', `is ${String(passMark)}, more than the ${String(questions)} questions`);
  } else if (passMark > scored) {
    report(
      'passMark',
      `is ${String(passMark)}, more than the ${String(scored)} scored questions, so no one could pass`,
    );
  }
  return problems;
}

function duplicates<T>(values: readonly T[]): T[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}
