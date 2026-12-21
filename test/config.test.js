import assert from 'node:assert/strict';
import { test } from 'node:test';

const { productionConfigErrors } = await import('../src/config.js');

test('production: заглушки из кода и .env.example отклоняются', () => {
  for (const adminPassword of ['admin123', 'change-me', 'short']) {
    const errors = productionConfigErrors({ adminPassword, sessionSecret: 'x'.repeat(64) });
    assert.equal(errors.length, 1, adminPassword);
    assert.match(errors[0], /ADMIN_PASSWORD/);
  }
  for (const sessionSecret of ['dev-only-secret-change-me', 'replace-with-random-64-chars', 'x'.repeat(31)]) {
    const errors = productionConfigErrors({ adminPassword: 'a-strong-pass-123', sessionSecret });
    assert.equal(errors.length, 1, sessionSecret);
    assert.match(errors[0], /SESSION_SECRET/);
  }
});

test('production: надёжные значения проходят', () => {
  assert.deepEqual(productionConfigErrors({ adminPassword: 'a-strong-pass-123', sessionSecret: 'f'.repeat(64) }), []);
});
