/** Midnight in India (IST, UTC+5:30) at the start of today, or `daysAgo` days before it. */
export function startOfIndianDay(daysAgo = 0) {
  const offset = 330 * 60_000;
  const nowInIndia = new Date(Date.now() + offset);
  const midnight = Date.UTC(nowInIndia.getUTCFullYear(), nowInIndia.getUTCMonth(), nowInIndia.getUTCDate() - daysAgo);
  return new Date(midnight - offset);
}
