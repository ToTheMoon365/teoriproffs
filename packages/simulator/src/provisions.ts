/** A provision that the engine cites, in the form in which the content names its sources. */
export interface CitedProvision {
  readonly name: string;
  readonly number: string;
  readonly section: string;
}

/** A section of Trafikförordningen (1998:1276). */
export const trafikforordningen = (section: string): CitedProvision => ({
  name: 'Trafikförordningen',
  number: '1998:1276',
  section,
});

/** A section of Vägmärkesförordningen (2007:90). */
export const vagmarkesforordningen = (section: string): CitedProvision => ({
  name: 'Vägmärkesförordningen',
  number: '2007:90',
  section,
});
