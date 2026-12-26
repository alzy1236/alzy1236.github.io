/* 一战上岸 · 考研打卡 — offline app shell */
const CACHE_NAME = 'kaoyan-daka-v11'
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-180.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
]

async function cacheResponse(cache, request, response) {
  if (!response || !response.ok) return
  try {
    await cache.put(request, response.clone())
  } catch {
    // Quota or partial-response failures are non-fatal; the app still works online.
  }
}

async function precacheShell() {
  const cache = await caches.open(CACHE_NAME)
  await Promise.allSettled(
    APP_SHELL.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'reload' })
        await cacheResponse(cache, url, response)
      } catch {
        // Keep installing even if one optional asset is unavailable.
      }
    }),
  )

  // Capture the hashed Vite entry chunks referenced by index.html.
  try {
    const response = await fetch('/index.html', { cache: 'reload' })
    if (response.ok) {
      const html = await response.text()
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1])
      await Promise.allSettled(
        [...new Set(assets)].map(async (url) => {
          try {
            const assetResponse = await fetch(url, { cache: 'reload' })
            await cacheResponse(cache, url, assetResponse)
          } catch {
            // Lazy chunks are cached at runtime instead.
          }
        }),
      )
    }
  } catch {
    // Offline installs can use the runtime cache from the previous load.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  )
})

async function networkFirst(request, cacheKey = request) {
  const cache = await caches.open(CACHE_NAME)
  try {
    const response = await fetch(request)
    await cacheResponse(cache, cacheKey, response)
    return response
  } catch {
    const cached = await cache.match(cacheKey, { ignoreVary: true })
    return cached || Response.error()
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request, { ignoreVary: true })
  const network = fetch(request)
    .then(async (response) => {
      await cacheResponse(cache, request, response)
      return response
    })
    .catch(() => undefined)
  if (cached) return cached
  const response = await network
  return response || Response.error()
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js') return

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request)
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME)
            await cacheResponse(cache, '/index.html', response)
          }
          return response
        } catch {
          const cache = await caches.open(CACHE_NAME)
          return (await cache.match('/index.html', { ignoreVary: true })) || (await cache.match('/', { ignoreVary: true })) || Response.error()
        }
      })(),
    )
    return
  }

  if (url.pathname.startsWith('/papers/') && url.pathname.endsWith('.pdf')) {
    event.respondWith(networkFirst(request))
    return
  }

  event.respondWith(staleWhileRevalidate(request))
})
