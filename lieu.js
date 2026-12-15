// Lieu d'entraînement (salle, extérieur, maison) et matériel disponible : le coach et les séances hors IA s'adaptent.
const LIEUX = [['salle', '🏋️ Salle'], ['exterieur', '🌳 Extérieur'], ['maison', '🏠 Maison']];
const MATOS = [['elast', 'Élastiques'], ['corde', 'Corde à sauter'], ['trac', 'Barre de traction'], ['halt', 'Haltères'], ['kb', 'Kettlebell'], ['banc', 'Banc / chaise'], ['dips', 'Barres à dips'], ['trx', 'TRX / anneaux']];
const lieuState = () => { const s = settings(); return { lieu: s.lieu || 'salle', mat: s.materiel || ['elast'], other: s.matOther || '' }; };
function lieuText(st) {
  st = st || lieuState(); if (st.lieu === 'salle') return '';
  const mat = MATOS.filter(([k]) => st.mat.includes(k)).map(([, l]) => l.toLowerCase());
  if (st.other) mat.push(st.other);
  return `LIEU : ${st.lieu === 'maison' ? 'à la maison, pas de salle' : 'en extérieur, pas de salle'}. Matériel UNIQUEMENT : ${mat.length ? mat.join(', ') : 'aucun'} + poids du corps. Aucune machine ni charge non listée : adapte tous les exercices et le WOD (full body).`;
}
const withLieu = (ask, st) => [lieuText(st), ask || ''].filter(Boolean).join(' ').trim();
function lieuLabel(st) { st = st || lieuState(); return st.lieu === 'salle' ? '' : (LIEUX.find(l => l[0] === st.lieu) || [])[1]; }
function renderLieu() {
  const st = lieuState();
  $('lieu').innerHTML = LIEUX.map(([k, l]) => `<button class="chip${st.lieu === k ? ' on' : ''}" data-lieu="${k}">${l}</button>`).join('');
  $('matBox').hidden = st.lieu === 'salle';
  $('mat').innerHTML = MATOS.map(([k, l]) => `<button class="chip${st.mat.includes(k) ? ' on' : ''}" data-mat="${k}">${l}</button>`).join('');
  $('matOther').value = st.other;
}
$('lieu').addEventListener('click', e => { const b = e.target.closest('[data-lieu]'); if (!b) return; setSetting('lieu', b.dataset.lieu); renderLieu(); });
$('mat').addEventListener('click', e => {
  const b = e.target.closest('[data-mat]'); if (!b) return;
  const m = new Set(lieuState().mat); m.has(b.dataset.mat) ? m.delete(b.dataset.mat) : m.add(b.dataset.mat);
  setSetting('materiel', [...m]); renderLieu();
});
$('matOther').addEventListener('change', () => setSetting('matOther', $('matOther').value.trim().slice(0, 80)));

// Exercices sans salle : [nom, matériel requis, muscles principaux, secondaires, séries, reps, repos, consigne, famille]
const HOME_EX = [
  ['Squat au poids du corps', 'pdc', ['quadriceps', 'fessiers'], ['adducteurs'], 4, '20', 60, 'Talons au sol, descends sous la parallèle, remonte en poussant le sol.', 'jambes'],
  ['Fentes marchées', 'pdc', ['quadriceps', 'fessiers'], ['ischios', 'adducteurs'], 3, '12 par jambe', 60, 'Grand pas, genou arrière frôle le sol, buste droit.', 'jambes'],
  ['Squat bulgare', 'banc', ['quadriceps', 'fessiers'], ['adducteurs'], 3, '10 par jambe', 75, 'Pied arrière sur la chaise, descends droit, genou avant au-dessus du pied.', 'jambes'],
  ['Squat élastique', 'elast', ['quadriceps', 'fessiers'], ['lombaires'], 4, '15', 60, 'Élastique sous les pieds, mains aux épaules, tempo 3 s en descente.', 'jambes'],
  ['Hip thrust élastique', 'elast', ['fessiers'], ['ischios'], 4, '15', 60, 'Élastique sur les hanches, dos contre le canapé, serre les fessiers 1 s en haut.', 'jambes'],
  ['Good morning élastique', 'elast', ['ischios', 'lombaires'], ['fessiers'], 3, '15', 60, 'Élastique sous les pieds et derrière la nuque, bascule le buste dos plat.', 'jambes'],
  ['Pont fessier une jambe', 'pdc', ['fessiers', 'ischios'], ['lombaires'], 3, '12 par jambe', 45, 'Pousse dans le talon, bassin bien aligné.', 'jambes'],
  ['Goblet squat', 'halt', ['quadriceps', 'fessiers'], ['abdominaux'], 4, '12', 75, 'Haltère contre la poitrine, coudes entre les genoux en bas.', 'jambes'],
  ['Kettlebell swing', 'kb', ['fessiers', 'ischios'], ['lombaires', 'avant_bras'], 4, '15', 60, 'Charnière de hanche, bras relâchés, la poussée vient des fessiers.', 'jambes'],
  ['Pompes', 'pdc', ['pectoraux', 'triceps'], ['deltoides_anterieurs', 'abdominaux'], 4, 'max - 2', 75, 'Corps gainé, coudes à 45°, poitrine au sol.', 'poussee'],
  ['Pompes élastique', 'elast', ['pectoraux', 'triceps'], ['deltoides_anterieurs'], 4, '10-12', 75, 'Élastique dans le dos tenu sous les mains : plus dur en haut.', 'poussee'],
  ['Pompes pieds surélevés', 'banc', ['pectoraux', 'deltoides_anterieurs'], ['triceps'], 3, '10-12', 75, 'Pieds sur la chaise, corps gainé, descente en 2 s.', 'poussee'],
  ['Pike push-ups', 'pdc', ['deltoides_anterieurs', 'triceps'], ['trapezes'], 3, '8-10', 75, 'Bassin haut, tête qui descend entre les mains.', 'poussee'],
  ['Développé épaules élastique', 'elast', ['deltoides_anterieurs', 'deltoides_lateraux'], ['triceps'], 3, '12-15', 60, 'Élastique sous les pieds, pousse au-dessus de la tête sans cambrer.', 'poussee'],
  ['Dips sur chaise', 'banc', ['triceps'], ['pectoraux', 'deltoides_anterieurs'], 3, '12-15', 60, 'Mains au bord de la chaise, coudes vers l’arrière.', 'poussee'],
  ['Dips', 'dips', ['triceps', 'pectoraux'], ['deltoides_anterieurs'], 4, '8-12', 90, 'Buste légèrement penché, descends à 90° aux coudes.', 'poussee'],
  ['Développé haltères au sol', 'halt', ['pectoraux', 'triceps'], ['deltoides_anterieurs'], 4, '10-12', 75, 'Allongé au sol, coudes touchent le sol à chaque rep.', 'poussee'],
  ['Tractions', 'trac', ['dorsaux', 'biceps'], ['haut_du_dos', 'avant_bras'], 4, 'max - 1', 120, 'Départ bras tendus, menton au-dessus de la barre, descente contrôlée.', 'tirage'],
  ['Chin-ups', 'trac', ['biceps', 'dorsaux'], ['avant_bras'], 3, 'max - 1', 120, 'Supination, poitrine vers la barre.', 'tirage'],
  ['Rowing élastique', 'elast', ['dorsaux', 'haut_du_dos'], ['biceps', 'deltoides_posterieurs'], 4, '15', 60, 'Élastique accroché à une porte, tire les coudes, serre les omoplates.', 'tirage'],
  ['Tirage vertical élastique', 'elast', ['dorsaux'], ['biceps'], 3, '15', 60, 'Élastique accroché en haut de porte, tire vers le haut de la poitrine.', 'tirage'],
  ['Face pull élastique', 'elast', ['deltoides_posterieurs', 'haut_du_dos'], ['trapezes'], 3, '15-20', 45, 'Tire vers le front, coudes hauts, pouces vers l’arrière.', 'tirage'],
  ['Rowing anneaux / TRX', 'trx', ['dorsaux', 'haut_du_dos'], ['biceps'], 4, '10-12', 75, 'Corps gainé, plus tu marches vers l’ancrage plus c’est dur.', 'tirage'],
  ['Rowing haltère', 'halt', ['dorsaux', 'haut_du_dos'], ['biceps'], 4, '10 par bras', 60, 'Appui sur la chaise, tire l’haltère vers la hanche.', 'tirage'],
  ['Superman Y-T-W', 'pdc', ['haut_du_dos', 'lombaires'], ['deltoides_posterieurs'], 3, '8 de chaque', 45, 'Allongé ventre au sol, pouces vers le ciel, tiens 2 s chaque position.', 'tirage'],
  ['Curl élastique', 'elast', ['biceps'], ['avant_bras'], 3, '15', 45, 'Coudes collés au corps, descente lente.', 'bras'],
  ['Planche', 'pdc', ['abdominaux'], ['deltoides_anterieurs', 'fessiers'], 3, '45 s', 45, 'Fesses serrées, bassin en rétroversion, respire.', 'gainage'],
  ['Hollow hold', 'pdc', ['abdominaux'], ['obliques'], 3, '30 s', 45, 'Bas du dos plaqué au sol, bras et jambes tendus.', 'gainage'],
  ['Gainage latéral', 'pdc', ['obliques'], ['abdominaux'], 3, '30 s par côté', 30, 'Corps aligné, hanche haute.', 'gainage'],
  ['Pallof press élastique', 'elast', ['obliques', 'abdominaux'], [], 3, '12 par côté', 45, 'Élastique sur le côté, pousse devant toi sans laisser tourner le buste.', 'gainage'],
  ['Relevés de jambes suspendu', 'trac', ['abdominaux'], ['avant_bras'], 3, '10', 60, 'Suspendu, monte les genoux puis les pieds sans balancer.', 'gainage'],
  ['Corde à sauter', 'corde', ['mollets'], ['deltoides_anterieurs'], 1, '1 min', 30, '', 'cardio'],
  ['Burpees', 'pdc', ['quadriceps', 'pectoraux'], ['abdominaux'], 1, '10', 30, '', 'cardio'],
  ['Mountain climbers', 'pdc', ['abdominaux'], ['quadriceps'], 1, '30', 30, '', 'cardio'],
  ['Jumping jacks', 'pdc', ['mollets'], ['deltoides_lateraux'], 1, '40', 30, '', 'cardio'],
  ['Squats sautés', 'pdc', ['quadriceps', 'fessiers'], ['mollets'], 1, '15', 30, '', 'cardio'],
  ['Course', 'ext', ['quadriceps', 'mollets'], ['ischios'], 1, '400 m', 30, '', 'cardio']
];
const homeOk = (need, st) => need === 'pdc' || (need === 'ext' ? st.lieu === 'exterieur' : st.mat.includes(need));
function homeSession(type, st) {
  st = st || lieuState();
  const ok = HOME_EX.filter(x => homeOk(x[1], st)), rot = Object.keys(logs()).length;
  const pickFam = (fam, n) => { const l = ok.filter(x => x[8] === fam).sort((a, b) => (b[1] !== 'pdc') - (a[1] !== 'pdc')); if (!l.length) return []; const out = []; for (let k = 0; k < Math.min(n, l.length); k++) out.push(l[(rot + k) % l.length]); return [...new Set(out)]; };
  const charge = need => ({ pdc: 'poids du corps', ext: 'poids du corps', elast: 'élastique moyen', halt: 'haltères', kb: 'kettlebell', banc: 'poids du corps', dips: 'poids du corps', trac: 'poids du corps', trx: 'poids du corps', corde: '' })[need] || '';
  const toEx = x => ({ nom: x[0], series: x[4], reps: x[5], charge: charge(x[1]), repos_s: x[6], muscles_principaux: x[2], muscles_secondaires: x[3], consigne: x[7], recherche_video: x[0] + ' technique' });
  const exs = [...pickFam('jambes', 2), ...pickFam('poussee', type === 'muscu' ? 2 : 1), ...pickFam('tirage', type === 'muscu' ? 2 : 1), ...(type === 'muscu' ? pickFam('bras', 1) : []), ...pickFam('gainage', 1)].map(toEx);
  const s = { type, titre: (st.lieu === 'maison' ? 'Maison' : 'Extérieur') + ' · full body', objectif: 'Full body sans salle, adapté à ton matériel', duree_min: 50,
    echauffement: '5 min : jumping jacks, rotations d’épaules' + (st.mat.includes('elast') ? ' et écartés à l’élastique' : '') + ', 10 squats lents, 5 pompes.', exercices: exs, lieu: st.lieu };
  if (type !== 'muscu') {
    const c = pickFam('cardio', 4);
    s.wod = { format: 'AMRAP', duree_min: 12, description: 'Enchaîne les mouvements sans pause, autant de tours que possible.', mouvements: c.map(x => ({ nom: x[0], reps: x[5], charge: '', muscles_principaux: x[2], muscles_secondaires: x[3], recherche_video: x[0] })) };
  }
  return s;
}
// Groupe « Sans salle » dans « Ma séance ».
try {
  CATALOG['Maison & élastiques'] = HOME_EX.filter(x => x[8] !== 'cardio' || x[1] !== 'ext').map(x => [x[0], x[2], x[3], x[4], x[5], x[6]]);
  CATALOG['Maison & élastiques'].forEach(([nom, m, s, series, reps, repos]) => CATALOG_FLAT.push({ g: 'Maison & élastiques', nom, m, s, series, reps, repos }));
} catch (e) {}
renderLieu();
