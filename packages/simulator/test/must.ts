/** Something that has to be there, or the test stops. */
export function must<Value>(value: Value | undefined): Value {
  if (value === undefined) throw new Error('What the test looks for is not there.');
  return value;
}
