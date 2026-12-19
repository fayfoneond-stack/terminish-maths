'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.join(__dirname, '..', 'public');

function pngSize(file) {
  const data = fs.readFileSync(file);
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${file} doit être un PNG`);
  assert.equal(data.toString('ascii', 12, 16), 'IHDR');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

test('Le manifeste de la PWA s’installe directement dans l’espace de gestion avec des icônes Android valides', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, '/app');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.lang, 'fr-TG');
  assert.ok(manifest.icons.some(icon => icon.sizes === '192x192' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some(icon => icon.sizes === '512x512' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some(icon => icon.sizes === '512x512' && icon.purpose === 'maskable'));
  assert.deepEqual(pngSize(path.join(publicDir, 'icons', 'icon-192.png')), { width: 192, height: 192 });
  assert.deepEqual(pngSize(path.join(publicDir, 'icons', 'icon-512.png')), { width: 512, height: 512 });
  assert.deepEqual(pngSize(path.join(publicDir, 'icons', 'icon-maskable-512.png')), { width: 512, height: 512 });
});

test('Les deux pages publient le manifeste et le bouton installable', () => {
  for (const file of ['index.html', 'app.html']) {
    const html = fs.readFileSync(path.join(publicDir, file), 'utf8');
    assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
    assert.match(html, /\/css\/pwa\.css/);
    assert.match(html, /\/js\/pwa\.js/);
  }
  assert.match(fs.readFileSync(path.join(publicDir, 'js', 'pwa.js'), 'utf8'), /beforeinstallprompt/);
  assert.ok(fs.existsSync(path.join(publicDir, 'offline.html')));
});

test('Le service worker exclut explicitement API et médias, et n’autorise que des assets publics', () => {
  const sw = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');
  assert.match(sw, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(sw, /url\.pathname\.startsWith\('\/media\/'\)/);
  assert.match(sw, /if \(!STATIC_PATHS\.has\(url\.pathname\)\) return;/);
  assert.doesNotMatch(sw, /STATIC_PATHS[\s\S]{0,400}['"]\/api\//);
  assert.doesNotMatch(sw, /STATIC_PATHS[\s\S]{0,400}['"]\/app['"]/);
});

test('Les réponses API et les médias privés sont marqués non stockables', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server', 'index.js'), 'utf8');
  assert.match(server, /req\.path\.startsWith\('\/api\/'\)[\s\S]{0,100}Cache-Control', 'private, no-store'/);
  assert.match(server, /setHeaders\(res\) \{ res\.setHeader\('Cache-Control', 'private, no-store'\); \}/);
  for (const file of ['deploy/Caddyfile', 'deploy/nginx.conf']) {
    const config = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.match(config, /Strict-Transport-Security/);
    assert.match(config, /Permissions-Policy/);
  }
});
