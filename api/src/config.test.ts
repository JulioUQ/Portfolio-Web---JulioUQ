import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from './config.ts';

test('ALLOWED_ORIGINS se normaliza al origen que envía el navegador', () => {
  const cfg = loadConfig({ ALLOWED_ORIGINS: 'https://juliouq.github.io/Portfolio-Web---JulioUQ, https://juliouq.github.io' });
  assert.deepEqual(cfg.allowedOrigins, ['https://juliouq.github.io']);
});

test('anthropic sin clave queda sin configurar; test no necesita clave', () => {
  assert.equal(loadConfig({ CHAT_PROVIDER: 'anthropic' }).configured, false);
  assert.equal(loadConfig({ CHAT_PROVIDER: 'test' }).configured, true);
  assert.equal(loadConfig({}).provider, 'none');
});
