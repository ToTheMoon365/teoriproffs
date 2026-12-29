// What a road is called where people see it (EP-024): its name, or else the
// number on its signs. A motorway seldom has a name, and everybody knows it as E4.
type Tags = Readonly<Partial<Record<string, string>>>;

/** The number of a road as its signs say it. Roads that only the authority numbers have none. */
export function numberOf(tags: Tags): string {
  const first = (tags.ref ?? '').split(';')[0]?.replace(' ', '') ?? '';
  return /^E?\d+$/u.test(first) ? first : '';
}

/** The name of a road, or its number as one says it, such as "E4" and "väg 40". */
export function nameOf(tags: Tags): string {
  const number = numberOf(tags);
  if (tags.name !== undefined || number === '') return tags.name ?? '';
  return number.startsWith('E') ? number : `väg ${number}`;
}
