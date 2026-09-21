const attempts = new Map<string, { count: number; until: number }>();
// Per-process backstop. Configure trusted proxy headers and an edge-wide limiter at deployment.
export function allowOrderAttempt(key: string, now = Date.now()) {
  for (const [id, value] of attempts)
    if (value.until <= now) attempts.delete(id);
  const item = attempts.get(key);
  if (item) {
    if (item.count >= 5) return false;
    item.count++;
    return true;
  }
  if (attempts.size >= 10000) return false;
  attempts.set(key, { count: 1, until: now + 10 * 60 * 1000 });
  return true;
}
