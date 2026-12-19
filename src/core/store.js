// Demo data store: a single state object persisted to localStorage.
// Everything is fictional display data; "reset" rebuilds it relative to today.

const STORAGE_KEY = 'rosta-demo';
export const SCHEMA_VERSION = 2;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schema !== SCHEMA_VERSION || !parsed.state) return null;
    return parsed.state;
  } catch (error) {
    console.warn('[rosta] could not read saved data', error);
    return null;
  }
}

function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schema: SCHEMA_VERSION, savedAt: new Date().toISOString(), state }));
    return true;
  } catch (error) {
    console.warn('[rosta] could not persist data', error);
    return false;
  }
}

export function createStore(buildSeed) {
  const persisted = load();
  const isFresh = !persisted;
  let state = persisted ?? buildSeed();
  // A freshly built demo data set is persisted immediately so reloads show the same data.
  if (isFresh) save(state);
  const listeners = new Set();

  const emit = () => listeners.forEach((fn) => fn(state));

  const store = {
    get: () => state,

    /** Shallow-merges a patch (object or function returning one) into state, persists and notifies. */
    set(patch) {
      const partial = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...partial };
      save(state);
      emit();
    },

    /** Convenience: `update('products', list => list.map(...))`. */
    update(key, updater) {
      store.set({ [key]: typeof updater === 'function' ? updater(state[key], state) : updater });
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Restores the original demo data (regenerated relative to today). */
    reset() {
      state = buildSeed();
      save(state);
      emit();
    },

    /** True when the state was rebuilt because stored data was missing or incompatible. */
    isFresh,
  };

  return store;
}
