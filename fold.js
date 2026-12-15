// Sections repliables : touche le titre d'une carte pour la réduire ou l'ouvrir. L'état est mémorisé.
const FOLD = 'marwin.fold';
function applyFolds() { const f = read(FOLD, {}); document.querySelectorAll('.card[data-fold]').forEach(c => c.classList.toggle('folded', !!f[c.dataset.fold])); }
document.addEventListener('click', e => {
  const card = e.target.closest('.card[data-fold]'); if (!card) return;
  const head = card.firstElementChild; if (!head || !head.contains(e.target)) return;
  if (e.target.closest('button, a, input, select, textarea, label')) return;
  const f = read(FOLD, {}), k = card.dataset.fold;
  f[k] = !card.classList.contains('folded'); if (!f[k]) delete f[k];
  write(FOLD, f); card.classList.toggle('folded', !!f[k]);
});
// Le programme est redessiné souvent : l'état replié reste sur la carte (classe), rien à refaire.
applyFolds();
