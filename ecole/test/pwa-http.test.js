'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

async function portLibre() {
  return new Promise((resolve, reject) => {
    const socket = net.createServer();
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', () => {
      const port = socket.address().port;
      socket.close(() => resolve(port));
    });
  });
}

test('Le serveur expose la PWA et ne met ni API ni médias scolaires en cache', { timeout: 30000 }, async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'terminish-pwa-'));
  fs.mkdirSync(path.join(dataDir, 'media', 'pwa-test'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'media', 'pwa-test', 'asset.txt'), 'asset de test public');
  const port = await portLibre();
  const child = spawn(process.execPath, ['server/index.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(port), IP: '127.0.0.1', TERMINISH_DATA_DIR: dataDir,
      TERMINISH_SEED: 'prod', NODE_ENV: 'test', ADMIN_EMAIL: 'pwa-test@invalid.test',
      ADMIN_PASSWORD: 'test-only-password-not-for-production' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      await new Promise(resolve => {
        const limit = setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 5000);
        child.once('exit', () => { clearTimeout(limit); resolve(); });
      });
    }
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  let log = '';
  await new Promise((resolve, reject) => {
    const limit = setTimeout(() => reject(new Error(`Démarrage serveur trop lent : ${log}`)), 15000);
    child.stdout.on('data', chunk => {
      log += chunk.toString();
      if (log.includes('serveur démarré')) { clearTimeout(limit); resolve(); }
    });
    child.stderr.on('data', chunk => { log += chunk.toString(); });
    child.once('error', error => { clearTimeout(limit); reject(error); });
    child.once('exit', code => { clearTimeout(limit); reject(new Error(`Serveur arrêté (${code}) : ${log}`)); });
  });

  const get = url => fetch(`http://127.0.0.1:${port}${url}`);
  const manifest = await get('/manifest.webmanifest');
  assert.equal(manifest.status, 200);
  assert.match(manifest.headers.get('content-type') || '', /manifest\+json|json/);
  assert.equal((await manifest.json()).start_url, '/app');

  const app = await get('/app');
  assert.equal(app.status, 200);
  assert.match(await app.text(), /rel="manifest"/);

  const sw = await get('/sw.js');
  assert.equal(sw.status, 200);
  assert.match(await sw.text(), /terminish-static-v1/);

  const api = await get('/api/health');
  assert.equal(api.status, 200);
  assert.match(api.headers.get('cache-control') || '', /private, no-store/);

  const media = await get('/media/pwa-test/asset.txt');
  assert.equal(media.status, 200);
  assert.match(media.headers.get('cache-control') || '', /private, no-store/);
});
