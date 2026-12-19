// Скачивает фото с Pexels (бесплатная лицензия: https://www.pexels.com/license/) в public/img.
// Запуск: npm run images   (повторный запуск пропускает уже скачанные файлы; --force — перекачать)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'img');
const force = process.argv.includes('--force');

// файл → ID фото на pexels.com (страница: https://www.pexels.com/photo/<id>/)
export const IMAGES = {
  'hero.jpg': 31902663,          // стопка белого постельного белья
  'bedding-1.jpg': 4153160,
  'bedding-2.jpg': 57686,
  'bedding-3.jpg': 14320918,
  'bedding-4.jpg': 2736388,
  'bedding-stack.jpg': 1937336,
  'towels-1.jpg': 6127451,
  'towels-2.jpg': 282892,
  'towels-3.jpg': 5424920,
  'towels-robe.jpg': 22598409,
  'hotel-1.jpg': 31609726,
  'hotel-2.jpg': 14011080,
  'rolls-1.jpg': 236748,
  'factory-rolls.jpg': 31019567,
  'knit-1.jpg': 1487701,
  'knit-2.jpg': 6843269,
  'knit-3.jpg': 6634569,
  'fabric-color-1.jpg': 6461401,
  'fabric-color-2.jpg': 6461393,
  'fabric-stack.jpg': 11733651,
  'pillows.jpg': 5629134,
  'yarn-1.jpg': 39351271,
  'uz-factory.jpg': 38357014,
  'sewing-1.jpg': 31591493,
  'sewing-2.jpg': 41078437,
  'cotton-field.jpg': 13924870,
  'cotton-boll.jpg': 2889370,
  'hero-cotton.jpg': 6850896,   // руки с хлопком на индиго-ткани
  'linen-roll.jpg': 6850480,
  'samples.jpg': 6766232,       // образцы тканей в руках покупателя
  'bedding-mood.jpg': 57686,
};

const url = (id, w) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

await fs.mkdir(dir, { recursive: true });
let ok = 0; const failed = [];
for (const [file, id] of Object.entries(IMAGES)) {
  const out = path.join(dir, file);
  if (!force && await fs.stat(out).then((s) => s.size > 10_000, () => false)) { ok += 1; continue; }
  try {
    const res = await fetch(url(id, /^(hero|bedding-mood|linen-roll|cotton-field)/.test(file) ? 2200 : 1400), { signal: AbortSignal.timeout(30_000) });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.startsWith('image/')) throw new Error(`HTTP ${res.status} ${type}`);
    await fs.writeFile(out, Buffer.from(await res.arrayBuffer()));
    ok += 1;
    console.log('✓', file);
  } catch (e) {
    failed.push(file);
    console.warn('✗', file, `(pexels ${id}):`, e.message);
  }
}
console.log(`\nГотово: ${ok}/${Object.keys(IMAGES).length}${failed.length ? `, не скачаны: ${failed.join(', ')}` : ''}`);
process.exitCode = failed.length ? 1 : 0;
