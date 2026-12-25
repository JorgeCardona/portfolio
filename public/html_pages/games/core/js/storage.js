/* ============================================================================
   GamesApp — Safe localStorage Wrapper (ready for future use)
   Falls back to an in-memory Map when storage is unavailable (e.g. restricted WebView).
   NOTE: Not wired into initial boot so startup stays 100% identical to original.
   ============================================================================ */
((App) => {
  'use strict';

  const PREFIX = 'games_app_';
  const memoryFallback = new Map();

  function isLocalStorageAvailable() {
    try {
      const testKey = PREFIX + '__probe__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (_) {
      return false;
    }
  }

  const hasNative = isLocalStorageAvailable();

  function keyOf(key) {
    return PREFIX + String(key);
  }

  function getItem(key, fallback = null) {
    const k = keyOf(key);
    try {
      const raw = hasNative ? window.localStorage.getItem(k) : (memoryFallback.has(k) ? memoryFallback.get(k) : null);
      if (raw === null || raw === undefined) return fallback;
      return raw;
    } catch (_) {
      return fallback;
    }
  }

  function setItem(key, value) {
    const k = keyOf(key);
    const str = String(value);
    try {
      if (hasNative) {
        window.localStorage.setItem(k, str);
      } else {
        memoryFallback.set(k, str);
      }
      return true;
    } catch (_) {
      memoryFallback.set(k, str);
      return false;
    }
  }

  function getJSON(key, fallback = null) {
    const raw = getItem(key, null);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function setJSON(key, value) {
    try {
      return setItem(key, JSON.stringify(value));
    } catch (_) {
      return false;
    }
  }

  function removeItem(key) {
    const k = keyOf(key);
    try {
      if (hasNative) window.localStorage.removeItem(k);
    } catch (_) { /* noop */ }
    memoryFallback.delete(k);
  }

  function clearAll() {
    try {
      if (hasNative) {
        const toRemove = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(PREFIX)) toRemove.push(k);
        }
        toRemove.forEach(k => window.localStorage.removeItem(k));
      }
    } catch (_) { /* noop */ }
    memoryFallback.clear();
  }

  App.core.storage = {
    PREFIX,
    hasNative,
    getItem,
    setItem,
    getJSON,
    setJSON,
    removeItem,
    clearAll
  };
})(window.GamesApp);
