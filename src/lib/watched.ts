/** How far into the film counts as reached, in percent. The last one leaves room for the closing card. */
export const MARKS = [25, 50, 75, 95] as const

/** The marks passed on the way from `before` to `now` (both in seconds). None when playing it again or going back. */
export function marksPassed(before: number, now: number, length: number): number[] {
  if (!(length > 0)) return []
  const percent = (seconds: number) => (seconds / length) * 100
  return MARKS.filter((mark) => percent(before) < mark && percent(now) >= mark)
}
