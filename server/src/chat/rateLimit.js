// In-memory sliding-window rate limiter per key (e.g., userId).
// Synchronous check + push ensures parallel requests from the same user cannot bypass the limit.
export function createSlidingWindowLimiter({ maxRequests, windowMs, now = () => Date.now() }) {
  const hitsByKey = new Map();

  return {
    consume(key) {
      const t = now();
      const cutoff = t - windowMs;
      let timestamps = hitsByKey.get(key);
      if (!timestamps) {
        timestamps = [];
        hitsByKey.set(key, timestamps);
      }

      while (timestamps.length > 0 && timestamps[0] <= cutoff) {
        timestamps.shift();
      }

      if (timestamps.length >= maxRequests) {
        const retryAfterMs = Math.max(0, timestamps[0] + windowMs - t);
        return { allowed: false, retryAfterMs };
      }

      timestamps.push(t);
      return { allowed: true, retryAfterMs: 0 };
    },
    reset() {
      hitsByKey.clear();
    }
  };
}
