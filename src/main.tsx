import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { App } from './App';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource-variable/literata';
import 'katex/dist/katex.min.css';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import { appUpdateService } from './services/appUpdateService';
import { scheduleIdleWarmup } from './services/offlineWarmupService';
import { requestPersistentStorage } from './services/vaultProtectionService';

// Suppress benign browser extension runtime errors and Workbox offline/CSP font cache misses
if (typeof window !== 'undefined') {
  // Clean cache-busting query param added by appUpdateService after hard update reload
  try {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has('_u')) {
      currentUrl.searchParams.delete('_u');
      window.history.replaceState(null, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
    }
  } catch {
    // Ignore URL parsing errors
  }

  window.addEventListener('unhandledrejection', (event) => {
    const msg = event?.reason?.message || String(event?.reason || '');
    if (
      msg.includes('message channel closed') ||
      msg.includes('listener indicated an asynchronous response') ||
      msg.includes('runtime.lastError') ||
      msg.includes('chrome-extension://') ||
      msg.includes('moz-extension://') ||
      msg.includes('no-response') ||
      msg.includes('net::ERR_FAILED')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation?.();
    }
  });

  // Auto-recover from dynamic chunk load errors during new deployments with strict loop prevention
  window.addEventListener('vite:preloadError', (event: any) => {
    event.preventDefault();
    const payloadUrl = String(event?.payload?.message || event?.payload || '');
    if (
      payloadUrl.includes('chrome-extension://') ||
      payloadUrl.includes('moz-extension://') ||
      payloadUrl.includes('safari-extension://')
    ) {
      return;
    }
    const lastReload = Number(sessionStorage.getItem('md_writer_preload_reload') || '0');
    const now = Date.now();
    // Allow at most one reload every 60 seconds to strictly prevent infinite reload loops
    if (now - lastReload > 60000) {
      sessionStorage.setItem('md_writer_preload_reload', String(now));
      // Purge stale runtime/precache entries before reloading so corrupted or evicted chunks don't loop
      const clearStaleCaches =
        'caches' in window
          ? caches
              .keys()
              .then((keys) =>
                Promise.all(
                  keys
                    .filter((k) => k.includes('workbox') || k.includes('heavy-dynamic-chunks'))
                    .map((k) => caches.delete(k))
                )
              )
              .catch(() => {})
          : Promise.resolve();

      clearStaleCaches.finally(() => {
        window.location.reload();
      });
    } else {
      console.warn('Vite preload error detected but reload throttled to prevent loop:', event);
    }
  });
}

// Register PWA service worker with active update lifecycle & instantaneous focus check (<3s)
if (typeof window !== 'undefined') {
  let updateSW: ((reloadPage?: boolean) => Promise<void>) | null = null;

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      appUpdateService.checkForAppUpdate(true);
    },
    onRegistered(registration) {
      if (registration) {
        appUpdateService.setRegistration(registration, updateSW);
        // Initial instant check on start
        appUpdateService.checkForAppUpdate(true);

        // Instant update check whenever window/tab comes into focus
        window.addEventListener('focus', () => {
          appUpdateService.checkForAppUpdate();
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            appUpdateService.checkForAppUpdate();
          }
        });

        // Background heartbeat every 60 seconds
        setInterval(() => {
          appUpdateService.checkForAppUpdate();
        }, 60000);
      }
    },
    onRegisterError(error) {
      console.warn('[PWA] Service worker registration failed:', error);
    },
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);

// Warm up heavy export/diagram chunks during idle time when on a fast, non-metered connection
scheduleIdleWarmup();
// Request persistent browser storage so IndexedDB is protected from automatic eviction
void requestPersistentStorage();
