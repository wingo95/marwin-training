// Séance du jour : semaine type (1 muscu + 3 CrossFit), demande, proposition (coach IA ou modèle), affichage.
const COACH = 'marwin.coach', COACH_PROFILE = 'marwin.coachProfile';
const DEFAULT_PROFILE = { refs: 'Développé couché : 3 × 8 à 70 kg\nSquat : 3 × 8 à 87,5 kg\nTractions : assistées', notes: 'Salle complète (barres, haltères, kettlebells, poulies, rameur, vélo).' };
const coachProfile = () => ({ ...DEFAULT_PROFILE, ...read(COACH_PROFILE, {}) });
let coachReady = null, pick = { type: null, focus: new Set() };
const typeHooks = [];

const TYPE_LOG = { crossfit: 'CrossFit', muscu: 'Muscu', hyrox: 'HYROX', prepa: 'Prépa HYROX' };
function kindOf(k) {
  const a = k.slice(13);
  if (/prépa hyrox/i.test(a)) return 'prepa';
  if (/hyrox/i.test(a)) return 'hyrox';
  if (/muscu/i.test(a)) return 'muscu';
  if (/crossfit|séance [a-d]/i.test(a)) return 'crossfit';
  if (/padel/i.test(a)) return 'padel';
  if (/course/i.test(a)) return 'course';
  return 'autre';
}
const KIND_ABBR = { crossfit: 'CF', muscu: 'MU', hyrox: 'HX', prepa: 'PH', padel: 'PA', course: 'CO', autre: '✓' };
function weekDone() {
  const mon = isoDay(mondayOf(new Date())), out = { muscu: 0, crossfit: 0, hyrox: 0, prepa: 0, autres: 0 };
  for (const k of Object.keys(logs())) {
    if (k.slice(0, 10) < mon) continue;
    const t = kindOf(k); if (t in out) out[t]++; else out.autres++;
  }
  return out;
}
function prepaStart() { return settings().prepaStart || ''; }
function prepaIndex() { return Object.keys(logs()).filter(k => kindOf(k) === 'prepa' && k.slice(0, 10) >= prepaStart()).length; }
function renderPrepaInfo() {
  const el = $('prepaInfo'); el.hidden = pick.type !== 'prepa';
  const i = prepaIndex(), done = i >= 36, s = prepaSession(Math.min(i, 35));
  const kinds = ['Course', 'Force + stations', 'Simulation / metcon'];
  el.innerHTML = done ? '<b>Programme terminé (36/36).</b> Recommence-le dans Suivi → Réglages, ou continue avec des HYROX metcon.'
    : `<b>Semaine ${s.prepa.semaine}/12 · phase ${s.prepa.phase}</b><br>Prochaine séance : ${s.prepa.seance}/3 · ${kinds[s.prepa.seance - 1]} (${i} séance${i > 1 ? 's' : ''} faite${i > 1 ? 's' : ''} sur 36)<div class="prog"><i style="width:${i / 36 * 100}%"></i></div>`;
  if ($('prepaState')) $('prepaState').textContent = done ? 'Programme terminé.' : `Semaine ${s.prepa.semaine}/12, séance ${s.prepa.seance}/3 · ${i}/36 séances faites` + (prepaStart() ? ' depuis le ' + prepaStart().split('-').reverse().join('/') : '') + '.';
}
let weekOffset = 0, selDay = null;
const DAY_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
function shownMonday() { const m = mondayOf(new Date()); m.setDate(m.getDate() + 7 * weekOffset); return m; }
function renderWeek() {
  const mon = shownMonday(), all = Object.keys(logs());
  let n = 0;
  $('weekTitle').textContent = weekOffset === 0 ? 'Cette semaine' : weekOffset === -1 ? 'Semaine dernière' : 'Semaine du ' + mon.getDate() + '/' + pad(mon.getMonth() + 1);
  $('wNext').disabled = weekOffset >= 0;
  $('week').innerHTML = DAY_SHORT.map((nm, d) => {
    const day = new Date(mon); day.setDate(mon.getDate() + d);
    const iso = isoDay(day), ks = all.filter(k => k.slice(0, 10) === iso); n += ks.length;
    return `<div class="day${ks.length ? ' done' : ''}${iso === isoDay() ? ' today' : ''}${iso === selDay ? ' sel' : ''}" data-day="${iso}"><b>${nm}</b>${ks.map(k => KIND_ABBR[kindOf(k)]).join(' ')}</div>`;
  }).join('');
  $('weekCount').textContent = n + ' séance' + (n > 1 ? 's' : '') + ' ';
  renderDayPanel();
  if (!pick.type) setType(settings().lastType || 'crossfit');
  renderPrepaInfo();
  if (window.renderWeekPlan) renderWeekPlan();
}
function setType(t) {
  pick.type = t; setSetting('lastType', t);
  document.querySelectorAll('.type').forEach(b => b.classList.toggle('on', b.dataset.type === t));
  renderPrepaInfo(); typeHooks.forEach(f => f(t));
}
document.querySelectorAll('.type').forEach(b => b.onclick = () => setType(b.dataset.type));
$('focus').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  pick.focus.has(b.dataset.f) ? pick.focus.delete(b.dataset.f) : pick.focus.add(b.dataset.f);
  b.classList.toggle('on');
});

async function checkCoach() {
  if (!cloud()) { coachReady = false; return false; }
  try { const r = await callScript({ action: 'coachStatus' }); coachReady = !!(r.ok && r.hasKey === true); }
  catch { coachReady = null; }
  return coachReady;
}
function templateFor(type) {
  if (type !== 'prepa' && typeof lieuState === 'function' && lieuState().lieu !== 'salle') return homeSession(type);
  if (type === 'muscu') return TEMPLATES.muscu;
  if (type === 'prepa') return prepaSession(Math.min(prepaIndex(), 35));
  if (type === 'hyrox') return TEMPLATES.hyrox[Object.keys(logs()).filter(k => kindOf(k) === 'hyrox').length % TEMPLATES.hyrox.length];
  return TEMPLATES.crossfit[weekDone().crossfit % 3];
}
function planSummary(p) {
  return p.titre + ' — ' + (p.objectif || '') + '\n' + (p.exercices || []).map(x => '- ' + x.nom + ' : ' + x.series + ' × ' + x.reps + (x.charge ? ' à ' + x.charge : '') + (x.repos_s ? ', repos ' + x.repos_s + ' s' : '')).join('\n') +
    (p.wod ? '\nWOD ' + p.wod.format + ' ' + (p.wod.duree_min || '') + ' min : ' + p.wod.description + ' ' + p.wod.mouvements.map(m => m.reps + ' ' + m.nom + ' (' + m.charge + ')').join(', ') : '');
}
$('propose').onclick = async () => {
  autoLogPast();
  if (!keepCurrent()) return;
  const type = pick.type || 'crossfit', btn = $('propose');
  btn.disabled = true; $('seanceMsg').className = 'status'; $('seanceMsg').textContent = 'Préparation de ta séance…';
  let seance = null, source = 'modele', note = '';
  try {
    await coachGate();
    if (coachReady) {
      $('seanceMsg').textContent = 'Claude prépare ta séance… (20 à 40 s)';
      const p = coachProfile();
      const plan = type === 'prepa' ? templateFor('prepa') : null;
      const r = await callScript({ action: 'coach', type, focus: [...pick.focus], ask: withLieu($('ask').value.trim()), duration: Number($('dur').value), refs: p.refs, notes: p.notes, week: weekDone(), today: isoDay(), ...(plan ? { prepa: plan.prepa, plan: planSummary(plan) } : {}) });
      if (r.ok && r.seance) { seance = { ...r.seance, type, ...(plan ? { prepa: plan.prepa } : {}) }; source = 'coach'; }
      else note = r.error === 'need_key' ? 'Coach IA sans clé : séance type proposée.' : 'Coach IA indisponible (' + (r.error || 'erreur') + ') : séance type proposée.';
    } else note = cloud() ? 'Coach IA pas encore activé : séance type proposée.' : 'Cloud non connecté : séance type proposée.';
  } catch (err) { note = 'Coach IA injoignable (' + err.message + ') : séance type proposée.'; }
  if (!seance) seance = JSON.parse(JSON.stringify(templateFor(type)));
  if (type === 'prepa' && !prepaStart()) setSetting('prepaStart', isoDay());
  stashCoach();
  write(COACH, { seance, source, created: Date.now(), day: isoDay(), done: {}, lieu: lieuState() });
  renderSeance();
  $('seanceMsg').className = 'status ' + (source === 'coach' ? 'ok' : 'warn');
  $('seanceMsg').textContent = source === 'coach' ? 'Séance prête. Elle reste disponible hors connexion.' : note;
  btn.disabled = false;
  $('seanceOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const WOD_LABEL = { AMRAP: 'AMRAP', EMOM: 'EMOM', FOR_TIME: 'For time', TABATA: 'Tabata', INTERVALLES: 'Intervalles' };
function wodTimer(w) {
  const f = (w.format || '').toUpperCase();
  if (f === 'AMRAP') return ['minuteur', { min: Number(w.duree_min) || 12 }];
  if (f === 'EMOM') return ['emom', { every: Number(w.travail_s) || 60, rounds: Number(w.tours) || Number(w.duree_min) || 10 }];
  if (f === 'TABATA' || f === 'INTERVALLES') return ['tabata', { work: Number(w.travail_s) || 20, rest: Number(w.repos_s) || 10, rounds: Number(w.tours) || 8 }];
  return ['chrono', { cap: Number(w.cap_min) || Number(w.duree_min) || 0 }];
}
const ALT_REASONS = ['Machine prise', 'Douleur ou gêne', 'Pas le matériel', 'Trop dur', 'Trop facile'];
const ALT_LOCAL = {
  pectoraux: ['Développé couché haltères', 'Développé incliné haltères', 'Pompes lestées', 'Écarté à la poulie vis-à-vis', 'Chest press machine'],
  dorsaux: ['Tirage vertical prise neutre', 'Tractions assistées', 'Rowing haltère un bras', 'Pull-over à la poulie', 'Rowing machine assis'],
  haut_du_dos: ['Rowing poitrine appuyée haltères', 'Face pull à la poulie', 'Rowing câble assis prise large', 'Oiseau haltères'],
  deltoides_anterieurs: ['Développé militaire haltères assis', 'Développé Arnold', 'Shoulder press machine', 'Landmine press'],
  deltoides_lateraux: ['Élévations latérales à la poulie', 'Élévations latérales haltères', 'Tirage menton prise large à la poulie'],
  deltoides_posterieurs: ['Face pull à la poulie', 'Oiseau haltères', 'Reverse fly machine'],
  biceps: ['Curl haltères incliné', 'Curl marteau', 'Curl poulie basse', 'Curl pupitre machine'],
  triceps: ['Extension triceps poulie corde', 'Barre au front EZ', 'Dips sur banc', 'Extension nuque haltère'],
  quadriceps: ['Presse à cuisses', 'Goblet squat', 'Fentes bulgares haltères', 'Hack squat machine', 'Leg extension'],
  ischios: ['Soulevé de terre roumain haltères', 'Leg curl allongé', 'Hip thrust', 'Good morning barre légère'],
  fessiers: ['Hip thrust', 'Fentes marchées haltères', 'Step-up sur box', 'Kickback poulie'],
  trapezes: ['Shrugs haltères', 'Shrugs à la machine', 'Farmer walk'],
  abdominaux: ['Relevés de genoux suspendu', 'Crunch poulie haute', 'Planche lestée', 'Dead bug'],
  obliques: ['Pallof press', 'Woodchop poulie', 'Planche latérale'],
  lombaires: ['Extension lombaire au banc', 'Bird dog', 'Good morning poids du corps'],
  mollets: ['Mollets debout à la machine', 'Mollets assis', 'Mollets à la presse'],
  adducteurs: ['Machine adducteurs', 'Squat sumo goblet', 'Copenhagen plank'],
  avant_bras: ['Farmer walk', 'Curl poignets haltère', 'Suspension à la barre']
};
function localAlt(x, refused) {
  const pool = ALT_LOCAL[(x.muscles_principaux || [])[0]] || [], bad = new Set([x.nom, ...refused].map(n => n.toLowerCase()));
  const nom = pool.find(n => !bad.has(n.toLowerCase()));
  if (!nom) return null;
  return { ...x, nom, charge: 'à ajuster (2 reps en réserve)', consigne: 'Alternative hors ligne : mêmes séries et répétitions, choisis une charge qui laisse 2 reps en réserve.', recherche_video: nom + ' technique', pourquoi: 'Même groupe musculaire, proposé sans IA.' };
}
function exCard(x, i, done, prevSup, saved) {
  const video = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.recherche_video || x.nom + ' technique');
  const note = (saved.notes || {})[i], orig = (saved.orig || {})[i];
  return `<article class="ex${x.superset_avec_suivant || prevSup ? ' superset' : ''}${done ? ' done' : ''}" data-i="${i}">
    <div class="exhead"><span class="num">${i + 1}</span><div><b>${esc(x.nom)}</b>${x.superset_avec_suivant ? '<span class="tag">enchaîné avec le suivant</span>' : ''}
    <div class="dose"><span>${esc(x.series)} × ${esc(x.reps)}</span><span class="load">${esc(x.charge)}</span>${x.repos_s ? '<span>repos ' + mmss(x.repos_s) + '</span>' : ''}</div>
    ${orig ? (x.ajuste ? `<div class="was">Ajusté par toi · prévu : « ${esc(orig.nom)} » ${esc(orig.series)} × ${esc(orig.reps)}${orig.charge ? ' à ' + esc(orig.charge) : ''} · <a href="#" data-undo="${i}">revenir</a></div>` : `<div class="was">Remplace « ${esc(orig.nom)} »${x.pourquoi ? ' : ' + esc(x.pourquoi) : ''} · <a href="#" data-undo="${i}">revenir</a></div>`) : (x.ajoute ? `<div class="was">Ajouté par toi · <a href="#" data-exdel="${i}">retirer</a></div>` : '')}</div></div>
    ${x.photo ? `<img class="exphoto" src="${esc(x.photo)}" alt="${esc(x.machine || x.nom)}">` : ''}
    ${(x.muscles_principaux || []).length || (x.muscles_secondaires || []).length ? `<div class="exbody">${muscleMap(x.muscles_principaux || [], x.muscles_secondaires || [])}<div>${muscleLegend(x.muscles_principaux || [], x.muscles_secondaires || [])}<p class="tipx">${esc(x.consigne || '')}</p></div></div>` : (x.consigne ? `<p class="tipx">${esc(x.consigne)}</p>` : '')}
    ${note ? `<div class="exnote">✎ ${esc(note)}</div>` : ''}
    <div class="exact">${x.repos_s ? `<button data-rest="${x.repos_s}">⏱ Repos ${mmss(x.repos_s)}</button>` : ''}<a class="demo" href="${video}" target="_blank" rel="noopener">▶ Démo</a>
    <button data-adj="${i}">✎ Ajuster</button><button data-note="${i}">✎ Note</button><button data-alt="${i}">⇄ Alternative</button>
    <label class="check"><input type="checkbox" data-done="${i}"${done ? ' checked' : ''}> Fait</label></div>
    <div class="sets" data-sets="${i}">${Array.from({ length: setCount(x) }, (_, k) => `<button class="set${k < (done ? setCount(x) : (saved.sets || {})[i] || 0) ? ' on' : ''}" data-set="${i}:${k}"><b>${k + 1}</b><small>${esc(x.reps)}</small></button>`).join('')}</div>
    <div class="slot"></div></article>`;
}
const FIN_MIN = [['', 'Auto'], ['6', '6 min'], ['10', '10 min'], ['15', '15 min']];
const FIN_KIND = ['Le coach choisit', 'Cardio', 'Abdos / gainage', 'Jambes', 'Haut du corps'];
function finCard(other) {
  return `<div class="card" id="finCard"><b>${other ? 'Autre WOD' : 'Envie d’un WOD pour finir ?'}</b><p class="small muted" style="margin:4px 0 8px">Le coach l’adapte à ce que tu as réellement fait (séries cochées, notes).</p>
    <div class="chips">${FIN_MIN.map(([v, l], k) => `<button class="chip${k ? '' : ' on'}" data-fmin="${v}">${l}</button>`).join('')}</div>
    <div class="chips" style="margin-top:6px">${FIN_KIND.map((l, k) => `<button class="chip${k ? '' : ' on'}" data-fkind="${esc(l)}">${esc(l)}</button>`).join('')}</div>
    <button class="go" id="finGo" style="width:100%;margin-top:10px">Proposer un WOD adapté</button><p class="status" id="finMsg" role="status"></p>
    <button id="finOwn" style="width:100%;margin-top:4px">✍️ J’écris mon WOD</button><div id="finOwnSlot"></div></div>`;
}
const coachStarted = c => !!c && (Object.values(c.done || {}).some(Boolean) || Object.values(c.sets || {}).some(v => v > 0));
// Séance terminée : notée depuis l'app, ou une entrée du journal de ce jour reprend son titre et a été écrite après sa création.
function coachFinished(c) {
  if (!c || !c.seance) return false;
  if (c.logged || c.autoLogged) return true;
  if (c.day < isoDay() && coachStarted(c) && Object.keys(logs()).some(k => k.slice(0, 10) === c.day)) return true;
  const t = String(c.seance.titre || '').trim();
  return Object.entries(logs()).some(([k, e]) => k.slice(0, 10) === c.day && ((t && String(e.result || '').trim().startsWith(t)) || (coachStarted(c) && e.updated && c.created && e.updated >= c.created)));
}
function renderSeance() {
  const saved = read(COACH, null);
  // Séance préparée un jour passé mais pas encore commencée : c'est celle d'aujourd'hui.
  if (saved && saved.seance && saved.day && saved.day < isoDay() && !coachStarted(saved) && !saved.logged) { saved.day = isoDay(); writeRaw(COACH, saved); }
  const prev = window.prevBar ? prevBar() : '';
  if (!saved || !saved.seance || coachFinished(saved)) { $('seanceOut').innerHTML = prev; return; }
  const s = saved.seance, done = saved.done || {};
  let h = `<div class="card"><h2 style="margin:0">${esc(s.titre)}</h2><p class="small muted" style="margin:4px 0 0">${esc(s.objectif || '')}${s.duree_min ? ' · ' + s.duree_min + ' min' : ''} · ${saved.source === 'coach' ? 'proposée par Claude' : saved.source === 'perso-coach' || saved.source === 'perso' ? 'ta séance' : 'séance type'}${saved.lieu && saved.lieu.lieu !== 'salle' && typeof lieuLabel === 'function' ? ' · ' + lieuLabel(saved.lieu) : ''}${saved.day && saved.day !== isoDay() ? ' · du ' + dayLabel(saved.day).toLowerCase() : ''}</p>`;
  const warm = saved.warm || s.echauffement || '';
  h += `<div class="warm"><div class="row" style="align-items:flex-start"><div class="grow"><b>Échauffement${saved.warm ? ' fait' : ''}.</b> ${esc(warm) || '<span class="muted">non noté</span>'}</div><button class="mini" id="warmEdit">✎</button></div><div class="warmedit" id="warmBox" hidden><textarea id="warmText" rows="2" placeholder="Ce que tu as fait comme échauffement">${esc(saved.warm || '')}</textarea><button class="go" id="warmSave" style="width:100%;margin-top:6px">Enregistrer l’échauffement</button></div></div>`;
  h += '</div>';
  (s.exercices || []).forEach((x, i) => { h += exCard(x, i, done[i], i > 0 && s.exercices[i - 1].superset_avec_suivant, saved); });
  if ((saved.skipped || []).length) h += `<p class="small muted" style="margin:0 0 8px">Pas fait : ${saved.skipped.map((x, j) => `${esc(x.nom)} (<a href="#" data-unskip="${j}">remettre</a>)`).join(', ')}</p>`;
  h += '<button id="exAdd" style="width:100%;margin:0 0 12px">+ Ajouter un exercice que j’ai fait</button><div id="exAddSlot"></div>';
  if (s.wod && s.wod.mouvements && s.wod.mouvements.length) {
    const [m, c] = wodTimer(s.wod), w = s.wod;
    const lab = (WOD_LABEL[(w.format || '').toUpperCase()] || w.format || 'WOD') + (w.duree_min ? ' ' + w.duree_min + ' min' : '');
    h += `<div class="wod"><h3>WOD · ${esc(lab)}</h3><p class="small" style="margin:0 0 6px;color:#cfe0d6">${esc(w.description || '')}</p><ul style="padding-left:18px;margin:6px 0">` +
      w.mouvements.map(mv => `<li><b>${esc(mv.reps)}</b> ${esc(mv.nom)} — <span style="color:var(--lime)">${esc(mv.charge || '')}</span> <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(mv.recherche_video || mv.nom)}" target="_blank" rel="noopener" style="color:#fff">▶</a></li>`).join('') +
      `</ul><div style="background:#fff;border-radius:12px;padding:8px;margin-top:8px">${muscleMap([...new Set(w.mouvements.flatMap(x => x.muscles_principaux || []))], [...new Set(w.mouvements.flatMap(x => x.muscles_secondaires || []))])}</div>
      ${saved.wodWhy ? `<p class="small" style="margin:8px 0 0;color:#cfe0d6">→ ${esc(saved.wodWhy)}</p>` : ''}
      <button class="go" data-wod='${esc(JSON.stringify([m, c]))}'>⏱ Lancer le chrono ${esc(MODE_NAMES[m])}</button>
      <div class="row" style="margin-top:8px"><button class="grow" id="wodAdj">✎ Ajuster</button><button class="grow" id="finOther">↻ Autre WOD</button><button class="grow" id="finDrop">✕ Retirer</button></div><div id="wodAdjSlot"></div><div id="finBoxSlot"></div></div>`;
  } else h += finCard();
  if (s.retour_au_calme) h += `<div class="warm"><b>Retour au calme.</b> ${esc(s.retour_au_calme)}</div>`;
  if (s.conseils) h += `<p class="small muted">${esc(s.conseils)}</p>`;
  h += `<div class="card"><label class="small muted" for="sessNote"><b>Note de séance</b> (ressenti, douleur, matériel…)</label><textarea id="sessNote" rows="2" style="margin-top:6px" placeholder="Ex. épaule gauche raide sur le développé, salle bondée">${esc(saved.note || '')}</textarea></div>`;
  h += '<button class="dark" id="finish" style="width:100%;padding:14px;margin-top:6px">Séance terminée → noter</button>';
  $('seanceOut').innerHTML = prev + h;
}
$('seanceOut').addEventListener('click', async e => {
  const t = e.target;
  const fm = t.closest('[data-fmin]'), fk = t.closest('[data-fkind]');
  if (fm || fk) { const el = fm || fk; el.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el)); return; }
  if (t.id === 'finDrop') { updateCoach(sv => { delete sv.seance.wod; delete sv.wodWhy; }); renderSeance(); return; }
  if (t.id === 'finOther') { $('finBoxSlot').innerHTML = finCard(true); return; }
  if (t.id !== 'finGo') return;
  const box = $('finCard'), minutes = +(box.querySelector('[data-fmin].on') || {}).dataset?.fmin || 0, kind = (box.querySelector('[data-fkind].on') || {}).dataset?.fkind || '';
  const saved = read(COACH, null); if (!saved) return;
  const elapsed = saved.created ? Math.round((Date.now() - saved.created) / 60000) : 0, left = Math.max(6, Math.min(20, (saved.seance.duree_min || 60) - elapsed));
  t.disabled = true; $('finMsg').className = 'status'; $('finMsg').textContent = 'Le coach adapte ton WOD… (10 à 20 s)';
  let wod = null, why = '', note = '';
  try {
    if (await coachGate()) {
      const r = await callScript({ action: 'finisher', lines: sessionLines(saved), minutes, left, kind: kind === FIN_KIND[0] ? '' : kind, ask: withLieu(saved.note || '', saved.lieu) });
      if (r.ok && r.wod) { wod = r.wod; why = r.pourquoi || ''; } else note = r.error || 'erreur';
    } else note = cloud() ? 'coach IA non activé' : 'cloud non connecté';
  } catch (err) { note = err.message; }
  if (!wod) { wod = localWod(saved.seance.exercices || [], saved.seance.duree_min || 60, minutes || left, kind); why = 'WOD simple proposé sans IA (' + note + ').'; }
  updateCoach(sv => { sv.seance.wod = wod; sv.wodWhy = why; });
  renderSeance();
  const w = document.querySelector('#seanceOut .wod'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('seanceOut').addEventListener('click', e => {
  const r = e.target.closest('[data-rest]');
  if (r) { unlockAudio(); startRest(Number(r.dataset.rest)); return; }
  const w = e.target.closest('[data-wod]');
  if (w) { const [m, c] = JSON.parse(w.dataset.wod); timerReset(); T.mode = m; T.cfg[m] = { ...T.cfg[m], ...c }; saveT(); goTab('chrono'); return; }
  if (e.target.id === 'finish') {
    const saved = read(COACH, null), s = saved.seance, lines = sessionLines(saved);
    if (s.wod) lines.push('WOD ' + (WOD_LABEL[(s.wod.format || '').toUpperCase()] || s.wod.format || '') + (s.wod.duree_min ? ' ' + s.wod.duree_min + ' min' : '') + ' : ' + (s.wod.mouvements || []).map(m => [m.reps, m.nom, m.charge ? '(' + m.charge + ')' : ''].filter(Boolean).join(' ')).join(', ') + (s.wod.ajuste ? ' [ajusté]' : '') + ' — score = ');
    const laps = T.run && T.run.mode === 'chrono' && T.run.laps && T.run.laps.length ? T.run.laps : null;
    if (laps) lines.push('Splits : ' + laps.map((t, i) => (i + 1) + ') ' + mmss(t - (laps[i - 1] || 0))).join(', ') + ' · total ' + mmss(laps[laps.length - 1]));
    openLog({ type: TYPE_LOG[s.type] || 'CrossFit', text: s.titre + '\n' + lines.join('\n') });
  }
});
const setCount = x => Math.max(1, Math.min(12, parseInt(x.series, 10) || 1));
function sessionLines(saved) {
  const s = saved.seance, done = saved.done || {}, sets = saved.sets || {}, notes = saved.notes || {}, orig = saved.orig || {};
  const lines = (s.exercices || []).map((x, i) => { const n = setCount(x), k = done[i] ? n : (sets[i] || 0);
    return (k >= n ? '✓ ' : '') + x.nom + ' : ' + x.series + ' × ' + x.reps + (x.charge ? ' à ' + x.charge : '') + (k && k < n ? ' (' + k + '/' + n + ' séries)' : '') + (orig[i] ? ' (au lieu de ' + orig[i].nom + ')' : '') + (notes[i] ? ' — note : ' + notes[i] : ''); });
  if ((saved.skipped || []).length) lines.push('Pas fait : ' + saved.skipped.map(x => x.nom).join(', '));
  if (saved.warm) lines.unshift('Échauffement : ' + saved.warm);
  if (saved.note) lines.push('Note : ' + saved.note);
  return lines;
}
// Séance d'un jour passé, commencée (séries ou exercices cochés) mais jamais notée : enregistrée automatiquement.
function autoLogPast() {
  const c = read(COACH, null);
  if (!c || !c.seance || !c.day || c.day >= isoDay() || c.autoLogged) return;
  const started = Object.values(c.done || {}).some(Boolean) || Object.values(c.sets || {}).some(v => v > 0);
  if (!started || Object.keys(logs()).some(k => k.slice(0, 10) === c.day)) return;
  const type = TYPE_LOG[c.seance.type] || 'CrossFit';
  saveEntry(c.day + ' / ' + type, { rating: '?', result: c.seance.titre + '\n' + sessionLines(c).join('\n') + '\n(noté automatiquement : ajoute la difficulté)' });
  c.autoLogged = true; writeRaw(COACH, c);
}
function slotOf(i) { return document.querySelector(`.ex[data-i="${i}"] .slot`); }
function updateCoach(fn) { const saved = read(COACH, null); if (!saved) return; fn(saved); write(COACH, saved); }
$('seanceOut').addEventListener('click', async e => {
  const n = e.target.closest('[data-note]'), a = e.target.closest('[data-alt]'), u = e.target.closest('[data-undo]');
  if (n) {
    const i = n.dataset.note, slot = slotOf(i), cur = (read(COACH, {}).notes || {})[i] || '';
    if (slot.innerHTML) { slot.innerHTML = ''; return; }
    slot.innerHTML = `<div class="altbox"><textarea rows="2" placeholder="Ex. 3e série à 65 kg, coude qui tire">${esc(cur)}</textarea><div class="row" style="margin-top:6px"><button class="go" data-notesave="${i}">Enregistrer</button>${cur ? `<button class="danger" data-notedel="${i}">Effacer</button>` : ''}</div></div>`;
    slot.querySelector('textarea').focus(); return;
  }
  const ns = e.target.closest('[data-notesave]'), nd = e.target.closest('[data-notedel]');
  if (ns || nd) {
    const i = (ns || nd).dataset[ns ? 'notesave' : 'notedel'], v = ns ? slotOf(i).querySelector('textarea').value.trim().slice(0, 400) : '';
    updateCoach(sv => { sv.notes = { ...(sv.notes || {}) }; if (v) sv.notes[i] = v; else delete sv.notes[i]; });
    renderSeance(); return;
  }
  if (a) {
    const i = a.dataset.alt, slot = slotOf(i);
    if (slot.innerHTML) { slot.innerHTML = ''; return; }
    slot.innerHTML = `<div class="altbox"><b class="small">Pourquoi changer ?</b><div class="chips" style="margin-top:6px">${ALT_REASONS.map((r, k) => `<button class="chip${k ? '' : ' on'}" data-reason="${esc(r)}">${esc(r)}</button>`).join('')}</div>
      <textarea rows="1" placeholder="Précision facultative : ex. pas de banc libre"></textarea><button class="go" data-altgo="${i}" style="width:100%;margin-top:8px">Trouver une alternative</button><p class="status small"></p></div>`;
    return;
  }
  const rb = e.target.closest('[data-reason]');
  if (rb) { rb.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === rb)); return; }
  const go = e.target.closest('[data-altgo]');
  if (go) {
    const i = +go.dataset.altgo, slot = slotOf(i), msg = slot.querySelector('.status');
    const saved = read(COACH, null), x = saved.seance.exercices[i];
    const reason = (slot.querySelector('.chip.on') || {}).dataset?.reason || '', ask = slot.querySelector('textarea').value.trim();
    const refused = [...((saved.refused || {})[i] || []), x.nom];
    go.disabled = true; msg.className = 'status small'; msg.textContent = 'Recherche d’une alternative… (5 à 15 s)';
    let alt = null, note = '';
    try {
      await coachGate();
      if (coachReady) {
        const p = coachProfile();
        const r = await callScript({ action: 'alt', exercise: x, reason, ask: withLieu(ask, saved.lieu), others: saved.seance.exercices.map(e => e.nom), refused, notes: p.notes + '\n' + p.refs });
        if (r.ok && r.exercice) alt = { ...r.exercice, superset_avec_suivant: !!x.superset_avec_suivant }; else note = r.error || 'erreur';
      } else note = 'coach IA non disponible';
    } catch (err) { note = err.message; }
    if (!alt) alt = localAlt(x, refused);
    if (!alt) { msg.className = 'status small warn'; msg.textContent = 'Aucune alternative trouvée (' + note + ').'; go.disabled = false; return; }
    updateCoach(sv => {
      sv.orig = { ...(sv.orig || {}) }; if (!sv.orig[i]) sv.orig[i] = x;
      sv.refused = { ...(sv.refused || {}) }; sv.refused[i] = refused;
      sv.seance.exercices[i] = alt;
      if (sv.done) delete sv.done[i];
    });
    renderSeance();
    const card = document.querySelector(`.ex[data-i="${i}"]`); if (card) { card.classList.add('flash'); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return;
  }
  if (u) {
    e.preventDefault(); const i = u.dataset.undo;
    updateCoach(sv => { if (sv.orig && sv.orig[i]) { sv.seance.exercices[i] = sv.orig[i]; delete sv.orig[i]; if (sv.refused) delete sv.refused[i]; } });
    renderSeance();
  }
});
$('seanceOut').addEventListener('click', e => {
  if (e.target.id === 'warmEdit') { $('warmBox').hidden = !$('warmBox').hidden; if (!$('warmBox').hidden) $('warmText').focus(); }
  if (e.target.id === 'warmSave') { const v = $('warmText').value.trim().slice(0, 500); updateCoach(sv => { if (v) sv.warm = v; else delete sv.warm; }); renderSeance(); }
});
$('seanceOut').addEventListener('input', e => { if (e.target.id === 'sessNote') updateCoach(sv => { sv.note = e.target.value.slice(0, 600); }); });
function paintSets(i, k, n) {
  document.querySelectorAll(`[data-sets="${i}"] .set`).forEach((b, j) => b.classList.toggle('on', j < k));
  const card = document.querySelector(`.ex[data-i="${i}"]`); if (!card) return;
  card.classList.toggle('done', k >= n); const cb = card.querySelector('[data-done]'); if (cb) cb.checked = k >= n;
}
$('seanceOut').addEventListener('click', e => {
  const b = e.target.closest('[data-set]'); if (!b) return;
  const [i, k] = b.dataset.set.split(':').map(Number), saved = read(COACH, null); if (!saved) return;
  const x = saved.seance.exercices[i], n = setCount(x), cur = saved.done && saved.done[i] ? n : (saved.sets || {})[i] || 0;
  const next = k < cur ? k : k + 1;
  if (saved.day < isoDay() && !saved.logged && !saved.autoLogged) saved.day = isoDay();
  saved.sets = { ...(saved.sets || {}), [i]: next }; saved.done = { ...(saved.done || {}), [i]: next >= n }; write(COACH, saved);
  paintSets(i, next, n);
  if (next <= cur) return;
  const last = i === saved.seance.exercices.length - 1 && next >= n;
  if (x.superset_avec_suivant) return;
  if (!last && +x.repos_s > 0) startRest(+x.repos_s);
});
$('seanceOut').addEventListener('change', e => {
  const i = e.target.dataset.done; if (i === undefined) return;
  const saved = read(COACH, null), n = setCount(saved.seance.exercices[i]);
  if (saved.day < isoDay() && !saved.logged && !saved.autoLogged) saved.day = isoDay();
  saved.done = { ...(saved.done || {}), [i]: e.target.checked }; saved.sets = { ...(saved.sets || {}), [i]: e.target.checked ? n : 0 }; write(COACH, saved);
  paintSets(+i, e.target.checked ? n : 0, n);
});
// Détail d'un jour : séances notées (modifier / supprimer), séance prévue, ajout pour ce jour.
const LOG_TYPES = { crossfit: 'CrossFit', muscu: 'Muscu', hyrox: 'HYROX', perso: 'Muscu' };
function renderDayPanel() {
  const box = $('dayPanel');
  if (!selDay) { box.hidden = true; return; }
  const ks = Object.keys(logs()).filter(k => k.slice(0, 10) === selDay).sort(), L = logs();
  const plan = window.plannedFor ? plannedFor(selDay) : null, c = read(COACH, null);
  box.hidden = false;
  box.innerHTML = `<div class="row"><b class="grow">${esc(dayLabel(selDay))}</b><button class="mini" id="dayClose" aria-label="Fermer">✕</button></div>
    ${plan ? `<p class="small" style="margin:6px 0 0">Prévu : <b>${esc(plan.titre)}</b></p>` : ''}
    ${ks.length ? ks.map(k => `<div class="entry"><b>${esc(k.slice(13))}</b> <span class="muted small">difficulté ${esc(L[k].rating)}/10</span><div class="small" style="white-space:pre-line">${esc(L[k].result)}</div>
      <div class="row" style="margin-top:6px"><button data-dedit="${esc(k)}" style="padding:5px 10px">Modifier</button><button class="danger" data-ddel="${esc(k)}" style="padding:5px 10px">Supprimer</button></div></div>`).join('')
      : `<p class="small muted" style="margin:6px 0 0">${selDay > isoDay() ? 'Jour à venir.' : 'Rien de noté ce jour-là.'}</p>`}
    ${c && c.day === selDay && c.seance ? `<button id="dayOpen" style="width:100%;margin-top:8px">${selDay === isoDay() ? 'Voir ma séance du jour' : 'Voir la séance de ce jour-là'}</button>` : ''}
    ${selDay <= isoDay() ? `<button class="go" id="dayAdd" style="width:100%;margin-top:8px">+ Noter une séance pour ce jour</button>` : ''}`;
}
$('week').addEventListener('click', e => { const d = e.target.closest('[data-day]'); if (!d) return; selDay = selDay === d.dataset.day ? null : d.dataset.day; renderWeek(); });
$('wPrev').onclick = () => { weekOffset--; selDay = null; renderWeek(); };
$('wNext').onclick = () => { if (weekOffset < 0) { weekOffset++; selDay = null; renderWeek(); } };
$('dayPanel').addEventListener('click', e => {
  const t = e.target, ed = t.closest('[data-dedit]'), del = t.closest('[data-ddel]');
  if (t.id === 'dayClose') { selDay = null; renderWeek(); return; }
  if (ed) { const k = ed.dataset.dedit, en = logs()[k]; openLog({ key: k, day: k.slice(0, 10), type: k.slice(13).replace(/ \d+$/, ''), text: en.result, rating: en.rating }); return; }
  if (del && confirm('Supprimer cette séance ?')) { saveEntry(del.dataset.ddel, null); renderWeek(); if (window.renderProgram) renderProgram(); return; }
  if (t.id === 'dayAdd') { const plan = window.plannedFor ? plannedFor(selDay) : null; openLog({ day: selDay, type: plan ? LOG_TYPES[plan.type] || 'CrossFit' : 'CrossFit', text: plan ? plan.titre + '\n' : '' }); return; }
  if (t.id === 'dayOpen') { $('seanceOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});
// Résumé des séances réellement faites (pour adapter le programme et la séance du jour).
function recentDone(days = 7) {
  const since = new Date(); since.setDate(since.getDate() - days); const lim = isoDay(since);
  return Object.entries(logs()).filter(([k]) => k.slice(0, 10) >= lim).sort(([a], [b]) => a.localeCompare(b))
    .map(([k, e]) => ({ date: k.slice(0, 10), type: k.slice(13).replace(/ \d+$/, ''), text: String(e.result || '').replace(/\s+/g, ' ').slice(0, 220) }));
}
tabHooks.seance = () => { autoLogPast(); renderWeek(); renderCloudBanner(); };
function renderCloudBanner() { const b = $('cloudBanner'); if (b) b.hidden = !!cloud(); }
syncHooks.journal.push(renderWeek, renderSeance);
renderSeance();
