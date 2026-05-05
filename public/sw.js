/**
 * Service Worker for Forecura Health Connect
 * 
 * This service worker handles caching for PWA functionality.
 * For native Capacitor apps, caching is skipped to avoid conflicts
 * with Capacitor's internal WebView loading mechanism.
 */

const CACHE_NAME = 'forecura-health-connect-v2';

// URLs to cache for PWA offline support
const urlsToCache = [
  '/',
  '/manifest.json'
];

// Check if running as native app (Capacitor)
// Note: In service worker context, we check via client messages
let isNativeApp = false;

// Listen for messages from the main app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SET_NATIVE_APP') {
    isNativeApp = event.data.isNative;
    if (isNativeApp) {
      // Clear caches for native apps to ensure fresh content
      caches.keys().then((cacheNames) => {
        cacheNames.forEach((cacheName) => {
          caches.delete(cacheName);
        });
      });
    }
  }
});

self.addEventListener('install', (event) => {
  // Skip waiting to activate immediately
  self.skipWaiting();
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        // Only cache essential files for PWA
        return cache.addAll(urlsToCache).catch((error) => {
          console.warn('Cache addAll failed:', error);
          // Continue even if some files fail to cache
          return Promise.resolve();
        });
      })
  );
});

self.addEventListener('fetch', (event) => {
  // Skip caching for native apps - let Capacitor handle it
  if (isNativeApp) {
    return;
  }
  
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }
  
  // Network-first strategy for better freshness
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Clone the response before caching
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache if network fails
        return caches.match(event.request);
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Delete old caches
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Take control of all pages immediately
      return self.clients.claim();
    })
  );
});
