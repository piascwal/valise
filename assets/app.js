/* ============================================================
   Valise — interface
   ============================================================ */
(function () {
  const D = window.VALISE_DATA;
  const E = window.VALISE_ENGINE;
  const S = window.VALISE_STORE;
  const X = window.VALISE_EXPORT;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled') node[k] = !!v;
      else node.setAttribute(k, v);
    });
    (children || []).forEach((c) => node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return node;
  }

  const todayISO = () => new Date().toISOString().slice(0, 10);

  const DEFAULT_CONFIG = {
    adults: 2, children: 0, babies: 0,
    days: 7, startDate: todayISO(),
    season: 'auto', climate: 'auto',
    types: ['mer'],
    destination: 'france',
    transports: ['voiture'],
    accommodation: 'hotel',
    activities: [],
    options: {}
  };

  /* --- État applicatif -------------------------------------------------- */
  const state = {
    cfg: null,
    title: 'Ma valise',
    manual: [],
    checked: {},
    removed: [],      // articles retirés de cette liste uniquement
    filter: 'all',
    collapsed: new Set(),
    tripId: null,
    result: null
  };

  /* --- Encodage du lien de partage -------------------------------------- */
  function b64e(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(s) {
    const pad = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(pad + '==='.slice((pad.length + 3) % 4));
    return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
  }

  /* --- Notifications ---------------------------------------------------- */
  function toast(message, action) {
    const stack = $('#toasts');
    const node = el('div', { class: 'toast' }, [el('span', { text: message })]);
    if (action) {
      node.appendChild(el('button', {
        type: 'button', text: action.label,
        onclick: () => { action.run(); node.remove(); }
      }));
    }
    stack.appendChild(node);
    setTimeout(() => node.remove(), action ? 7000 : 3200);
  }

  /* ==========================================================
     Construction du formulaire
     ========================================================== */
  const COUNTERS = [
    { key: 'adults', icon: '🧑', label: 'Adultes', hint: '13 ans et plus' },
    { key: 'children', icon: '🧒', label: 'Enfants', hint: '2 à 12 ans' },
    { key: 'babies', icon: '👶', label: 'Bébés', hint: 'moins de 2 ans' }
  ];

  function renderCounters() {
    const box = $('#counters');
    box.textContent = '';
    COUNTERS.forEach((c) => {
      const val = el('span', { class: 'val', text: String(state.cfg[c.key]) });
      const bump = (delta) => {
        state.cfg[c.key] = Math.max(0, Math.min(20, state.cfg[c.key] + delta));
        val.textContent = String(state.cfg[c.key]);
        update();
      };
      box.appendChild(el('div', { class: 'counter' }, [
        el('span', { class: 'ico', 'aria-hidden': 'true', text: c.icon }),
        el('span', { class: 'txt' }, [el('b', { text: c.label }), el('small', { text: c.hint })]),
        el('span', { class: 'ctrl' }, [
          el('button', { type: 'button', 'aria-label': 'Retirer un ' + c.label, text: '−', onclick: () => bump(-1) }),
          val,
          el('button', { type: 'button', 'aria-label': 'Ajouter un ' + c.label, text: '+', onclick: () => bump(1) })
        ])
      ]));
    });
  }

  function fillSelect(sel, list, extra) {
    sel.textContent = '';
    (extra || []).forEach((o) => sel.appendChild(el('option', { value: o.id, text: o.label })));
    list.forEach((o) => sel.appendChild(el('option', { value: o.id, text: (o.icon ? o.icon + ' ' : '') + o.label })));
  }

  function renderChips(containerId, list, key) {
    const box = $('#' + containerId);
    box.textContent = '';
    list.forEach((o) => {
      const active = state.cfg[key].includes(o.id);
      box.appendChild(el('button', {
        type: 'button',
        class: 'chip' + (active ? ' active' : ''),
        'aria-pressed': String(active),
        text: (o.icon ? o.icon + ' ' : '') + o.label,
        onclick: (ev) => {
          const arr = state.cfg[key];
          const i = arr.indexOf(o.id);
          if (i >= 0) arr.splice(i, 1); else arr.push(o.id);
          ev.currentTarget.classList.toggle('active');
          ev.currentTarget.setAttribute('aria-pressed', String(i < 0));
          update();
        }
      }));
    });
  }

  function renderOptions() {
    const box = $('#options');
    box.textContent = '';
    D.OPTIONS.forEach((o) => {
      const input = el('input', {
        type: 'checkbox', checked: !!state.cfg.options[o.id],
        onchange: (ev) => { state.cfg.options[o.id] = ev.target.checked; update(); }
      });
      box.appendChild(el('label', {}, [
        input,
        el('span', {}, [o.label, o.hint ? el('small', { text: o.hint }) : el('span')])
      ]));
    });
  }

  function syncFormFromConfig() {
    $('#start-date').value = state.cfg.startDate || '';
    $('#days').value = state.cfg.days;
    $('#season').value = state.cfg.season;
    $('#climate').value = state.cfg.climate;
    $('#destination').value = state.cfg.destination;
    $('#accommodation').value = state.cfg.accommodation;
    renderCounters();
    renderChips('types', D.TRIP_TYPES, 'types');
    renderChips('transports', D.TRANSPORTS, 'transports');
    renderChips('activities', D.ACTIVITIES, 'activities');
    renderOptions();
    $('#list-title').value = state.title;
  }

  function buildForm() {
    fillSelect($('#season'), D.SEASONS, [{ id: 'auto', label: 'Automatique (selon la date)' }]);
    fillSelect($('#climate'), D.CLIMATES, [{ id: 'auto', label: 'Automatique (selon la saison)' }]);
    fillSelect($('#destination'), D.DESTINATIONS, []);
    fillSelect($('#accommodation'), D.ACCOMMODATIONS, []);
    fillSelect($('#add-cat'), D.CATEGORIES, []);
    $('#add-cat').value = 'perso';

    $('#start-date').addEventListener('change', (e) => { state.cfg.startDate = e.target.value; update(); });
    $('#days').addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10);
      state.cfg.days = isNaN(v) ? 1 : Math.max(1, Math.min(120, v));
      update();
    });
    ['season', 'climate', 'destination', 'accommodation'].forEach((id) => {
      $('#' + id).addEventListener('change', (e) => { state.cfg[id] = e.target.value; update(); });
    });
    $('#list-title').addEventListener('input', (e) => { state.title = e.target.value; persist(); });
  }

  /* ==========================================================
     Rendu de la checklist
     ========================================================== */
  function update() {
    persist();
    state.result = E.generate(state.cfg, {
      rules: S.getRules(),
      blacklist: S.getBlacklist().concat(state.removed),
      manual: state.manual,
      checked: state.checked
    });
    renderList();
  }

  function persist() {
    S.setConfig({ cfg: state.cfg, title: state.title, manual: state.manual, checked: state.checked, removed: state.removed });
  }

  function renderList() {
    const r = state.result;
    const c = r.context;
    $('#summary').textContent = X.summary(c) +
      (c.autoSeason || c.autoClimate ? ' · déduit automatiquement' : '');

    const shown = r.sections
      .map((s) => ({ ...s, items: s.items.filter(filterItem) }))
      .filter((s) => s.items.length);

    const box = $('#sections');
    box.textContent = '';

    if (!shown.length) {
      box.appendChild(el('p', { class: 'empty', text: 'Aucun article à afficher avec ce filtre.' }));
    }

    shown.forEach((s) => {
      const collapsed = state.collapsed.has(s.id);
      const doneCount = s.items.filter((i) => i.checked).length;
      const head = el('button', {
        type: 'button', class: 'section-head',
        'aria-expanded': String(!collapsed),
        onclick: () => {
          if (state.collapsed.has(s.id)) state.collapsed.delete(s.id); else state.collapsed.add(s.id);
          renderList();
        }
      }, [
        el('span', { class: 'ico', 'aria-hidden': 'true', text: s.icon }),
        el('h3', { text: s.label }),
        el('span', { class: 'count', text: doneCount + '/' + s.items.length }),
        el('span', { class: 'caret', 'aria-hidden': 'true', text: '▾' })
      ]);

      const ul = el('ul', { class: 'items' });
      s.items.forEach((item) => ul.appendChild(renderItem(item)));
      box.appendChild(el('div', { class: 'section' + (collapsed ? ' collapsed' : '') }, [head, ul]));
    });

    const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
    $('#progress-bar').style.width = pct + '%';
    $('#stats').textContent = r.done + ' / ' + r.total + ' articles cochés · ' + r.pieces + ' pièces à emporter';
  }

  function filterItem(i) {
    if (state.filter === 'todo') return !i.checked;
    if (state.filter === 'done') return i.checked;
    return true;
  }

  const SOURCE_TAG = { global: 'toujours', rule: 'règle', manual: 'ajouté' };

  function renderItem(item) {
    const cb = el('input', {
      type: 'checkbox', checked: item.checked, id: 'chk-' + item.key,
      onchange: (e) => {
        if (e.target.checked) state.checked[item.key] = true; else delete state.checked[item.key];
        update();
      }
    });
    const label = el('label', { class: 'label', for: 'chk-' + item.key }, [
      el('b', { text: item.label }),
      item.note ? el('small', { text: item.note }) : el('small', { class: 'hidden' })
    ]);
    const parts = [cb, label];
    if (item.qty > 1) parts.push(el('span', { class: 'qty', text: '×' + item.qty }));
    if (SOURCE_TAG[item.source]) parts.push(el('span', { class: 'tag', text: SOURCE_TAG[item.source] }));
    parts.push(el('button', {
      type: 'button', class: 'remove', title: 'Retirer de cette liste',
      'aria-label': 'Retirer ' + item.label, text: '✕',
      onclick: () => removeItem(item)
    }));
    return el('li', { class: 'item' + (item.checked ? ' done' : '') }, parts);
  }

  function removeItem(item) {
    if (item.source === 'manual') {
      state.manual = state.manual.filter((m) => E.norm(m.label) !== item.key);
    } else if (item.ruleId) {
      S.removeRule(item.ruleId);
      toast('Règle « ' + item.label + ' » supprimée.');
      update();
      return;
    } else {
      state.removed.push(item.key);
    }
    update();
    toast('« ' + item.label + ' » retiré de cette liste.', {
      label: 'Ne plus jamais proposer',
      run: () => {
        const bl = S.getBlacklist();
        if (!bl.includes(item.key)) { bl.push(item.key); S.setBlacklist(bl); }
        toast('« ' + item.label + ' » ne sera plus proposé.');
        update();
      }
    });
  }

  /* ==========================================================
     Ajout d'un article + règles
     ========================================================== */
  function currentCriteria() {
    const c = state.result ? state.result.context : E.buildContext(state.cfg);
    const lab = (list, id) => { const f = list.find((x) => x.id === id); return f ? f.label : id; };
    const crit = [];
    if (c.types.length) crit.push({ key: 'types', label: 'Type de voyage', value: c.types.map((t) => lab(D.TRIP_TYPES, t)).join(', '), data: c.types, on: true });
    crit.push({ key: 'seasons', label: 'Saison', value: lab(D.SEASONS, c.season), data: [c.season], on: false });
    crit.push({ key: 'climates', label: 'Météo', value: lab(D.CLIMATES, c.climate), data: [c.climate], on: false });
    crit.push({ key: 'destinations', label: 'Destination', value: lab(D.DESTINATIONS, c.destination), data: [c.destination], on: false });
    if (c.transports.length) crit.push({ key: 'transports', label: 'Transport', value: c.transports.map((t) => lab(D.TRANSPORTS, t)).join(', '), data: c.transports, on: false });
    crit.push({ key: 'accommodations', label: 'Hébergement', value: lab(D.ACCOMMODATIONS, c.accommodation), data: [c.accommodation], on: false });
    if (c.activities.length) crit.push({ key: 'activities', label: 'Activités', value: c.activities.map((a) => lab(D.ACTIVITIES, a)).join(', '), data: c.activities, on: true });
    if (c.children > 0) crit.push({ key: 'needs:children', label: 'Avec des enfants', value: 'oui', data: ['children'], on: false });
    if (c.babies > 0) crit.push({ key: 'needs:babies', label: 'Avec un bébé', value: 'oui', data: ['babies'], on: false });
    if (c.options.animal) crit.push({ key: 'needs:animal', label: 'Avec un animal', value: 'oui', data: ['animal'], on: false });
    return crit;
  }

  function renderCriteria() {
    const box = $('#criteria-list');
    box.textContent = '';
    currentCriteria().forEach((crit) => {
      box.appendChild(el('label', {}, [
        el('input', { type: 'checkbox', checked: crit.on, 'data-crit': crit.key }),
        el('span', {}, [crit.label + ' : ', el('span', { class: 'val', text: crit.value })])
      ]));
    });
  }

  function buildWhenFromCriteria() {
    const when = { all: true };
    const crits = currentCriteria();
    $$('#criteria-list input[type="checkbox"]').forEach((input) => {
      if (!input.checked) return;
      const crit = crits.find((c) => c.key === input.dataset.crit);
      if (!crit) return;
      if (crit.key.startsWith('needs:')) {
        when.needs = (when.needs || []).concat(crit.data);
      } else {
        when[crit.key] = (when[crit.key] || []).concat(crit.data);
      }
    });
    return when;
  }

  function describeWhen(when) {
    if (!when) return 'Toutes les listes';
    const lab = (list, ids) => ids.map((id) => { const f = list.find((x) => x.id === id); return f ? f.label : id; }).join(' / ');
    const parts = [];
    if (when.types) parts.push(lab(D.TRIP_TYPES, when.types));
    if (when.seasons) parts.push(lab(D.SEASONS, when.seasons));
    if (when.climates) parts.push(lab(D.CLIMATES, when.climates));
    if (when.destinations) parts.push(lab(D.DESTINATIONS, when.destinations));
    if (when.transports) parts.push(lab(D.TRANSPORTS, when.transports));
    if (when.accommodations) parts.push(lab(D.ACCOMMODATIONS, when.accommodations));
    if (when.activities) parts.push(lab(D.ACTIVITIES, when.activities));
    if (when.needs) {
      const N = { children: 'avec enfants', babies: 'avec bébé', animal: 'avec animal' };
      parts.push(when.needs.map((n) => N[n] || n).join(', '));
    }
    if (when.minDays) parts.push('≥ ' + when.minDays + ' jours');
    return parts.length ? parts.join(' · ') : 'Toutes les listes';
  }

  function setupAddForm() {
    const form = $('#add-form');
    $$('input[name="scope"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const conditional = $('input[name="scope"]:checked').value === 'conditional';
        $('#criteria').classList.toggle('hidden', !conditional);
        if (conditional) renderCriteria();
      });
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const label = $('#add-label').value.trim();
      if (!label) return;
      const qty = Math.max(1, parseInt($('#add-qty').value, 10) || 1);
      const cat = $('#add-cat').value;
      const scope = $('input[name="scope"]:checked').value;
      const key = E.norm(label);

      // Un article retiré puis rajouté redevient visible
      state.removed = state.removed.filter((k) => k !== key);
      const bl = S.getBlacklist();
      if (bl.includes(key)) S.setBlacklist(bl.filter((k) => k !== key));

      if (scope === 'list') {
        state.manual.push({ label, cat, qty });
        toast('« ' + label +' » ajouté à cette liste.');
      } else if (scope === 'always') {
        S.addRule({ label, cat, note: '', qty: { per: 'trip', base: qty } });
        toast('« ' + label + ' » sera ajouté à toutes vos futures listes.');
      } else {
        const when = buildWhenFromCriteria();
        S.addRule({ label, cat, note: '', qty: { per: 'trip', base: qty }, when });
        toast('« ' + label + ' » sera ajouté aux voyages : ' + describeWhen(when));
      }

      form.reset();
      $('#add-cat').value = cat;
      $('#criteria').classList.add('hidden');
      update();
    });
  }

  /* ==========================================================
     Boîtes de dialogue
     ========================================================== */
  function openDialog(sel) {
    const dlg = $(sel);
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function setupDialogs() {
    $$('dialog [data-close]').forEach((btn) => {
      btn.addEventListener('click', () => btn.closest('dialog').close());
    });
    $$('dialog').forEach((dlg) => {
      dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
    });
  }

  function renderRules() {
    const box = $('#rules-list');
    box.textContent = '';
    const rules = S.getRules();
    if (!rules.length) {
      box.appendChild(el('p', { class: 'hint', text: "Aucune règle pour l'instant. Ajoutez un article depuis la checklist en choisissant « toutes mes futures listes » ou « les voyages qui ressemblent à celui-ci »." }));
    }
    rules.forEach((rule) => {
      const conditional = rule.when && Object.keys(rule.when).some((k) => k !== 'all');
      box.appendChild(el('div', { class: 'rule' + (rule.enabled === false ? ' off' : '') }, [
        el('span', { class: 'ico', text: conditional ? '🎯' : '📌' }),
        el('span', { class: 'info' }, [
          el('b', { text: rule.label + (rule.qty && rule.qty.base > 1 ? ' ×' + rule.qty.base : '') }),
          el('small', { text: (conditional ? describeWhen(rule.when) : 'Toutes les listes') })
        ]),
        el('button', {
          type: 'button', class: 'btn ghost small',
          text: rule.enabled === false ? 'Activer' : 'Désactiver',
          onclick: () => { S.toggleRule(rule.id); renderRules(); update(); }
        }),
        el('button', {
          type: 'button', class: 'btn ghost small danger', text: 'Supprimer',
          onclick: () => { S.removeRule(rule.id); renderRules(); update(); }
        })
      ]));
    });

    const blBox = $('#blacklist-list');
    blBox.textContent = '';
    const bl = S.getBlacklist();
    if (!bl.length) blBox.appendChild(el('p', { class: 'hint', text: 'Aucun article masqué.' }));
    bl.forEach((key) => {
      blBox.appendChild(el('div', { class: 'rule' }, [
        el('span', { class: 'info' }, [el('b', { text: key })]),
        el('button', {
          type: 'button', class: 'btn ghost small', text: 'Réafficher',
          onclick: () => { S.setBlacklist(S.getBlacklist().filter((k) => k !== key)); renderRules(); update(); }
        })
      ]));
    });
  }

  function renderTrips() {
    const box = $('#trips-list');
    box.textContent = '';
    const trips = S.getTrips();
    box.appendChild(el('div', { class: 'dlg-actions' }, [
      el('button', {
        type: 'button', class: 'btn primary small', text: '💾 Enregistrer la liste courante',
        onclick: () => { saveCurrentTrip(); renderTrips(); }
      })
    ]));
    if (!trips.length) {
      box.appendChild(el('p', { class: 'hint', text: 'Aucune liste enregistrée pour le moment.' }));
      return;
    }
    trips.forEach((trip) => {
      box.appendChild(el('div', { class: 'trip' }, [
        el('span', { class: 'info' }, [
          el('b', { text: trip.title }),
          el('small', { text: trip.summary + ' — ' + new Date(trip.savedAt).toLocaleDateString('fr-FR') })
        ]),
        el('button', {
          type: 'button', class: 'btn ghost small', text: 'Ouvrir',
          onclick: () => { loadTrip(trip); $('#dlg-trips').close(); }
        }),
        el('button', {
          type: 'button', class: 'btn ghost small danger', text: 'Supprimer',
          onclick: () => { S.removeTrip(trip.id); renderTrips(); }
        })
      ]));
    });
  }

  function saveCurrentTrip() {
    const trip = S.saveTrip({
      id: state.tripId,
      title: state.title,
      summary: X.summary(state.result.context),
      cfg: state.cfg,
      manual: state.manual,
      checked: state.checked,
      removed: state.removed,
      savedAt: new Date().toISOString()
    });
    state.tripId = trip.id;
    toast('Liste « ' + trip.title + ' » enregistrée.');
  }

  function loadTrip(trip) {
    state.cfg = Object.assign({}, DEFAULT_CONFIG, trip.cfg);
    state.cfg.options = Object.assign({}, trip.cfg.options);
    state.title = trip.title;
    state.manual = trip.manual || [];
    state.checked = trip.checked || {};
    state.removed = trip.removed || [];
    state.tripId = trip.id;
    syncFormFromConfig();
    update();
    toast('Liste « ' + trip.title + ' » ouverte.');
  }

  /* ==========================================================
     Exports
     ========================================================== */
  function shareLink() {
    const payload = b64e(JSON.stringify({ cfg: state.cfg, manual: state.manual, title: state.title }));
    return location.origin + location.pathname + '#v=' + payload;
  }

  function setupExport() {
    $('#btn-export').addEventListener('click', () => {
      $('#export-preview').textContent = X.toMarkdown(state.result, state.title);
      openDialog('#dlg-export');
    });

    $$('[data-export]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const kind = btn.dataset.export;
        const name = X.fileStamp(state.result.context);
        if (kind === 'md') X.download(name + '.md', X.toMarkdown(state.result, state.title), 'text/markdown');
        else if (kind === 'txt') X.download(name + '.txt', X.toText(state.result, state.title), 'text/plain');
        else if (kind === 'csv') X.download(name + '.csv', X.toCSV(state.result), 'text/csv');
        else if (kind === 'json') X.download(name + '.json', X.toJSON(state.result, state.title), 'application/json');
        else if (kind === 'print') { $('#dlg-export').close(); setTimeout(() => window.print(), 120); }
        else if (kind === 'copy') {
          toast(await X.copy(X.toMarkdown(state.result, state.title)) ? 'Checklist copiée.' : 'Copie impossible.');
        } else if (kind === 'link') {
          toast(await X.copy(shareLink()) ? 'Lien de partage copié.' : 'Copie impossible.');
        } else if (kind === 'share') {
          const ok = await X.share(state.title, X.toText(state.result, state.title));
          if (!ok) toast(await X.copy(X.toText(state.result, state.title)) ? 'Partage indisponible : checklist copiée.' : 'Partage indisponible.');
        }
      });
    });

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
    let loaded = null;
    if (location.hash.startsWith('#v=')) {
      try { loaded = JSON.parse(b64d(location.hash.slice(3))); } catch (e) { loaded = null; }
    }
    if (loaded && loaded.cfg) {
      state.cfg = Object.assign({}, DEFAULT_CONFIG, loaded.cfg);
      state.manual = loaded.manual || [];
      state.title = loaded.title || 'Ma valise';
      history.replaceState(null, '', location.pathname);
      return;
    }
    const saved = S.getConfig(null);
    if (saved && saved.cfg) {
      state.cfg = Object.assign({}, DEFAULT_CONFIG, saved.cfg);
      state.manual = saved.manual || [];
      state.checked = saved.checked || {};
      state.removed = saved.removed || [];
      state.title = saved.title || 'Ma valise';
    } else {
      state.cfg = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    }
    state.cfg.options = state.cfg.options || {};
    if (!state.cfg.startDate) state.cfg.startDate = todayISO();
  }

  function setupToolbar() {
    $$('#filters .chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('#filters .chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.filter = btn.dataset.filter;
        renderList();
      });
    });
    $('#btn-uncheck').addEventListener('click', () => { state.checked = {}; update(); toast('Toutes les cases ont été décochées.'); });
    $('#btn-save').addEventListener('click', () => saveCurrentTrip());
    $('#btn-print').addEventListener('click', () => window.print());
    $('#btn-rules').addEventListener('click', () => { renderRules(); openDialog('#dlg-rules'); });
    $('#btn-trips').addEventListener('click', () => { renderTrips(); openDialog('#dlg-trips'); });
    $('#btn-reset').addEventListener('click', () => {
      state.cfg = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      state.cfg.startDate = todayISO();
      state.manual = []; state.checked = {}; state.removed = []; state.tripId = null;
      state.title = 'Ma valise';
      syncFormFromConfig();
      update();
      toast('Configuration réinitialisée.');
    });
  }

  function init() {
    loadInitialState();
    buildForm();
    syncFormFromConfig();
    setupToolbar();
    setupAddForm();
    setupDialogs();
    setupExport();
    update();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
