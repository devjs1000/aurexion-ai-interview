import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";

export const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379");

/**
 * Sliding window in one Lua script so the steps run atomically.
 * With separate commands, two requests at count = limit - 1 could both
 * read "under limit" and both get through (race).
 *
 * KEYS[1] = rate_limit:{userId}
 * ARGV    = now (ms), window (ms), limit, unique member
 * Returns { allowed (1/0), remaining, retryAfterMs }
 */
const SLIDING_WINDOW_LUA = `
local key    = KEYS[1]
local now    = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit  = tonumber(ARGV[3])
local member = ARGV[4]

-- 1. Drop requests older than the window
redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)

-- 2. Count requests still in the window
local count = redis.call('ZCARD', key)

-- 3. Under limit: record this request and refresh TTL
if count < limit then
  redis.call('ZADD', key, now, member)
  -- TTL = window: an idle user's key expires instead of leaking memory
  redis.call('PEXPIRE', key, window)
  return {1, limit - count - 1, 0}
end

-- 4. Over limit: retry once the oldest request leaves the window
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local retryAfterMs = tonumber(oldest[2]) + window - now
return {0, 0, retryAfterMs}
`;

redis.defineCommand("slidingWindow", { numberOfKeys: 1, lua: SLIDING_WINDOW_LUA });

/**
 * @returns {Promise<{ allowed: boolean, remaining: number, retryAfter?: number }>}
 *   retryAfter is in seconds (what the Retry-After header expects).
 */
export async function rateLimiter(userId, limit = 100, windowSec = 60) {
  const key = `rate_limit:${userId}`;
  const now = Date.now();
  // Members must be unique: two requests in the same ms would otherwise
  // overwrite each other in the sorted set and be counted once.
  const member = `${now}-${randomUUID()}`;

  const [allowed, remaining, retryAfterMs] = await redis.slidingWindow(
    key,
    now,
    windowSec * 1000,
    limit,
    member,
  );

  if (allowed === 1) return { allowed: true, remaining };
  return {
    allowed: false,
    remaining: 0,
    retryAfter: Math.max(1, Math.ceil(retryAfterMs / 1000)),
  };
}

/**
 * Express middleware. Expects auth middleware to have set req.user.
 * Fails open: if Redis is down we log and let the request through rather
 * than take the whole API down. Switch to fail-closed for sensitive routes
 * (login, OTP).
 */
export const rateLimit =
  ({ limit = 100, windowSec = 60 } = {}) =>
  async (req, res, next) => {
    const userId = req.user?.id ?? req.ip;
    try {
      const result = await rateLimiter(userId, limit, windowSec);
      res.set("X-RateLimit-Limit", String(limit));
      res.set("X-RateLimit-Remaining", String(result.remaining));

      if (!result.allowed) {
        res.set("Retry-After", String(result.retryAfter));
        return res.status(429).json({ error: "Too Many Requests" });
      }
      next();
    } catch (err) {
      console.error("rate limiter error, failing open:", err.message);
      next();
    }
  };
