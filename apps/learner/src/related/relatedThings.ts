// The small pictures of what belongs together in the app (WP-258). A way to a
// lesson, a film, an exercise or the questions has the same picture on every page.
import film from '../../assets/cards/small/film.webp';
import book from '../../assets/signpost/things/book.webp';
import deck from '../../assets/signpost/things/practice.webp';
import world from '../../assets/signpost/things/sim.webp';

export const relatedThings = { film, lesson: book, exercise: world, questions: deck } as const;
