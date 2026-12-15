// Séance en cours : jamais perdue.
// 1) Avant de la remplacer, on la met de côté (récupérable). 2) Copie dans le cloud : Safari, l'appli et un autre téléphone voient la même.
const COACH_PREV = 'marwin.coach.prev';
const setsDone = c => Object.keys((c && c.seance && c.seance.exercices) || []).reduce((n, i) => n + (c.done && c.done[i] ? setCount(c.seance.exercices[i]) : +((c.sets || {})[i]) || 0), 0);
function stashCoach() {
  const c = read(COACH, null);
  if (!coachStarted(c) || coachFinished(c)) return;
  const list = read(COACH_PREV, []).filter(x => x.created !== c.created);
  list.unshift({ ...c, stashed: Date.now() });
  writeRaw(COACH_PREV, list.slice(0, 5));
}
// Séance du jour commencée et pas encore notée : on demande avant de la remplacer.
function keepCurrent() {
  const c = read(COACH, null);
  if (!coachStarted(c) || coachFinished(c) || c.day !== isoDay()) return true;
  return confirm(`Ta séance en cours (${c.seance.titre}, ${setsDone(c)} séries cochées) va être remplacée.\n\nElle restera récupérable avec le bouton « ↩ Reprendre ». Continuer ?`);
}
function prevBar() {
  const lim = Date.now() - 3 * 864e5, cur = read(COACH, null);
  const list = read(COACH_PREV, []).filter(x => x.stashed > lim && x.day === isoDay() && !coachFinished(x) && (!cur || x.created !== cur.created));
  if (!list.length) return '';
  return '<div class="card" style="padding:10px 12px">' + list.slice(0, 3).map((x, j) => `<button data-prev="${j}" style="width:100%;margin:3px 0;text-align:left">↩ Reprendre : <b>${esc(x.seance.titre)}</b> <span class="muted small">· ${esc(dayLabel(x.day || isoDay()).toLowerCase())} · ${setsDone(x)} séries cochées</span></button>`).join('') + '</div>';
}
$('seanceOut').addEventListener('click', e => {
  const b = e.target.closest('[data-prev]'); if (!b) return;
  const lim = Date.now() - 3 * 864e5, cur = read(COACH, null);
  const list = read(COACH_PREV, []).filter(x => x.stashed > lim && x.day === isoDay() && !coachFinished(x) && (!cur || x.created !== cur.created));
  const pick = list[+b.dataset.prev]; if (!pick) return;
  stashCoach();
  const { stashed, ...c } = pick;
  writeRaw(COACH_PREV, read(COACH_PREV, []).filter(x => x.created !== c.created));
  write(COACH, c);
  renderSeance(); renderWeek();
  $('seanceOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// --- Copie cloud ---
let liveTimer = null, liveBusy = false;
const liveStamp = c => Number(c && (c.updated || c.created)) || 0;
writeHooks[COACH] = v => {
  if (!v || !v.seance) return v;
  v.updated = Date.now();
  if (cloud()) { clearTimeout(liveTimer); liveTimer = setTimeout(livePush, 1500); }
  return v;
};
function liveStrip(c) {
  const x = JSON.parse(JSON.stringify(c));
  (x.seance.exercices || []).forEach(e => { delete e.photo; });
  return x;
}
function liveAdopt(remote) {
  const local = read(COACH, null);
  if (!remote || !remote.seance || liveStamp(remote) <= liveStamp(local)) return false;
  if (local && local.created === remote.created) {
    // Même séance : on garde les photos de machine présentes sur cet appareil.
    const ph = {}; (local.seance.exercices || []).forEach(e => { if (e.photo) ph[e.nom] = e.photo; });
    (remote.seance.exercices || []).forEach(e => { if (!e.photo && ph[e.nom]) e.photo = ph[e.nom]; });
  } else stashCoach();
  writeRaw(COACH, remote);
  renderSeance(); renderWeek();
  return true;
}
async function livePush() {
  const c = read(COACH, null); if (!c || !c.seance || !cloud()) return;
  try { const r = await callScript({ action: 'live', put: liveStrip(c) }); if (r && r.ok) liveAdopt(r.live); } catch (e) {}
}
async function livePull() {
  if (!cloud() || liveBusy) return; liveBusy = true;
  try {
    const r = await callScript({ action: 'live' });
    if (r && r.ok && !liveAdopt(r.live)) { const c = read(COACH, null); if (c && c.seance && liveStamp(c) > liveStamp(r.live)) livePush(); }
  } catch (e) {} finally { liveBusy = false; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') livePull(); });
const _seanceHook = tabHooks.seance;
tabHooks.seance = () => { livePull(); _seanceHook && _seanceHook(); };
writeRaw(COACH_PREV, read(COACH_PREV, []).filter(x => x.day === isoDay() && !coachFinished(x)));
renderSeance();
livePull();
