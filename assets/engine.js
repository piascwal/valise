/* ============================================================
   Valise — moteur de génération de la checklist
   ============================================================ */
(function () {
  const D = window.VALISE_DATA;

  /* --- Saison déduite d'une date (hémisphère nord) --------------------- */
  function seasonOf(date) {
    const m = date.getMonth() + 1;
    if (m === 12 || m <= 2) return 'hiver';
    if (m <= 5) return 'printemps';
    if (m <= 8) return 'ete';
    return 'automne';
  }

  /* --- Climat par défaut selon la saison et le type de voyage ---------- */
  function defaultClimate(season, types) {
    if (types.includes('montagne') && (season === 'hiver' || season === 'automne')) return 'froid';
    if (season === 'ete') return 'chaud';
    if (season === 'hiver') return 'froid';
    return 'tempere';
  }

  /* --- Nombre d'unités concernées par un article ----------------------- */
  function unitCount(per, c) {
    switch (per) {
      case 'adult': return c.adults;
      case 'child': return c.children;
      case 'baby': return c.babies;
      case 'person': return c.adults + c.children + c.babies;
      case 'personBig': return c.adults + c.children;
      case 'pair': return Math.max(1, Math.ceil((c.adults + c.children) / 2));
      case 'room': return Math.max(1, Math.ceil((c.adults + c.children) / 2));
      default: return 1; // 'trip'
    }
  }

  /* --- Quantité finale d'un article ------------------------------------ */
  function quantity(item, c) {
    const q = item.qty || { per: 'trip' };
    const n = unitCount(q.per || 'trip', c);
    if (n <= 0) return 0;
    let perUnit = (q.base != null ? q.base : (q.perDay ? 0 : 1)) + (q.perDay || 0) * c.days;
    const cap = typeof q.cap === 'function' ? q.cap(c) : q.cap;
    if (cap != null) perUnit = Math.min(perUnit, cap);
    if (q.min != null) perUnit = Math.max(perUnit, q.min);
    perUnit = Math.max(1, Math.ceil(perUnit));
    return perUnit * n;
  }

  /* --- Évaluation des conditions --------------------------------------- */
  const NEEDS = {
    adults: (c) => c.adults > 0,
    children: (c) => c.children > 0,
    babies: (c) => c.babies > 0,
    kids: (c) => c.children + c.babies > 0,
    animal: (c) => !!c.options.animal,
    conduite: (c) => !!c.options.conduite,
    cabine: (c) => !!c.options.cabine,
    laverie: (c) => !!c.options.laverie,
    allaitement: (c) => !!c.options.allaitement
  };

  const has = (list, values) => list.some((v) => values.includes(v));

  function matches(when, c) {
    if (!when) return true;

    // Contraintes toujours combinées en ET
    if (when.minDays != null && c.days < when.minDays) return false;
    if (when.maxDays != null && c.days > when.maxDays) return false;
    if (when.needs && !when.needs.every((n) => (NEEDS[n] ? NEEDS[n](c) : true))) return false;
    if (when.custom && !when.custom(c)) return false;

    // Groupes contextuels : « au moins un groupe » par défaut, « tous » si all
    const groups = [];
    const push = (cond, values) => { if (cond && cond.length) groups.push(has(cond, values)); };
    push(when.types, c.types);
    push(when.seasons, [c.season]);
    push(when.climates, [c.climate]);
    push(when.destinations, [c.destination]);
    push(when.transports, c.transports);
    push(when.accommodations, [c.accommodation]);
    push(when.activities, c.activities);
    if (!groups.length) return true;
    return when.all ? groups.every(Boolean) : groups.some(Boolean);
  }

  /* --- Normalisation d'un libellé (déduplication) ---------------------- */
  function norm(label) {
    return label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  /* --- Contexte complet à partir de la configuration du formulaire ------ */
  function buildContext(cfg) {
    const start = cfg.startDate ? new Date(cfg.startDate + 'T12:00:00') : new Date();
    const season = cfg.season && cfg.season !== 'auto' ? cfg.season : seasonOf(start);
    const types = cfg.types && cfg.types.length ? cfg.types : ['ville'];
    const climate = cfg.climate && cfg.climate !== 'auto' ? cfg.climate : defaultClimate(season, types);
    return {
      adults: Math.max(0, cfg.adults | 0),
      children: Math.max(0, cfg.children | 0),
      babies: Math.max(0, cfg.babies | 0),
      days: Math.max(1, cfg.days | 0),
      startDate: cfg.startDate || '',
      season, climate, types,
      destination: cfg.destination || 'france',
      transports: cfg.transports || [],
      accommodation: cfg.accommodation || 'hotel',
      activities: cfg.activities || [],
      options: cfg.options || {},
      autoSeason: !cfg.season || cfg.season === 'auto',
      autoClimate: !cfg.climate || cfg.climate === 'auto'
    };
  }

  /* --- Génération ------------------------------------------------------- */
  /* rules     : règles personnalisées de l'utilisateur (toujours / conditionnelles)
     blacklist : clés d'articles à ne plus jamais proposer
     manual    : articles ajoutés à la main sur cette liste
     checked   : état des cases à cocher (par clé) */
  function generate(cfg, opts) {
    opts = opts || {};
    const c = buildContext(cfg);
    const rules = opts.rules || [];
    const blacklist = opts.blacklist || [];
    const manual = opts.manual || [];
    const checked = opts.checked || {};
    const byKey = new Map();

    const add = (entry) => {
      const key = norm(entry.label);
      if (!key || entry.qty <= 0) return;
      if (blacklist.includes(key)) return;
      const prev = byKey.get(key);
      if (prev) {
        prev.qty = Math.max(prev.qty, entry.qty);
        prev.note = prev.note || entry.note;
        if (prev.source === 'auto' && entry.source !== 'auto') prev.source = entry.source;
        return;
      }
      entry.key = key;
      entry.checked = !!checked[key];
      byKey.set(key, entry);
    };

    // 1. Catalogue
    D.ITEMS.forEach((item) => {
      if (!matches(item.when, c)) return;
      add({ label: item.label, cat: item.cat, note: item.note || '', qty: quantity(item, c), source: 'auto' });
    });

    // 2. Règles personnalisées (sans condition = toutes les listes)
    rules.forEach((rule) => {
      if (rule.enabled === false) return;
      const conditional = rule.when && Object.keys(rule.when).some(
        (k) => Array.isArray(rule.when[k]) ? rule.when[k].length : rule.when[k] != null
      );
      if (conditional && !matches(rule.when, c)) return;
      add({
        label: rule.label,
        cat: rule.cat || 'perso',
        note: rule.note || '',
        qty: quantity(rule, c),
        source: conditional ? 'rule' : 'global',
        ruleId: rule.id
      });
    });

    // 3. Ajouts manuels de la liste courante
    manual.forEach((m) => {
      add({ label: m.label, cat: m.cat || 'perso', note: m.note || '', qty: m.qty || 1, source: 'manual' });
    });

    // 4. Regroupement par catégorie, dans l'ordre du référentiel
    const items = Array.from(byKey.values());
    const sections = D.CATEGORIES
      .map((cat) => ({
        id: cat.id,
        label: cat.label,
        icon: cat.icon,
        items: items.filter((i) => i.cat === cat.id).sort((a, b) => a.label.localeCompare(b.label, 'fr'))
      }))
      .filter((s) => s.items.length);

    return {
      context: c,
      sections,
      total: items.length,
      pieces: items.reduce((s, i) => s + i.qty, 0),
      done: items.filter((i) => i.checked).length
    };
  }

  window.VALISE_ENGINE = { generate, buildContext, seasonOf, defaultClimate, matches, quantity, norm };
})();
