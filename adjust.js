// Ajuster un exercice (ce que j'ai vraiment fait), ajouter un exercice, ajuster le WOD.
function catFind(nom) { try { const n = String(nom || '').trim().toLowerCase(); return CATALOG_FLAT.find(c => c.nom.toLowerCase() === n) || null; } catch (e) { return null; } }
function adjForm(x, key) {
  const names = (() => { try { return CATALOG_FLAT.map(c => `<option value="${esc(c.nom)}">`).join(''); } catch (e) { return ''; } })();
  return `<div class="altbox" data-adjform="${key}">
    <label class="small muted">Exercice fait</label><input data-f="nom" list="adjNames" value="${esc(x.nom || '')}" placeholder="Ex. Marche tapis inclinée 4 km/h + 8 devil press">
    <datalist id="adjNames">${names}</datalist>
    <div class="row" style="margin-top:6px;gap:6px">
      <div style="flex:0 0 70px"><label class="small muted">Séries</label><input data-f="series" type="number" inputmode="numeric" min="1" max="12" value="${esc(x.series || 1)}"></div>
      <div class="grow"><label class="small muted">Reps / distance / durée</label><input data-f="reps" value="${esc(x.reps || '')}" placeholder="10, 50 m, 1 min"></div>
    </div>
    <div class="row" style="margin-top:6px;gap:6px">
      <div class="grow"><label class="small muted">Charge / vitesse</label><input data-f="charge" value="${esc(x.charge || '')}" placeholder="20 kg, 4 km/h incliné"></div>
      <div style="flex:0 0 90px"><label class="small muted">Repos (s)</label><input data-f="repos_s" type="number" inputmode="numeric" min="0" step="15" value="${esc(x.repos_s || 0)}"></div>
    </div>
    <div class="row" style="margin-top:8px"><button class="go grow" data-adjsave="${key}">Enregistrer</button><button data-adjcancel>Annuler</button></div>
    ${key === 'new' ? '' : `<button class="danger" data-exdel="${key}" style="width:100%;margin-top:8px">🗑 Je ne l’ai pas fait : retirer</button>`}</div>`;
}
function readForm(box) {
  const v = f => box.querySelector(`[data-f="${f}"]`).value.trim();
  return { nom: v('nom').slice(0, 120), series: Math.max(1, Math.min(12, parseInt(v('series'), 10) || 1)), reps: v('reps').slice(0, 40) || '—', charge: v('charge').slice(0, 60), repos_s: Math.max(0, Math.min(600, parseInt(v('repos_s'), 10) || 0)) };
}
function withCatalog(x, nom, old) {
  if (old && old.nom.toLowerCase() === nom.toLowerCase()) return x;
  const c = catFind(nom);
  x.muscles_principaux = c ? c.m : []; x.muscles_secondaires = c ? c.s : [];
  x.recherche_video = nom + ' technique'; x.consigne = c ? '' : (x.consigne && old && old.nom === nom ? x.consigne : '');
  delete x.photo; delete x.machine;
  return x;
}
// WOD : une ligne par mouvement, « reps nom — charge ».
const wodLine = m => [m.reps, m.nom].filter(Boolean).join(' ') + (m.charge ? ' — ' + m.charge : '');
function parseWodLine(l) {
  let [a, charge = ''] = l.split(/\s+[—–-]\s+/); a = a.trim();
  const m = a.match(/^(\d[\d.,]*\s?(?:m|km|cal|s|sec|min|reps?|x|×)?)\s+(.+)$/i);
  return { reps: m ? m[1].trim() : '', nom: (m ? m[2] : a).trim(), charge: charge.trim(), muscles_principaux: [], muscles_secondaires: [] };
}
$('seanceOut').addEventListener('click', e => {
  const t = e.target;
  const adj = t.closest('[data-adj]');
  if (adj) {
    const i = adj.dataset.adj, slot = slotOf(i);
    if (slot.querySelector('[data-adjform]')) { slot.innerHTML = ''; return; }
    slot.innerHTML = adjForm(read(COACH, {}).seance.exercices[i], i);
    slot.querySelector('[data-f="nom"]').focus(); return;
  }
  if (t.closest('[data-adjcancel]')) { const f = t.closest('[data-adjform]'); if (f) f.remove(); return; }
  const sv = t.closest('[data-adjsave]');
  if (sv) {
    const key = sv.dataset.adjsave, box = t.closest('[data-adjform]'), v = readForm(box);
    if (!v.nom) { box.querySelector('[data-f="nom"]').focus(); return; }
    if (key === 'new') {
      updateCoach(s => {
        const c = catFind(v.nom), n = s.seance.exercices.length;
        s.seance.exercices.push({ ...v, consigne: '', muscles_principaux: c ? c.m : [], muscles_secondaires: c ? c.s : [], recherche_video: v.nom + ' technique', ajoute: true });
        s.done = { ...(s.done || {}), [n]: true }; s.sets = { ...(s.sets || {}), [n]: v.series };
      });
    } else {
      const i = +key;
      updateCoach(s => {
        const old = s.seance.exercices[i];
        s.orig = { ...(s.orig || {}) }; if (!s.orig[i]) s.orig[i] = old;
        const x = withCatalog({ ...old, ...v, ajuste: true }, v.nom, old);
        delete x.pourquoi;
        s.seance.exercices[i] = x;
        const n = setCount(x); if ((s.sets || {})[i] > n) s.sets[i] = n; if (s.done && s.done[i]) s.sets = { ...(s.sets || {}), [i]: n };
      });
    }
    renderSeance(); return;
  }
  const del = t.closest('[data-exdel]');
  if (del) {
    e.preventDefault(); const i = +del.dataset.exdel;
    updateCoach(s => {
      const [x] = s.seance.exercices.splice(i, 1);
      if (!x.ajoute) s.skipped = [...(s.skipped || []), (s.orig || {})[i] || x].slice(-12);
      ['done', 'sets', 'notes', 'orig', 'refused'].forEach(k => { if (!s[k]) return; const o = {}; Object.entries(s[k]).forEach(([j, val]) => { j = +j; if (j < i) o[j] = val; else if (j > i) o[j - 1] = val; }); s[k] = o; });
    });
    renderSeance(); return;
  }
  const rs = t.closest('[data-unskip]');
  if (rs) {
    e.preventDefault(); const j = +rs.dataset.unskip;
    updateCoach(s => { const [x] = (s.skipped || []).splice(j, 1); if (x) s.seance.exercices.push(x); });
    renderSeance(); return;
  }
  if (t.id === 'exAdd') {
    const slot = $('exAddSlot'); if (slot.innerHTML) { slot.innerHTML = ''; return; }
    slot.innerHTML = adjForm({ series: 3, reps: '', charge: '', repos_s: 60 }, 'new'); slot.querySelector('[data-f="nom"]').focus(); return;
  }
  if (t.id === 'wodAdj' || t.id === 'finOwn') {
    const slot = $(t.id === 'wodAdj' ? 'wodAdjSlot' : 'finOwnSlot'); if (slot.innerHTML) { slot.innerHTML = ''; return; }
    const w = t.id === 'wodAdj' ? read(COACH, {}).seance.wod || {} : { format: 'AMRAP', duree_min: 12, mouvements: [] };
    slot.innerHTML = `<div class="altbox" style="color:var(--ink,#16261f)"><label class="small muted">Format et durée</label>
      <div class="row" style="gap:6px"><select id="wFmt" style="flex:1">${Object.entries(WOD_LABEL).map(([f, l]) => `<option value="${f}"${(w.format || '').toUpperCase() === f ? ' selected' : ''}>${l}</option>`).join('')}</select><input id="wDur" type="number" inputmode="numeric" style="flex:0 0 80px" value="${esc(w.duree_min || '')}" placeholder="min"></div>
      <label class="small muted" style="display:block;margin-top:6px">Mouvements faits (un par ligne : reps nom — charge)</label>
      <textarea id="wMv" rows="4" placeholder="200 m Marche tapis inclinée — 4 km/h&#10;8 Burpees devil press — 2 × 10 kg">${esc((w.mouvements || []).map(wodLine).join('\n'))}</textarea>
      <div class="row" style="margin-top:8px"><button class="go grow" id="wodAdjSave">Enregistrer</button><button id="wodAdjCancel">Annuler</button></div></div>`;
    $('wMv').focus(); return;
  }
  if (t.id === 'wodAdjCancel') { t.closest('.altbox').parentElement.innerHTML = ''; return; }
  if (t.id === 'wodAdjSave') {
    const mv = $('wMv').value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 12).map(parseWodLine), fmt = $('wFmt').value, dur = parseInt($('wDur').value, 10) || 0;
    if (!mv.length) { $('wMv').focus(); return; }
    const own = !!t.closest('#finOwnSlot');
    updateCoach(s => {
      const w = own ? {} : s.seance.wod || {};
      if (own) { s.wodWhy = 'WOD écrit par toi.'; } else if (!s.wodOrig) s.wodOrig = JSON.parse(JSON.stringify(w));
      const keep = {}; (w.mouvements || []).forEach(m => { keep[m.nom.toLowerCase()] = m; });
      s.seance.wod = { ...w, format: fmt, duree_min: dur || w.duree_min, ajuste: !own, ...(own ? { perso: true, description: '' } : {}),
        mouvements: mv.map(m => { const k = keep[m.nom.toLowerCase()]; return k ? { ...k, ...m, muscles_principaux: k.muscles_principaux, muscles_secondaires: k.muscles_secondaires } : m; }) };
    });
    renderSeance(); const w = document.querySelector('#seanceOut .wod'); if (w) w.scrollIntoView({ block: 'center' }); return;
  }
});
