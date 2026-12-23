/**
 * How fast the change runs at a level, 1 being even. On the way out it gathers speed,
 * so the ring dives into the message box and does not slow down in front of it.
 * lights.ts has the same line, since a shader can import nothing.
 */
export const paceAt = (level: number, isTurningOn: boolean) =>
  isTurningOn ? 1 : 0.6 + 0.45 / Math.sqrt(Math.max(level, 0.04))

/** The level after some seconds, starting from another. */
export function levelAfter(from: number, spent: number, seconds: number, isTurningOn: boolean): number {
  if (isTurningOn) return Math.min(1, from + spent / seconds)
  const step = 0.02
  let level = from
  for (let t = 0; t < spent && level > 0; t += step) {
    level -= (Math.min(step, spent - t) / seconds) * paceAt(level, false)
  }

  return Math.max(0, level)
}
