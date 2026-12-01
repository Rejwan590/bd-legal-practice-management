import { Hono } from 'hono';
import { Env } from '../middleware/auth';
import { getDb } from '../db/client';
import { buildSitePayload } from '../utils/sitePayload';

export const publicSiteRouter = new Hono<{ Bindings: Env }>();

// Lightweight sliding-window rate limiter per IP (60 requests / 60 seconds)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  if (ipHits.size > 5000) {
    ipHits.clear();
  }
  const timestamps = (ipHits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  return false;
}

// GET /api/public/site
publicSiteRouter.get('/site', async (c) => {
  const clientIp =
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  if (isRateLimited(clientIp, Date.now())) {
    c.header('Retry-After', '60');
    return c.json({ error: 'TooManyRequests', message: 'Rate limit exceeded' }, 429);
  }

  const db = getDb(c.env.DB);
  const payload = await buildSitePayload(db, false);

  c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300');
  return c.json(payload, 200);
});
