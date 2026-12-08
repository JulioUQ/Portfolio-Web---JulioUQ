import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from './config.ts';

test('ALLOWED_ORIGINS se normaliza al origen que envía el navegador', () => {
  const cfg = loadConfig({ ALLOWED_ORIGINS: 'https://juliouq.github.io/Portfolio-Web---JulioUQ, https://juliouq.github.io' });
  assert.deepEqual(cfg.allowedOrigins, ['https://juliouq.github.io']);
});

test('search es el proveedor por defecto y no necesita clave; anthropic sin clave queda sin configurar', () => {
  assert.equal(loadConfig({ CHAT_PROVIDER: 'anthropic' }).configured, false);
  assert.equal(loadConfig({ CHAT_PROVIDER: 'test' }).configured, true);
  assert.equal(loadConfig({}).provider, 'search');
  assert.equal(loadConfig({}).configured, true);
  assert.equal(loadConfig({ CHAT_PROVIDER: 'none' }).configured, false);
});
