/** What the page of a drive shows under its map, one at a time: the evaluation, and how fast they drove. */
export const tabs = ['went', 'pace'] as const;
export type Tab = (typeof tabs)[number];
