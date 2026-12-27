// The Goetian Codex in the browser: keeps the page itself, so the game opens with no connection.
// (The game's own pieces are kept by the page as it downloads them: see shell.html.)
const PAGE = 'goetian-codex-page';
const FILES = ['./', 'manifest.webmanifest', 'index.audio.worklet.js', 'index.audio.position.worklet.js', 'title.ttf', 'icon-512.jpg', 'icon-180.png', 'icon-192.png'];
const KEPT = new Set(FILES.map((f) => new URL(f, self.location.href).href));

self.addEventListener('install', (e) => {
	e.waitUntil(caches.open(PAGE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
	e.waitUntil(self.clients.claim());
});

// The newest page there is; with no connection, or a very slow one, the last one seen.
self.addEventListener('fetch', (e) => {
	if (e.request.method !== 'GET') return;
	const here = new URL('./', self.location.href).href;
	const url = new URL(e.request.url);
	const bare = url.origin + url.pathname;
	const key = e.request.mode === 'navigate' && (bare === here || bare === here + 'index.html') ? here : bare;
	if (!KEPT.has(key)) return;
	e.respondWith((async () => {
		const c = await caches.open(PAGE);
		const old = await c.match(key);
		const fresh = fetch(key, { cache: 'no-cache' }).then(async (r) => {
			if (r.ok && !r.redirected) await c.put(key, r.clone());
			return r;
		});
		if (!old) return fresh;
		return Promise.race([fresh.then((r) => r.ok ? r : old, () => old), new Promise((ok) => setTimeout(() => ok(old), 4000))]);
	})());
});
