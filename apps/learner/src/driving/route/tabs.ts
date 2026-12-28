/** What the page of a drive shows under its map, one at a time: how it went, how fast they drove, and what they met. */
export const tabs = ['went', 'pace', 'met'] as const;
export type Tab = (typeof tabs)[number];
