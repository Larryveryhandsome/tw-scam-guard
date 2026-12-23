// 離線用。只快取本站這幾個檔案，不快取、不轉送任何其他東西。
// Copyright 2026 林其衞 (Larry) — Apache License 2.0
'use strict';
const CACHE = 'twsg-e1cbd72e5eb2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('twsg-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  // Android「分享到本 App」：在手機上接下文字，不讓它送到伺服器
  if (e.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith(e.request.formData().then((form) => {
      const text = ['title', 'text', 'url'].map((k) => form.get(k)).filter(Boolean).join('\n').slice(0, 20000);
      return Response.redirect('./index.html#s=' + encodeURIComponent(text), 303);
    }));
    return;
  }

  const file = FILES.map((f) => new URL(f, self.location).pathname).indexOf(url.pathname);
  if (e.request.method !== 'GET' || file < 0) return;
  const key = FILES[file];
  e.respondWith(caches.open(CACHE).then((c) =>
    c.match(key).then((hit) => hit || c.add(key).then(() => c.match(key)))));
});
