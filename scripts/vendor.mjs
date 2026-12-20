// Brauzer kutubxonalarini node_modules dan public/vendor ga koʻchiradi (CDN yoʻq — CSP 'self' va tezlik uchun).
// Ishga tushirish: npm run vendor  (gsap / lenis versiyasi yangilanganda)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public/vendor');
fs.mkdirSync(out, { recursive: true });
const files = [
  ['node_modules/gsap/dist/gsap.min.js', 'gsap.min.js'],
  ['node_modules/gsap/dist/ScrollTrigger.min.js', 'ScrollTrigger.min.js'],
  ['node_modules/lenis/dist/lenis.min.js', 'lenis.min.js'],
];
for (const [from, to] of files) {
  fs.copyFileSync(path.join(root, from), path.join(out, to));
  console.log('vendor:', to);
}
const v = (p) => JSON.parse(fs.readFileSync(path.join(root, 'node_modules', p, 'package.json'), 'utf8')).version;
fs.writeFileSync(path.join(out, 'LICENSES.md'), `# Uchinchi tomon kutubxonalari

| Fayl | Kutubxona | Versiya | Litsenziya |
|---|---|---|---|
| gsap.min.js, ScrollTrigger.min.js | GSAP (GreenSock) | ${v('gsap')} | Standard "no charge" license — https://gsap.com/standard-license |
| lenis.min.js | Lenis (darkroom.engineering) | ${v('lenis')} | MIT — https://github.com/darkroomengineering/lenis |
`);
