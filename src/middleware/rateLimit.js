/** Простой лимит запросов по IP (in-memory). За балансировщиком включите app.set('trust proxy'). */
export function rateLimit({ windowMs, max }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    const rec = hits.get(req.ip) || { count: 0, reset: now + windowMs };
    if (rec.reset < now) { rec.count = 0; rec.reset = now + windowMs; }
    rec.count += 1;
    hits.set(req.ip, rec);
    if (rec.count > max) return res.status(429).json({ ok: false, error: 'too_many_requests' });
    return next();
  };
}
