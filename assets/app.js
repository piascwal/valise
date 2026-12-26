/* ============================================================
   Valise — interface
   ============================================================
   Deux écrans : l'accueil (la valise vue de dessus, un cube par
   morceau de liste) et le morceau ouvert (lignes, vignettes ou un
   article à la fois). Sur grand écran les deux sont côte à côte.
   ============================================================ */
(function () {
  const D = window.VALISE_DATA;
  const E = window.VALISE_ENGINE;
  const S = window.VALISE_STORE;
  const X = window.VALISE_EXPORT;
  const I = window.VALISE_ICONS;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const icon = I.svg;
  const plural = (n, one, many) => n + ' ' + (n > 1 ? (many || one + 's') : one);
  const copyOf = (v) => JSON.parse(JSON.stringify(v));
  const wide = window.matchMedia('(min-width: 960px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const isoDay = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const todayISO = () => isoDay(new Date());

  const LENSES = [
    { id: 'zone', label: 'Pièce', next: 'Pièce suivante' },
    { id: 'bag', label: 'Personne', next: 'Valise suivante' },
    { id: 'moment', label: 'Moment', next: 'Moment suivant' },
    { id: 'cat', label: 'Thème', next: 'Thème suivant' }
  ];
  const DISPLAYS = [
    { id: 'rows', label: 'Lignes', icon: 'rows' },
    { id: 'tiles', label: 'Vignettes', icon: 'tiles' }
  ];

  const DEFAULT_CONFIG = {
    adults: 2, children: 0, babies: 0,
    days: 7, startDate: todayISO(),
    season: 'auto', climate: 'auto',
    types: ['mer'],
    destination: 'france',
    transports: ['voiture'],
    accommodation: 'hotel',
    activities: [],
    options: {},
    names: {}
  };

  /* --- État applicatif -------------------------------------------------- */
  const state = {
    cfg: null,
    title: 'Ma valise',
    manual: [],
    checked: {},        // clés « valise|article »
    removed: [],        // [{ key, label }] écartés de cette liste seulement
    tripId: null,
    lens: 'zone',       // découpage : zone, bag, moment ou cat
    display: 'rows',    // rows ou tiles
    view: 'home',       // home, slice ou focus
    slice: null,        // identifiant du groupe ouvert, ou 'all'
    showDone: false,
    focus: null,        // { queue, at, later, history }
    result: null
  };

  /* --- Cases, indexées par valise ---------------------------------------- */
  const isChecked = (bagId, key) => !!state.checked[bagId + '|' + key];
  function setChecked(bagId, key, on) {
    if (on) state.checked[bagId + '|' + key] = true;
    else delete state.checked[bagId + '|' + key];
  }
  /* Les toutes premières versions stockaient une clé sans valise. */
  const cleanChecked = (map) => {
    const out = {};
    Object.keys(map || {}).forEach((k) => { if (k.indexOf('|') > 0) out[k] = true; });
    return out;
  };
  const normalizeRemoved = (list) => (list || []).map((r) => (typeof r === 'string' ? { key: r, label: r } : r));

  /* ==========================================================
     Accès aux données générées
     ========================================================== */
  function generate() {
    state.result = E.generate(state.cfg, {
      rules: S.getRules(),
      blacklist: S.getBlacklistKeys().concat(state.removed.map((r) => r.key)),
      manual: state.manual,
      places: S.getPlaces(),
      isChecked: isChecked
    });
  }
  const groupsNow = () => state.result.groups[state.lens];
  const itemByKey = (key) => state.result.items.find((i) => i.key === key);
  const bagById = (id) => state.result.bags.find((b) => b.id === id);
  const itemIcon = (item) => I.ITEM_ICON[item.id] || (D.CATEGORIES.find((c) => c.id === item.cat) || {}).icon || 'star';

  function groupById(id) {
    if (id === 'all') {
      const r = state.result;
      return { id: 'all', label: 'Toute la liste', where: '', icon: 'rows', items: r.items,
        left: r.items.filter((i) => !i.checked).length, ratio: r.instances ? r.done / r.instances : 0 };
    }
    return groupsNow().find((g) => g.id === id);
  }

  /* Dans la vue par personne, une case ne concerne que la valise ouverte. */
  const scopeBag = () => (state.lens === 'bag' && state.slice !== 'all' ? state.slice : null);
  const bagsIn = (item, bagId) => (bagId ? [bagId] : item.bags);
  const doneCount = (item, bagId) => bagsIn(item, bagId).filter((b) => isChecked(b, item.key)).length;
  const isDone = (item, bagId) => doneCount(item, bagId) === bagsIn(item, bagId).length;

  /* Initiale d'un voyageur ; deux lettres si deux prénoms commencent pareil. */
  function initials(bag) {
    if (!bag) return '?';
    const custom = (state.cfg.names || {})[bag.id];
    if (!custom || !custom.trim()) return bag.label.charAt(0) + (bag.index || '');
    const name = custom.trim();
    const twins = Object.keys(state.cfg.names).filter((id) => id !== bag.id && bagById(id)
      && (state.cfg.names[id] || '').trim().charAt(0).toLowerCase() === name.charAt(0).toLowerCase());
    return name.slice(0, twins.length ? 2 : 1).replace(/^./, (ch) => ch.toUpperCase());
  }

  function daysToGo() {
    if (!state.cfg.startDate) return null;
    const d = new Date(state.cfg.startDate + 'T12:00:00');
    const now = new Date(); now.setHours(12, 0, 0, 0);
    return Math.round((d - now) / 864e5);
  }

  /* ==========================================================
     Rendu
     ========================================================== */
  function persist() {
    S.setConfig({
      cfg: state.cfg, title: state.title, manual: state.manual, checked: state.checked,
      removed: state.removed, tripId: state.tripId, lens: state.lens, display: state.display
    });
  }

  function update() {
    persist();
    generate();
    render();
  }

  function render() {
    if (state.slice && !groupById(state.slice)) state.slice = null;
    if (!state.slice && wide.matches) {
      const first = nextGroup(null);
      state.slice = first ? first.id : 'all';
    }
    if (!state.slice && state.view === 'slice') state.view = 'home';
    document.body.dataset.view = state.view;
    renderHome();
    renderSlice();
    $('#focus').hidden = state.view !== 'focus';
    if (state.view === 'focus') renderFocus();
    if ($('#sheet-search').open) renderSearch();
    $('#trip-done').textContent = 'Voir ma liste, ' + plural(state.result.total, 'article');
  }

  /* Prochain groupe avec quelque chose à faire, à partir de celui donné. */
  function nextGroup(fromId) {
    const list = groupsNow();
    const at = list.findIndex((g) => g.id === fromId);
    const order = list.slice(at + 1).concat(list.slice(0, Math.max(at, 0)));
    return order.find((g) => g.left > 0) || null;
  }

  /* --- Accueil ------------------------------------------------------------ */
  function countdown() {
    const n = daysToGo();
    if (n == null) return '';
    if (n > 1) return 'Départ dans ' + n + ' jours';
    if (n === 1) return 'Départ demain';
    if (n === 0) return 'Départ aujourd’hui';
    return 'Parti le ' + new Date(state.cfg.startDate + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  }

  /* Ce qu'il est utile de faire aujourd'hui, d'après la date de départ. */
  function todayHint() {
    const n = daysToGo();
    if (n == null || n < 0) return '';
    const id = n === 0 ? 'matin' : n === 1 ? 'veille' : 'avant';
    const g = state.result.groups.moment.find((m) => m.id === id);
    if (!g || !g.left) return '';
    const text = { matin: 'à prendre ce matin', veille: 'à boucler aujourd’hui', avant: 'à anticiper avant la veille' }[id];
    return '<button type="button" class="today" data-act="moment" data-id="' + id + '">' + icon(g.icon)
      + '<span><b>' + plural(g.left, 'chose') + '</b> ' + text + '</span>' + icon('next') + '</button>';
  }

  function tripLine() {
    const c = state.result.context;
    const n = c.adults + c.children + c.babies;
    const lab = (list, id) => (list.find((x) => x.id === id) || {}).label;
    return [plural(n, 'voyageur'), plural(c.days, 'jour'), c.types.map((t) => lab(D.TRIP_TYPES, t)).join(' et '),
      lab(D.SEASONS, c.season)].join(', ').toLowerCase().replace(/^./, (ch) => ch.toUpperCase());
  }

  /* Les cubes sont rangés par deux, ou par trois au-delà de dix ; leur largeur et la hauteur de la
     rangée suivent le nombre d'articles. Un cube seul prend toute la rangée. */
  function cubeRows(groups) {
    const rows = [];
    const per = groups.length > 10 ? 3 : 2;
    for (let i = 0; i < groups.length; i += per) rows.push(groups.slice(i, i + per));
    const total = groups.reduce((s, g) => s + g.items.length, 0) || 1;
    return rows.map((row) => {
      const sum = row.reduce((s, g) => s + g.items.length, 0);
      const h = Math.round(Math.max(74, Math.min(130, 58 + (sum / total) * 170 + (groups.length < 7 ? 30 : 0))));
      return '<div class="cube-row' + (per === 3 ? ' tight' : '') + '" style="min-height:' + h + 'px">' + row.map((g) => {
        const share = row.length === 2 ? Math.max(.42, Math.min(.58, g.items.length / sum)) : 1;
        return cube(g, share);
      }).join('') + '</div>';
    }).join('');
  }

  function cube(g, share) {
    const full = g.left === 0;
    const open = wide.matches && state.slice === g.id;
    return '<button type="button" class="cube' + (full ? ' full' : '') + (open ? ' open' : '') + '" data-act="open" data-id="' + esc(g.id)
      + '" style="flex-grow:' + share.toFixed(3) + ';--fill:' + Math.round(g.ratio * 100) + '%"'
      + ' aria-label="' + esc(g.label) + (full ? ', terminé' : ', ' + plural(g.left, 'article') + ' à prendre') + '">'
      + '<span class="cube-top">' + icon(g.icon) + '<span class="cube-n">' + (full ? icon('check') : g.left) + '</span></span>'
      + '<span class="cube-label">' + esc(g.label) + '</span></button>';
  }

  function renderHome() {
    const r = state.result;
    const pct = r.instances ? Math.floor((r.done / r.instances) * 100) : 0;
    const next = nextGroup(null);
    const started = r.done > 0;
    const focusId = document.activeElement && document.activeElement.id === 'list-title';
    if (focusId) return refreshSuitcase();
    $('#home').innerHTML =
      '<header class="bar"><span class="brand">' + icon('valise') + 'Valise</span><span class="grow"></span>'
      + '<button type="button" class="round" data-act="search" aria-label="Chercher un article">' + icon('search') + '</button>'
      + '<button type="button" class="round" data-act="menu" aria-label="Menu">' + icon('menu') + '</button></header>'
      + '<div class="trip"><input type="text" id="list-title" aria-label="Nom du voyage" value="' + esc(state.title) + '">'
      + '<button type="button" class="tripline" data-act="trip"><span><b>' + esc(countdown()) + '</b><br>' + esc(tripLine()) + '</span><span class="edit">Modifier</span></button>'
      + todayHint() + '</div>'
      + '<div class="lens" role="group" aria-label="Découper la liste par">' + LENSES.map((l) =>
        '<button type="button" data-act="lens" data-id="' + l.id + '" aria-pressed="' + (l.id === state.lens) + '">' + l.label + '</button>').join('') + '</div>'
      + '<div class="case"><div class="handle"><span class="luggage-tag"><b>' + pct + ' %</b> prêt</span></div>'
      + '<div class="shell"><div class="lining" id="lining">' + cubeRows(groupsNow()) + '</div></div>'
      + '<div class="wheels"></div></div>'
      + '<button type="button" class="textlink" data-act="open" data-id="all">Voir toute la liste, ' + plural(r.total, 'article') + '</button>'
      + '<div class="dock">' + (next
        ? '<button type="button" class="cta" data-act="open" data-id="' + esc(next.id) + '"><span>' + (started ? 'Continuer' : 'Commencer') + ' : ' + esc(next.label) + '</span>' + icon('next') + '</button>'
        : '<button type="button" class="cta" data-act="open" data-id="all"><span>Tout est dans la valise</span>' + icon('check') + '</button>') + '</div>';
  }
  function refreshSuitcase() { $('#lining').innerHTML = cubeRows(groupsNow()); }

  /* --- Un morceau de liste ------------------------------------------------- */

  /* Intertitres : la liste complète suit le découpage courant ; dans une
     pièce, ce qui sert jusqu'au départ est mis à part, en dernier. */
  function subgroups(group, items) {
    const by = (defs, field) => defs.map((d) => ({ label: d.label, icon: d.icon, items: items.filter((i) => i[field] === d.id) }));
    let parts;
    if (group.id === 'all' && state.lens === 'bag') {
      parts = by(D.CATEGORIES, 'cat');
    } else if (group.id === 'all') {
      parts = by({ zone: D.ZONES, moment: D.MOMENTS, cat: D.CATEGORIES }[state.lens], state.lens);
    } else if (state.lens === 'zone' && group.id !== 'maison') {
      const now = items.filter((i) => i.moment !== 'matin');
      const cats = D.CATEGORIES.map((c) => ({ label: c.label, icon: c.icon, items: now.filter((i) => i.cat === c.id) })).filter((p) => p.items.length);
      parts = cats.length > 1 && now.length > 8 ? cats : [{ label: '', items: now }];
      parts.push({ label: 'Le matin même', icon: 'sunrise', items: items.filter((i) => i.moment === 'matin') });
    } else if (state.lens === 'zone') {
      parts = [{ label: '', items: items }];
    } else if (state.lens === 'cat') {
      parts = by(D.MOMENTS, 'moment');
    } else {
      parts = by(D.ZONES, 'zone');
    }
    return parts.filter((p) => p.items.length);
  }

  function pips(item) {
    if (item.bags.length < 2) return '';
    if (item.bags.length > 5) {
      return '<button type="button" class="pip more" data-act="options" aria-label="Choisir pour qui">' + doneCount(item) + '/' + item.bags.length + '</button>';
    }
    return item.bags.map((id) => {
      const bag = bagById(id);
      const on = isChecked(id, item.key);
      return '<button type="button" class="pip" data-act="pip" data-bag="' + id + '" aria-pressed="' + on + '" aria-label="'
        + esc(item.label + ', ' + bag.label) + '">' + esc(initials(bag)) + '</button>';
    }).join('');
  }

  const qtyText = (item, bagId) => {
    if (bagId || item.bags.length < 2) return item.perUnit > 1 ? '×\u2009' + item.perUnit : '';
    return item.perUnit > 1 ? '×\u2009' + item.perUnit + ' chacun' : '';
  };

  function row(item, bagId) {
    const n = doneCount(item, bagId), all = bagsIn(item, bagId).length;
    const st = n === all ? 'true' : n ? 'mixed' : 'false';
    const qty = qtyText(item, bagId);
    return '<li class="row" data-key="' + esc(item.key) + '" data-bag="' + esc(bagId || '') + '" data-state="' + st + '">'
      + '<div class="acts"><button type="button" data-act="options">' + icon('more') + 'Options</button>'
      + '<button type="button" data-act="skip">' + icon('skip') + 'Pas cette fois</button>'
      + '<button type="button" class="kill" data-act="never">' + icon('trash') + 'Jamais</button></div>'
      + '<div class="row-body"><button type="button" class="tick" role="checkbox" aria-checked="' + st + '" data-act="toggle">'
      + '<span class="badge">' + icon(itemIcon(item)) + icon('check', 'ok') + '</span>'
      + '<span class="name"><span class="lbl">' + esc(item.label) + '</span>' + (qty ? ' <span class="qty">' + qty + '</span>' : '')
      + (item.note ? '<small>' + esc(item.note) + '</small>' : '') + '</span></button>'
      + (bagId ? '' : '<span class="pips">' + pips(item) + '</span>')
      + '<button type="button" class="dots" data-act="options" aria-label="Options pour ' + esc(item.label) + '">' + icon('more') + '</button></div></li>';
  }

  function tile(item, bagId) {
    const n = doneCount(item, bagId), all = bagsIn(item, bagId).length;
    const st = n === all ? 'true' : n ? 'mixed' : 'false';
    const total = bagId ? item.perUnit : item.qty;
    return '<li class="tile" data-key="' + esc(item.key) + '" data-bag="' + esc(bagId || '') + '" data-state="' + st + '">'
      + '<button type="button" role="checkbox" aria-checked="' + st + '" data-act="toggle">' + icon(itemIcon(item))
      + (st === 'mixed' ? '<span class="corner">' + n + '/' + all + '</span>' : total > 1 ? '<span class="corner">' + total + '</span>' : '')
      + '<span class="lbl">' + esc(item.label) + '</span></button></li>';
  }

  function listOf(items, bagId) {
    const tiles = state.display === 'tiles';
    return '<ul class="' + (tiles ? 'tiles' : 'rows') + '">' + items.map((i) => (tiles ? tile : row)(i, bagId)).join('') + '</ul>';
  }

  function renderSlice() {
    const host = $('#slice');
    const g = state.slice && groupById(state.slice);
    if (!g) { host.innerHTML = ''; return; }
    const bagId = scopeBag();
    const todo = g.items.filter((i) => !isDone(i, bagId));
    const done = g.items.filter((i) => isDone(i, bagId));
    const lens = LENSES.find((l) => l.id === state.lens);
    const next = nextGroup(g.id);
    const inPlace = g.where || (g.kind === 'commun' ? 'ce qui se partage' : '');

    let body = '';
    if (todo.length) {
      const parts = subgroups(g, todo);
      body = parts.map((p) => (p.label && (parts.length > 1 || p.icon === 'sunrise')
        ? '<h3 class="sub">' + icon(p.icon) + esc(p.label) + '<span>' + p.items.length + '</span></h3>' : '') + listOf(p.items, bagId)).join('');
    } else {
      body = '<div class="bravo">' + icon(g.icon) + '<h3>' + esc(g.label) + ', c’est bouclé</h3><p>'
        + (next ? 'Encore ' + plural(groupsNow().filter((x) => x.left).length, 'cube') + ' à remplir dans la valise.'
          : 'Il ne manque plus rien. Bon voyage !') + '</p></div>';
    }
    if (done.length) {
      body += '<details class="packed"' + (state.showDone ? ' open' : '') + '><summary>' + icon('valise') + 'Déjà pris<span>' + done.length + '</span>'
        + icon('chevron') + '</summary>' + listOf(done, bagId) + '</details>';
    }

    host.innerHTML = '<header class="slice-head" style="--fill:' + Math.round(g.ratio * 100) + '%"><div class="bar">'
      + '<button type="button" class="round back" data-act="home" aria-label="Retour à la valise">' + icon('back') + '</button>'
      + '<span class="grow"></span><span class="switch" role="group" aria-label="Affichage">' + DISPLAYS.map((d) =>
        '<button type="button" data-act="display" data-id="' + d.id + '" aria-pressed="' + (d.id === state.display) + '" aria-label="' + d.label + '" title="' + d.label + '">' + icon(d.icon) + '</button>').join('') + '</span></div>'
      + '<div class="slice-title">' + icon(g.icon) + '<div><h2>' + esc(g.label) + '</h2><p id="slice-left">' + sliceLeft(g, inPlace) + '</p></div></div>'
      + '</header>'
      + '<div class="slice-body rows-host">' + body
      + '<button type="button" class="addline" data-act="add">' + icon('plus') + 'Ajouter un article' + (g.id === 'all' ? '' : ' ici') + '</button></div>'
      + '<div class="dock">' + (todo.length
        ? '<button type="button" class="cta" data-act="focus">' + icon('cards') + '<span>Un article à la fois</span></button>'
          + (next && g.id !== 'all' ? '<button type="button" class="cta quiet" data-act="open" data-id="' + esc(next.id) + '" aria-label="' + lens.next + ' : ' + esc(next.label) + '">' + icon(next.icon) + icon('next') + '</button>' : '')
        : next ? '<button type="button" class="cta" data-act="open" data-id="' + esc(next.id) + '"><span>' + lens.next + ' : ' + esc(next.label) + '</span>' + icon('next') + '</button>'
          : '<button type="button" class="cta" data-act="home"><span>Voir la valise</span>' + icon('valise') + '</button>') + '</div>';
    $$('.packed', host).forEach((d) => d.addEventListener('toggle', () => { state.showDone = d.open; }));
  }

  const sliceLeft = (g, where) => (g.left ? plural(g.left, 'article') + ' à prendre' : 'Tout est pris') + (where ? ' (' + esc(where) + ')' : '');

  /* Cocher : la ligne change tout de suite, puis rejoint « Déjà pris » une
     fois la série de gestes terminée, pour ne pas bouger sous le doigt. */
  let settleTimer = null;
  function touch(key) {
    persist();
    generate();
    renderHome();
    const item = itemByKey(key);
    $$('[data-key="' + CSS.escape(key) + '"]').forEach((node) => {
      const bagId = node.dataset.bag || null;
      const n = doneCount(item, bagId), all = bagsIn(item, bagId).length;
      const st = n === all ? 'true' : n ? 'mixed' : 'false';
      node.dataset.state = st;
      $('[role="checkbox"]', node).setAttribute('aria-checked', st);
      $$('.pip[data-bag]', node).forEach((p) => p.setAttribute('aria-pressed', isChecked(p.dataset.bag, key)));
      const corner = $('.corner', node);
      if (corner) corner.textContent = st === 'mixed' ? n + '/' + all : (bagId ? item.perUnit : item.qty);
    });
    const g = groupById(state.slice);
    if (g && $('.slice-head')) {
      $('.slice-head').style.setProperty('--fill', Math.round(g.ratio * 100) + '%');
      $('#slice-left').innerHTML = sliceLeft(g, g.where);
    }
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 1100);
  }
  function settle() {
    clearTimeout(settleTimer);
    const leaving = $$('#slice .slice-body > ul > [data-state="true"]');
    const redraw = () => {
      const active = document.activeElement && document.activeElement.closest('#slice [data-key]');
      const key = active && active.dataset.key;
      renderSlice();
      const again = key && $('#slice [data-key="' + CSS.escape(key) + '"] [role="checkbox"]');
      if (again && again.offsetParent) again.focus({ preventScroll: true });
    };
    if (!leaving.length || calm.matches) return redraw();
    leaving.forEach((n) => { n.style.height = n.offsetHeight + 'px'; });
    requestAnimationFrame(() => leaving.forEach((n) => n.classList.add('leaving')));
    settleTimer = setTimeout(redraw, 240);
  }

  function toggle(key, bagId) {
    const item = itemByKey(key);
    if (!item) return;
    const on = !isDone(item, bagId);
    bagsIn(item, bagId).forEach((b) => setChecked(b, key, on));
    if (on && navigator.vibrate) navigator.vibrate(8);
    touch(key);
  }

  /* ==========================================================
     Un article à la fois
     ========================================================== */
  function startFocus() {
    const g = groupById(state.slice);
    const bagId = scopeBag();
    const parts = subgroups(g, g.items.filter((i) => !isDone(i, bagId)));
    const queue = parts.reduce((all, p) => all.concat(p.items.map((i) => i.key)), []);
    if (!queue.length) return;
    state.focus = { queue: queue, at: 0, later: [], history: [] };
    go('focus');
  }

  function renderFocus() {
    const f = state.focus;
    const host = $('#focus');
    if (!f) return;
    while (f.at < f.queue.length && !itemByKey(f.queue[f.at])) f.at++;
    const g = groupById(state.slice);
    const segs = '<div class="segs">' + f.queue.map((k, i) => '<i class="' + (i < f.at ? (f.later.includes(k) ? 'later' : 'did') : i === f.at ? 'now' : '') + '"></i>').join('') + '</div>';
    const head = '<header class="bar"><button type="button" class="round" data-act="leave" aria-label="Quitter">' + icon('close') + '</button><b>' + esc(g ? g.label : '')
      + '</b><button type="button" class="round" data-act="f-undo" aria-label="Revenir à l’article précédent"' + (f.history.length ? '' : ' disabled') + '>' + icon('undo') + '</button></header>' + segs;

    if (f.at >= f.queue.length) {
      const next = nextGroup(state.slice);
      const later = f.later.filter(itemByKey);
      host.innerHTML = head + '<div class="card end">' + icon(later.length ? 'moon' : 'valise', 'big') + '<h2>'
        + (later.length ? plural(later.length, 'article') + ' à reprendre' : 'C’est bouclé') + '</h2><p>'
        + (later.length ? later.slice(0, 4).map((k) => esc(itemByKey(k).label)).join(', ') + (later.length > 4 ? '…' : '') : 'Rien n’a été laissé de côté.') + '</p></div>'
        + '<div class="focus-acts">' + (later.length ? '<button type="button" class="cta quiet" data-act="f-again">Les reprendre maintenant</button>' : '')
        + (next && state.slice !== 'all' ? '<button type="button" class="cta" data-act="f-next" data-id="' + esc(next.id) + '"><span>' + LENSES.find((l) => l.id === state.lens).next + ' : ' + esc(next.label) + '</span>' + icon('next') + '</button>'
          : '<button type="button" class="cta" data-act="leave"><span>Terminer</span>' + icon('check') + '</button>') + '</div>';
      return;
    }

    const item = itemByKey(f.queue[f.at]);
    const bagId = scopeBag();
    const many = !bagId && item.bags.length > 1;
    const per = item.perUnit > 1 ? item.perUnit + (many ? ' chacun' : '') : '';
    const moment = D.MOMENTS.find((m) => m.id === item.moment);
    host.innerHTML = head + '<div class="card" data-key="' + esc(item.key) + '">' + icon(itemIcon(item), 'big')
      + '<h2>' + esc(item.label) + '</h2>' + (per ? '<p class="count">' + per + '</p>' : '')
      + (item.note ? '<p>' + esc(item.note) + '</p>' : item.moment !== 'veille' ? '<p>' + icon(moment.icon) + (item.moment === 'matin' ? 'À prendre le matin même' : 'À anticiper dans la semaine') + '</p>' : '')
      + (many ? '<div class="who">' + item.bags.map((id) => '<button type="button" data-act="f-pip" data-bag="' + id + '" aria-pressed="' + isChecked(id, item.key) + '">' + esc(bagById(id).label) + '</button>').join('') + '</div>' : '')
      + '</div><div class="focus-acts"><button type="button" class="cta" data-act="f-yes">' + icon('check') + '<span>C’est pris</span></button>'
      + '<div class="pair"><button type="button" class="cta quiet" data-act="f-later">Plus tard</button><button type="button" class="cta quiet" data-act="f-no">Pas cette fois</button></div></div>';
  }

  function focusStep(kind) {
    const f = state.focus;
    const item = itemByKey(f.queue[f.at]);
    if (!item) return;
    f.history.push({ at: f.at, later: f.later.slice(), checked: Object.assign({}, state.checked), removed: state.removed.slice() });
    if (kind === 'yes') bagsIn(item, scopeBag()).forEach((b) => setChecked(b, item.key, true));
    if (kind === 'later') f.later.push(item.key);
    f.at++;
    if (kind === 'no') state.removed.push({ key: item.key, label: item.label });
    if (kind === 'yes' && navigator.vibrate) navigator.vibrate(8);
    update();
    const cta = $('#focus .focus-acts .cta');
    if (cta) cta.focus({ preventScroll: true });
  }

  /* ==========================================================
     Navigation : le bouton retour du téléphone remonte d'un écran
     ========================================================== */
  function go(view, slice, replace) {
    state.view = view;
    if (slice !== undefined) { if (slice !== state.slice) state.showDone = false; state.slice = slice; }
    const entry = { valise: true, view: state.view, slice: state.slice };
    if (replace) history.replaceState(entry, ''); else history.pushState(entry, '');
    clearTimeout(settleTimer);
    render();
    if (view === 'slice') { $('#slice').scrollTop = 0; window.scrollTo(0, 0); $('#slice').focus({ preventScroll: true }); }
    if (view === 'focus') { const cta = $('#focus .cta'); if (cta) cta.focus({ preventScroll: true }); }
  }
  function openSlice(id) { go('slice', id, state.view === 'slice'); }

  window.addEventListener('popstate', (ev) => {
    const s = ev.state && ev.state.valise ? ev.state : { view: 'home' };
    state.view = s.view === 'focus' && !state.focus ? 'slice' : s.view;
    if (s.slice) state.slice = s.slice;
    clearTimeout(settleTimer);
    render();
  });

  /* ==========================================================
     Notifications
     ========================================================== */
  function toast(message, undo) {
    const node = document.createElement('div');
    node.className = 'toast';
    const span = document.createElement('span');
    span.textContent = message;
    node.appendChild(span);
    if (undo) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Annuler';
      b.addEventListener('click', () => { undo(); node.remove(); });
      node.appendChild(b);
    }
    const stack = $('#toasts');
    // Une boîte modale masque le reste de la page : la notification la rejoint
    const top = $$('dialog[open]').pop();
    (top || document.body).appendChild(stack);
    while (stack.children.length > 1) stack.firstChild.remove();
    stack.appendChild(node);
    setTimeout(() => node.remove(), undo ? 7000 : 3200);
  }

  /* ==========================================================
     Écarter, supprimer, ranger
     ========================================================== */
  function snapshot() {
    const s = copyOf({ cfg: state.cfg, title: state.title, manual: state.manual, checked: state.checked, removed: state.removed, tripId: state.tripId });
    return () => { Object.assign(state, s); syncForm(); update(); };
  }

  function skip(item) {
    const undo = snapshot();
    if (item.source === 'manual') state.manual = state.manual.filter((m) => E.norm(m.label) !== item.key);
    else state.removed.push({ key: item.key, label: item.label });
    update();
    toast('« ' + item.label + ' » écarté de cette liste.', undo);
  }

  function never(item) {
    if (item.ruleId) {
      const rule = S.getRules().find((r) => r.id === item.ruleId);
      S.removeRule(item.ruleId);
      update();
      toast('« ' + item.label + ' » ne fait plus partie de vos habituels.', () => { S.addRule(rule); update(); });
      return;
    }
    if (item.source === 'manual') return skip(item);
    S.addToBlacklist({ key: item.key, label: item.label, cat: item.cat });
    update();
    toast('« ' + item.label + ' » ne sera plus proposé.', () => { S.restoreFromBlacklist(item.key); update(); });
  }

  const SOURCE = {
    global: 'Dans toutes vos listes', rule: 'Ajouté par une de vos règles', manual: 'Ajouté à cette liste'
  };
  function openItem(key) {
    const item = itemByKey(key);
    if (!item) return;
    const opts = (defs, cur) => defs.map((d) => '<option value="' + d.id + '"' + (d.id === cur ? ' selected' : '') + '>' + esc(d.label) + '</option>').join('');
    const sub = [SOURCE[item.source], item.note].filter(Boolean).join(', ');
    $('#item-content').innerHTML = '<header class="sheet-head">' + icon(itemIcon(item), 'lead') + '<div class="grow"><h2 id="item-h">' + esc(item.label) + '</h2>'
      + (sub ? '<p class="hint">' + esc(sub) + '</p>' : '') + '</div><button type="button" class="round" data-close aria-label="Fermer">' + icon('close') + '</button></header>'
      + '<div class="sheet-body" data-key="' + esc(key) + '">'
      + (item.bags.length > 1 ? '<div class="who">' + item.bags.map((id) => '<button type="button" data-act="i-pip" data-bag="' + id + '" aria-pressed="' + isChecked(id, key) + '">'
        + esc(bagById(id).label) + (item.perUnit > 1 ? ' ×\u2009' + item.perUnit : '') + '</button>').join('') + '</div>' : '')
      + '<div class="pair"><label class="field"><span>À prendre où</span><select id="item-zone">' + opts(D.ZONES, item.zone) + '</select></label>'
      + '<label class="field"><span>Quand</span><select id="item-moment">' + opts(D.MOMENTS, item.moment) + '</select></label></div>'
      + '<p class="hint">Ce rangement est retenu pour vos prochaines listes.</p>'
      + '<div class="menu"><button type="button" data-act="i-skip">' + icon('skip') + '<span>Pas cette fois<small>Retiré de cette liste seulement</small></span></button>'
      + '<button type="button" class="kill" data-act="i-never">' + icon('trash') + '<span>Ne plus jamais proposer<small>Récupérable depuis la corbeille</small></span></button></div></div>';
    ['zone', 'moment'].forEach((f) => $('#item-' + f).addEventListener('change', (e) => { S.setPlace(key, { [f]: e.target.value }); update(); }));
    openSheet('item');
  }

  /* ==========================================================
     Recherche
     ========================================================== */
  function renderSearch() {
    const q = E.norm($('#search-input').value);
    const host = $('#search-results');
    if (!q) { host.innerHTML = '<p class="hint">Tapez les premières lettres pour cocher un article sans parcourir la liste.</p>'; return; }
    const hits = state.result.items.filter((i) => i.key.split(' ').some((w) => w.startsWith(q)) || i.key.includes(q)).slice(0, 30);
    host.innerHTML = (hits.length ? '<ul class="rows">' + hits.map((i) => row(i, null)).join('') + '</ul>'
      : '<p class="hint">Rien de ce nom dans la liste.</p>')
      + (hits.some((i) => i.key === q) ? '' : '<button type="button" class="addline" data-act="add" data-label="' + esc($('#search-input').value.trim()) + '">' + icon('plus') + 'Ajouter « ' + esc($('#search-input').value.trim()) + ' »</button>');
  }

  /* ==========================================================
     Formulaire du voyage
     ========================================================== */
  const COUNTERS = [
    { key: 'adults', bag: 'adult', icon: 'adult', label: 'Adultes', one: 'adulte', hint: '13 ans et plus' },
    { key: 'children', bag: 'child', icon: 'child', label: 'Enfants', one: 'enfant', hint: '2 à 12 ans' },
    { key: 'babies', bag: 'baby', icon: 'baby', label: 'Bébés', one: 'bébé', hint: 'moins de 2 ans' }
  ];

  function renderCounters() {
    $('#counters').innerHTML = COUNTERS.map((c) => '<div class="counter">' + icon(c.icon) + '<span class="grow"><b>' + c.label + '</b><small>' + c.hint + '</small></span>'
      + '<button type="button" class="round" data-bump="-1" data-k="' + c.key + '" aria-label="Retirer un ' + c.one + '">' + icon('minus') + '</button>'
      + '<output>' + state.cfg[c.key] + '</output>'
      + '<button type="button" class="round" data-bump="1" data-k="' + c.key + '" aria-label="Ajouter un ' + c.one + '">' + icon('plus') + '</button></div>').join('');
    const bags = E.buildBags(E.buildContext(state.cfg), {}).filter((b) => b.index);
    $('#names').innerHTML = bags.map((b) => '<label class="field"><span>' + esc(b.label) + '</span><input type="text" data-name="' + b.id + '" placeholder="Prénom" value="'
      + esc((state.cfg.names || {})[b.id] || '') + '"></label>').join('');
  }

  function renderPicks(id, list) {
    $('#' + id).innerHTML = list.map((o) => '<button type="button" data-pick="' + id + '" data-id="' + o.id + '" aria-pressed="' + state.cfg[id].includes(o.id) + '">'
      + icon(o.icon) + '<span>' + esc(o.label) + '</span></button>').join('');
  }

  function fill(sel, list, first) {
    $(sel).innerHTML = (first ? '<option value="auto">' + first + '</option>' : '') + list.map((o) => '<option value="' + o.id + '">' + esc(o.label) + '</option>').join('');
  }

  function syncForm() {
    $('#start-date').value = state.cfg.startDate || '';
    ['days', 'season', 'climate', 'destination', 'accommodation'].forEach((k) => { $('#' + k).value = state.cfg[k]; });
    renderCounters();
    renderPicks('types', D.TRIP_TYPES);
    renderPicks('transports', D.TRANSPORTS);
    renderPicks('activities', D.ACTIVITIES);
    $('#options').innerHTML = D.OPTIONS.map((o) => '<label><input type="checkbox" data-option="' + o.id + '"' + (state.cfg.options[o.id] ? ' checked' : '') + '><span>'
      + esc(o.label) + (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</span></label>').join('');
  }

  function setupTripForm() {
    fill('#season', D.SEASONS, 'Selon la date');
    fill('#climate', D.CLIMATES, 'Selon la saison');
    fill('#destination', D.DESTINATIONS);
    fill('#accommodation', D.ACCOMMODATIONS);
    fill('#add-cat', D.CATEGORIES.filter((c) => c.id !== 'maison'));
    fill('#add-zone', D.ZONES);

    const form = $('#trip-form');
    form.addEventListener('submit', (e) => { e.preventDefault(); $('#sheet-trip').close(); });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.bump) {
        const k = b.dataset.k, bump = b.dataset.bump;
        state.cfg[k] = Math.max(0, Math.min(20, state.cfg[k] + Number(bump)));
        renderCounters();
        update();
        $('[data-k="' + k + '"][data-bump="' + bump + '"]').focus();
      } else if (b.dataset.pick) {
        const arr = state.cfg[b.dataset.pick], i = arr.indexOf(b.dataset.id);
        if (i >= 0) arr.splice(i, 1); else arr.push(b.dataset.id);
        b.setAttribute('aria-pressed', String(i < 0));
        update();
      }
    });
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.name) { state.cfg.names[t.dataset.name] = t.value; update(); }
      else if (t.dataset.option) { state.cfg.options[t.dataset.option] = t.checked; update(); }
      else if (t.id === 'start-date') { state.cfg.startDate = t.value; update(); }
      else if (t.id === 'days') { state.cfg.days = Math.max(1, Math.min(120, parseInt(t.value, 10) || 1)); update(); }
      else if (['season', 'climate', 'destination', 'accommodation'].includes(t.id)) { state.cfg[t.id] = t.value; update(); }
    });
  }

  /* ==========================================================
     Ajout d'un article et règles
     ========================================================== */
  function currentCriteria() {
    const c = state.result.context;
    const lab = (list, id) => { const f = list.find((x) => x.id === id); return f ? f.label : id; };
    const crit = [];
    const push = (key, label, list, data, on) => { if (data.length) crit.push({ key, label, value: data.map((d) => lab(list, d)).join(', '), data, on }); };
    push('types', 'Type de voyage', D.TRIP_TYPES, c.types, true);
    push('seasons', 'Saison', D.SEASONS, [c.season], false);
    push('climates', 'Météo', D.CLIMATES, [c.climate], false);
    push('destinations', 'Destination', D.DESTINATIONS, [c.destination], false);
    push('transports', 'Transport', D.TRANSPORTS, c.transports, false);
    push('accommodations', 'Hébergement', D.ACCOMMODATIONS, [c.accommodation], false);
    push('activities', 'Activités', D.ACTIVITIES, c.activities, true);
    if (c.children > 0) crit.push({ key: 'needs:children', label: 'Avec des enfants', value: '', data: ['children'], on: false });
    if (c.babies > 0) crit.push({ key: 'needs:babies', label: 'Avec un bébé', value: '', data: ['babies'], on: false });
    if (c.options.animal) crit.push({ key: 'needs:animal', label: 'Avec un animal', value: '', data: ['animal'], on: false });
    return crit;
  }

  function buildWhen() {
    const when = { all: true };
    const crits = currentCriteria();
    $$('#criteria-list input:checked').forEach((input) => {
      const crit = crits.find((c) => c.key === input.dataset.crit);
      if (!crit) return;
      if (crit.key.startsWith('needs:')) when.needs = (when.needs || []).concat(crit.data);
      else when[crit.key] = crit.data.slice();
    });
    return when;
  }

  function describeWhen(when) {
    if (!when) return 'Toutes les listes';
    const lab = (list, ids) => ids.map((id) => { const f = list.find((x) => x.id === id); return f ? f.label : id; }).join(' ou ');
    const parts = [];
    [['types', D.TRIP_TYPES], ['seasons', D.SEASONS], ['climates', D.CLIMATES], ['destinations', D.DESTINATIONS],
      ['transports', D.TRANSPORTS], ['accommodations', D.ACCOMMODATIONS], ['activities', D.ACTIVITIES]]
      .forEach(([k, list]) => { if (when[k]) parts.push(lab(list, when[k])); });
    if (when.needs) {
      const N = { children: 'avec enfants', babies: 'avec bébé', animal: 'avec animal' };
      parts.push(when.needs.map((n) => N[n] || n).join(', '));
    }
    if (when.minDays) parts.push('à partir de ' + when.minDays + ' jours');
    return parts.length ? parts.join(', ') : 'Toutes les listes';
  }

  function openAdd(label) {
    const form = $('#add-form');
    form.reset();
    $('#criteria').hidden = true;
    $('#add-label').value = label || '';
    const g = state.view !== 'home' || wide.matches ? groupById(state.slice) : null;
    $('#add-cat').value = g && state.lens === 'cat' && g.id !== 'all' && g.id !== 'maison' ? g.id : 'perso';
    $('#add-zone').value = g && state.lens === 'zone' && g.id !== 'all' ? g.id : 'divers';
    if ($('#sheet-search').open) $('#sheet-search').close();
    openSheet('add');
    $('#add-label').focus();
  }

  function setupAddForm() {
    const form = $('#add-form');
    form.addEventListener('change', (e) => {
      if (e.target.name !== 'scope') return;
      const cond = e.target.value === 'conditional';
      $('#criteria').hidden = !cond;
      if (cond) {
        $('#criteria-list').innerHTML = currentCriteria().map((c) => '<label><input type="checkbox" data-crit="' + c.key + '"' + (c.on ? ' checked' : '') + '><span>'
          + esc(c.label) + (c.value ? '<small>' + esc(c.value) + '</small>' : '') + '</span></label>').join('');
      }
    });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const label = $('#add-label').value.trim();
      const key = E.norm(label);
      if (!key) return;
      const qty = { per: $('#add-per').value, base: Math.max(1, parseInt($('#add-qty').value, 10) || 1) };
      const zone = $('#add-zone').value;
      // « Fermer la maison » est une liste de gestes, pas un bagage
      const cat = zone === 'maison' ? 'maison' : $('#add-cat').value;
      const scope = $('input[name="scope"]:checked').value;

      // Un article écarté ou supprimé puis rajouté redevient visible
      state.removed = state.removed.filter((r) => r.key !== key);
      S.restoreFromBlacklist(key);
      if (!itemByKey(key)) S.setPlace(key, { zone });

      if (scope === 'list') state.manual.push({ label, cat, qty });
      else if (scope === 'always') S.addRule({ label, cat, note: '', qty });
      else S.addRule({ label, cat, note: '', qty, when: buildWhen() });
      $('#sheet-add').close();
      update();
      toast('« ' + label + ' » ajouté' + (scope === 'list' ? ' à cette liste.' : scope === 'always' ? ' à toutes vos futures listes.' : ' aux voyages qui ressemblent à celui-ci.'));
    });
  }

  /* ==========================================================
     Panneaux
     ========================================================== */
  function openSheet(name) {
    const dlg = $('#sheet-' + name);
    if (!dlg.open) dlg.showModal();
  }

  const MENU = [
    { act: 'm-trips', icon: 'bookmark', label: 'Mes listes', hint: () => { const n = S.getTrips().length; return n ? plural(n, 'liste enregistrée', 'listes enregistrées') : 'Enregistrer ou reprendre un voyage'; } },
    { act: 'm-export', icon: 'share', label: 'Partager et exporter', hint: () => 'Lien, impression, tableur, texte' },
    { act: 'm-rules', icon: 'pin', label: 'Mes articles habituels', hint: () => { const n = S.getRules().length; return n ? plural(n, 'article ajouté', 'articles ajoutés') + ' automatiquement' : 'Ceux qui reviennent à chaque voyage'; } },
    { act: 'm-bin', icon: 'trash', label: 'Corbeille', hint: () => { const n = S.getBlacklist().length + state.removed.length; return n ? plural(n, 'article') + ' à récupérer si besoin' : 'Vide'; } },
    { act: 'm-uncheck', icon: 'refresh', label: 'Tout décocher', hint: () => 'Garder la liste, recommencer à zéro' },
    { act: 'm-new', icon: 'plus', label: 'Nouveau voyage', hint: () => 'Repartir d’une valise vide' }
  ];
  const menuButton = (m, attr) => '<button type="button" ' + attr + '>' + icon(m.icon) + '<span>' + esc(m.label) + '<small>' + esc(typeof m.hint === 'function' ? m.hint() : m.hint) + '</small></span></button>';
  function openMenu() {
    $('#menu-list').innerHTML = MENU.map((m) => menuButton(m, 'data-act="' + m.act + '"')).join('')
      + '<p class="hint">Tout reste dans ce navigateur, rien n’est envoyé sur Internet.</p>';
    openSheet('menu');
  }

  const line = (ic, title, sub, buttons, off) => '<div class="line' + (off ? ' off' : '') + '">' + icon(ic) + '<span class="grow"><b>' + esc(title) + '</b>'
    + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + buttons + '</div>';
  const lineBtn = (act, id, label) => '<button type="button" class="btn" data-act="' + act + '" data-id="' + esc(id) + '">' + label + '</button>';
  const lineTrash = (act, id, label) => '<button type="button" class="round" data-act="' + act + '" data-id="' + esc(id) + '" aria-label="' + esc(label) + '">' + icon('trash') + '</button>';

  function renderRules() {
    const rules = S.getRules();
    $('#rules-list').innerHTML = rules.length ? rules.map((r) => {
      const cond = r.when && Object.keys(r.when).some((k) => k !== 'all');
      const on = r.enabled !== false;
      return line(cond ? 'target' : 'pin', r.label + (r.qty && r.qty.base > 1 ? ' ×\u2009' + r.qty.base : ''), cond ? describeWhen(r.when) : 'Toutes les listes',
        lineBtn('r-toggle', r.id, on ? 'Suspendre' : 'Activer') + lineTrash('r-del', r.id, 'Supprimer ' + r.label), !on);
    }).join('') : '<p class="hint">Rien pour l’instant. En ajoutant un article, choisissez « Toutes mes futures listes » : il reviendra tout seul au prochain voyage.</p>';
  }

  function renderBin() {
    const gone = S.getBlacklist();
    const catOf = (id) => D.CATEGORIES.find((c) => c.id === id) || {};
    $('#bin-list').innerHTML = '<h3>Écartés de cette liste</h3>'
      + (state.removed.length ? state.removed.map((r) => line('skip', r.label, '', lineBtn('b-back', r.key, 'Remettre'))).join('') : '<p class="hint">Aucun.</p>')
      + '<h3>Plus jamais proposés</h3>'
      + (gone.length ? gone.map((e) => line(catOf(e.cat).icon || 'trash', e.label, catOf(e.cat).label, lineBtn('b-restore', e.key, 'Remettre'))).join('') : '<p class="hint">Aucun.</p>');
  }

  function renderTrips() {
    const trips = S.getTrips();
    $('#trips-list').innerHTML = '<button type="button" class="cta" data-act="t-save">' + icon('bookmark') + '<span>'
      + (trips.some((t) => t.id === state.tripId) ? 'Mettre à jour' : 'Enregistrer') + ' « ' + esc(state.title) + ' »</span></button>'
      + (trips.length ? trips.map((t) => line('valise', t.title, t.summary, lineBtn('t-open', t.id, 'Ouvrir') + lineTrash('t-del', t.id, 'Supprimer ' + t.title))).join('')
        : '<p class="hint">Enregistrez ce voyage pour le retrouver l’an prochain, cases et ajouts compris.</p>');
  }

  function saveTrip() {
    const trip = S.saveTrip(copyOf({
      id: S.getTrips().some((t) => t.id === state.tripId) ? state.tripId : null,
      title: state.title, summary: X.summary(state.result.context), cfg: state.cfg, manual: state.manual,
      checked: state.checked, removed: state.removed, savedAt: new Date().toISOString()
    }));
    state.tripId = trip.id;
    persist();
    renderTrips();
    toast('« ' + trip.title + ' » enregistré.');
  }

  function useConfig(src) {
    state.cfg = Object.assign(copyOf(DEFAULT_CONFIG), copyOf(src.cfg || {}));
    state.cfg.options = state.cfg.options || {};
    state.cfg.names = state.cfg.names || {};
    state.title = src.title || 'Ma valise';
    state.manual = copyOf(src.manual || []);
    state.checked = cleanChecked(src.checked);
    state.removed = normalizeRemoved(copyOf(src.removed || []));
  }

  function openTrip(trip) {
    const undo = snapshot();
    useConfig(trip);
    state.tripId = trip.id;
    state.slice = null;
    syncForm();
    $('#sheet-trips').close();
    update();
    toast('« ' + trip.title + ' » ouvert.', undo);
  }

  /* ==========================================================
     Exports
     ========================================================== */
  const EXPORTS = [
    { id: 'link', icon: 'link', label: 'Copier un lien', hint: 'La liste s’ouvre sur un autre appareil, sans les cases' },
    { id: 'share', icon: 'share', label: 'Envoyer le texte', hint: 'Messages, e-mail, notes' },
    { id: 'print', icon: 'print', label: 'Imprimer ou PDF', hint: 'Deux colonnes, cases à cocher' },
    { id: 'copy', icon: 'copy', label: 'Copier la liste', hint: 'Format Markdown' },
    { id: 'csv', icon: 'table', label: 'Tableur', hint: 'Fichier CSV' },
    { id: 'md', icon: 'file', label: 'Markdown', hint: 'Fichier .md' },
    { id: 'txt', icon: 'file', label: 'Texte brut', hint: 'Fichier .txt' },
    { id: 'json', icon: 'file', label: 'JSON', hint: 'Données complètes' }
  ];

  const b64e = (str) => {
    let bin = '';
    new TextEncoder().encode(str).forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const b64d = (s) => {
    const pad = s.replace(/-/g, '+').replace(/_/g, '/');
    return new TextDecoder().decode(Uint8Array.from(atob(pad + '==='.slice((pad.length + 3) % 4)), (ch) => ch.charCodeAt(0)));
  };
  const shareLink = () => location.href.split('#')[0] + '#v=' + b64e(JSON.stringify({ cfg: state.cfg, manual: state.manual, title: state.title }));

  function openExport() {
    $('#export-hint').textContent = 'La liste sort découpée par ' + LENSES.find((l) => l.id === state.lens).label.toLowerCase() + ', comme à l’écran.';
    $('#export-list').innerHTML = EXPORTS.map((x) => menuButton(x, 'data-act="export" data-id="' + x.id + '"')).join('');
    $('#export-preview').textContent = X.toText(state.result, state.title, state.lens);
    openSheet('export');
  }

  async function runExport(kind) {
    const r = state.result, t = state.title, v = state.lens;
    const name = X.fileStamp(r.context);
    if (kind === 'md') X.download(name + '.md', X.toMarkdown(r, t, v), 'text/markdown');
    else if (kind === 'txt') X.download(name + '.txt', X.toText(r, t, v), 'text/plain');
    else if (kind === 'csv') X.download(name + '.csv', X.toCSV(r, v), 'text/csv');
    else if (kind === 'json') X.download(name + '.json', X.toJSON(r, t, v), 'application/json');
    else if (kind === 'print') { $('#sheet-export').close(); setTimeout(() => window.print(), 120); }
    else if (kind === 'copy') toast(await X.copy(X.toMarkdown(r, t, v)) ? 'Liste copiée.' : 'Copie impossible.');
    else if (kind === 'link') toast(await X.copy(shareLink()) ? 'Lien copié.' : 'Copie impossible.');
    else if (kind === 'share' && !(await X.share(t, X.toText(r, t, v))) && !navigator.share) {
      toast(await X.copy(X.toText(r, t, v)) ? 'Partage indisponible ici : liste copiée.' : 'Partage indisponible.');
    }
  }

  function fillPaper() {
    $('#paper').innerHTML = '<h1>' + esc(state.title) + '</h1><p>' + esc(X.summary(state.result.context)) + '</p><div class="cols">'
      + X.groupsOf(state.result, state.lens).map((g) => '<section><h2>' + esc(g.label) + '</h2><ul>' + g.items.map((i) => '<li class="' + (i.checked ? 'on' : '') + '">'
        + esc(i.item.label) + (i.qty > 1 ? ' ×\u2009' + i.qty : '') + '</li>').join('') + '</ul></section>').join('') + '</div>';
  }

  /* ==========================================================
     Gestes
     ========================================================== */
  const closeSwipes = (except) => $$('.row.swiped').forEach((r) => { if (r !== except) r.classList.remove('swiped'); });

  /* Glisser une ligne vers la gauche découvre ses actions. */
  function setupSwipe() {
    let drag = null, swallow = false;
    document.addEventListener('pointerdown', (e) => {
      const li = e.target.closest('.row');
      closeSwipes(li);
      swallow = false;
      drag = null;
      if (!li || !e.target.closest('.row-body') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { li, body: $('.row-body', li), x: e.clientX, y: e.clientY, on: false, w: $('.acts', li).offsetWidth, base: li.classList.contains('swiped') ? 1 : 0 };
    });
    document.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.on = true;
        drag.li.classList.add('dragging');
      }
      drag.body.style.transform = 'translateX(' + Math.max(-drag.w - 16, Math.min(0, -drag.base * drag.w + dx)) + 'px)';
    });
    const end = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      d.li.classList.remove('dragging');
      d.body.style.transform = '';
      if (!d.on) return;
      swallow = true;
      const dx = e.clientX - d.x;
      if (e.type === 'pointerup' && dx < -40) d.li.classList.add('swiped');
      else if (dx > 20) d.li.classList.remove('swiped');
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
    // Un glissement ne doit pas cocher la ligne au relâchement
    document.addEventListener('click', (e) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault(); e.stopPropagation();
    }, true);
  }

  const ACTIONS = {
    open: (b) => openSlice(b.dataset.id),
    home: () => { if (history.state && history.state.view === 'slice') history.back(); else go('home', undefined, true); },
    lens: (b) => { state.lens = b.dataset.id; state.slice = null; persist(); render(); $('.lens [aria-pressed="true"]').focus({ preventScroll: true }); },
    moment: (b) => { state.lens = 'moment'; persist(); openSlice(b.dataset.id); },
    display: (b) => { state.display = b.dataset.id; persist(); renderSlice(); },
    trip: () => openSheet('trip'),
    search: () => { $('#search-input').value = ''; renderSearch(); openSheet('search'); $('#search-input').focus(); },
    menu: openMenu,
    add: (b) => openAdd(b.dataset.label),
    toggle: (b) => { const n = b.closest('[data-key]'); toggle(n.dataset.key, n.dataset.bag || null); },
    pip: (b) => { const key = b.closest('[data-key]').dataset.key; setChecked(b.dataset.bag, key, !isChecked(b.dataset.bag, key)); touch(key); },
    options: (b) => openItem(b.closest('[data-key]').dataset.key),
    skip: (b) => skip(itemByKey(b.closest('[data-key]').dataset.key)),
    never: (b) => never(itemByKey(b.closest('[data-key]').dataset.key)),
    focus: startFocus,
    leave: () => { if (history.state && history.state.view === 'focus') history.back(); else go('slice', undefined, true); },
    'f-yes': () => focusStep('yes'),
    'f-later': () => focusStep('later'),
    'f-no': () => focusStep('no'),
    'f-again': () => { const f = state.focus; state.focus = { queue: f.later.filter(itemByKey), at: 0, later: [], history: [] }; renderFocus(); },
    'f-next': (b) => { state.slice = b.dataset.id; history.replaceState({ valise: true, view: 'focus', slice: state.slice }, ''); const g = groupById(state.slice);
      const bag = scopeBag();
      const queue = subgroups(g, g.items.filter((i) => !isDone(i, bag))).reduce((all, p) => all.concat(p.items.map((i) => i.key)), []);
      state.focus = { queue, at: 0, later: [], history: [] }; render(); },
    'f-undo': () => { const f = state.focus, h = f.history.pop(); if (!h) return; f.at = h.at; f.later = h.later; state.checked = h.checked; state.removed = h.removed; update(); },
    'f-pip': (b) => { const key = b.closest('[data-key]').dataset.key; setChecked(b.dataset.bag, key, !isChecked(b.dataset.bag, key)); update(); $('#focus [data-bag="' + b.dataset.bag + '"]').focus({ preventScroll: true }); },
    'i-pip': (b) => { const key = b.closest('[data-key]').dataset.key, on = !isChecked(b.dataset.bag, key); setChecked(b.dataset.bag, key, on); b.setAttribute('aria-pressed', on); touch(key); },
    'i-skip': (b) => { const item = itemByKey(b.closest('[data-key]').dataset.key); $('#sheet-item').close(); skip(item); },
    'i-never': (b) => { const item = itemByKey(b.closest('[data-key]').dataset.key); $('#sheet-item').close(); never(item); },
    'm-trips': () => { $('#sheet-menu').close(); renderTrips(); openSheet('trips'); },
    'm-export': () => { $('#sheet-menu').close(); openExport(); },
    'm-rules': () => { $('#sheet-menu').close(); renderRules(); openSheet('rules'); },
    'm-bin': () => { $('#sheet-menu').close(); renderBin(); openSheet('bin'); },
    'm-uncheck': () => { const undo = snapshot(); $('#sheet-menu').close(); state.checked = {}; update(); toast('Toutes les cases sont décochées.', undo); },
    'm-new': () => { const undo = snapshot(); $('#sheet-menu').close(); useConfig({}); state.cfg.startDate = todayISO(); state.tripId = null; state.slice = null;
      syncForm(); update(); openSheet('trip'); toast('Nouvelle valise.', undo); },
    'r-toggle': (b) => { S.toggleRule(b.dataset.id); renderRules(); update(); },
    'r-del': (b) => { const rule = S.getRules().find((r) => r.id === b.dataset.id); S.removeRule(b.dataset.id); renderRules(); update();
      toast('« ' + rule.label + ' » supprimé.', () => { S.addRule(rule); renderRules(); update(); }); },
    'b-back': (b) => { state.removed = state.removed.filter((r) => r.key !== b.dataset.id); renderBin(); update(); },
    'b-restore': (b) => { S.restoreFromBlacklist(b.dataset.id); renderBin(); update(); },
    't-save': saveTrip,
    't-open': (b) => openTrip(S.getTrips().find((t) => t.id === b.dataset.id)),
    't-del': (b) => { const before = S.getTrips(), t = before.find((x) => x.id === b.dataset.id); S.removeTrip(b.dataset.id); renderTrips();
      toast('« ' + t.title + ' » supprimé.', () => { S.setTrips(before); renderTrips(); }); },
    export: (b) => runExport(b.dataset.id)
  };

  function setupEvents() {
    document.addEventListener('click', (e) => {
      const close = e.target.closest('[data-close]');
      if (close) return close.closest('dialog').close();
      if (e.target.matches('dialog.sheet')) return e.target.close();
      const b = e.target.closest('[data-act]');
      if (b && ACTIONS[b.dataset.act]) ACTIONS[b.dataset.act](b);
    });
    document.addEventListener('input', (e) => {
      if (e.target.id === 'list-title') { state.title = e.target.value; persist(); }
      if (e.target.id === 'search-input') renderSearch();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSwipes(null);
        if (state.view === 'focus' && !$('dialog[open]')) ACTIONS.leave();
      }
      if (e.key === 'Enter' && e.target.id === 'list-title') e.target.blur();
      if (e.key === '/' && !e.target.closest('input, select, textarea') && !$('dialog[open]')) { e.preventDefault(); ACTIONS.search(); }
    });
    window.addEventListener('beforeprint', fillPaper);
    wide.addEventListener('change', render);

    $('#btn-export-settings').addEventListener('click', () => {
      X.download('valise-reglages.json', JSON.stringify(S.exportAll(), null, 2), 'application/json');
    });
    $('#import-settings').addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          S.importAll(JSON.parse(reader.result));
          const saved = S.getConfig(null);
          if (saved && saved.cfg) { useConfig(saved); state.tripId = saved.tripId || null; syncForm(); }
          renderRules();
          update();
          toast('Réglages importés.');
        } catch (e) {
          toast('Fichier invalide : ' + e.message);
        }
      };
      reader.readAsText(file);
      ev.target.value = '';
    });
  }

  /* ==========================================================
     Démarrage
     ========================================================== */
  function loadInitialState() {
    const saved = S.getConfig(null);
    if (saved) {
      if (LENSES.some((l) => l.id === saved.lens)) state.lens = saved.lens;
      if (DISPLAYS.some((d) => d.id === saved.display)) state.display = saved.display;
    }
    if (location.hash.startsWith('#v=')) {
      let shared = null;
      try { shared = JSON.parse(b64d(location.hash.slice(3))); } catch (e) { shared = null; }
      history.replaceState(null, '', location.href.split('#')[0]);
      if (shared && shared.cfg) { useConfig(shared); return false; }
    }
    if (saved && saved.cfg) {
      useConfig(saved);
      state.tripId = saved.tripId || null;
      return false;
    }
    useConfig({});
    return true;
  }

  function init() {
    const firstVisit = loadInitialState();
    if (!state.cfg.startDate) state.cfg.startDate = todayISO();
    $$('[data-icon]').forEach((n) => { n.innerHTML = icon(n.dataset.icon); });
    history.replaceState({ valise: true, view: 'home' }, '');
    setupTripForm();
    setupAddForm();
    setupSwipe();
    setupEvents();
    syncForm();
    update();
    if (firstVisit) openSheet('trip');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
