/** What the picture of a situation shows, as far as it says how much of a place one sees in it. */
interface Pictured {
  readonly task: string;
  readonly roadUsers?: readonly unknown[];
}

/** How many meet in a situation. In a drive that differs from time to time, so its picture shows the learner alone. */
const meets = ({ task, roadUsers = [] }: Pictured): number =>
  task === 'order' ? roadUsers.length : 1;

/** The first situation with the most road users, whose picture says most of a place or an exercise. */
export function faceOf<Situation extends Pictured>(
  situations: readonly Situation[],
): Situation | undefined {
  const most = Math.max(...situations.map(meets));
  return situations.find((situation) => meets(situation) === most);
}
