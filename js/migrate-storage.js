/* Runs before every other script. Copies legacy civi* localStorage and sessionStorage
   keys to habi* so favorites, course progress, filters, and theme survive the rebrand.
   Existing habi* values are kept. Old keys stay as a pre-rebrand snapshot. */
(function () {
  function habiStorageKey(key) {
    if (typeof key !== "string" || !/^civi([.\-_]|$)/.test(key)) return null;
    return "habi" + key.slice(4);
  }
  function habiMigrateStore(store) {
    const keys = [];
    for (let i = 0; i < store.length; i++) keys.push(store.key(i));
    for (const key of keys) {
      const next = habiStorageKey(key);
      if (!next || store.getItem(next) != null) continue;
      const value = store.getItem(key);
      if (value != null) store.setItem(next, value);
    }
  }
  const root = typeof window !== "undefined" ? window : globalThis;
  root.habiStorageKey = habiStorageKey;
  root.habiMigrateStore = habiMigrateStore;
  try {
    if (typeof localStorage !== "undefined") habiMigrateStore(localStorage);
    if (typeof sessionStorage !== "undefined") habiMigrateStore(sessionStorage);
  } catch (e) { /* private mode or a blocked store: the app still runs */ }
  if (typeof module !== "undefined" && module.exports) module.exports = { habiStorageKey, habiMigrateStore };
})();
