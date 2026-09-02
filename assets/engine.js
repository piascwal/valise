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

  /* --- Quantité par unité (par personne, par bébé, par voyage…) --------- */
  function perUnitQty(item, c) {
    const q = item.qty || { per: 'trip' };
    if (unitCount(q.per || 'trip', c) <= 0) return 0;
    let n = (q.base != null ? q.base : (q.perDay ? 0 : 1)) + (q.perDay || 0) * c.days;
    const cap = typeof q.cap === 'function' ? q.cap(c) : q.cap;
    if (cap != null) n = Math.min(n, cap);
    if (q.min != null) n = Math.max(n, q.min);
    return Math.max(1, Math.ceil(n));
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

  /* --- Composition des valises ------------------------------------------ */
  /* Une « valise » par voyageur, plus un bagage commun et la liste maison.  */
  function buildBags(c, names) {
    names = names || {};
    const bags = [{ id: 'commun', label: names.commun || 'Bagage commun', icon: '🎒', kind: 'commun' }];
    for (let i = 1; i <= c.adults; i++) {
      bags.push({ id: 'adult-' + i, label: names['adult-' + i] || 'Adulte ' + i, icon: '🧑', kind: 'adult', index: i });
    }
    for (let i = 1; i <= c.children; i++) {
      bags.push({ id: 'child-' + i, label: names['child-' + i] || 'Enfant ' + i, icon: '🧒', kind: 'child', index: i });
    }
    for (let i = 1; i <= c.babies; i++) {
      bags.push({ id: 'baby-' + i, label: names['baby-' + i] || 'Bébé ' + i, icon: '👶', kind: 'baby', index: i });
    }
    bags.push({ id: 'maison', label: names.maison || 'Avant de partir', icon: '🏡', kind: 'maison' });
    return bags;
  }

  /* Valises concernées par un article, selon son unité de quantité --------- */
  function bagsFor(item, bags) {
    if (item.cat === 'maison') return ['maison'];
    const kinds = {
      person: ['adult', 'child', 'baby'],
      personBig: ['adult', 'child'],
      adult: ['adult'],
      child: ['child'],
      baby: ['baby']
    }[item.per];
    if (!kinds) return ['commun'];
    const ids = bags.filter((b) => kinds.indexOf(b.kind) >= 0).map((b) => b.id);
    return ids.length ? ids : ['commun'];
  }

  /* --- Génération ------------------------------------------------------- */
  /* rules        : règles personnalisées (toujours / conditionnelles)
     blacklist    : clés d'articles à ne plus jamais proposer
     manual       : articles ajoutés à la main sur cette liste
     isChecked    : (bagId, key) => booléen                                   */
  function generate(cfg, opts) {
    opts = opts || {};
    const c = buildContext(cfg);
    const rules = opts.rules || [];
    const blacklist = opts.blacklist || [];
    const manual = opts.manual || [];
    const isChecked = opts.isChecked || (() => false);
    const bags = buildBags(c, cfg.names);
    const byKey = new Map();

    const add = (entry) => {
      const key = norm(entry.label);
      if (!key || entry.perUnit <= 0) return;
      if (blacklist.indexOf(key) >= 0) return;
      const prev = byKey.get(key);
      if (prev) {
        prev.perUnit = Math.max(prev.perUnit, entry.perUnit);
        prev.note = prev.note || entry.note;
        if (prev.source === 'auto' && entry.source !== 'auto') prev.source = entry.source;
        return;
      }
      entry.key = key;
      byKey.set(key, entry);
    };

    const entryFor = (def, source, ruleId) => {
      const per = (def.qty && def.qty.per) || 'trip';
      return {
        label: def.label,
        cat: def.cat || 'perso',
        note: def.note || '',
        per: per,
        perUnit: perUnitQty(def, c),
        units: unitCount(per, c),
        source: source,
        ruleId: ruleId
      };
    };

    // 1. Catalogue
    D.ITEMS.forEach((item) => {
      if (!matches(item.when, c)) return;
      add(entryFor(item, 'auto'));
    });

    // 2. Règles personnalisées (sans condition = toutes les listes)
    rules.forEach((rule) => {
      if (rule.enabled === false) return;
      const conditional = rule.when && Object.keys(rule.when).some(
        (k) => k !== 'all' && (Array.isArray(rule.when[k]) ? rule.when[k].length : rule.when[k] != null)
      );
      if (conditional && !matches(rule.when, c)) return;
      add(entryFor(rule, conditional ? 'rule' : 'global', rule.id));
    });

    // 3. Ajouts manuels de la liste courante
    manual.forEach((m) => add(entryFor(m, 'manual')));

    // 4. Répartition dans les valises + état des cases
    const items = Array.from(byKey.values());
    let instances = 0, done = 0, pieces = 0;
    items.forEach((item) => {
      item.bags = bagsFor(item, bags);
      item.qty = item.perUnit * Math.max(1, item.units);
      item.checkedBags = item.bags.filter((b) => isChecked(b, item.key));
      item.checked = item.checkedBags.length === item.bags.length;
      instances += item.bags.length;
      done += item.checkedBags.length;
      pieces += item.qty;
    });

    // 5. Regroupement par catégorie
    const sections = D.CATEGORIES
      .map((cat) => ({
        id: cat.id, label: cat.label, icon: cat.icon,
        items: items.filter((i) => i.cat === cat.id).sort(byLabel)
      }))
      .filter((s) => s.items.length);

    // 6. Regroupement par valise (sous-groupes par catégorie)
    const catOrder = {};
    D.CATEGORIES.forEach((cat, i) => { catOrder[cat.id] = i; });
    const bagGroups = bags.map((bag) => {
      const list = items.filter((i) => i.bags.indexOf(bag.id) >= 0)
        .sort((a, b) => (catOrder[a.cat] - catOrder[b.cat]) || byLabel(a, b));
      return Object.assign({}, bag, {
        items: list,
        done: list.filter((i) => i.checkedBags.indexOf(bag.id) >= 0).length,
        pieces: list.reduce((s, i) => s + i.perUnit, 0)
      });
    }).filter((b) => b.items.length);

    return {
      context: c,
      items: items,
      sections: sections,
      bags: bagGroups,
      total: items.length,
      instances: instances,
      done: done,
      pieces: pieces
    };
  }

  const byLabel = (a, b) => a.label.localeCompare(b.label, 'fr');

  window.VALISE_ENGINE = { generate, buildContext, buildBags, seasonOf, defaultClimate, matches, perUnitQty, unitCount, norm };
})();
