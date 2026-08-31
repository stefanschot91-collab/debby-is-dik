// Polyfill for the window.storage API that Claude artifacts use.
// Outside claude.ai there is no built-in storage backend, so this
// implements the same get/set/delete/list interface on top of the
// browser's localStorage. Swap this out for a real backend (e.g. a
// small API + database) if you want data to sync across devices or
// be shared between multiple people using the dashboard.

const PREFIX = "tinyfoundry";

function storageKey(key, shared) {
  return `${PREFIX}:${shared ? "shared" : "local"}:${key}`;
}

window.storage = {
  async get(key, shared = false) {
    const raw = localStorage.getItem(storageKey(key, shared));
    if (raw === null) return null;
    return { key, value: raw, shared };
  },

  async set(key, value, shared = false) {
    localStorage.setItem(storageKey(key, shared), value);
    return { key, value, shared };
  },

  async delete(key, shared = false) {
    localStorage.removeItem(storageKey(key, shared));
    return { key, deleted: true, shared };
  },

  async list(prefix = "", shared = false) {
    const fullPrefix = storageKey(prefix, shared);
    const keys = Object.keys(localStorage)
      .filter((k) => k.startsWith(fullPrefix))
      .map((k) => k.slice(`${PREFIX}:${shared ? "shared" : "local"}:`.length));
    return { keys, prefix, shared };
  },
};
