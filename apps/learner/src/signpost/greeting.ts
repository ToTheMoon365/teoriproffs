/** The greeting of the hour, which begins at five in the morning. */
type Greeting = 'morning' | 'day' | 'evening' | 'night';

export function greetingAt(hour: number): Greeting {
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 18) return 'day';
  return hour >= 18 && hour < 23 ? 'evening' : 'night';
}
