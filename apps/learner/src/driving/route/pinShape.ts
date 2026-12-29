/** The outline of a pin on a map: a round plate of a width with a point under it, both in dp. */
export function pinShape(wide: number, point: number): string {
  const [r, half] = [wide / 2, wide * 0.17];
  const low = r + Math.sqrt(r * r - half * half);
  const [left, right, middle] = [r - half, r + half, r].map((x) => x.toFixed(2));
  return `M${left ?? ''} ${low.toFixed(2)}A${String(r)} ${String(r)} 0 1 1 ${right ?? ''} ${low.toFixed(2)}L${middle ?? ''} ${String(wide + point)}Z`;
}
