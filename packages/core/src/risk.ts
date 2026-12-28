/**
 * How dangerous what an exercise of the simulator is about is (SWR-APP-541,
 * D-235): 1, 2 or 3. None of them says that there is no risk.
 */
export type RiskGrade = 1 | 2 | 3;

/** The most who died in five years at the first and at the second grade: fewer than 10, and fewer than 100. */
const mostAt = { first: 9, second: 99 } as const;

/**
 * The grade of the number of people who died in five years in the kind of
 * accident that the exercise is about, at such a place (SWR-CMS-094). The
 * scale is our own.
 */
export function riskGrade(killed: number): RiskGrade {
  if (killed <= mostAt.first) return 1;
  return killed <= mostAt.second ? 2 : 3;
}
