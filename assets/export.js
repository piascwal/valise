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

  /* Formats --------------------------------------------------------------- */
  function toMarkdown(result, title) {
    const c = result.context;
    const out = ['# ' + (title || 'Ma valise'), '', '_' + summary(c) + '_', ''];
    if (c.startDate) out.push('Départ : ' + c.startDate, '');
    result.sections.forEach((s) => {
      out.push('## ' + s.icon + ' ' + s.label, '');
      s.items.forEach((i) => {
        out.push('- [' + (i.checked ? 'x' : ' ') + '] ' + i.label +
          (i.qty > 1 ? ' — ×' + i.qty : '') + (i.note ? ' _(' + i.note + ')_' : ''));
      });
      out.push('');
    });
    out.push('---', '', result.total + ' articles · ' + result.pieces + ' pièces au total',
      'Généré avec Valise');
    return out.join('\n');
  }

  function toText(result, title) {
    const c = result.context;
    const out = [(title || 'MA VALISE').toUpperCase(), summary(c), ''];
    result.sections.forEach((s) => {
      out.push(s.label.toUpperCase());
      s.items.forEach((i) => {
        out.push('  [' + (i.checked ? 'x' : ' ') + '] ' + i.label + (i.qty > 1 ? ' x' + i.qty : '') +
          (i.note ? ' (' + i.note + ')' : ''));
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

  function toCSV(result) {
    const rows = [['Categorie', 'Article', 'Quantite', 'Note', 'Coche', 'Origine']];
    result.sections.forEach((s) => {
      s.items.forEach((i) => rows.push([s.label, i.label, i.qty, i.note, i.checked ? 'oui' : 'non', i.source]));
    });
    return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
  }

  function toJSON(result, title) {
    return JSON.stringify({
      titre: title || 'Ma valise',
      genereLe: new Date().toISOString(),
      contexte: result.context,
      resume: summary(result.context),
      total: result.total,
      pieces: result.pieces,
      categories: result.sections.map((s) => ({
        id: s.id, label: s.label,
        articles: s.items.map((i) => ({ label: i.label, quantite: i.qty, note: i.note, coche: i.checked, origine: i.source }))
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

  window.VALISE_EXPORT = { summary, fileStamp, toMarkdown, toText, toCSV, toJSON, download, copy, share };
})();
