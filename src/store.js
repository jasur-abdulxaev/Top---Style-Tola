import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';

/**
 * Простое JSON-хранилище для демо-версии.
 * Данные в памяти, запись атомарная (tmp + rename) и последовательная.
 * В production заменяется на PostgreSQL/SQLite без изменения роутов (тот же интерфейс).
 */
class Collection {
  constructor(name, seedFile) {
    this.file = path.join(config.dataDir, `${name}.json`);
    this.seedFile = seedFile;
    this.items = [];
    this.queue = Promise.resolve();
  }

  async load() {
    try {
      this.items = JSON.parse(await fs.readFile(this.file, 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      this.items = this.seedFile ? JSON.parse(await fs.readFile(this.seedFile, 'utf8')) : [];
      await this.save();
    }
    return this;
  }

  save() {
    const snapshot = JSON.stringify(this.items, null, 2);
    this.queue = this.queue.then(async () => {
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, snapshot);
      await fs.rename(tmp, this.file);
    });
    return this.queue;
  }

  all() { return this.items; }
  find(pred) { return this.items.find(pred); }
  byId(id) { return this.items.find((x) => x.id === id); }

  async insert(item) { this.items.push(item); await this.save(); return item; }

  async update(id, patch) {
    const item = this.byId(id);
    if (!item) return null;
    Object.assign(item, typeof patch === 'function' ? patch(item) : patch);
    await this.save();
    return item;
  }

  async remove(id) {
    const before = this.items.length;
    this.items = this.items.filter((x) => x.id !== id);
    if (this.items.length !== before) await this.save();
    return this.items.length !== before;
  }
}

const seed = (f) => path.join(config.root, 'data', 'seed', f);

export const db = {
  products: new Collection('products', seed('products.json')),
  leads: new Collection('leads'),
};

export async function initStore() {
  await Promise.all(Object.values(db).map((c) => c.load()));
}
