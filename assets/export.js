/* ============================================================
   Valise — exports (Markdown, texte, CSV, JSON, impression)
   ============================================================ */
(function () {
  const D = window.VALISE_DATA;
  const label = (list, id) => { const f = list.find((x) => x.id === id); return f ? f.label : id; };

  /* Résumé lisible du voyage --------------------------------------------- */
  function summary(c) {
    const who = [];
    if (c.adults) who.push(c.adults + ' adulte' + (c.adults > 1 ? 's' : ''));
    if (c.children) who.push(c.children + ' enfant' + (c.children > 1 ? 's' : ''));
    if (c.babies) who.push(c.babies + ' bébé' + (c.babies > 1 ? 's' : ''));
    const parts = [
      who.join(', ') || 'Voyageur solo',
      c.days + ' jour' + (c.days > 1 ? 's' : ''),
      c.types.map((t) => label(D.TRIP_TYPES, t)).join(' + '),
      label(D.SEASONS, c.season),
      label(D.CLIMATES, c.climate),
      label(D.DESTINATIONS, c.destination),
      label(D.ACCOMMODATIONS, c.accommodation)
    ];
    if (c.transports.length) parts.push(c.transports.map((t) => label(D.TRANSPORTS, t)).join(', '));
    if (c.activities.length) parts.push(c.activities.map((a) => label(D.ACTIVITIES, a)).join(', '));
    return parts.filter(Boolean).join(' · ');
  }

  function fileStamp(c) {
    const d = c.startDate || new Date().toISOString().slice(0, 10);
    return 'valise-' + d + '-' + c.days + 'j';
  }

  /* Groupes affichés selon le découpage courant : zone, bag, moment ou cat.
     Par valise, quantités et cases sont celles du voyageur concerné. ------ */
  function groupsOf(result, lens) {
    const bag = lens === 'bag';
    return (result.groups[lens] || result.groups.zone).map((g) => ({
      id: g.id, label: g.label,
      items: g.items.map((i) => ({
        item: i,
        qty: bag ? i.perUnit : i.qty,
        checked: bag ? i.checkedBags.indexOf(g.id) >= 0 : i.checked
      }))
    }));
  }

  const catLabel = (id) => label(D.CATEGORIES, id);
  const LENS_NAME = { zone: 'Piece', bag: 'Valise', moment: 'Moment', cat: 'Theme' };
  const LENS_SLUG = { zone: 'par-piece', bag: 'par-valise', moment: 'par-moment', cat: 'par-categorie' };

  /* Formats --------------------------------------------------------------- */
  function toMarkdown(result, title, view) {
    const c = result.context;
    const out = ['# ' + (title || 'Ma valise'), '', '_' + summary(c) + '_', ''];
    if (c.startDate) out.push('Départ : ' + c.startDate, '');
    groupsOf(result, view).forEach((g) => {
      out.push('## ' + g.label, '');
      let lastCat = null;
      g.items.forEach((row) => {
        if (view !== 'cat' && row.item.cat !== lastCat) {
          lastCat = row.item.cat;
          out.push('### ' + catLabel(lastCat), '');
        }
        out.push('- [' + (row.checked ? 'x' : ' ') + '] ' + row.item.label +
          (row.qty > 1 ? ' — ×' + row.qty : '') + (row.item.note ? ' _(' + row.item.note + ')_' : ''));
      });
      out.push('');
    });
    out.push('---', '', result.total + ' articles · ' + result.pieces + ' pièces au total',
      'Généré avec Valise');
    return out.join('\n');
  }

  function toText(result, title, view) {
    const c = result.context;
    const out = [(title || 'MA VALISE').toUpperCase(), summary(c), ''];
    groupsOf(result, view).forEach((g) => {
      out.push(g.label.toUpperCase());
      let lastCat = null;
      g.items.forEach((row) => {
        if (view !== 'cat' && row.item.cat !== lastCat) {
          lastCat = row.item.cat;
          out.push('  - ' + catLabel(lastCat) + ' -');
        }
        out.push('  [' + (row.checked ? 'x' : ' ') + '] ' + row.item.label +
          (row.qty > 1 ? ' x' + row.qty : '') + (row.item.note ? ' (' + row.item.note + ')' : ''));
      });
      out.push('');
    });
    out.push(result.total + ' articles - ' + result.pieces + ' pieces');
    return out.join('\n');
  }

  function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCSV(result, view) {
    const rows = [[LENS_NAME[view], 'Categorie', 'Article', 'Quantite', 'Note', 'Coche', 'Origine']];
    groupsOf(result, view).forEach((g) => {
      g.items.forEach((row) => rows.push([
        g.label, catLabel(row.item.cat), row.item.label,
        row.qty, row.item.note, row.checked ? 'oui' : 'non', row.item.source
      ]));
    });
    return '\ufeff' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
  }

  function toJSON(result, title, view) {
    return JSON.stringify({
      titre: title || 'Ma valise',
      genereLe: new Date().toISOString(),
      vue: LENS_SLUG[view],
      contexte: result.context,
      resume: summary(result.context),
      total: result.total,
      pieces: result.pieces,
      groupes: groupsOf(result, view).map((g) => ({
        id: g.id, label: g.label,
        articles: g.items.map((row) => ({
          label: row.item.label, categorie: row.item.cat, quantite: row.qty,
          note: row.item.note, coche: row.checked, origine: row.item.source
        }))
      }))
    }, null, 2);
  }

  /* Sorties ---------------------------------------------------------------- */
  function download(filename, content, mime) {
    const blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  async function share(title, text) {
    if (navigator.share) {
      try { await navigator.share({ title: title, text: text }); return true; } catch (e) { return false; }
    }
    return false;
  }

  window.VALISE_EXPORT = { summary, fileStamp, groupsOf, toMarkdown, toText, toCSV, toJSON, download, copy, share };
})();
