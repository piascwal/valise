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
      else if (k === 'value') node.value = v;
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
    options: {},
    names: {}
  };

  /* --- État applicatif -------------------------------------------------- */
  const state = {
    cfg: null,
    title: 'Ma valise',
    manual: [],
    checked: {},        // clés « valise|article »
    removed: [],        // [{ key, label }] retirés de cette liste seulement
    view: 'bag',        // 'bag' (par valise) ou 'cat' (par catégorie)
    filter: 'all',
    collapsed: new Set(),
    tripId: null,
    result: null
  };

  /* --- Cases à cocher, indexées par valise ------------------------------ */
  const isChecked = (bagId, key) => !!state.checked[bagId + '|' + key];
  function setChecked(bagId, key, on) {
    if (on) state.checked[bagId + '|' + key] = true;
    else delete state.checked[bagId + '|' + key];
  }
  function setCheckedAll(item, on) {
    item.bags.forEach((b) => setChecked(b, item.key, on));
  }
  /* Les versions précédentes stockaient une clé sans valise : on repart à zéro. */
  const cleanChecked = (map) => {
    const out = {};
    Object.keys(map || {}).forEach((k) => { if (k.indexOf('|') > 0) out[k] = true; });
    return out;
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
     Formulaire de configuration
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
      box.appendChild(el('label', {}, [
        el('input', {
          type: 'checkbox', checked: !!state.cfg.options[o.id],
          onchange: (ev) => { state.cfg.options[o.id] = ev.target.checked; update(); }
        }),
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
     Génération et rendu
     ========================================================== */
  function update() {
    persist();
    state.result = E.generate(state.cfg, {
      rules: S.getRules(),
      blacklist: S.getBlacklistKeys().concat(state.removed.map((r) => r.key)),
      manual: state.manual,
      isChecked: isChecked
    });
    renderList();
    updateBinBadge();
  }

  function persist() {
    S.setConfig({
      cfg: state.cfg, title: state.title, manual: state.manual,
      checked: state.checked, removed: state.removed, view: state.view
    });
  }

  function updateBinBadge() {
    const n = S.getBlacklist().length + state.removed.length;
    const badge = $('#bin-count');
    badge.textContent = String(n);
    badge.hidden = n === 0;
  }

  function renderList() {
    const r = state.result;
    const c = r.context;
    $('#summary').textContent = X.summary(c);

    const box = $('#sections');
    box.textContent = '';

    const groups = state.view === 'bag' ? r.bags : r.sections;
    let shown = 0;

    groups.forEach((group) => {
      const items = group.items.filter((i) => passesFilter(i, group.id));
      if (!items.length) return;
      shown++;
      box.appendChild(state.view === 'bag' ? renderBag(group, items) : renderSection(group, items));
    });

    if (!shown) {
      box.appendChild(el('p', { class: 'empty', text: 'Aucun article à afficher avec ce filtre.' }));
    }

    const pct = r.instances ? Math.round((r.done / r.instances) * 100) : 0;
    $('#progress-bar').style.width = pct + '%';
    $('#stats').textContent = r.done + ' / ' + r.instances + ' cochés · '
      + r.total + ' articles · ' + r.pieces + ' pièces';
  }

  function passesFilter(item, groupId) {
    const done = state.view === 'bag' ? item.checkedBags.indexOf(groupId) >= 0 : item.checked;
    if (state.filter === 'todo') return !done;
    if (state.filter === 'done') return done;
    return true;
  }

  function sectionHead(group, children, doneLabel) {
    const collapsed = state.collapsed.has(group.id);
    const head = el('div', {
      class: 'section-head',
      onclick: (ev) => {
        if (ev.target.tagName === 'INPUT') return;
        if (state.collapsed.has(group.id)) state.collapsed.delete(group.id); else state.collapsed.add(group.id);
        renderList();
      }
    }, [
      el('button', {
        type: 'button', class: 'caret', 'aria-expanded': String(!collapsed),
        'aria-label': (collapsed ? 'Déplier ' : 'Replier ') + group.label, text: '▾'
      }),
      el('span', { class: 'ico', 'aria-hidden': 'true', text: group.icon })
    ].concat(children, [el('span', { class: 'count', text: doneLabel })]));
    return head;
  }

  /* --- Vue « par valise » ------------------------------------------------ */
  function renderBag(bag, items) {
    const done = items.filter((i) => i.checkedBags.indexOf(bag.id) >= 0).length;
    const editable = bag.kind !== 'maison';
    const title = editable
      ? el('input', {
          class: 'bag-name', value: bag.label, 'aria-label': 'Nom de la valise',
          onclick: (e) => e.stopPropagation(),
          oninput: (e) => {
            state.cfg.names = state.cfg.names || {};
            state.cfg.names[bag.id] = e.target.value;
            persist();
          }
        })
      : el('h3', { text: bag.label });

    const head = sectionHead(bag, [title, el('span', { class: 'pieces', text: bag.pieces + ' pièces' })],
      done + '/' + items.length);

    const ul = el('ul', { class: 'items' });
    let lastCat = null;
    items.forEach((item) => {
      if (item.cat !== lastCat) {
        lastCat = item.cat;
        const cat = D.CATEGORIES.find((c) => c.id === item.cat);
        ul.appendChild(el('li', { class: 'subhead' }, [
          el('span', { 'aria-hidden': 'true', text: cat ? cat.icon : '•' }),
          el('span', { text: cat ? cat.label : item.cat })
        ]));
      }
      ul.appendChild(renderItem(item, bag.id));
    });

    return el('div', { class: 'section bag' + (state.collapsed.has(bag.id) ? ' collapsed' : '') }, [head, ul]);
  }

  /* --- Vue « par catégorie » --------------------------------------------- */
  function renderSection(section, items) {
    const done = items.filter((i) => i.checked).length;
    const head = sectionHead(section, [el('h3', { text: section.label })], done + '/' + items.length);
    const ul = el('ul', { class: 'items' });
    items.forEach((item) => ul.appendChild(renderItem(item, null)));
    return el('div', { class: 'section' + (state.collapsed.has(section.id) ? ' collapsed' : '') }, [head, ul]);
  }

  /* --- Une ligne d'article ------------------------------------------------ */
  const SOURCE_TAG = { global: 'toujours', rule: 'règle', manual: 'ajouté' };
  const PER_LABEL = {
    person: 'par personne', personBig: 'par personne', adult: 'par adulte',
    child: 'par enfant', baby: 'par bébé'
  };

  function renderItem(item, bagId) {
    const done = bagId ? item.checkedBags.indexOf(bagId) >= 0 : item.checked;
    const domId = 'chk-' + (bagId || 'all') + '-' + item.key.replace(/\s/g, '-');
    const qty = bagId ? item.perUnit : item.qty;

    const cb = el('input', {
      type: 'checkbox', checked: done, id: domId,
      onchange: (e) => {
        if (bagId) setChecked(bagId, item.key, e.target.checked);
        else setCheckedAll(item, e.target.checked);
        update();
      }
    });
    // Vue par catégorie : un article coché dans certaines valises seulement
    if (!bagId && !done && item.checkedBags.length) {
      cb.indeterminate = true;
      cb.title = 'Coché dans ' + item.checkedBags.length + ' valise(s) sur ' + item.bags.length;
    }

    const labelParts = [el('b', { text: item.label })];
    const sub = [];
    if (item.note) sub.push(item.note);
    if (!bagId && PER_LABEL[item.per]) sub.push(item.perUnit + ' ' + PER_LABEL[item.per]);
    if (sub.length) labelParts.push(el('small', { text: sub.join(' · ') }));

    const row = [cb, el('label', { class: 'label', for: domId }, labelParts)];
    if (qty > 1) row.push(el('span', { class: 'qty', text: '×' + qty }));
    if (SOURCE_TAG[item.source]) row.push(el('span', { class: 'tag', text: SOURCE_TAG[item.source] }));
    row.push(el('button', {
      type: 'button', class: 'remove', title: 'Retirer de cette liste',
      'aria-label': 'Retirer ' + item.label + ' de cette liste', text: '✕',
      onclick: () => removeFromList(item)
    }));

    const li = el('li', { class: 'item' + (done ? ' done' : '') }, [
      el('div', { class: 'item-actions' }, [
        el('button', {
          type: 'button', class: 'trash', text: '🗑',
          title: 'Supprimer définitivement',
          'aria-label': 'Supprimer définitivement ' + item.label,
          onfocus: () => openSwipe(li),
          onclick: () => deleteForever(item)
        })
      ]),
      el('div', { class: 'item-body' }, row)
    ]);

    attachSwipe(li);
    return li;
  }

  /* --- Glissement de la ligne pour révéler la corbeille -------------------- */
  const ACTION_WIDTH = 76;

  function closeSwipes(except) {
    $$('.item.swiped').forEach((li) => { if (li !== except) li.classList.remove('swiped'); });
  }
  function openSwipe(li) { closeSwipes(li); li.classList.add('swiped'); }

  function attachSwipe(li) {
    const body = $('.item-body', li);
    let x0 = 0, y0 = 0, dragging = false, decided = false, moved = false;

    body.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      x0 = e.clientX; y0 = e.clientY;
      dragging = true; decided = false; moved = false;
    });

    body.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!decided) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { dragging = false; return; }
        decided = true; moved = true;
        li.classList.add('dragging');
        try { body.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
      }
      const base = li.classList.contains('swiped') ? -ACTION_WIDTH : 0;
      const offset = Math.max(-ACTION_WIDTH - 24, Math.min(0, base + dx));
      body.style.transform = 'translateX(' + offset + 'px)';
    });

    const finish = (e) => {
      if (!dragging) return;
      dragging = false;
      li.classList.remove('dragging');
      body.style.transform = '';
      if (!decided) return;
      const dx = e.clientX - x0;
      if (dx < -40) openSwipe(li);
      else if (dx > 20) li.classList.remove('swiped');
    };
    body.addEventListener('pointerup', finish);
    body.addEventListener('pointercancel', () => {
      dragging = false; li.classList.remove('dragging'); body.style.transform = '';
    });

    // Un glissement ne doit pas cocher la case au relâchement
    body.addEventListener('click', (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  }

  /* --- Retrait et suppression --------------------------------------------- */
  function removeFromList(item) {
    if (item.source === 'manual') {
      const backup = state.manual.slice();
      state.manual = state.manual.filter((m) => E.norm(m.label) !== item.key);
      update();
      toast('« ' + item.label + ' » retiré.', { label: 'Annuler', run: () => { state.manual = backup; update(); } });
      return;
    }
    state.removed.push({ key: item.key, label: item.label });
    update();
    toast('« ' + item.label + ' » retiré de cette liste.', {
      label: 'Annuler',
      run: () => { state.removed = state.removed.filter((r) => r.key !== item.key); update(); }
    });
  }

  function deleteForever(item) {
    if (item.ruleId) {
      const rule = S.getRules().find((r) => r.id === item.ruleId);
      S.removeRule(item.ruleId);
      update();
      toast('Règle « ' + item.label + ' » supprimée.', {
        label: 'Annuler', run: () => { S.addRule(rule); update(); }
      });
      return;
    }
    if (item.source === 'manual') {
      const backup = state.manual.slice();
      state.manual = state.manual.filter((m) => E.norm(m.label) !== item.key);
      update();
      toast('« ' + item.label + ' » supprimé.', { label: 'Annuler', run: () => { state.manual = backup; update(); } });
      return;
    }
    S.addToBlacklist({ key: item.key, label: item.label, cat: item.cat });
    update();
    toast('« ' + item.label + ' » ne sera plus proposé.', {
      label: 'Annuler', run: () => { S.restoreFromBlacklist(item.key); update(); }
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
      if (crit.key.startsWith('needs:')) when.needs = (when.needs || []).concat(crit.data);
      else when[crit.key] = (when[crit.key] || []).concat(crit.data);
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
      const base = Math.max(1, parseInt($('#add-qty').value, 10) || 1);
      const per = $('#add-per').value;
      const cat = $('#add-cat').value;
      const scope = $('input[name="scope"]:checked').value;
      const key = E.norm(label);
      const qty = { per: per, base: base };

      // Un article retiré ou supprimé puis rajouté redevient visible
      state.removed = state.removed.filter((r) => r.key !== key);
      S.restoreFromBlacklist(key);

      if (scope === 'list') {
        state.manual.push({ label, cat, qty });
        toast('« ' + label + ' » ajouté à cette liste.');
      } else if (scope === 'always') {
        S.addRule({ label, cat, note: '', qty });
        toast('« ' + label + ' » sera ajouté à toutes vos futures listes.');
      } else {
        const when = buildWhenFromCriteria();
        S.addRule({ label, cat, note: '', qty, when });
        toast('« ' + label + ' » sera ajouté aux voyages : ' + describeWhen(when));
      }

      form.reset();
      $('#add-cat').value = cat;
      $('#add-per').value = per;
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
          el('small', { text: conditional ? describeWhen(rule.when) : 'Toutes les listes' })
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
  }

  /* --- Corbeille : tout ce qui a été retiré se remet en un clic ----------- */
  function renderBin() {
    const deleted = S.getBlacklist();
    const box = $('#blacklist-list');
    box.textContent = '';
    if (!deleted.length) box.appendChild(el('p', { class: 'hint', text: 'Aucun article supprimé.' }));
    deleted.forEach((entry) => {
      const cat = D.CATEGORIES.find((c) => c.id === entry.cat);
      box.appendChild(el('div', { class: 'rule' }, [
        el('span', { class: 'ico', text: cat ? cat.icon : '🗑' }),
        el('span', { class: 'info' }, [
          el('b', { text: entry.label }),
          el('small', { text: (cat ? cat.label : '') + (entry.at ? ' · ' + new Date(entry.at).toLocaleDateString('fr-FR') : '') })
        ]),
        el('button', {
          type: 'button', class: 'btn ghost small', text: 'Remettre',
          onclick: () => { S.restoreFromBlacklist(entry.key); renderBin(); update(); toast('« ' + entry.label + ' » remis dans les listes.'); }
        })
      ]));
    });

    const removedBox = $('#removed-list');
    removedBox.textContent = '';
    if (!state.removed.length) removedBox.appendChild(el('p', { class: 'hint', text: 'Aucun article retiré de la liste en cours.' }));
    state.removed.forEach((entry) => {
      removedBox.appendChild(el('div', { class: 'rule' }, [
        el('span', { class: 'ico', text: '↩' }),
        el('span', { class: 'info' }, [el('b', { text: entry.label })]),
        el('button', {
          type: 'button', class: 'btn ghost small', text: 'Remettre',
          onclick: () => {
            state.removed = state.removed.filter((r) => r.key !== entry.key);
            renderBin(); update();
          }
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
    state.cfg.names = Object.assign({}, trip.cfg.names);
    state.title = trip.title;
    state.manual = trip.manual || [];
    state.checked = cleanChecked(trip.checked);
    state.removed = normalizeRemoved(trip.removed);
    state.tripId = trip.id;
    syncFormFromConfig();
    update();
    toast('Liste « ' + trip.title + ' » ouverte.');
  }

  const normalizeRemoved = (list) => (list || []).map((r) => (
    typeof r === 'string' ? { key: r, label: r } : r
  ));

  /* ==========================================================
     Exports
     ========================================================== */
  function shareLink() {
    const payload = b64e(JSON.stringify({ cfg: state.cfg, manual: state.manual, title: state.title }));
    return location.origin + location.pathname + '#v=' + payload;
  }

  function setupExport() {
    $('#btn-export').addEventListener('click', () => {
      $('#export-preview').textContent = X.toMarkdown(state.result, state.title, state.view);
      openDialog('#dlg-export');
    });

    $$('[data-export]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const kind = btn.dataset.export;
        const name = X.fileStamp(state.result.context);
        const v = state.view;
        if (kind === 'md') X.download(name + '.md', X.toMarkdown(state.result, state.title, v), 'text/markdown');
        else if (kind === 'txt') X.download(name + '.txt', X.toText(state.result, state.title, v), 'text/plain');
        else if (kind === 'csv') X.download(name + '.csv', X.toCSV(state.result, v), 'text/csv');
        else if (kind === 'json') X.download(name + '.json', X.toJSON(state.result, state.title, v), 'application/json');
        else if (kind === 'print') { $('#dlg-export').close(); setTimeout(() => window.print(), 120); }
        else if (kind === 'copy') {
          toast(await X.copy(X.toMarkdown(state.result, state.title, v)) ? 'Checklist copiée.' : 'Copie impossible.');
        } else if (kind === 'link') {
          toast(await X.copy(shareLink()) ? 'Lien de partage copié.' : 'Copie impossible.');
        } else if (kind === 'share') {
          const text = X.toText(state.result, state.title, v);
          const ok = await X.share(state.title, text);
          if (!ok) toast(await X.copy(text) ? 'Partage indisponible : checklist copiée.' : 'Partage indisponible.');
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
    } else {
      const saved = S.getConfig(null);
      if (saved && saved.cfg) {
        state.cfg = Object.assign({}, DEFAULT_CONFIG, saved.cfg);
        state.manual = saved.manual || [];
        state.checked = cleanChecked(saved.checked);
        state.removed = normalizeRemoved(saved.removed);
        state.title = saved.title || 'Ma valise';
        if (saved.view) state.view = saved.view;
      } else {
        state.cfg = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      }
    }
    state.cfg.options = state.cfg.options || {};
    state.cfg.names = state.cfg.names || {};
    if (!state.cfg.startDate) state.cfg.startDate = todayISO();
  }

  function setupToolbar() {
    $$('#views .chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('#views .chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.view = btn.dataset.view;
        state.collapsed.clear();
        persist();
        renderList();
      });
    });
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
    $('#btn-print-top').addEventListener('click', () => window.print());
    $('#btn-rules').addEventListener('click', () => { renderRules(); openDialog('#dlg-rules'); });
    $('#btn-bin').addEventListener('click', () => { renderBin(); openDialog('#dlg-bin'); });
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
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.item')) closeSwipes(null);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSwipes(null); });
  }

  function init() {
    loadInitialState();
    buildForm();
    syncFormFromConfig();
    $$('#views .chip').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
    setupToolbar();
    setupAddForm();
    setupDialogs();
    setupExport();
    update();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
