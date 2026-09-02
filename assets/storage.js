/* ============================================================
   Valise — persistance locale (localStorage)
   ============================================================ */
(function () {
  const NS = 'valise.v1.';
  const KEYS = {
    config: NS + 'config',
    rules: NS + 'rules',
    blacklist: NS + 'blacklist',
    manual: NS + 'manual',
    checked: NS + 'checked',
    trips: NS + 'trips'
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  const uid = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  window.VALISE_STORE = {
    KEYS, uid,
    getConfig: (d) => read(KEYS.config, d),
    setConfig: (v) => write(KEYS.config, v),

    getRules: () => read(KEYS.rules, []),
    setRules: (v) => write(KEYS.rules, v),
    addRule: (rule) => {
      const rules = read(KEYS.rules, []);
      rule.id = rule.id || uid();
      rules.push(rule);
      write(KEYS.rules, rules);
      return rule;
    },
    removeRule: (id) => write(KEYS.rules, read(KEYS.rules, []).filter((r) => r.id !== id)),
    toggleRule: (id) => {
      const rules = read(KEYS.rules, []);
      const r = rules.find((x) => x.id === id);
      if (r) r.enabled = r.enabled === false;
      write(KEYS.rules, rules);
    },

    getBlacklist: () => read(KEYS.blacklist, []),
    setBlacklist: (v) => write(KEYS.blacklist, v),

    getManual: () => read(KEYS.manual, []),
    setManual: (v) => write(KEYS.manual, v),

    getChecked: () => read(KEYS.checked, {}),
    setChecked: (v) => write(KEYS.checked, v),

    getTrips: () => read(KEYS.trips, []),
    setTrips: (v) => write(KEYS.trips, v),
    saveTrip: (trip) => {
      const trips = read(KEYS.trips, []);
      trip.id = trip.id || uid();
      const i = trips.findIndex((t) => t.id === trip.id);
      if (i >= 0) trips[i] = trip; else trips.unshift(trip);
      write(KEYS.trips, trips);
      return trip;
    },
    removeTrip: (id) => write(KEYS.trips, read(KEYS.trips, []).filter((t) => t.id !== id)),

    exportAll: () => ({
      version: 1,
      exportedAt: new Date().toISOString(),
      config: read(KEYS.config, null),
      rules: read(KEYS.rules, []),
      blacklist: read(KEYS.blacklist, []),
      trips: read(KEYS.trips, [])
    }),
    importAll: (data) => {
      if (!data || typeof data !== 'object') throw new Error('Fichier illisible');
      if (data.config) write(KEYS.config, data.config);
      if (Array.isArray(data.rules)) write(KEYS.rules, data.rules);
      if (Array.isArray(data.blacklist)) write(KEYS.blacklist, data.blacklist);
      if (Array.isArray(data.trips)) write(KEYS.trips, data.trips);
    }
  };
})();
