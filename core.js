// Fondations : stockage, dates, onglets, appel au script Google, écran allumé.
const $ = id => document.getElementById(id);
const read = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const writeHooks = {};
const write = (k, v) => { if (writeHooks[k]) v = writeHooks[k](v) ?? v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
// Écriture sans déclencher de synchro (corrections automatiques, copie reçue du cloud).
const writeRaw = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const isoDay = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const clock = s => { s = Math.max(0, Math.ceil(s)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
function mondayOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function dayLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number), dt = new Date(y, m - 1, d), today = isoDay();
  if (iso === today) return 'Aujourd’hui';
  const yest = new Date(); yest.setDate(yest.getDate() - 1);
  if (iso === isoDay(yest)) return 'Hier';
  return dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Réglages
const SETTINGS = 'marwin.settings';
const settings = () => ({ voice: 'clips', prep: 10, kcal: 2100, prot: 170, ...read(SETTINGS, {}) });
const setSetting = (k, v) => write(SETTINGS, { ...read(SETTINGS, {}), [k]: v });

// Onglets
const TITLES = { seance: 'Séance du jour', chrono: 'Chrono', repas: 'Repas', suivi: 'Suivi' };
const tabHooks = {};
function showTab(t) {
  if (!TITLES[t]) t = 'seance';
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === 't-' + t));
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === t));
  $('hTitle').textContent = TITLES[t];
  document.body.dataset.tab = t;
  if (tabHooks[t]) tabHooks[t]();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', () => showTab(location.hash.slice(1)));
function goTab(t) { if (location.hash !== '#' + t) location.hash = t; else showTab(t); }

// Script Google (cloud + coach + repas)
const CLOUD = 'marwin.cloud';
const cloud = () => read(CLOUD, null);
// Lien cloud gardé aussi dans IndexedDB + stockage « persistant » : si iOS vide le localStorage, l'app se reconnecte seule.
function kvDb() { return new Promise((res, rej) => { const r = indexedDB.open('marwin', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function kvSet(k, v) { const db = await kvDb(); return new Promise(r => { const t = db.transaction('kv', 'readwrite'); v == null ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); }
async function kvGet(k) { const db = await kvDb(); return new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }); }
writeHooks[CLOUD] = v => { kvSet('cloud', v && v.url ? { url: v.url } : null).catch(() => {}); return v; };
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
window.addEventListener('load', async () => {
  try {
    const c = cloud();
    if (c && c.url) { kvSet('cloud', { url: c.url }).catch(() => {}); return; }
    const b = await kvGet('cloud');
    if (!b || !LINK_RE.test(b.url || '')) return;
    writeRaw(CLOUD, { url: b.url, lastSync: 0, error: '' });
    try { syncNow(); cloudState(); renderCloudBanner(); if (window.livePull) livePull(); } catch (e) {}
  } catch (e) {}
});
// Lien de connexion : accepte le lien Apps Script brut ou le lien …/#connect=… ; demandé au moment où on en a besoin.
const LINK_RE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?k=[\w-]+$/;
function normLink(v) { v = String(v || '').trim(); const m = v.match(/#connect=(.+)$/); if (m) { try { v = decodeURIComponent(m[1]); } catch (e) {} } return v; }
function askCloud() {
  if (cloud()) return true;
  const v = prompt('Cloud non connecté sur cet appareil.\nColle ton lien de connexion (https://script.google.com/macros/s/…/exec?k=…) :');
  if (!v) return false;
  const url = normLink(v);
  if (!LINK_RE.test(url)) { alert('Lien invalide : colle le lien complet.'); return false; }
  write('marwin.cloud', { url, lastSync: 0, error: '' });
  setTimeout(() => { try { syncNow(); cloudState(); renderCloudBanner(); } catch (e) {} }, 0);
  return true;
}
async function coachGate() {
  if (!cloud() && askCloud()) coachReady = null;
  if (coachReady === null || coachReady === undefined || (coachReady === false && cloud())) await checkCoach();
  return coachReady;
}
async function callScript(payload) {
  if (!cloud()) askCloud();
  const c = cloud();
  if (!c) throw new Error('Connecte d’abord le cloud (Suivi → Réglages → Cloud Google Sheets).');
  if (!navigator.onLine) throw new Error('Pas de connexion internet.');
  const r = await fetch(c.url, { method: 'POST', body: JSON.stringify(payload) });
  return r.json();
}

// Écran allumé tant qu’un minuteur tourne (iOS 18.4+ en mode app).
let wakeLock = null;
async function keepAwake(on) {
  if (!('wakeLock' in navigator)) return;
  try {
    if (on && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}

const APP_VERSION = '11 déc. 2026 · v17';
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./offline.js', { updateViaCache: 'none' }).then(reg => {
    reg.update();
    // L'app revient au premier plan sans être relancée sur iPhone : on vérifie alors s'il y a une nouvelle version.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

async function forceUpdate() {
  try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  location.reload();
}
