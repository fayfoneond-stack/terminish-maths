'use strict';

// Cache uniquement les ressources publiques de l'interface.
// Les pages /app, /api, /media, les bulletins et les réponses authentifiées
// ne sont jamais mises en cache par ce service worker.
const CACHE_NAME = 'terminish-static-v1';
const OFFLINE_URL = '/offline.html';
const STATIC_PATHS = new Set([
  '/css/styles.css',
  '/css/pwa.css',
  '/js/util.js',
  '/js/app.js',
  '/js/pwa.js',
  '/icons/terminish-icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/manifest.webmanifest'
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const paths = [OFFLINE_URL, ...STATIC_PATHS];
    await Promise.all(paths.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (response.ok && response.type === 'basic') {
          await cache.put(path, response);
        }
      } catch (_) {
        // Une ressource facultative manquante ne doit pas bloquer l'installation.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('terminish-static-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Défense explicite en profondeur : aucune donnée élève, session, document,
  // paiement ou fichier utilisateur ne passe dans Cache Storage.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/') ||
      url.pathname === '/media' || url.pathname.startsWith('/media/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const offline = await caches.match(OFFLINE_URL);
      return offline || new Response(
        '<!doctype html><meta charset="utf-8"><title>Hors ligne</title><p>Connexion Internet requise.</p>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
      );
    }));
    return;
  }

  if (!STATIC_PATHS.has(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: true });
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return cached || Response.error();
    }
  })());
});
