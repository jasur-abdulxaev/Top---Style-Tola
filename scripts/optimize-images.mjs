// Готовит адаптивные копии фото: public/img/w/<имя>-<ширина>.webp + manifest.json.
// Запуск после добавления или замены фото: npm run images:opt (нужен devDependency sharp).
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'public', 'img');
const out = path.join(src, 'w');
const WIDTHS = [480, 720, 960, 1440, 2000, 2800];

await fs.mkdir(out, { recursive: true });
// og-tola.jpg — ijtimoiy tarmoqlar uchun, JPEG holicha qoladi
const files = (await fs.readdir(src)).filter((f) => /\.(jpe?g|png)$/i.test(f) && !f.startsWith("og-")).sort();
const manifest = {};
let before = 0; let after = 0;
for (const file of files) {
  const input = path.join(src, file);
  const { width, height } = await sharp(input).metadata();
  const base = file.replace(/\.\w+$/, '');
  const widths = WIDTHS.filter((w) => w < width);
  if (!widths.length || width - widths.at(-1) > 200) widths.push(Math.min(width, 2800));
  // v — хеш исходника: после замены фото браузер не покажет старую копию из кеша
  const v = crypto.createHash('sha1').update(await fs.readFile(input)).digest('hex').slice(0, 8);
  manifest[file] = { w: width, h: height, widths, v };
  before += (await fs.stat(input)).size;
  for (const w of widths) {
    const dest = path.join(out, `${base}-${w}.webp`);
    await sharp(input).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82, effort: 5 }).toFile(dest);
    if (w === 960 || widths.length === 1) after += (await fs.stat(dest)).size;
  }
}
await fs.writeFile(path.join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${files.length} фото; оригиналы ${(before / 1e6).toFixed(1)} МБ → копии 960px ${(after / 1e6).toFixed(1)} МБ`);
