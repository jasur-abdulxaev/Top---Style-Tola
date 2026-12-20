import crypto from 'node:crypto';
import { config } from '../config.js';

const COOKIE = 'tola_admin';
const TTL_MS = 12 * 60 * 60 * 1000;

const sign = (v) => crypto.createHmac('sha256', config.sessionSecret).update(v).digest('base64url');
const safeEqual = (a, b) => {
  const x = Buffer.from(a); const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((p) => p.trim().split('=')).filter(([k]) => k)
    .map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}

export function checkPassword(input) {
  const h = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
  return safeEqual(h(input), h(config.adminPassword));
}

export function setSession(res) {
  const exp = String(Date.now() + TTL_MS);
  res.cookie(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true, sameSite: 'strict', secure: Boolean(res.req?.secure), maxAge: TTL_MS, path: '/',
  });
}

export function clearSession(res) { res.clearCookie(COOKIE, { path: '/' }); }

export function isAuthed(req) {
  const raw = parseCookies(req.headers.cookie)[COOKIE];
  if (!raw) return false;
  const [exp, sig] = raw.split('.');
  return Boolean(exp && sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now());
}

export function requireAdmin(req, res, next) {
  if (isAuthed(req)) return next();
  return res.redirect('/admin/login');
}
