// Service Worker for Kings of the Deep (ملوك الأعماق)
// Handles background asset caching AND Standard Web Push (VAPID) notifications
/* eslint-disable no-undef */

const CACHE_NAME = 'king-of-deep-v10';
const VIDEO_CACHE_NAME = 'king-of-deep-bg-video-v2';
const BG_VIDEO_URL = '/background_video.mp4?v=2';

function shouldBypassCache(request) {
  if (!request || request.method !== 'GET') return true;
  if (request.mode === 'navigate') return true;
  if (request.headers && request.headers.has('authorization')) return true;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return true;
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();

  // Never cache backend APIs, auth flows, or standalone admin panel
  if (
    path.startsWith('/api/') ||
    path === '/api' ||
    path.startsWith('/auth/') ||
    path.startsWith('/admin-panel') ||
    path.startsWith('/rest/v1/') ||
    path.startsWith('/realtime/v1/') ||
    path.startsWith('/storage/v1/')
  ) {
    return true;
  }

  // Never cache Supabase, Firebase, or Google identity/data endpoints
  if (
    host.endsWith('.supabase.co') ||
    host.endsWith('.supabase.in') ||
    host.endsWith('.firebaseio.com') ||
    host.endsWith('googleapis.com') ||
    host.endsWith('firebaseapp.com') ||
    url.origin !== self.location.origin
  ) {
    return true;
  }

  // Never cache dynamic JSON/data responses
  if (path.endsWith('.json')) {
    return true;
  }

  return false;
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== VIDEO_CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

async function serveCachedVideo(request) {
  const cache = await caches.open(VIDEO_CACHE_NAME);
  let cachedResponse = await cache.match(BG_VIDEO_URL);

  if (!cachedResponse) {
    try {
      const fullRes = await fetch(BG_VIDEO_URL);
      if (fullRes && fullRes.ok && fullRes.status === 200) {
        await cache.put(BG_VIDEO_URL, fullRes.clone());
        cachedResponse = fullRes;
      }
    } catch {
      return fetch(request);
    }
  }

  if (!cachedResponse) {
    return fetch(request);
  }

  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) {
    return cachedResponse.clone();
  }

  const arrayBuffer = await cachedResponse.clone().arrayBuffer();
  const totalBytes = arrayBuffer.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) {
    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(totalBytes),
        'Accept-Ranges': 'bytes',
      },
    });
  }

  const start = Math.min(Number(match[1]) || 0, Math.max(0, totalBytes - 1));
  const end = match[2] ? Math.min(Number(match[2]), totalBytes - 1) : totalBytes - 1;
  const chunk = arrayBuffer.slice(start, end + 1);

  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${totalBytes}`,
      'Content-Length': String(chunk.byteLength),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  if (shouldBypassCache(event.request)) {
    return;
  }

  const reqUrl = new URL(event.request.url);
  if (reqUrl.pathname === '/background_video.mp4') {
    event.respondWith(serveCachedVideo(event.request));
    return;
  }

  const isMediaAsset = /\.(?:webp|png|jpe?g|gif|svg|ico|woff2?|ttf|mp3|wav|ogg)$/i.test(reqUrl.pathname);

  if (isMediaAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) {
            return cached;
          }
          return fetch(event.request).then((networkRes) => {
            if (
              networkRes &&
              networkRes.ok &&
              networkRes.status === 200 &&
              networkRes.type === 'basic'
            ) {
              const ct = (networkRes.headers.get('content-type') || '').toLowerCase();
              if (!ct.includes('text/html')) {
                cache.put(event.request, networkRes.clone()).catch(() => {});
              }
            }
            return networkRes;
          });
        })
      ).catch(() => fetch(event.request))
    );
    return;
  }

  const isCodeAsset = /\.(?:css|js|mjs)$/i.test(reqUrl.pathname);
  if (isCodeAsset) {
    event.respondWith(
      fetch(event.request)
        .then((networkRes) => {
          if (
            networkRes &&
            networkRes.ok &&
            networkRes.status === 200 &&
            networkRes.type === 'basic'
          ) {
            const ct = (networkRes.headers.get('content-type') || '').toLowerCase();
            // Never cache SPA HTML fallback returned for a missing old JS/CSS chunk
            if (!ct.includes('text/html')) {
              const resClone = networkRes.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone)).catch(() => {});
            }
          }
          return networkRes;
        })
        .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(event.request)))
    );
    return;
  }

  event.respondWith(fetch(event.request));
});

// ============================================================================
// Standard Web Push API (VAPID) — Works even when the game is closed/background
// ============================================================================

function resolveSafeTargetUrl(rawUrl) {
  try {
    if (typeof rawUrl === 'string' && rawUrl.startsWith('/') && !rawUrl.startsWith('//')) {
      return new URL(rawUrl, self.location.origin).href;
    }
    if (typeof rawUrl === 'string') {
      const parsed = new URL(rawUrl);
      if (parsed.origin === self.location.origin) {
        return parsed.href;
      }
    }
  } catch {
    // Fallback to app root
  }
  return self.location.origin + '/';
}

const DEFAULT_PUSH_ICON = '/icon-192.png';
const DEFAULT_PUSH_BADGE = '/icon-192.png';

self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    const textBody = event.data.text();
    payload = {
      title: 'قام أحدهم بمهاجمة سفينتك',
      body: textBody || 'من ملوك الأعماق',
    };
  }

  const title =
    (typeof payload.title === 'string' && payload.title.trim()) ||
    'قام أحدهم بمهاجمة سفينتك';
  const body =
    (typeof payload.body === 'string' && payload.body.trim()) ||
    'من ملوك الأعماق';
  const icon =
    typeof payload.icon === 'string' && (payload.icon.startsWith('/') || payload.icon.startsWith('https://'))
      ? payload.icon
      : DEFAULT_PUSH_ICON;
  const badge =
    typeof payload.badge === 'string' && (payload.badge.startsWith('/') || payload.badge.startsWith('https://'))
      ? payload.badge
      : DEFAULT_PUSH_BADGE;
  const tag =
    (typeof payload.tag === 'string' && payload.tag.trim()) ||
    `kod-attack-${(payload.data && payload.data.eventType) || 'alert'}`;

  const notificationOptions = {
    body,
    icon,
    badge,
    tag,
    renotify: true,
    requireInteraction: false,
    dir: 'rtl',
    lang: 'ar',
    vibrate: [200, 100, 200],
    data: {
      url: resolveSafeTargetUrl(payload.url || (payload.data && payload.data.url) || '/'),
      eventId: (payload.data && payload.data.eventId) || payload.eventId || '',
      eventType: (payload.data && payload.data.eventType) || payload.eventType || 'ATTACK',
      attackerId: (payload.data && payload.data.attackerId) || payload.attackerId || '',
      attackerName: (payload.data && payload.data.attackerName) || payload.attackerName || '',
      receivedAt: Date.now(),
    },
  };

  event.waitUntil(self.registration.showNotification(title, notificationOptions));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') {
    return;
  }

  const notifData = event.notification.data || {};
  const targetUrl = resolveSafeTargetUrl(notifData.url || '/');

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          try {
            client.postMessage({
              type: 'NOTIFICATION_CLICKED',
              payload: notifData,
            });
          } catch {
            // Ignore postMessage failures
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
