// Скачивает фото с Pexels (бесплатная лицензия: https://www.pexels.com/license/) в public/img.
// Запуск: npm run images   (повторный запуск пропускает уже скачанные файлы; --force — перекачать)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'img');
const force = process.argv.includes('--force');

// файл → ID фото на pexels.com (страница: https://www.pexels.com/photo/<id>/)
export const IMAGES = {
  'bedding-1.jpg': 4153160,
  'bedding-4.jpg': 2736388,
  'linen-stack.jpg': 31902663,       // стопка белого постельного белья
  'bedding-pillows.jpg': 3755585,    // белые подушки крупным планом
  'pillows-white.jpg': 3682240,      // подушки на заправленной кровати
  'pillows-bed.jpg': 18084887,
  'print-check.jpg': 7765000,        // постельное бельё в клетку (поплин с принтом)
  'print-floral.jpg': 3890181,       // цветочный принт
  'towels-1.jpg': 6127451,
  'towels-hotel.jpg': 6466228,       // стопка белых полотенец в руках (после загрузки обрезан снизу 58%)
  'towels-white.jpg': 7691101,       // махровые полотенца, фактура
  'towels-robe.jpg': 22598409,
  'robe-white.jpg': 12907207,        // вафельный халат на плечиках
  'hotel-1.jpg': 31609726,
  'rolls-1.jpg': 236748,
  'fabric-white-rolls.jpg': 12008104, // рулоны белой хлопковой ткани
  'knit-1.jpg': 1487701,
  'knit-tees.jpg': 8346218,          // стопка хлопковых футболок (кулирная гладь)
  'knit-stack.jpg': 4440574,         // стопка трикотажа (футер)
  'fabric-color-1.jpg': 6461401,
  'fabric-dyed-rolls.jpg': 18359545,  // рулоны окрашенной ткани
  'yarn-cones.jpg': 5271312,          // белые бобины хлопковой пряжи
  'yarn-winding.jpg': 6717035,        // бобины на мотальной машине
  'fabric-shelf.jpg': 36226275,       // рулоны ткани на стеллажах
  'uz-factory.jpg': 38357014,
  'sewing-1.jpg': 31591493,
  'cotton-field.jpg': 13924870,
  'hero-cotton.jpg': 6850896,   // руки с хлопком на индиго-ткани
  'linen-roll.jpg': 6850480,
  'samples.jpg': 6766232,       // образцы тканей в руках покупателя
};

const url = (id, w) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

await fs.mkdir(dir, { recursive: true });
let ok = 0; const failed = [];
for (const [file, id] of Object.entries(IMAGES)) {
  const out = path.join(dir, file);
  if (!force && await fs.stat(out).then((s) => s.size > 10_000, () => false)) { ok += 1; continue; }
  try {
    const res = await fetch(url(id, file === 'cotton-field.jpg' ? 3000 : 2000), { signal: AbortSignal.timeout(30_000) });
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
