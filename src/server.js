import { createApp } from './app.js';
import { config } from './config.js';
import { telegram } from './services/telegram.js';
import { initStore } from './store.js';

await initStore();
const server = createApp().listen(config.port, () => {
  console.log(`Сайт:  http://localhost:${config.port}`);
  console.log(`Админ: http://localhost:${config.port}/admin  (пароль из ADMIN_PASSWORD${config.adminPassword === 'admin123' ? ', по умолчанию admin123' : ''})`);
});
telegram.start();

const shutdown = () => { telegram.stop(); server.close(() => process.exit(0)); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
