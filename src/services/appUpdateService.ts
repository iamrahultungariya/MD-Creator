import { APP_VERSION } from '../config/version';
import { useUpdateModalStore } from '../stores/useUpdateModalStore';

declare const __APP_BUILD_ID__: string | undefined;
const LOCAL_BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';

let swRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let isCheckingUpdate = false;
let lastCheckTime = 0;

/**
 * Compares two semantic version strings (e.g., '2.2.2' vs '2.2.1').
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^[vV]/, '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.replace(/^[vV]/, '').split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

export const appUpdateService = {
  /**
   * Captures the active ServiceWorker registration and reload function from virtual:pwa-register.
   */
  setRegistration(
    registration?: ServiceWorkerRegistration | null,
    updateFn?: ((reloadPage?: boolean) => Promise<void>) | null
  ) {
    if (registration) swRegistration = registration;
    if (updateFn) updateSWFn = updateFn;
  },

  /**
   * Pings /version.json with cache-busting to detect if a newer release has been deployed.
   * Throttled to at most once every 10 seconds to prevent excess network hits.
   */
  async checkForAppUpdate(force = false): Promise<boolean> {
    const now = Date.now();
    if (!force && now - lastCheckTime < 10000) {
      return false;
    }
    if (isCheckingUpdate) return false;

    isCheckingUpdate = true;
    lastCheckTime = now;

    try {
      // 1. Proactively prompt the ServiceWorker to check for script updates
      if (swRegistration && typeof swRegistration.update === 'function') {
        swRegistration.update().catch(() => {});
      }

      // 2. Query tiny static endpoint (<100 bytes) with cache: no-store
      const res = await fetch(`/version.json?_t=${now}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      });

      if (!res.ok) return false;

      const data = await res.json();
      const serverVersion = typeof data?.version === 'string' ? data.version : null;
      const serverBuildId = typeof data?.buildId === 'string' ? data.buildId : null;

      const isNewerSemver = Boolean(serverVersion && compareSemver(serverVersion, APP_VERSION) > 0);
      const isNewerBuild = Boolean(
        LOCAL_BUILD_ID &&
          serverBuildId &&
          serverBuildId !== LOCAL_BUILD_ID &&
          serverVersion &&
          compareSemver(serverVersion, APP_VERSION) >= 0
      );

      if (isNewerSemver || isNewerBuild) {
        const displayVersion = serverVersion || APP_VERSION;
        useUpdateModalStore.getState().setPendingAppUpdate(displayVersion);
        window.dispatchEvent(
          new CustomEvent('md-writer-app-update-available', { detail: { version: displayVersion } })
        );
        return true;
      }
      useUpdateModalStore.getState().clearPendingAppUpdate();
      return false;
    } catch {
      // Gracefully ignore offline or intermittent network glitches
      return false;
    } finally {
      isCheckingUpdate = false;
    }
  },

  /**
   * Flushes any in-flight local notes, ensures the newest service worker is
   * installed and activated, purges stale caches if needed, and reloads cleanly.
   */
  async applyAppUpdate(): Promise<void> {
    // 1. Notify open editors to flush unsaved text to Dexie
    window.dispatchEvent(new CustomEvent('md-writer-flush-drafts'));

    // Allow 80ms for synchronous IndexedDB transactions to queue
    await new Promise((resolve) => setTimeout(resolve, 80));

    const cacheBustedReload = () => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('_u', String(Date.now()));
        window.location.replace(url.toString());
      } catch {
        window.location.reload();
      }
    };

    const purgeOldCaches = async () => {
      if (!('caches' in window)) return;
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.includes('workbox') || k.includes('heavy-dynamic-chunks'))
            .map((k) => caches.delete(k))
        );
      } catch {
        // Ignore cache storage errors
      }
    };

    try {
      // 2. Ensure SW registration has checked for the latest sw.js
      if (swRegistration && typeof swRegistration.update === 'function') {
        await Promise.race([
          swRegistration.update().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
      }

      // 3. If a new SW is currently installing, wait for it to finish installing
      if (swRegistration?.installing) {
        const installingWorker = swRegistration.installing;
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(resolve, 6000);
          const onStateChange = () => {
            if (
              installingWorker.state === 'installed' ||
              installingWorker.state === 'activated' ||
              installingWorker.state === 'redundant'
            ) {
              clearTimeout(timeout);
              installingWorker.removeEventListener('statechange', onStateChange);
              resolve();
            }
          };
          installingWorker.addEventListener('statechange', onStateChange);
        });
      }

      // 4. Activate waiting SW if present and wait for controllerchange before reloading
      if (swRegistration?.waiting) {
        let reloaded = false;
        const reloadOnce = () => {
          if (reloaded) return;
          reloaded = true;
          cacheBustedReload();
        };

        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
        }
        swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        setTimeout(reloadOnce, 1500);
        return;
      }

      // 5. Try vite-plugin-pwa helper if available
      if (updateSWFn) {
        try {
          await Promise.race([
            updateSWFn(true),
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch (err) {
          console.warn('[AppUpdateService] SW update error, purging caches:', err);
        }
      }
    } catch (err) {
      console.warn('[AppUpdateService] Update lifecycle error:', err);
    }

    // 6. Fallback: purge stale precache/chunk caches and force cache-busted navigation
    await purgeOldCaches();
    cacheBustedReload();
  },
};
