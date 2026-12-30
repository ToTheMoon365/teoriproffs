/** Whether the lamps of the turn signals are lit now. They blink 87 times a minute. */
export function blinks(clock: number): boolean {
  return (clock * 1.45) % 1 < 0.52;
}
