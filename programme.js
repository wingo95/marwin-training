// Programme de la semaine : jours choisis (par défaut mar, mer, sam, dim), types imposés ou « au choix », corps entier sur la semaine.
const PROGRAMS = 'marwin.programs';
const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const PTYPES = [['', 'Repos'], ['auto', 'Au choix du coach'], ['crossfit', 'CrossFit'], ['muscu', 'Muscu'], ['hyrox', 'HYROX'], ['perso', 'Ma séance']];
const PT_LABEL = { crossfit: 'CrossFit', muscu: 'Muscu', hyrox: 'HYROX', perso: 'Ma séance' };
const PT_ABBR = { crossfit: 'CF', muscu: 'MU', hyrox: 'HX', perso: 'MS' };
const DEFAULT_DAYS = ['', 'auto', 'muscu', '', '', 'auto', 'crossfit'];
let progOffset = 0, progEdit = false;
const progDays = () => { const d = settings().progDays; return Array.isArray(d) && d.length === 7 ? d : DEFAULT_DAYS; };
const progWeek = () => { const m = mondayOf(new Date()); m.setDate(m.getDate() + 7 * progOffset); return m; };
const programs = () => read(PROGRAMS, {});
function weekDates(mon) { return DAY_NAMES.map((n, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return { iso: isoDay(d), name: n, i }; }); }
function plannedFor(iso) { const p = programs()[isoDay(mondayOf(new Date(iso + 'T12:00')))]; return p && p.jours.find(j => j.date === iso); }

// Modèle hors ligne : alterne haut / bas du corps, CrossFit en full body, pas deux fois la même zone deux jours de suite.
function zoneOf(text) {
  const t = String(text || '').toLowerCase();
  const bas = (t.match(/squat|jambe|quadri|ischio|fessier|fente|presse|leg |leg-|mollet|soulev|deadlift|hip thrust|adduct|sled|lunge/g) || []).length;
  const haut = (t.match(/pec|couché|dos\b|tirage|rowing|row\b|traction|épaule|deltoïde|élévation|curl|triceps|biceps|militaire|dips|pompe|pull|shrug/g) || []).length;
  return bas > haut ? 'bas' : haut > bas ? 'haut' : bas ? 'mixte' : '';
}
const ZONE_FOCUS = { bas: ['quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'], haut: ['pecs', 'dos', 'épaules', 'biceps', 'triceps', 'trapèzes'] };
function planZone(j) { const f = j.focus || []; const b = f.filter(x => ZONE_FOCUS.bas.includes(x)).length, h = f.filter(x => ZONE_FOCUS.haut.includes(x)).length; return b > h ? 'bas' : h > b ? 'haut' : ''; }
function localWeek(days, done = []) {
  const blocks = { haut: ['pecs', 'dos', 'épaules', 'biceps', 'triceps'], bas: ['quadriceps', 'ischios', 'fessiers', 'mollets', 'abdos'] };
  const autoTypes = ['crossfit', 'muscu']; let a = 0, prevIso = '';
  const lastDone = done.length ? done[done.length - 1] : null; let last = lastDone ? (zoneOf(lastDone.type + ' ' + lastDone.text) === 'haut' ? 'haut' : 'bas') : 'bas';
  if (lastDone) prevIso = lastDone.date;
  const jours = days.map(d => {
    const type = d.type === 'auto' ? autoTypes[a++ % 2] : d.type;
    const consecutive = prevIso && (new Date(d.date) - new Date(prevIso)) / 864e5 === 1; prevIso = d.date;
    const zone = consecutive ? (last === 'haut' ? 'bas' : 'haut') : (last === 'haut' ? 'bas' : 'haut'); last = zone;
    const focus = type === 'crossfit' ? ['full body', ...blocks[zone].slice(0, 2)] : type === 'hyrox' ? ['cardio', 'quadriceps', 'fessiers'] : blocks[zone];
    const titre = (PT_LABEL[type] || type) + (type === 'hyrox' ? ' — conditionnement' : zone === 'haut' ? ' — haut du corps' : ' — bas du corps et tronc');
    return { date: d.date, type, titre, focus, intensite: consecutive ? 'modérée' : 'intense', duree_min: 60, pourquoi: type === 'hyrox' ? 'Conditionnement : course, stations et jambes.' : zone === 'haut' ? 'Pecs, dos, épaules et bras, tes priorités.' : 'Jambes et tronc pour équilibrer la semaine.' };
  });
  return { titre: 'Semaine type', logique: 'Alternance haut / bas du corps pour couvrir tout le corps, en évitant de solliciter la même zone deux jours de suite.', jours };
}

function conflictLine(j) {
  const y = new Date(j.date + 'T12:00'); y.setDate(y.getDate() - 1);
  const prev = recentDone(3).filter(d => d.date === isoDay(y)); if (!prev.length) return '';
  const z = zoneOf(prev.map(d => d.type + ' ' + d.text).join(' ')), pz = planZone(j);
  return z && z === pz ? `<div class="warnline">⚠ Hier tu as déjà travaillé le ${z === 'bas' ? 'bas' : 'haut'} du corps. Touche « Réajuster la suite » ou « Préparer » : le coach changera de zone.</div>` : '';
}
function renderProgram() {
  const mon = progWeek(), key = isoDay(mon), prog = programs()[key], dates = weekDates(mon), conf = progDays(), all = Object.keys(logs());
  const label = progOffset === 0 ? 'Cette semaine' : 'Semaine prochaine';
  let h = `<div class="row"><b class="grow">Programme · ${label}</b><button class="mini" id="pPrev" ${progOffset ? '' : 'disabled'} aria-label="Semaine précédente">◀</button><button class="mini" id="pNext" ${progOffset ? 'disabled' : ''} aria-label="Semaine suivante">▶</button><button class="mini" id="pConf" aria-label="Jours et types">⚙</button></div>`;
  if (progEdit) {
    h += `<p class="small muted" style="margin:6px 0">Choisis tes jours d’entraînement. « Au choix » laisse le coach décider pour couvrir tout le corps.</p><div class="pconf">${DAY_NAMES.map((n, i) => `<label>${n}<select data-pd="${i}">${PTYPES.map(([v, l]) => `<option value="${v}"${conf[i] === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>
      <button class="go" id="pConfOk" style="width:100%;margin-top:8px">Valider</button>`;
  } else if (!prog) {
    const chosen = dates.filter(d => conf[d.i]);
    h += `<p class="small muted" style="margin:6px 0">${chosen.length} jours : ${chosen.map(d => d.name.toLowerCase() + (conf[d.i] !== 'auto' ? ' (' + PT_LABEL[conf[d.i]] + ')' : '')).join(', ')}.</p><button class="go" id="pGen" style="width:100%">Générer mon programme</button>`;
  } else {
    h += `<p class="small" style="margin:6px 0"><b>${esc(prog.titre)}</b> · ${esc(prog.logique)}</p>` + prog.jours.map(j => {
      const done = all.some(k => k.slice(0, 10) === j.date), today = j.date === isoDay(), past = j.date < isoDay();
      const state = done ? '<span class="pstate ok">✓ fait</span>' : today ? '<span class="pstate now">aujourd’hui</span>' : past ? '<span class="pstate miss">non noté</span>' : '';
      return `<div class="pday${today ? ' today' : ''}${done ? ' done' : ''}"><div class="row"><span class="ptype t-${esc(j.type)}">${PT_ABBR[j.type] || '?'}</span><div class="grow"><b>${esc(DAY_NAMES[(new Date(j.date + 'T12:00').getDay() + 6) % 7])}</b> · ${esc(j.titre)} ${state}
        <div class="small muted">${esc(j.intensite)} · ${j.duree_min} min · ${(j.focus || []).map(esc).join(', ')}</div><div class="small">${esc(j.pourquoi)}</div></div></div>
        ${today && !done ? conflictLine(j) : ''}
        ${done ? '' : past ? `<button data-pnote="${esc(j.date)}" style="margin-top:6px;width:100%">Noter ce que j’ai fait ce jour-là</button>` : `<button class="${today ? 'go' : ''}" data-prep="${esc(j.date)}" style="margin-top:6px;width:100%">${j.type === 'perso' ? '✍️ Composer cette séance' : 'Préparer cette séance'}</button>`}</div>`;
    }).join('') + `<div class="row" style="margin-top:8px;flex-wrap:wrap">${prog.jours.some(j => j.date < isoDay()) && prog.jours.some(j => j.date >= isoDay()) ? '<button class="go grow" id="pAdapt">↻ Réajuster la suite selon ce que j’ai fait</button>' : ''}<button class="grow" id="pGen">↻ Refaire tout le programme</button></div><p class="small muted" style="margin:4px 0 0">${prog.source === 'ia' ? 'Planifié par Claude.' : 'Modèle hors ligne (coach IA indisponible).'}</p>`;
  }
  $('program').innerHTML = h + '<p class="status" id="pMsg" role="status"></p>';
  renderWeekPlan();
}
// Jours prévus affichés dans la bande de la semaine (si pas encore faits).
window.renderWeekPlan = function () {
  if (typeof weekOffset !== 'undefined' && weekOffset !== 0) return;
  const prog = programs()[isoDay(mondayOf(new Date()))]; if (!prog) return;
  document.querySelectorAll('#week .day').forEach((el, i) => {
    const iso = weekDates(mondayOf(new Date()))[i].iso, j = prog.jours.find(x => x.date === iso);
    if (j && !el.classList.contains('done') && !el.querySelector('.plan')) el.insertAdjacentHTML('beforeend', `<span class="plan">${PT_ABBR[j.type] || ''}</span>`);
  });
};
$('program').addEventListener('change', e => { const i = e.target.dataset.pd; if (i === undefined) return; const d = [...progDays()]; d[+i] = e.target.value; setSetting('progDays', d); });
$('program').addEventListener('click', async e => {
  const t = e.target;
  if (t.id === 'pPrev' || t.id === 'pNext') { progOffset = t.id === 'pNext' ? 1 : 0; renderProgram(); return; }
  if (t.id === 'pConf') { progEdit = !progEdit; renderProgram(); return; }
  if (t.id === 'pConfOk') { progEdit = false; renderProgram(); return; }
  if (t.id === 'pGen' || t.id === 'pAdapt') {
    const mon = progWeek(), conf = progDays(), key0 = isoDay(mon), old0 = programs()[key0], todayDone = recentDone(1).some(d => d.date === isoDay());
    const from = t.id === 'pAdapt' ? (todayDone ? isoDay(new Date(Date.now() + 864e5)) : isoDay()) : '0000';
    const dates = weekDates(mon).filter(d => conf[d.i] && d.iso >= from).map(d => ({ date: d.iso, label: d.name.toLowerCase(), type: conf[d.i] }));
    const done = recentDone(8);
    if (!dates.length) { $('pMsg').className = 'status warn'; $('pMsg').textContent = 'Choisis au moins un jour (⚙).'; return; }
    t.disabled = true; $('pMsg').className = 'status'; $('pMsg').textContent = 'Claude planifie ta semaine… (15 à 30 s)';
    let week = null, note = '';
    try {
      if (coachReady === null || coachReady === undefined) await checkCoach();
      if (coachReady) {
        const p = coachProfile(), req = { action: 'week', days: dates, done, notes: p.notes + '\n' + p.refs, ask: '' };
        let r = await callScript(req); if (!r.ok && /inexploitable/.test(r.error || '')) r = await callScript(req);
        if (r.ok && r.week) week = { ...r.week, source: 'ia' }; else note = r.error || 'erreur';
      } else note = cloud() ? 'coach IA non activé' : 'cloud non connecté';
    } catch (err) { note = err.message; }
    if (!week) week = { ...localWeek(dates, done), source: 'modele' };
    else { const miss = dates.filter(d => !week.jours.some(j => j.date === d.date)); if (miss.length) { const fill = localWeek(miss, [...done, ...week.jours.map(j => ({ date: j.date, type: j.type, text: (j.focus || []).join(' ') }))]).jours; week.jours = [...week.jours, ...fill].sort((a, b) => a.date.localeCompare(b.date)); } }
    if (t.id === 'pAdapt' && old0) week = { ...old0, logique: week.logique || old0.logique, source: week.source, jours: [...old0.jours.filter(j => j.date < from), ...week.jours] };
    const all = programs(); all[isoDay(mon)] = { ...week, created: Date.now() };
    for (const k of Object.keys(all).sort().slice(0, -8)) delete all[k];
    write(PROGRAMS, all); renderProgram();
    $('pMsg').className = 'status ' + (week.source === 'ia' ? 'ok' : 'warn'); $('pMsg').textContent = week.source === 'ia' ? (t.id === 'pAdapt' ? 'Suite de la semaine réajustée.' : 'Programme prêt.') : 'Coach IA indisponible (' + note + ') : modèle de semaine proposé.';
    return;
  }
  const nt = t.closest("[data-pnote]");
  if (nt) { const j = plannedFor(nt.dataset.pnote); openLog({ day: nt.dataset.pnote, type: { crossfit: 'CrossFit', muscu: 'Muscu', hyrox: 'HYROX', perso: 'Muscu' }[j && j.type] || 'CrossFit', text: '' }); return; }
  const prep = t.closest('[data-prep]');
  if (prep) {
    const j = plannedFor(prep.dataset.prep); if (!j) return;
    const prog = programs()[isoDay(mondayOf(new Date(j.date + 'T12:00')))];
    setType(j.type);
    pick.focus = new Set(j.focus || []); document.querySelectorAll('#focus .chip').forEach(c => c.classList.toggle('on', pick.focus.has(c.dataset.f)));
    const dur = [45, 60, 75].reduce((a, b) => Math.abs(b - j.duree_min) < Math.abs(a - j.duree_min) ? b : a); $('dur').value = String(dur);
    const others = prog.jours.filter(x => x.date !== j.date).map(x => DAY_NAMES[(new Date(x.date + 'T12:00').getDay() + 6) % 7].toLowerCase() + ' : ' + x.titre).join(' ; ');
    if (j.type === 'perso') {
      $('ask').value = 'Programme : ' + j.titre + ' (' + j.intensite + '). ' + j.pourquoi;
      $('seanceMsg').className = 'status'; $('seanceMsg').textContent = 'Compose ta séance : ' + (j.focus || []).join(', ') + '. Puis « Analyser ma séance ».';
      $('builder').scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    const recent = recentDone(3).filter(d => d.date < j.date).map(d => dayLabel(d.date).toLowerCase() + ' : ' + d.type + ' — ' + d.text.slice(0, 90)).join(' ; ');
    $('ask').value = `Séance du programme : « ${j.titre} » (${j.intensite}). ${recent ? 'Réellement fait : ' + recent + '. Si ces muscles ont déjà été travaillés la veille, change de zone. ' : ''}Reste de la semaine : ${others}.`.slice(0, 500);
    $('propose').click();
    $('seanceMsg').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});
renderProgram();
