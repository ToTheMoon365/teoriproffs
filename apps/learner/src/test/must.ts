/** A value that a test knows is there. */
export function must<Value>(value: Value | undefined): Value {
  if (value === undefined) throw new Error('The test expected a value here.');
  return value;
}
