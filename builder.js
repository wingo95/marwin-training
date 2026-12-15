// « Ma séance » : composer soi-même sa séance, puis analyse par le coach (validée ou améliorée : ajouts, retraits, modifications).
const BUILD = 'marwin.builder';
const KIND_OPTS = [['muscu', 'Muscu'], ['crossfit', 'CrossFit'], ['hyrox', 'HYROX']];
let pickerGroup = typeof lieuState === 'function' && lieuState().lieu !== 'salle' && CATALOG['Maison & élastiques'] ? 'Maison & élastiques' : Object.keys(CATALOG)[0], review = null;
const plan = () => ({ items: [], kind: 'muscu', wod: '', warm: '', ...read(BUILD, {}) });
const savePlan = p => write(BUILD, p);

// Dernière perf notée dans le journal pour un exercice (lignes « Nom : 4 × 8 à 70 kg »).
function lastPerf(nom) {
  const n = nom.toLowerCase().trim();
  for (const [k, e] of Object.entries(logs()).sort(([a], [b]) => b.localeCompare(a))) {
    for (const line of String(e.result || '').split('\n')) {
      const m = line.replace(/^✓\s*/, '').match(/^(.+?)\s*:\s*(\d+)\s*×\s*(.+?)\s+à\s+(.+?)(?:\s+\(au lieu|\s+—|$)/);
      if (m && m[1].toLowerCase().trim() === n) return { series: +m[2], reps: m[3], charge: m[4].trim(), day: k.slice(0, 10) };
    }
  }
  return null;
}
function addItem(c) {
  const p = plan(), last = lastPerf(c.nom);
  p.items.push({ nom: c.nom, g: c.g || '', muscles_principaux: c.m || [], muscles_secondaires: c.s || [], series: last ? last.series : c.series || 3, reps: last ? last.reps : c.reps || '10', charge: last ? last.charge : '', repos_s: c.repos || 90 });
  savePlan(p); review = null; renderBuilder();
}
function renderBuilder() {
  const show = pick.type === 'perso';
  $('builder').hidden = !show; $('focus').hidden = show;
  $('propose').textContent = show ? 'Analyser ma séance' : 'Proposer ma séance';
  $('ask').placeholder = show ? 'Précision (facultatif) : ex. objectif force, épaule à ménager…' : 'Précision (facultatif) : ex. épaule un peu raide, pas de rameur dispo…';
  if (!show) return;
  const p = plan();
  $('bKind').innerHTML = KIND_OPTS.map(([v, l]) => `<button class="chip${p.kind === v ? ' on' : ''}" data-kind="${v}">${l}</button>`).join('');
  $('bList').innerHTML = p.items.length ? p.items.map((x, i) => { const last = lastPerf(x.nom); return `<div class="bitem" data-i="${i}">
      <div class="row"><span class="num">${i + 1}</span>${x.photo ? `<img class="bthumb" src="${esc(x.photo)}" alt="">` : ''}<b class="grow">${esc(x.nom)}${x.machine && x.machine !== x.nom ? `<span class="small muted" style="display:block;font-weight:500">${esc(x.machine)}</span>` : ''}</b><button data-up="${i}" ${i ? '' : 'disabled'} aria-label="Monter">▲</button><button data-down="${i}" ${i < p.items.length - 1 ? '' : 'disabled'} aria-label="Descendre">▼</button><button class="danger" data-rm="${i}" aria-label="Retirer">✕</button></div>
      <div class="bfields"><label>Séries<input type="number" inputmode="numeric" min="1" max="12" data-f="series" value="${esc(x.series)}"></label><label>Reps<input data-f="reps" value="${esc(x.reps)}"></label><label>Charge<input data-f="charge" value="${esc(x.charge)}" placeholder="ex. 70 kg"></label></div>
      ${last ? `<p class="small muted" style="margin:4px 0 0">Dernière fois (${esc(dayLabel(last.day).toLowerCase())}) : ${last.series} × ${esc(last.reps)} à ${esc(last.charge)}</p>` : ''}</div>`; }).join('')
    : '<p class="small muted" style="margin:0">Ajoute les exercices que tu comptes faire, dans l’ordre.</p>';
  $('bWod').value = p.wod || ''; $('bWarm').value = p.warm || '';
  $('bCount').textContent = p.items.length ? `${p.items.length} exercice${p.items.length > 1 ? 's' : ''} · ${p.items.reduce((s, x) => s + (+x.series || 0), 0)} séries · environ ${estMin(p.items)} min` : '';
  $('bStart').hidden = !p.items.length;
  renderPicker(); renderReview();
}
const estMin = items => Math.round(items.reduce((s, x) => s + (+x.series || 0) * (45 + (+x.repos_s || 90)), 0) / 60) + 8;
function renderPicker() {
  const q = $('bSearch').value.trim().toLowerCase(), chosen = new Set(plan().items.map(x => x.nom));
  $('bGroups').innerHTML = Object.keys(CATALOG).map(g => `<button class="chip${!q && g === pickerGroup ? ' on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('');
  const list = q ? CATALOG_FLAT.filter(c => c.nom.toLowerCase().includes(q) || c.g.toLowerCase().includes(q)) : CATALOG_FLAT.filter(c => c.g === pickerGroup);
  $('bCat').innerHTML = list.map(c => `<button class="catitem${chosen.has(c.nom) ? ' on' : ''}" data-add="${esc(c.nom)}"><span class="grow">${esc(c.nom)}</span><span class="small muted">${c.series} × ${esc(c.reps)}</span><b>${chosen.has(c.nom) ? '✓' : '+'}</b></button>`).join('')
    + (q && !list.some(c => c.nom.toLowerCase() === q) ? `<button class="catitem" data-custom="1"><span class="grow">Ajouter « ${esc($('bSearch').value.trim())} »</span><b>+</b></button>` : '');
}

$('builder').addEventListener('click', e => {
  const t = e.target, p = plan();
  const k = t.closest('[data-kind]'); if (k) { p.kind = k.dataset.kind; savePlan(p); renderBuilder(); return; }
  const g = t.closest('[data-g]'); if (g) { pickerGroup = g.dataset.g; $('bSearch').value = ''; renderPicker(); return; }
  const a = t.closest('[data-add]'); if (a) { addItem(CATALOG_FLAT.find(c => c.nom === a.dataset.add)); return; }
  if (t.closest('[data-custom]')) { const nom = $('bSearch').value.trim().slice(0, 60); if (nom) { addItem({ nom }); $('bSearch').value = ''; renderPicker(); } return; }
  const up = t.closest('[data-up]'), dn = t.closest('[data-down]'), rm = t.closest('[data-rm]');
  if (up || dn || rm) {
    const i = +(up || dn || rm).dataset[up ? 'up' : dn ? 'down' : 'rm'];
    if (rm) p.items.splice(i, 1); else { const j = up ? i - 1 : i + 1; [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; }
    savePlan(p); review = null; renderBuilder(); return;
  }
  if (t.id === 'bOpen') { $('bPicker').hidden = !$('bPicker').hidden; t.textContent = $('bPicker').hidden ? '+ Ajouter des exercices' : 'Fermer la liste'; if (!$('bPicker').hidden) renderPicker(); return; }
  if (t.id === 'bClear') { if (confirm('Vider la séance ?')) { savePlan({ ...p, items: [], wod: '', warm: '' }); review = null; renderBuilder(); } return; }
  if (t.id === 'bStart') { startPlan(p.items, null); return; }
  if (t.id === 'rApply') { startPlan(applyReview(), review); return; }
  if (t.id === 'rKeep') { startPlan(p.items, { ...review, kept: true }); return; }
});
$('builder').addEventListener('input', e => {
  const f = e.target.dataset.f, row = e.target.closest('.bitem');
  if (f && row) { const p = plan(); p.items[+row.dataset.i][f] = f === 'series' ? +e.target.value || '' : e.target.value; savePlan(p); review = null; $('bCount').textContent = `${p.items.length} exercice${p.items.length > 1 ? 's' : ''} · ${p.items.reduce((s, x) => s + (+x.series || 0), 0)} séries · environ ${estMin(p.items)} min`; $('bReview').innerHTML = ''; return; }
  if (e.target.id === 'bWod') { const p = plan(); p.wod = e.target.value.slice(0, 500); savePlan(p); return; }
  if (e.target.id === 'bWarm') { const p = plan(); p.warm = e.target.value.slice(0, 500); savePlan(p); return; }
  if (e.target.id === 'bSearch') renderPicker();
});

// Analyse : coach IA si disponible, sinon contrôle simple (durée, équilibre, charges manquantes).
// WOD de fin sans IA : 8 à 15 min selon le temps restant, sur la zone la moins travaillée, sans sauts.
function localWod(items, dur, minutes, kind) {
  const min = minutes || Math.max(8, Math.min(15, dur - estMin(items)));
  let z = zoneOf(items.map(x => x.nom + ' ' + (x.muscles_principaux || []).join(' ')).join(' '));
  if (kind === 'Jambes') z = 'haut'; else if (kind === 'Haut du corps') z = 'bas'; else if (kind === 'Cardio' || kind === 'Abdos / gainage') z = 'mixte';
  const mv = (nom, reps, charge, m, s2 = []) => ({ nom, reps, charge, muscles_principaux: m, muscles_secondaires: s2, recherche_video: nom + ' technique' });
  if (z === 'haut') return { format: 'AMRAP', duree_min: min, description: 'Jambes et cardio pour finir sans recharger le haut du corps.', mouvements: [mv('Rameur', '250 m', '', ['quadriceps', 'dorsaux']), mv('Goblet squat', '12', '16 kg', ['quadriceps', 'fessiers']), mv('Relevés de genoux', '10', '', ['abdominaux'])] };
  if (z === 'bas') return { format: 'AMRAP', duree_min: min, description: 'Haut du corps et gainage, les jambes ont déjà donné.', mouvements: [mv('SkiErg', '200 m', '', ['dorsaux', 'triceps']), mv('Pompes', '10', '', ['pectoraux', 'triceps']), mv('Rowing haltère', '10/côté', '16 kg', ['dorsaux', 'haut_du_dos'])] };
  return { format: 'EMOM', duree_min: min, tours: min, travail_s: 60, description: 'Minute impaire : rameur ; minute paire : gainage.', mouvements: [mv('Rameur', '12 cal', '', ['quadriceps', 'dorsaux']), mv('Planche', '40 s', '', ['abdominaux', 'obliques'])] };
}
function localReview(items, dur) {
  const est = estMin(items), push = items.filter(x => (x.muscles_principaux || []).some(m => ['pectoraux', 'deltoides_anterieurs', 'triceps'].includes(m))).length,
    pull = items.filter(x => (x.muscles_principaux || []).some(m => ['dorsaux', 'haut_du_dos', 'biceps', 'deltoides_posterieurs'].includes(m))).length,
    noLoad = items.filter(x => !String(x.charge).trim() && !/cardio|hyrox/i.test(x.g || '')).length, points = [];
  if (est > dur * 1.2) points.push(`Environ ${est} min estimées pour ${dur} min prévues : retire un exercice ou une série.`);
  if (est < dur * 0.6) points.push(`Environ ${est} min estimées pour ${dur} min prévues : tu as de la marge pour un exercice de plus.`);
  if (push >= 2 && pull === 0) points.push('Que de la poussée : ajoute un tirage (rowing, tirage vertical) pour l’équilibre des épaules.');
  if (pull >= 2 && push === 0) points.push('Que du tirage : pense à pousser à la prochaine séance.');
  if (noLoad) points.push(`${noLoad} exercice${noLoad > 1 ? 's' : ''} sans charge : note-la pour suivre ta progression.`);
  return { verdict: points.length ? 'ameliore' : 'valide', local: true, resume: points.length ? 'Contrôle rapide sans IA : quelques points à regarder.' : 'Contrôle rapide sans IA : durée et équilibre corrects.', points,
    exercices: items.map((x, i) => ({ ...x, statut: 'garde', origine: i, raison: '' })), retires: [], wod: localWod(items, dur), wod_pourquoi: 'Finisher calculé sur le temps restant et la zone la moins travaillée.' };
}
$('propose').addEventListener('click', async e => {
  if (pick.type !== 'perso') return;
  e.stopImmediatePropagation();
  const p = plan(), dur = +$('dur').value;
  if (!p.items.length) { $('seanceMsg').className = 'status warn'; $('seanceMsg').textContent = 'Ajoute au moins un exercice.'; return; }
  const btn = $('propose'); btn.disabled = true; $('seanceMsg').className = 'status'; $('seanceMsg').textContent = 'Analyse de ta séance… (15 à 30 s)';
  try {
    await coachGate();
    if (!coachReady) throw new Error(cloud() ? 'coach IA non activé' : 'cloud non connecté');
    const prof = coachProfile();
    const r = await callScript({ action: 'review', plan: p.items.map(({ photo, ...x }) => x), kind: (KIND_OPTS.find(k => k[0] === p.kind) || [])[1], duration: dur, wod: p.wod, warm: p.warm, ask: withLieu($('ask').value.trim()), notes: prof.notes + '\n' + prof.refs });
    if (!r.ok || !r.review) throw new Error(r.error || 'réponse invalide');
    review = r.review; $('seanceMsg').className = 'status ok'; $('seanceMsg').textContent = (review.verdict === 'valide' ? 'Séance validée par le coach' : 'Le coach propose des ajustements') + ' : coche ce que tu gardes.';
  } catch (err) {
    review = localReview(p.items, dur); $('seanceMsg').className = 'status warn'; $('seanceMsg').textContent = 'Coach IA indisponible (' + err.message + ') : contrôle rapide à la place.';
  } finally { btn.disabled = false; }
  renderReview(); $('bReview').scrollIntoView({ behavior: 'smooth', block: 'start' });
}, true);

const ST = { garde: ['✓', 'gardé'], modifie: ['✎', 'modifié'], ajoute: ['＋', 'ajouté'] };
function renderReview() {
  const box = $('bReview'); if (!review) { box.innerHTML = ''; return; }
  const p = plan(), r = review;
  const exs = r.exercices.map((x, i) => {
    const o = x.origine != null ? p.items[x.origine] : null, change = x.statut !== 'garde';
    const diff = x.statut === 'modifie' && o ? `<div class="small muted">Avant : ${esc(o.nom)} · ${esc(o.series)} × ${esc(o.reps)}${o.charge ? ' à ' + esc(o.charge) : ''}</div>` : '';
    return `<label class="ritem ${x.statut}">${change ? `<input type="checkbox" data-rx="${i}" checked>` : '<span class="rcheck">✓</span>'}
      <div class="grow"><b>${esc(x.nom)}</b> <span class="rtag">${ST[x.statut][0]} ${ST[x.statut][1]}</span><div class="small">${esc(x.series)} × ${esc(x.reps)}${x.charge ? ' à <b>' + esc(x.charge) + '</b>' : ''}</div>${diff}${x.raison ? `<div class="small">→ ${esc(x.raison)}</div>` : ''}</div></label>`;
  }).join('');
  const rets = (r.retires || []).map((x, i) => { const o = p.items[x.index]; return o ? `<label class="ritem retire"><input type="checkbox" data-rr="${i}" checked><div class="grow"><b>${esc(o.nom)}</b> <span class="rtag">− retiré</span><div class="small">→ ${esc(x.raison)}</div></div></label>` : ''; }).join('');
  const changes = r.exercices.some(x => x.statut !== 'garde') || (r.retires || []).length;
  box.innerHTML = `<div class="review"><div class="row"><span class="grade ${r.verdict === 'valide' ? 'gA' : 'gC'} big">${r.verdict === 'valide' ? '✓' : '✎'}</span><div class="grow"><b>${r.verdict === 'valide' ? 'Séance validée' : 'Séance à ajuster'}</b><div class="small">${esc(r.resume)}</div></div></div>
    ${(r.points || []).length ? `<ul class="small" style="margin:8px 0;padding-left:18px">${r.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${r.local ? '' : exs + rets}
    ${r.wod ? `<label class="ritem ajoute"><input type="checkbox" data-rwod><div class="grow"><b>Ajouter ce WOD dès maintenant · ${esc(WOD_LABEL[(r.wod.format || '').toUpperCase()] || r.wod.format)} ${esc(r.wod.duree_min || '')} min</b> <span class="rtag">＋ proposé</span>
      <div class="small">${esc(r.wod.description || '')}</div><ul class="small" style="margin:4px 0;padding-left:18px">${(r.wod.mouvements || []).map(m => `<li>${esc(m.reps)} ${esc(m.nom)}${m.charge ? ' · ' + esc(m.charge) : ''}</li>`).join('')}</ul>${r.wod_pourquoi ? `<div class="small">→ ${esc(r.wod_pourquoi)}</div>` : ''}<div class="small muted">Sinon, tu pourras en demander un à la fin, adapté à ce que tu auras fait.</div></div></label>` : ''}
    <div class="row" style="margin-top:10px;flex-wrap:wrap">${changes && !r.local ? '<button class="go grow" id="rApply">Appliquer la sélection et commencer</button><button class="grow" id="rKeep">Garder ma version</button>' : `<button class="go grow" id="rApply">Commencer la séance</button>`}</div></div>`;
}
function applyReview() {
  const p = plan(), r = review;
  if (!r || r.local) return p.items;
  const box = $('bReview'), on = sel => { const el = box.querySelector(sel); return !el || el.checked; };
  const removed = new Set((r.retires || []).filter((x, i) => on(`[data-rr="${i}"]`)).map(x => x.index));
  const out = [], used = new Set();
  r.exercices.forEach((x, i) => {
    const o = x.origine != null ? p.items[x.origine] : null;
    if (x.statut === 'ajoute') { if (on(`[data-rx="${i}"]`)) out.push(x); return; }
    if (x.origine != null) used.add(x.origine);
    out.push(x.statut === 'modifie' && !on(`[data-rx="${i}"]`) && o ? o : (o && o.photo ? { ...x, photo: o.photo, machine: o.machine } : x));
  });
  // Exercices d'origine dont le retrait est refusé (ou oubliés par l'analyse) : remis à leur place.
  p.items.forEach((o, i) => { if (!used.has(i) && !removed.has(i)) out.splice(Math.min(i, out.length), 0, o); });
  return out;
}
function startPlan(items, rev) {
  autoLogPast();
  if (!keepCurrent()) return;
  stashCoach();
  const wodBox = $('bReview').querySelector('[data-rwod]'), wod = rev && rev.wod && (!wodBox || wodBox.checked) ? rev.wod : null;
  const p = plan(), kindLabel = (KIND_OPTS.find(k => k[0] === p.kind) || KIND_OPTS[0])[1];
  const coached = rev && !rev.local && !rev.kept;
  const seance = { titre: 'Ma séance · ' + kindLabel, type: p.kind, objectif: coached ? (rev.verdict === 'valide' ? 'Validée par le coach' : 'Ajustée par le coach') : 'Composée par toi',
    duree_min: +$('dur').value, echauffement: p.warm || '5 min de cardio léger, mobilité des articulations du jour, puis 2 séries de montée en charge sur le premier exercice.',
    exercices: items.map(x => ({ ...x, consigne: x.consigne || '', recherche_video: x.recherche_video || x.nom + ' technique', repos_s: +x.repos_s || 90 })),
    conseils: rev && rev.resume && !rev.local ? rev.resume : '' };
  if (wod) seance.wod = wod; else if (p.wod) seance.echauffement += '\nWOD / cardio prévu : ' + p.wod;
  write(COACH, { seance, source: coached ? 'perso-coach' : 'perso', created: Date.now(), day: isoDay(), done: {}, lieu: lieuState(), ...(p.warm ? { warm: p.warm } : {}) });
  review = null; renderBuilder(); renderSeance();
  $('seanceOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// Photo d'une machine : le coach reconnaît le matériel et ajoute l'exercice avec réglages et charge.
$('bPhoto').onclick = () => $('bPhotoIn').click();
$('bPhotoIn').onchange = async () => {
  const f = $('bPhotoIn').files[0]; $('bPhotoIn').value = ''; if (!f) return;
  const msg = $('bPhotoMsg'); msg.className = 'status'; msg.textContent = 'Reconnaissance de la machine… (10 à 20 s)'; $('bPhoto').disabled = true;
  try {
    const im = await loadImage(f), full = shrink(im, 1024, 0.72), thumb = shrink(im, 480, 0.6);
    await coachGate();
    if (!coachReady) throw new Error(cloud() ? 'coach IA non activé' : 'cloud non connecté');
    const r = await callScript({ action: 'machine', image: full.split(',')[1], mime: 'image/jpeg', ask: $('bSearch').value.trim(), others: plan().items.map(x => x.nom) });
    if (!r.ok || !r.exercice) throw new Error(r.error || 'réponse invalide');
    const x = r.exercice, p = plan();
    p.items.push({ nom: x.nom, g: '', muscles_principaux: x.muscles_principaux || [], muscles_secondaires: x.muscles_secondaires || [], series: x.series || 3, reps: x.reps || '10-12', charge: x.charge || '', repos_s: +x.repos_s || 90, consigne: x.consigne || '', recherche_video: x.recherche_video || '', photo: thumb, machine: r.machine || '' });
    savePlan(p); review = null; $('bSearch').value = ''; renderBuilder();
    msg.className = 'status ok'; msg.textContent = 'Ajouté : ' + x.nom + (r.machine ? ' (' + r.machine + ')' : '') + (r.confiance === 'faible' ? ' · reconnaissance incertaine, vérifie le nom' : '');
  } catch (err) { msg.className = 'status warn'; msg.textContent = 'Échec : ' + err.message + '. Tu peux écrire le nom de la machine dans la recherche.'; }
  finally { $('bPhoto').disabled = false; }
};
typeHooks.push(renderBuilder);
renderBuilder();
