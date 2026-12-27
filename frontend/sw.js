// Service Worker для PWA Amethyst Music: кэширует оболочку сайта (Network-First для HTML/API)
const CACHE_NAME = 'amethyst-shell-v1';
const SHELL_ASSETS = [
    '/',
    '/index.html',
    '/music.html',
    '/artists.html',
    '/styles.css',
    '/player.js',
    '/features.js',
    '/manifest.json'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(SHELL_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    // Не кэшируем API и аудиопотоки из /uploads/
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return;

    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
