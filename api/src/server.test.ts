/**
 * Pruebas HTTP de la API con CHAT_PROVIDER=search: arranca el servidor real en un puerto libre.
 * Necesita dist/knowledge (npm run build).
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ORIGIN = 'https://juliouq.github.io';
const children: ChildProcess[] = [];

async function start(extra: Record<string, string>): Promise<string> {
  const port = String(20000 + Math.floor(Math.random() * 20000));
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOST: '127.0.0.1', PORT: port, CHAT_PROVIDER: 'search', ALLOWED_ORIGINS: `${ORIGIN}/Portfolio-Web---JulioUQ`, ...extra };
  const child = spawn(process.execPath, [path.join(here, 'server.ts')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(child);
  await new Promise<void>((resolve, reject) => {
    child.stdout!.on('data', (d) => String(d).includes('API en') && resolve());
    child.on('exit', (code) => reject(new Error(`el servidor terminó (${code})`)));
    setTimeout(() => reject(new Error('el servidor no arrancó')), 10_000);
  });
  return `http://127.0.0.1:${port}`;
}

after(() => children.forEach((c) => c.kill()));

const chat = (api: string, body: unknown, origin = ORIGIN) =>
  fetch(`${api}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body) });

test('health con search: ok, sin modelo ni clave', async () => {
  const api = await start({ CHAT_RATE_PER_MINUTE: '100' });
  const res = await fetch(`${api}/api/health`, { headers: { Origin: ORIGIN } });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.provider, 'search');
  assert.equal(body.model, undefined);
  assert.equal(body.modelCheck, undefined);
  assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);

  const ok = await chat(api, { lang: 'es', messages: [{ role: 'user', content: '¿Qué investigó Julio sobre el fletán negro?' }] });
  const data = await ok.json();
  assert.equal(ok.status, 200);
  assert.ok(data.sources.length > 0);

  const salary = await (await chat(api, { lang: 'es', messages: [{ role: 'user', content: '¿Cuál fue su salario en Tragsatec?' }] })).json();
  assert.equal(salary.insufficient, true);
  assert.deepEqual(salary.sources, []);

  const long = await chat(api, { lang: 'es', messages: [{ role: 'user', content: 'a'.repeat(501) }] });
  assert.equal(long.status, 413);

  const foreign = await chat(api, { lang: 'es', messages: [{ role: 'user', content: 'Hola' }] }, 'https://evil.example');
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);

  const pre = await fetch(`${api}/api/chat`, { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), ORIGIN);
});

test('límite de peticiones por minuto', async () => {
  const api = await start({ CHAT_RATE_PER_MINUTE: '2' });
  const body = { lang: 'es', messages: [{ role: 'user', content: 'fletán negro' }] };
  assert.equal((await chat(api, body)).status, 200);
  assert.equal((await chat(api, body)).status, 200);
  const limited = await chat(api, body);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
});

test('CHAT_PROVIDER=none deja el chat desactivado', async () => {
  const api = await start({ CHAT_PROVIDER: 'none' });
  const health = await (await fetch(`${api}/api/health`)).json();
  assert.equal(health.status, 'unconfigured');
  assert.equal((await chat(api, { lang: 'es', messages: [{ role: 'user', content: 'hola' }] })).status, 503);
});
