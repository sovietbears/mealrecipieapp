import { DestroyRef, inject, signal } from '@angular/core';

/**
 * Keeps the screen on while cooking (Screen Wake Lock API, Safari 16.4+).
 * The lock is dropped by the browser when the tab is hidden, so it is
 * re-requested when the page becomes visible again.
 */
export function injectWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const active = signal(false);
  let wanted = false;
  let sentinel: WakeLockSentinel | null = null;

  const acquire = async () => {
    if (!supported || sentinel) return;
    try {
      sentinel = await navigator.wakeLock.request('screen');
      active.set(true);
      sentinel.addEventListener('release', () => {
        sentinel = null;
        active.set(false);
      });
    } catch {
      wanted = false;
      active.set(false);
    }
  };

  const release = async () => {
    wanted = false;
    const s = sentinel;
    sentinel = null;
    active.set(false);
    await s?.release().catch(() => undefined);
  };

  const onVisibility = () => {
    if (wanted && document.visibilityState === 'visible') void acquire();
  };
  if (supported) document.addEventListener('visibilitychange', onVisibility);

  inject(DestroyRef).onDestroy(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    void release();
  });

  return {
    supported,
    active: active.asReadonly(),
    toggle: async () => {
      if (sentinel) return release();
      wanted = true;
      return acquire();
    },
  };
}
