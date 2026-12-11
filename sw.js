

'use strict';

const CACHE = 'vision-check-1.4-r4';

const ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './manifest.webmanifest',
    './icon-192.png',
    './icon-512.png',
    './guide.mp4'
];

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE)
            .then(c => c.addAll(
                ASSETS.map(u =>
                    new Request(u, {
                        cache: 'reload'
                    })
                )
            ))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(k =>
                        k.startsWith('vision-check-') &&
                        k !== CACHE
                    )
                    .map(k => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const u = new URL(e.request.url);

    if (
        e.request.method !== 'GET' ||
        u.origin !== self.location.origin ||
        !u.href.startsWith(self.registration.scope)
    ) return;

    if (e.request.headers.has('range')) {
        e.respondWith(
            fetch(e.request).catch(async () => {

                const r = await caches.match(e.request.url);

                if (!r) return Response.error();

                const b = await r.arrayBuffer();

                const m = /^bytes=(\d+)-(\d*)$/.exec(
                    e.request.headers.get('range')
                );

                if (!m) {
                    return new Response(null,{
                        status:416
                    });
                }

                const start = Number(m[1]);

                const end = m[2]
                    ? Math.min(Number(m[2]),b.byteLength-1)
                    : b.byteLength-1;

                if (start > end) {
                    return new Response(null,{
                        status:416
                    });
                }

                return new Response(
                    b.slice(start,end+1),
                    {
                        status:206,
                        headers:{
                            'Content-Type':'video/mp4',
                            'Content-Range':
                                `bytes ${start}-${end}/${b.byteLength}`,
                            'Accept-Ranges':'bytes',
                            'Content-Length':
                                String(end-start+1)
                        }
                    }
                );
            })
        );

        return;
    }

    e.respondWith(
        fetch(e.request).then(async response => {

            if (response.ok) return response;

            return await caches.match(e.request) || response;

        }).catch(async () => {

            return await caches.match(e.request) ||

                (
                    e.request.mode === 'navigate'
                        ? await caches.match('./index.html')
                        : null
                ) ||

                Response.error();
        })
    );
});
