/* Gym au sol — validation individuelle par groupe. Vanilla JS, stockage local, échanges par QR code. */
{
'use strict';

const KEY = 'gymsol_data_v1';
const DEV_KEY = 'gymsol_device_v1';
const LETTRES = ['A', 'B', 'C', 'D', 'E', 'F'];
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => Date.now();
const famById = id => FAMILLES.find(f => f.id === id);
const fmtDate = t => new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const cap = s => String(s || '').trim().replace(/\s+/g, ' ');

/* ---------- stockage ---------- */
function blank() { return { v: 1, pin: null, classes: [], eleves: {}, valid: {}, demandes: {} }; }
function load(k, def) { try { const t = localStorage.getItem(k); return t ? JSON.parse(t) : def; } catch (e) { return def; } }
let DB = Object.assign(blank(), load(KEY, {}));
let DEV = Object.assign({ role: null, trusted: false }, load(DEV_KEY, {}));
let storageOk = true;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); localStorage.setItem(DEV_KEY, JSON.stringify(DEV)); }
  catch (e) { if (storageOk) { storageOk = false; toast('Attention : enregistrement impossible sur cet appareil'); } }
}

/* ---------- navigation (aucun rechargement de page) ---------- */
let profUnlocked = DEV.role === 'prof' && DEV.trusted;
let stack = [];
function go(name, p = {}) { stack.push({ name, p }); render(true); }
function back() { if (stack.length > 1) { stack.pop(); render(true); } }
function reset(name, p = {}) { stack = [{ name, p }]; render(true); }
function replace(name, p = {}) { stack[stack.length - 1] = { name, p }; render(false); }
const cur = () => stack[stack.length - 1];

/* ---------- modèle ---------- */
const classe = id => DB.classes.find(c => c.id === id);
const eleve = id => DB.eleves[id];
const elevesDe = (cid, gid) => Object.values(DB.eleves)
  .filter(e => e.classe === cid && (gid === undefined || (e.groupe || '') === gid))
  .sort((a, b) => (a.prenom + a.nom).localeCompare(b.prenom + b.nom, 'fr'));
const lettresDe = eid => { const e = eleve(eid); const c = e && classe(e.classe); return NIVEAUX_CLASSE[c ? c.niv : 1].lettres; };
const isV = (eid, fam, L) => !!(DB.valid[eid] && DB.valid[eid][fam] && DB.valid[eid][fam][L]);
const prochain = (eid, fam) => lettresDe(eid).find(L => !isV(eid, fam, L)) || null;
function acquis(eid, fam) { let a = null; for (const L of lettresDe(eid)) { if (isV(eid, fam, L)) a = L; else break; } return a; }
const nbValides = (eid, fam) => lettresDe(eid).filter(L => isV(eid, fam, L)).length;
const dKey = (eid, fam, L) => eid + '|' + fam + '|' + L;
function aDemande(eid, fam) { const L = prochain(eid, fam); return L && DB.demandes[dKey(eid, fam, L)]; }
const nbDemandes = els => els.reduce((n, e) => n + FAMILLES.filter(f => aDemande(e.id, f.id)).length, 0);

function setV(eid, fam, L, t, src) {
  DB.valid[eid] = DB.valid[eid] || {};
  DB.valid[eid][fam] = DB.valid[eid][fam] || {};
  if (DB.valid[eid][fam][L]) return false;
  DB.valid[eid][fam][L] = { t: t || now(), s: src || 'ici' };
  delete DB.demandes[dKey(eid, fam, L)];
  return true;
}
function valider(eids, fam, L) { let n = 0; eids.forEach(eid => { if (setV(eid, fam, L)) n++; }); touchGroups(eids); save(); return n; }
function retirer(eid, fam, L) {
  const ls = lettresDe(eid);
  ls.slice(ls.indexOf(L)).forEach(x => { if (DB.valid[eid] && DB.valid[eid][fam]) delete DB.valid[eid][fam][x]; });
  save();
}
function touchGroups(eids) {
  eids.forEach(eid => { const e = eleve(eid); const c = e && classe(e.classe); const g = c && c.groupes.find(x => x.id === e.groupe); if (g) g.vu = now(); });
}

/* recherche / création par les noms (sert à regrouper les données de plusieurs iPad) */
function ensureClasse(nom, niv) {
  let c = DB.classes.find(x => norm(x.nom) === norm(nom));
  if (!c) { c = { id: uid(), nom: cap(nom), niv: niv === 2 ? 2 : 1, groupes: [] }; DB.classes.push(c); }
  return c;
}
function ensureGroupe(c, nom) {
  let g = c.groupes.find(x => norm(x.nom) === norm(nom));
  if (!g) { g = { id: uid(), nom: cap(nom), vu: now() }; c.groupes.push(g); }
  return g;
}
function findEleve(cid, prenom, nom) {
  const p = norm(prenom), n = norm(nom);
  return Object.values(DB.eleves).find(e => e.classe === cid && ((norm(e.prenom) === p && norm(e.nom) === n) || (norm(e.prenom) === n && norm(e.nom) === p)));
}
function ensureEleve(cid, gid, prenom, nom) {
  let e = findEleve(cid, prenom, nom);
  if (!e) { const id = uid(); e = DB.eleves[id] = { id, prenom: cap(prenom), nom: cap(nom), classe: cid, groupe: gid, u: now() }; }
  else if (gid && e.groupe !== gid) { e.groupe = gid; e.u = now(); }
  return e;
}
const nomGroupeAuto = membres => membres.map(m => cap(m.prenom)).filter(Boolean).join(', ');

/* ---------- code enseignant ---------- */
function hash(s) { let h = 2166136261; for (const c of 'gymsol:' + s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

function askPin(onOk, opts = {}) {
  const setting = !DB.pin || opts.change;
  let step = setting ? 'new' : 'check';
  let first = '', val = '';
  const draw = () => {
    const t = step === 'new' ? 'Choisissez le code enseignant (4 chiffres)' : step === 'confirm' ? 'Confirmez le code' : (opts.title || 'Code enseignant');
    const sub = step === 'new' && DEV.role !== 'prof' && !opts.change
      ? 'Enseignant : aucun code sur cet iPad. Tapez le même code que sur votre iPad.'
      : step === 'check' ? opts.sub : '';
    openSheet(`
      <h3>${esc(t)}</h3>${sub ? `<p class="mute small">${esc(sub)}</p>` : ''}
      <div class="pin-dots" id="dots">${[0, 1, 2, 3].map(i => `<i class="${i < val.length ? 'f' : ''}"></i>`).join('')}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}
        <button data-n="x" aria-label="Effacer">⌫</button><button data-n="0">0</button><button data-n="c" style="font-size:15px">Annuler</button></div>
      ${step === 'check' && opts.trust ? `<label class="row small" style="justify-content:center;margin-top:14px"><input type="checkbox" id="trust" ${DEV.trusted ? 'checked' : ''} style="width:22px;height:22px"> Rester en mode prof sur cet iPad</label>` : ''}`);
    $('#sheet').querySelectorAll('[data-n]').forEach(b => b.onclick = () => press(b.dataset.n));
  };
  const press = n => {
    if (n === 'c') { closeSheet(); return; }
    if (n === 'x') { val = val.slice(0, -1); draw(); return; }
    if (val.length >= 4) return;
    val += n; draw();
    if (val.length < 4) return;
    setTimeout(() => {
      if (step === 'new') { first = val; val = ''; step = 'confirm'; draw(); }
      else if (step === 'confirm') {
        if (val === first) { DB.pin = hash(val); save(); closeSheet(); toast('Code enregistré'); onOk(); }
        else { val = ''; step = 'new'; draw(); toast('Les deux codes sont différents'); }
      } else if (hash(val) === DB.pin) {
        const tr = $('#trust'); if (tr) DEV.trusted = tr.checked;
        save(); closeSheet(); onOk();
      } else { val = ''; draw(); $('#dots').classList.add('shake'); }
    }, 120);
  };
  draw();
}

/* ---------- feuilles modales / toast ---------- */
let onSheetClose = null;
function openSheet(html) { $('#sheet').innerHTML = html; $('#sheet-wrap').hidden = false; }
function closeSheet() { if (onSheetClose) { const f = onSheetClose; onSheetClose = null; f(); } $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; }
$('#sheet-wrap').addEventListener('click', e => { if (e.target.id === 'sheet-wrap') closeSheet(); });
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function confirmSheet(msg, okLabel, onOk, danger) {
  openSheet(`<h3>${esc(msg)}</h3><div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn ${danger ? 'danger' : 'primary'}" id="yes">${esc(okLabel)}</button></div>`);
  $('#no').onclick = closeSheet; $('#yes').onclick = () => { closeSheet(); onOk(); };
}
function inputSheet(title, value, onOk, label = 'Enregistrer') {
  openSheet(`<h3>${esc(title)}</h3><input type="text" id="inp" value="${esc(value)}" autocomplete="off"><div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">${esc(label)}</button></div>`);
  const i = $('#inp'); setTimeout(() => i.focus(), 50);
  const ok = () => { const v = i.value.trim(); if (!v) return; closeSheet(); onOk(v); };
  $('#no').onclick = closeSheet; $('#yes').onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); };
}

/* ---------- barre du haut / mode ---------- */
function setTop(title, sub) {
  $('#title').textContent = title; $('#subtitle').textContent = sub || '';
  $('#back').hidden = stack.length < 2;
  const m = $('#mode'); m.textContent = profUnlocked ? 'Mode prof' : 'Mode élève'; m.classList.toggle('prof', profUnlocked);
}
$('#back').onclick = back;
$('#mode').onclick = () => {
  if (profUnlocked) confirmSheet('Passer en mode élève ?', 'Mode élève', () => { profUnlocked = false; DEV.role = 'eleve'; DEV.trusted = false; save(); reset('eleveGroupes'); });
  else askPin(() => { profUnlocked = true; DEV.role = 'prof'; save(); reset('profHome'); }, { trust: true });
};

/* ================= QR CODE ================= */
/* Contenu : a=gs, f=e (iPad élève) | p (iPad prof), c=classe, n=niveau, g=groupe, k=code (empreinte), m=[[prénom, nom, validés, demandes]]
   validés / demandes : 4 segments (une par famille) séparés par « . », ex. "AB.A..C" */
function packGroupe(cid, gid, from) {
  const c = classe(cid); const g = c.groupes.find(x => x.id === gid);
  const m = elevesDe(cid, gid).map(e => [e.prenom, e.nom,
    FAMILLES.map(f => LETTRES.filter(L => isV(e.id, f.id, L)).join('')).join('.'),
    FAMILLES.map(f => LETTRES.filter(L => DB.demandes[dKey(e.id, f.id, L)]).join('')).join('.')]);
  return { a: 'gs', v: 1, f: from, c: c.nom, n: c.niv, g: g.nom, k: DB.pin || '', m };
}
const toAscii = s => s.replace(/[\u0080-￿]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));

function showQr(cid, gid) {
  const from = profUnlocked ? 'p' : 'e';
  const data = toAscii(JSON.stringify(packGroupe(cid, gid, from)));
  let svg = '';
  try { const q = qrcode(0, 'L'); q.addData(data); q.make(); svg = q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); }
  catch (e) { svg = '<p>Groupe trop grand pour un seul QR code.</p>'; }
  const g = classe(cid).groupes.find(x => x.id === gid);
  openSheet(`<h3>${from === 'p' ? 'À scanner avec l\'iPad du groupe' : 'À scanner avec l\'iPad du prof'}</h3>
    <p class="small mute">${esc(classe(cid).nom)} · ${esc(g.nom)}</p>
    <div class="qr-box">${svg}</div>
    <p class="small mute" style="text-align:center">${from === 'p' ? 'Sur l\'iPad du groupe : « Scanner le QR du prof ».' : 'Montez la luminosité si le scan est difficile.'}</p>
    <button class="btn block" id="no">Fermer</button>`);
  $('#no').onclick = closeSheet;
}

/* scanner : caméra en direct, ou photo du QR en secours */
function scanQr() {
  let stream = null, stop = false;
  onSheetClose = () => { stop = true; if (stream) stream.getTracks().forEach(t => t.stop()); };
  openSheet(`<h3>Scanner un QR code</h3>
    <div class="scan-box"><video id="cam" playsinline muted></video><div class="scan-frame"></div><p id="scan-msg" class="scan-msg">Ouverture de la caméra…</p></div>
    <div class="row" style="margin-top:12px"><label class="btn ghost">Prendre une photo du QR<input type="file" id="ph" accept="image/*" capture="environment" hidden></label><span class="spacer"></span><button class="btn" id="no">Fermer</button></div>`);
  $('#no').onclick = closeSheet;
  const cv = document.createElement('canvas'); const cx = cv.getContext('2d', { willReadFrequently: true });
  const decode = (src, w, h) => {
    const s = Math.min(1, 900 / Math.max(w, h)); cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    cx.drawImage(src, 0, 0, cv.width, cv.height);
    const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'attemptBoth' });
    return r && r.data;
  };
  const done = txt => { closeSheet(); handleScan(txt); };
  $('#ph').onchange = ev => {
    const f = ev.target.files[0]; if (!f) return;
    const img = new Image(); img.onload = () => { const t = decode(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); if (t) done(t); else toast('QR code non trouvé sur la photo : recadrez de plus près'); };
    img.src = URL.createObjectURL(f);
  };
  const vid = $('#cam');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('#scan-msg').textContent = 'Caméra indisponible ici : utilisez « Prendre une photo du QR ».'; return; }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(s => {
    stream = s; if (stop) { onSheetClose && onSheetClose(); s.getTracks().forEach(t => t.stop()); return; }
    vid.srcObject = s; vid.play().catch(() => {}); $('#scan-msg').textContent = 'Visez le QR code';
    const tick = () => {
      if (stop) return;
      if (vid.readyState >= 2 && vid.videoWidth) { const t = decode(vid, vid.videoWidth, vid.videoHeight); if (t) { done(t); return; } }
      setTimeout(() => requestAnimationFrame(tick), 120);
    };
    tick();
  }).catch(() => { const m = $('#scan-msg'); if (m) m.textContent = 'Caméra non autorisée : utilisez « Prendre une photo du QR ».'; });
}

function handleScan(txt) {
  let d; try { d = JSON.parse(txt); } catch (e) { toast('Ce QR code ne vient pas de l\'outil Gym au sol'); return; }
  if (!d || d.a !== 'gs' || !Array.isArray(d.m)) { toast('Ce QR code ne vient pas de l\'outil Gym au sol'); return; }
  if (d.f === 'p' && d.k) DB.pin = d.k;                       /* l'iPad élève reçoit le code du prof */
  const trusted = d.f === 'p' || (!!DB.pin && d.k === DB.pin);
  const c = ensureClasse(d.c, d.n);
  const g = ensureGroupe(c, d.g || nomGroupeAuto(d.m.map(x => ({ prenom: x[0] }))));
  g.vu = now();
  let nv = 0; const aConfirmer = [];
  d.m.forEach(([prenom, nom, vs, ds]) => {
    if (!prenom && !nom) return;
    const e = ensureEleve(c.id, g.id, prenom, nom);
    String(vs || '').split('.').forEach((seg, i) => {
      const fam = FAMILLES[i] && FAMILLES[i].id; if (!fam) return;
      for (const L of seg) {
        if (isV(e.id, fam, L)) continue;
        if (trusted) { if (setV(e.id, fam, L, now(), d.f === 'p' ? 'prof' : 'ipad')) nv++; }
        else aConfirmer.push({ eid: e.id, fam, L });
      }
    });
    String(ds || '').split('.').forEach((seg, i) => {
      const fam = FAMILLES[i] && FAMILLES[i].id; if (!fam) return;
      for (const L of seg) if (!isV(e.id, fam, L)) DB.demandes[dKey(e.id, fam, L)] = DB.demandes[dKey(e.id, fam, L)] || now();
    });
  });
  save();
  const goGroup = () => (cur().name === 'groupe' && cur().p.gid === g.id) ? render(false) : go('groupe', { cid: c.id, gid: g.id });
  if (aConfirmer.length) {
    openSheet(`<h3>${aConfirmer.length} validation${aConfirmer.length > 1 ? 's' : ''} sans code enseignant</h3>
      <p class="small">Elles ont été faites sur un iPad qui n'a pas votre code. Vérifiez avant d'accepter :</p>
      <ul class="mat">${aConfirmer.map(x => `<li>${esc(eleve(x.eid).prenom)} — ${esc(famById(x.fam).court)} ${x.L}</li>`).join('')}</ul>
      <p class="small mute">Pour éviter cela : faites scanner le QR de votre iPad par l'iPad du groupe, il recevra votre code.</p>
      <div class="row end" style="margin-top:14px"><button class="btn ghost" id="no">Ignorer</button><button class="btn ok" id="yes">Accepter</button></div>`);
    $('#no').onclick = () => { closeSheet(); goGroup(); };
    $('#yes').onclick = () => { aConfirmer.forEach(x => setV(x.eid, x.fam, x.L, now(), 'ipad')); save(); closeSheet(); toast(aConfirmer.length + ' validation(s) acceptée(s)'); goGroup(); };
  } else { toast(`${c.nom} · ${g.nom} : ${nv} nouvelle${nv > 1 ? 's' : ''} validation${nv > 1 ? 's' : ''}`); goGroup(); }
}

/* ================= VUES ================= */
const V = {};
function render(scrollTop) { const c = cur(); (V[c.name] || V.home)($('#app'), c.p); if (scrollTop) window.scrollTo(0, 0); }

const HERO_SVG = `<svg viewBox="0 0 300 200" aria-hidden="true"><rect x="10" y="150" width="280" height="40" rx="6" fill="#0f2f7a"/><rect x="10" y="150" width="280" height="8" fill="#e0393e"/>
<circle cx="150" cy="58" r="14" fill="#fff"/><path d="M150 72 L150 118 M150 84 L118 60 M150 84 L182 60 M150 118 L128 150 M150 118 L172 150" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/>
<path d="M60 140 a40 40 0 0 1 60 -60" stroke="#ffffff66" stroke-width="4" fill="none" stroke-dasharray="6 8"/></svg>`;

V.home = (app) => {
  setTop('Gym au sol', 'Validation des ateliers');
  app.innerHTML = `
    <section class="hero"><h1 class="cond">Gymnastique au sol</h1>
      <p>Fiches d'ateliers avec vidéo et critères, progression A → F, validation individuelle par l'enseignant.</p>${HERO_SVG}</section>
    <div class="roles"><button class="btn primary role" id="r-el">Élèves</button><button class="btn role" id="r-pr">Enseignant</button></div>
    <div class="card" style="margin-top:16px"><div class="row"><button class="btn ghost" id="r-sec">Consignes de sécurité</button><button class="btn ghost" id="r-ref">Toutes les fiches</button></div></div>
    <p class="small mute">Fiches, photos et vidéos : « Gym interactif », collège P. Éluard (Caillot / Tomaszower). Usage pédagogique non commercial.</p>`;
  $('#r-el').onclick = () => { DEV.role = 'eleve'; save(); reset('eleveGroupes'); };
  $('#r-pr').onclick = () => askPin(() => { profUnlocked = true; DEV.role = 'prof'; save(); reset('profHome'); }, { trust: true });
  $('#r-sec').onclick = () => go('securite');
  $('#r-ref').onclick = () => go('referentiel', { fam: 'avant' });
};

/* ---------- ÉLÈVES : choisir ou créer son groupe ---------- */
function tousGroupes() {
  const out = [];
  DB.classes.forEach(c => c.groupes.forEach(g => { const els = elevesDe(c.id, g.id); if (els.length) out.push({ c, g, els }); }));
  return out.sort((a, b) => (b.g.vu || 0) - (a.g.vu || 0));
}
V.eleveGroupes = (app) => {
  setTop('Notre groupe', 'Choisissez votre groupe ou créez-le');
  const gs = tousGroupes();
  app.innerHTML = `
    <div class="grid">
      <button class="tile tile-new" id="new"><div class="big">+ Créer notre groupe</div><div class="small mute">Classe, prénoms et noms : c'est tout.</div></button>
      ${gs.map(({ c, g, els }) => `<button class="tile" data-c="${esc(c.id)}" data-g="${esc(g.id)}"><div class="big">${esc(g.nom)}</div>
        <div class="small mute" style="margin:4px 0 6px">${els.map(e => esc(e.prenom)).join(', ')}</div><span class="tag">${esc(c.nom)}</span></button>`).join('')}
    </div>
    <div class="card" style="margin-top:16px"><div class="row"><button class="btn" id="scan">Scanner le QR du prof</button><button class="btn ghost" id="sec">Consignes de sécurité</button></div></div>`;
  $('#new').onclick = () => go('groupeForm', {});
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => go('groupe', { cid: b.dataset.c, gid: b.dataset.g }));
  $('#scan').onclick = scanQr;
  $('#sec').onclick = () => go('securite');
};

V.groupeForm = (app, p) => {
  setTop('Créer notre groupe', 'Sur cet iPad');
  const st = p.st || (p.st = { classe: '', niv: 0, nom: '', m: [{ prenom: '', nom: '' }, { prenom: '', nom: '' }, { prenom: '', nom: '' }] });
  const draw = () => {
    app.innerHTML = `<div class="card form-card">
      <label class="f" for="fc">Classe</label>
      <input type="text" id="fc" list="dl-c" value="${esc(st.classe)}" placeholder="ex. 6eB" autocomplete="off">
      <datalist id="dl-c">${DB.classes.map(c => `<option value="${esc(c.nom)}">`).join('')}</datalist>
      <label class="f">Niveau</label>
      <div class="seg">${[1, 2].map(n => `<button class="btn ${st.niv === n ? 'on' : ''}" data-n="${n}">${n === 1 ? '6e' : '3e'}<br><small>${NIVEAUX_CLASSE[n].nom} (${NIVEAUX_CLASSE[n].lettres[0]} à ${NIVEAUX_CLASSE[n].lettres[3]})</small></button>`).join('')}</div>
      <label class="f" for="fg">Nom du groupe <span class="mute small">(facultatif)</span></label>
      <input type="text" id="fg" value="${esc(st.nom)}" placeholder="ex. Les Pumas" autocomplete="off">
      <label class="f">Membres du groupe</label>
      <div class="members">${st.m.map((x, i) => `<div class="mrow"><input type="text" data-i="${i}" data-k="prenom" value="${esc(x.prenom)}" placeholder="Prénom" autocomplete="off"><input type="text" data-i="${i}" data-k="nom" value="${esc(x.nom)}" placeholder="Nom" autocomplete="off">
        <button class="icon-btn rm" data-rm="${i}" aria-label="Retirer">✕</button></div>`).join('')}</div>
      <button class="btn ghost" id="add" style="margin-top:8px">+ Ajouter un membre</button>
      <p class="small mute" style="margin-top:12px">Écrivez vos vrais prénoms et noms : c'est ainsi que l'iPad du prof vous retrouve.</p>
      <button class="btn primary block" id="ok" style="margin-top:6px">C'est parti</button></div>`;
    app.querySelectorAll('[data-i]').forEach(i => i.oninput = () => { st.m[+i.dataset.i][i.dataset.k] = i.value; });
    $('#fc').oninput = e => {
      st.classe = e.target.value;
      const ex = DB.classes.find(c => norm(c.nom) === norm(st.classe));
      if (ex) { if (st.niv !== ex.niv) { st.niv = ex.niv; draw(); $('#fc').focus(); } }
      else if (!st.niv) { const d = norm(st.classe)[0]; if (d === '6' || d === '3') { st.niv = d === '6' ? 1 : 2; draw(); const f = $('#fc'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
    };
    $('#fg').oninput = e => { st.nom = e.target.value; };
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { st.niv = +b.dataset.n; draw(); });
    app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { if (st.m.length > 1) { st.m.splice(+b.dataset.rm, 1); draw(); } });
    $('#add').onclick = () => { st.m.push({ prenom: '', nom: '' }); draw(); app.querySelector(`[data-i="${st.m.length - 1}"]`).focus(); };
    $('#ok').onclick = () => {
      const membres = st.m.filter(x => x.prenom.trim() && x.nom.trim());
      if (!st.classe.trim()) { toast('Indiquez votre classe'); $('#fc').focus(); return; }
      if (!st.niv) { toast('Choisissez 6e ou 3e'); return; }
      if (!membres.length) { toast('Indiquez au moins un prénom et un nom'); return; }
      if (st.m.some(x => (x.prenom.trim() && !x.nom.trim()) || (!x.prenom.trim() && x.nom.trim()))) { toast('Chaque membre a besoin d\'un prénom ET d\'un nom'); return; }
      const c = ensureClasse(st.classe, st.niv);
      const g = ensureGroupe(c, st.nom.trim() || nomGroupeAuto(membres));
      membres.forEach(x => ensureEleve(c.id, g.id, x.prenom, x.nom));
      g.vu = now(); save();
      reset('eleveGroupes'); go('groupe', { cid: c.id, gid: g.id });
    };
  };
  draw();
};

function ajouterMembre(cid, gid) {
  openSheet(`<h3>Ajouter un membre</h3><label class="f" for="pn">Prénom</label><input type="text" id="pn" autocomplete="off"><label class="f" for="nn">Nom</label><input type="text" id="nn" autocomplete="off">
    <div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">Ajouter</button></div>`);
  setTimeout(() => $('#pn').focus(), 50);
  $('#no').onclick = closeSheet;
  $('#yes').onclick = () => { const p = $('#pn').value.trim(), n = $('#nn').value.trim(); if (!p || !n) { toast('Prénom et nom'); return; } ensureEleve(cid, gid, p, n); save(); closeSheet(); render(false); };
}

/* ---------- PROF : accueil ---------- */
V.profHome = (app) => {
  if (!profUnlocked) return reset('home');
  setTop('Mes classes', 'Mode enseignant');
  const tiles = DB.classes.map(c => {
    const els = elevesDe(c.id); const dem = nbDemandes(els);
    return `<button class="tile" data-c="${esc(c.id)}"><div class="big">${esc(c.nom)}</div>
      <div class="row small" style="margin-top:6px"><span class="tag">${NIVEAUX_CLASSE[c.niv].nom} · ${NIVEAUX_CLASSE[c.niv].sous}</span>
      <span class="mute">${els.length} élève${els.length > 1 ? 's' : ''} · ${c.groupes.length} groupe${c.groupes.length > 1 ? 's' : ''}</span>
      ${dem ? `<span class="tag red">${dem} demande${dem > 1 ? 's' : ''}</span>` : ''}</div></button>`;
  }).join('');
  app.innerHTML = `
    <button class="btn primary block scan-cta" id="scan">Scanner le QR d'un groupe</button>
    ${DB.classes.length ? '' : '<div class="card empty">Les classes et les groupes apparaissent ici au fur et à mesure des scans. Vous pouvez aussi créer une classe à la main.</div>'}
    <div class="grid">${tiles}<button class="tile tile-new" id="add-c"><div class="big">+ Nouvelle classe</div><div class="small mute">Facultatif : saisie ou copier-coller Pronote</div></button></div>
    <div class="card" style="margin-top:16px"><h3>Outils</h3><div class="row">
      <button class="btn ghost" id="t-sec">Consignes de sécurité</button><button class="btn ghost" id="t-ref">Toutes les fiches</button>
      <button class="btn ghost" id="t-save">Sauvegarde</button><button class="btn ghost" id="t-pin">Changer le code</button></div></div>`;
  $('#scan').onclick = scanQr;
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => go('classe', { cid: b.dataset.c }));
  $('#add-c').onclick = () => classeSheet();
  $('#t-sec').onclick = () => go('securite');
  $('#t-ref').onclick = () => go('referentiel', { fam: 'avant' });
  $('#t-save').onclick = () => go('sauvegarde');
  $('#t-pin').onclick = () => askPin(() => askPin(() => {}, { change: true }), { title: 'Code actuel' });
};

function classeSheet(c) {
  let niv = c ? c.niv : 1;
  const draw = () => {
    openSheet(`<h3>${c ? 'Modifier la classe' : 'Nouvelle classe'}</h3>
      <label class="f" for="cn">Nom de la classe</label><input type="text" id="cn" value="${esc(c ? c.nom : '')}" placeholder="6eB" autocomplete="off">
      <label class="f">Niveau de pratique</label>
      <div class="seg">${[1, 2].map(n => `<button class="btn ${niv === n ? 'on' : ''}" data-n="${n}">${NIVEAUX_CLASSE[n].nom}<br><small>${NIVEAUX_CLASSE[n].sous}</small></button>`).join('')}</div>
      <div class="row end" style="margin-top:18px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">Enregistrer</button></div>`);
    $('#sheet').querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const v = $('#cn').value; niv = +b.dataset.n; draw(); $('#cn').value = v; });
    $('#no').onclick = closeSheet;
    $('#yes').onclick = () => {
      const nom = $('#cn').value.trim(); if (!nom) { $('#cn').focus(); return; }
      if (c) { c.nom = nom; c.niv = niv; } else ensureClasse(nom, niv).niv = niv;
      save(); closeSheet(); render(false);
    };
  };
  draw();
}

/* ---------- PROF : une classe ---------- */
V.classe = (app, { cid }) => {
  const c = classe(cid); if (!c || !profUnlocked) return reset(profUnlocked ? 'profHome' : 'home');
  setTop(c.nom, NIVEAUX_CLASSE[c.niv].nom + ' · ' + NIVEAUX_CLASSE[c.niv].sous);
  const gTiles = c.groupes.map(g => {
    const els = elevesDe(cid, g.id); const dem = nbDemandes(els);
    const tot = els.reduce((n, e) => n + FAMILLES.reduce((m, f) => m + nbValides(e.id, f.id), 0), 0);
    return `<button class="tile" data-g="${esc(g.id)}"><div class="big">${esc(g.nom)}</div>
      <div class="small mute" style="margin:4px 0 6px">${els.map(e => esc(e.prenom)).join(', ') || 'Aucun élève'}</div>
      <div class="row small"><span class="tag ok">${tot} validation${tot > 1 ? 's' : ''}</span>${dem ? `<span class="tag red">${dem} demande${dem > 1 ? 's' : ''}</span>` : ''}</div></button>`;
  }).join('');
  const sans = elevesDe(cid, '');
  app.innerHTML = `
    <div class="row" style="margin-bottom:12px"><h2 style="margin:0">Groupes</h2><span class="spacer"></span>
      <button class="btn primary" id="scan">Scanner un QR</button><button class="btn" id="add-g">+ Groupe</button><button class="btn" id="add-e">+ Élèves</button></div>
    ${c.groupes.length ? `<div class="grid">${gTiles}</div>` : `<div class="card empty">Aucun groupe pour l'instant : scannez le QR des iPad élèves.</div>`}
    ${sans.length ? `<div class="card" style="margin-top:14px"><h3>Élèves sans groupe (${sans.length})</h3>
      ${sans.map(e => `<div class="list-item"><span style="flex:1">${esc(e.prenom)} ${esc(e.nom)}</span><button class="btn ghost" data-e="${esc(e.id)}">Placer</button></div>`).join('')}</div>` : ''}
    <div class="card" style="margin-top:14px"><h3>Où en est la classe ?</h3>${statsHtml(cid)}</div>
    <div class="card"><div class="row"><button class="btn ghost" id="csv">Exporter les résultats (CSV)</button>
      <span class="spacer"></span><button class="btn ghost" id="edit">Modifier</button><button class="btn danger" id="del">Supprimer</button></div></div>`;
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => go('groupe', { cid, gid: b.dataset.g }));
  app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => placerSheet(b.dataset.e));
  $('#scan').onclick = scanQr;
  $('#add-g').onclick = () => inputSheet('Nouveau groupe', 'Groupe ' + (c.groupes.length + 1), nom => { ensureGroupe(c, nom); save(); render(false); }, 'Créer');
  $('#add-e').onclick = () => elevesSheet(cid, '');
  $('#csv').onclick = () => exportCsv(c);
  $('#edit').onclick = () => classeSheet(c);
  $('#del').onclick = () => confirmSheet(`Supprimer la classe ${c.nom}, ses élèves et toutes leurs validations ?`, 'Supprimer', () => {
    elevesDe(cid).forEach(e => { delete DB.eleves[e.id]; delete DB.valid[e.id]; });
    DB.classes = DB.classes.filter(x => x.id !== cid); save(); back();
  }, true);
};

function statsHtml(cid) {
  const c = classe(cid); const els = elevesDe(cid); const ls = NIVEAUX_CLASSE[c.niv].lettres;
  if (!els.length) return '<p class="mute">Pas encore d\'élèves.</p>';
  const rows = FAMILLES.map(f => {
    const cnt = [0, 0, 0, 0, 0];
    els.forEach(e => { let k = 0; for (const L of ls) { if (isV(e.id, f.id, L)) k++; else break; } cnt[k]++; });
    const segs = cnt.map((n, k) => n ? `<span class="k${k}" style="width:${(n / els.length * 100).toFixed(1)}%" title="${k ? ls[k - 1] : 'Aucun'} : ${n}">${k ? ls[k - 1] : '–'} ${n}</span>` : '').join('');
    return `<div class="bar-row"><div class="small"><b>${esc(f.court)}</b></div><div class="stack-bar">${segs}</div></div>`;
  }).join('');
  return `<div class="bars">${rows}</div><p class="small mute" style="margin-top:10px">Chaque barre répartit les ${els.length} élèves selon le dernier niveau validé (– = aucun).</p>`;
}

function placerSheet(eid) {
  const e = eleve(eid); const c = classe(e.classe);
  openSheet(`<h3>${esc(e.prenom)} ${esc(e.nom)}</h3><label class="f" for="gs">Groupe</label>
    <select id="gs"><option value="">Sans groupe</option>${c.groupes.map(g => `<option value="${esc(g.id)}" ${e.groupe === g.id ? 'selected' : ''}>${esc(g.nom)}</option>`).join('')}</select>
    <div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">Enregistrer</button></div>`);
  $('#no').onclick = closeSheet;
  $('#yes').onclick = () => { e.groupe = $('#gs').value; e.u = now(); save(); closeSheet(); render(false); };
}

function parseNoms(txt) {
  const out = [];
  txt.split(/\r?\n/).forEach(line => {
    const l = line.trim().replace(/^﻿/, ''); if (!l) return;
    if (/\bnom\b/i.test(l) && /pr[ée]nom/i.test(l)) return;
    const parts = l.split(/[;\t,]/).map(s => s.trim().replace(/^"|"$/g, '')).filter(Boolean);
    let nom, prenom;
    if (parts.length >= 2) { nom = parts[0]; prenom = parts[1]; }
    else {
      const w = l.split(/\s+/);
      const up = w.filter(x => x.length > 1 && x === x.toUpperCase() && /[A-ZÀ-Ý]/.test(x));
      if (up.length && up.length < w.length) { nom = up.join(' '); prenom = w.filter(x => !up.includes(x)).join(' '); }
      else { prenom = w[0]; nom = w.slice(1).join(' '); }
    }
    out.push({ nom: nom || '', prenom: prenom || '' });
  });
  return out;
}
function elevesSheet(cid, gid) {
  const c = classe(cid);
  openSheet(`<h3>Ajouter des élèves</h3>
    <p class="small mute">Un élève par ligne : « NOM Prénom » (copier-coller Pronote) ou « Nom;Prénom ». Ou importez un CSV. Les élèves déjà présents ne sont pas dupliqués.</p>
    <textarea id="ta" placeholder="MARTIN Léa&#10;DUPONT Hugo"></textarea>
    <div class="row" style="margin-top:8px"><label class="btn ghost">Importer un CSV<input type="file" id="fi" accept=".csv,.txt,text/csv,text/plain" hidden></label></div>
    <label class="f" for="gs">Placer dans</label>
    <select id="gs"><option value="">Sans groupe</option>${c.groupes.map(g => `<option value="${esc(g.id)}" ${gid === g.id ? 'selected' : ''}>${esc(g.nom)}</option>`).join('')}</select>
    <div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">Ajouter</button></div>`);
  $('#fi').onchange = async ev => { const f = ev.target.files[0]; if (f) $('#ta').value = await f.text(); };
  $('#no').onclick = closeSheet;
  $('#yes').onclick = () => {
    const list = parseNoms($('#ta').value); if (!list.length) { $('#ta').focus(); return; }
    const g = $('#gs').value;
    list.forEach(x => ensureEleve(cid, g, x.prenom, x.nom));
    save(); closeSheet(); toast(list.length + ' élève(s) ajouté(s)'); render(false);
  };
}

/* ---------- GROUPE (prof et élèves) : tableau ---------- */
V.groupe = (app, { cid, gid }) => {
  const c = classe(cid); const g = c && c.groupes.find(x => x.id === gid);
  if (!g) return reset(profUnlocked ? 'profHome' : 'eleveGroupes');
  setTop(g.nom, c.nom + ' · ' + NIVEAUX_CLASSE[c.niv].sous);
  const els = elevesDe(cid, gid);
  const ls = NIVEAUX_CLASSE[c.niv].lettres;
  const rows = els.map(e => `<tr><td class="name"><button class="name-btn" data-e="${esc(e.id)}">${esc(e.prenom)}<small>${esc(e.nom)}</small></button></td>
    ${FAMILLES.map(f => {
      const a = acquis(e.id, f.id); const p = prochain(e.id, f.id); const d = aDemande(e.id, f.id);
      return `<td><button class="cell ${!p ? 'done' : a ? 'has' : ''}" data-e="${esc(e.id)}" data-f="${f.id}" aria-label="${esc(e.prenom)} ${esc(f.nom)}">
        <span class="got">${a || '–'}</span><span class="next">${p ? 'vers ' + p : 'terminé'}</span>${d ? '<span class="ask" title="Validation demandée"></span>' : ''}</button></td>`;
    }).join('')}</tr>`).join('');
  const qrBtns = profUnlocked
    ? `<button class="btn primary" id="qr">QR pour l'iPad du groupe</button><button class="btn" id="scan">Scanner un QR</button>`
    : `<button class="btn primary" id="qr">Montrer notre QR au prof</button><button class="btn" id="scan">Scanner le QR du prof</button>`;
  app.innerHTML = `
    ${els.length ? `<table class="board"><thead><tr><th>Élève</th>${FAMILLES.map(f => `<th>${esc(f.court)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      <div class="legend"><span><i style="background:var(--ok-soft)"></i>dernier niveau validé</span><span><i style="background:var(--ok)"></i>${ls[ls.length - 1]} validé</span><span><i style="background:var(--warn);border-radius:50%"></i>validation demandée</span></div>`
    : `<div class="card empty">Aucun élève dans ce groupe.</div>`}
    <p class="small mute" style="margin-top:10px">${profUnlocked ? 'Touchez une case pour ouvrir l\'atelier à valider ; un prénom pour corriger son parcours.' : 'Touchez la case de ton prénom pour voir ton atelier.'}</p>
    <div class="card"><div class="row">${qrBtns}</div></div>
    <div class="card"><div class="row">
      ${profUnlocked ? `<button class="btn ghost" id="add-e">+ Élèves</button><button class="btn ghost" id="ren">Renommer</button><span class="spacer"></span><button class="btn danger" id="del">Supprimer le groupe</button>`
      : `<button class="btn ghost" id="add-m">+ Ajouter un membre</button><button class="btn ghost" id="sec">Consignes de sécurité</button>`}</div></div>`;
  app.querySelectorAll('.cell').forEach(b => b.onclick = () => { const eid = b.dataset.e, fam = b.dataset.f; go('fiche', { fam, L: prochain(eid, fam) || acquis(eid, fam), eid }); });
  app.querySelectorAll('.name-btn').forEach(b => b.onclick = () => go('parcours', { eid: b.dataset.e }));
  $('#qr').onclick = () => { g.vu = now(); save(); showQr(cid, gid); };
  $('#scan').onclick = scanQr;
  if (profUnlocked) {
    $('#add-e').onclick = () => elevesSheet(cid, gid);
    $('#ren').onclick = () => inputSheet('Renommer le groupe', g.nom, v => { g.nom = v; save(); render(false); });
    $('#del').onclick = () => confirmSheet(`Supprimer ${g.nom} ? Les élèves restent dans la classe, sans groupe.`, 'Supprimer', () => {
      els.forEach(e => { e.groupe = ''; e.u = now(); }); c.groupes = c.groupes.filter(x => x.id !== gid); save(); back();
    }, true);
  } else {
    $('#add-m').onclick = () => ajouterMembre(cid, gid);
    $('#sec').onclick = () => go('securite');
  }
};

/* ---------- parcours d'un élève ---------- */
function ladder(eid, fam, forProf) {
  const p = prochain(eid, fam);
  return `<div class="ladder">${lettresDe(eid).map(L => {
    const v = isV(eid, fam, L); const isCur = L === p; const locked = !v && !isCur && !forProf;
    return `<button class="rung ${v ? 'v' : ''} ${isCur ? 'cur' : ''} ${locked ? 'locked' : ''}" data-f="${fam}" data-l="${L}" aria-label="Niveau ${L}${v ? ' validé' : ''}">${L}</button>`;
  }).join('')}</div>`;
}
V.parcours = (app, { eid }) => {
  const e = eleve(eid); if (!e) return back();
  const c = classe(e.classe); const g = c.groupes.find(x => x.id === e.groupe);
  setTop(e.prenom + ' ' + e.nom, c.nom + (g ? ' · ' + g.nom : ''));
  app.innerHTML = `
    <div class="fam-grid">${FAMILLES.map(f => {
      const p = prochain(eid, f.id); const showL = p || acquis(eid, f.id); const F = FICHES[f.id][showL];
      const vs = lettresDe(eid).filter(L => isV(eid, f.id, L)).map(L => L + ' le ' + fmtDate(DB.valid[eid][f.id][L].t));
      return `<div class="card fam"><button class="tile" style="padding:0;border:0" data-open="${f.id}">
          <img src="media/v${F.m}.jpg" alt="" loading="lazy"><div class="in"><div class="big cond" style="font-size:22px">${esc(f.nom)}</div>
          <div class="small">${p ? `Atelier ${p} : ${esc(F.el)}` : '<b style="color:var(--ok)">Tous les niveaux sont validés !</b>'}</div>
          ${aDemande(eid, f.id) ? '<span class="tag red" style="margin-top:6px">Validation demandée</span>' : ''}</div></button>
        <div class="in" style="padding-top:0">${ladder(eid, f.id, profUnlocked)}
        ${profUnlocked ? `<p class="small mute" style="margin:8px 0 0">${vs.length ? 'Validé : ' + vs.join(', ') : 'Aucun niveau validé'}</p>` : ''}</div></div>`;
    }).join('')}</div>
    ${profUnlocked ? `<p class="small mute">Touchez une lettre pour ouvrir la fiche, valider ou retirer une validation.</p>
    <div class="card"><div class="row"><button class="btn ghost" id="pl">Changer de groupe</button><button class="btn ghost" id="ren">Corriger le nom</button><button class="btn ghost" id="fus">Fusionner un doublon</button>
      <span class="spacer"></span><button class="btn danger" id="del">Retirer l'élève</button></div></div>` : ''}`;
  app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const fam = b.dataset.open; go('fiche', { fam, L: prochain(eid, fam) || acquis(eid, fam), eid }); });
  app.querySelectorAll('.rung').forEach(b => b.onclick = () => {
    const fam = b.dataset.f, L = b.dataset.l;
    if (profUnlocked) rungSheet(eid, fam, L);
    else if (b.classList.contains('locked')) toast('Valide d\'abord le niveau ' + prochain(eid, fam));
    else go('fiche', { fam, L, eid });
  });
  if (!profUnlocked) return;
  $('#pl').onclick = () => placerSheet(eid);
  $('#ren').onclick = () => {
    openSheet(`<h3>Corriger le nom</h3><label class="f" for="pn">Prénom</label><input type="text" id="pn" value="${esc(e.prenom)}"><label class="f" for="nn">Nom</label><input type="text" id="nn" value="${esc(e.nom)}">
      <p class="small mute">Attention : l'iPad du groupe doit utiliser la même orthographe, sinon un doublon sera créé au prochain scan.</p>
      <div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">Enregistrer</button></div>`);
    $('#no').onclick = closeSheet;
    $('#yes').onclick = () => { e.prenom = cap($('#pn').value); e.nom = cap($('#nn').value); e.u = now(); save(); closeSheet(); render(false); };
  };
  $('#fus').onclick = () => {
    const autres = elevesDe(e.classe).filter(x => x.id !== eid);
    openSheet(`<h3>Fusionner avec ${esc(e.prenom)} ${esc(e.nom)}</h3><p class="small">Choisissez le doublon (faute de frappe sur un iPad) : ses validations sont ajoutées ici, puis il est supprimé.</p>
      <select id="dup">${autres.map(x => `<option value="${esc(x.id)}">${esc(x.prenom)} ${esc(x.nom)}</option>`).join('')}</select>
      <div class="row end" style="margin-top:16px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes" ${autres.length ? '' : 'disabled'}>Fusionner</button></div>`);
    $('#no').onclick = closeSheet;
    $('#yes').onclick = () => {
      const did = $('#dup').value; const src = DB.valid[did] || {};
      Object.keys(src).forEach(fam => Object.keys(src[fam]).forEach(L => setV(eid, fam, L, src[fam][L].t, src[fam][L].s)));
      Object.keys(DB.demandes).forEach(k => { const [x, fam, L] = k.split('|'); if (x === did) { if (!isV(eid, fam, L)) DB.demandes[dKey(eid, fam, L)] = DB.demandes[k]; delete DB.demandes[k]; } });
      delete DB.eleves[did]; delete DB.valid[did]; save(); closeSheet(); toast('Fusion faite'); render(false);
    };
  };
  $('#del').onclick = () => confirmSheet(`Retirer ${e.prenom} ${e.nom} et ses validations ?`, 'Retirer', () => { delete DB.eleves[eid]; delete DB.valid[eid]; save(); back(); }, true);
};
function rungSheet(eid, fam, L) {
  const v = isV(eid, fam, L); const e = eleve(eid);
  openSheet(`<h3>${esc(famById(fam).nom)} — niveau ${L}</h3><p class="mute">${esc(FICHES[fam][L].el)} · ${esc(e.prenom)}</p>
    <div class="row" style="margin-top:14px"><button class="btn primary" id="see">Voir la fiche</button>
    ${v ? `<button class="btn danger" id="rm">Retirer la validation</button>` : `<button class="btn ok" id="ok">Marquer validé</button>`}<button class="btn ghost" id="no">Fermer</button></div>
    <p class="small mute" style="margin-top:10px">${v ? 'Retirer ce niveau retire aussi les niveaux supérieurs de la famille (sur cet iPad uniquement).' : 'Marquer ce niveau valide aussi les niveaux précédents de la famille.'}</p>`);
  $('#no').onclick = closeSheet;
  $('#see').onclick = () => { closeSheet(); go('fiche', { fam, L, eid }); };
  if (v) $('#rm').onclick = () => { retirer(eid, fam, L); closeSheet(); render(false); toast('Validation retirée'); };
  else $('#ok').onclick = () => { const ls = lettresDe(eid); ls.slice(0, ls.indexOf(L) + 1).forEach(x => valider([eid], fam, x)); closeSheet(); render(false); toast('Validé'); };
}

/* ---------- FICHE ATELIER ---------- */
V.fiche = (app, { fam, L, eid, rem }) => {
  const base = FICHES[fam][L]; const F = rem && base.rem ? base.rem : base;
  const f = famById(fam); const e = eid && eleve(eid);
  const ls = e ? lettresDe(eid) : LETTRES;
  setTop(f.nom, (rem ? 'Remédiation ' : 'Niveau ') + L + (e ? ' · ' + e.prenom + ' ' + e.nom : ''));
  const i = ls.indexOf(L);
  const prevL = i > 0 ? ls[i - 1] : null; const nextL = i >= 0 && i < ls.length - 1 ? ls[i + 1] : null;
  const canNext = nextL && (profUnlocked || !e || isV(eid, fam, L));
  app.innerHTML = `
    <div class="fiche">
      <div>
        <div class="video-box"><video id="vid" src="media/v${F.m}.mp4" poster="media/v${F.m}.jpg" muted loop playsinline autoplay preload="auto"></video>
          <div class="vbar"><button class="btn" id="vp">Pause</button><button class="btn" id="vs">Ralenti</button><button class="btn" id="vr">Recommencer</button></div></div>
        ${F.photo ? `<details class="card" style="margin-top:12px"><summary class="cond" style="font-size:18px;cursor:pointer">Installation de l'atelier</summary><img class="photo" src="media/p${F.m}.jpg" alt="Installation du matériel" loading="lazy"></details>` : ''}
      </div>
      <div>
        <div class="card">
          <div class="lvl-head"><div class="lvl-letter ${rem ? 'rem' : ''}">${L}</div><div><h2>${esc(F.el)}</h2>${rem ? '<span class="tag red">Atelier de remédiation</span>' : ''}</div></div>
          <h3 style="margin-top:14px">Critères de réalisation</h3>
          <ol class="crit">${F.cr.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
          <h3 style="margin-top:14px">Matériel</h3><ul class="mat">${F.mat.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          ${base.rem ? `<div class="row" style="margin-top:14px"><button class="btn ${rem ? '' : 'ghost'}" id="remb">${rem ? 'Revenir à l\'atelier ' + L : 'Je n\'y arrive pas : atelier de remédiation'}</button></div>` : ''}
        </div>
        ${e ? validationBox(eid, fam, L) : ''}
        <div class="row" style="margin-top:4px">${prevL ? `<button class="btn ghost" id="pv">← Niveau ${prevL}</button>` : ''}<span class="spacer"></span>
          ${nextL ? `<button class="btn ghost" id="nx" ${canNext ? '' : 'disabled'}>Niveau ${nextL} →</button>` : ''}</div>
        ${nextL && !canNext ? `<p class="small mute">Valide d'abord le niveau ${L} pour passer au niveau ${nextL}.</p>` : ''}
      </div>
    </div>`;
  const vid = $('#vid');
  try { vid.play().catch(() => {}); } catch (_) {}
  $('#vp').onclick = () => { if (vid.paused) { vid.play().catch(() => {}); $('#vp').textContent = 'Pause'; } else { vid.pause(); $('#vp').textContent = 'Lecture'; } };
  $('#vs').onclick = () => { const s = vid.playbackRate === 1 ? 0.4 : 1; vid.playbackRate = s; $('#vs').classList.toggle('on', s !== 1); };
  $('#vr').onclick = () => { vid.currentTime = 0; vid.play().catch(() => {}); $('#vp').textContent = 'Pause'; };
  if ($('#remb')) $('#remb').onclick = () => replace('fiche', { fam, L, eid, rem: !rem });
  if ($('#pv')) $('#pv').onclick = () => replace('fiche', { fam, L: prevL, eid });
  if ($('#nx')) $('#nx').onclick = () => replace('fiche', { fam, L: nextL, eid });
  if (e) bindValidation(eid, fam, L);
};

function matesChecklist(eid, fam, L) {
  const e = eleve(eid); const mates = e.groupe ? elevesDe(e.classe, e.groupe) : [e];
  return `<div class="who">${mates.map(m => {
    const ok = prochain(m.id, fam) === L; const d = DB.demandes[dKey(m.id, fam, L)];
    return `<label class="${ok ? '' : 'dis'}"><input type="checkbox" value="${esc(m.id)}" ${m.id === eid ? 'checked' : ''} ${ok ? '' : 'disabled'}>
      <span>${esc(m.prenom)}${ok ? (d ? ' <span class="tag red">demande</span>' : '') : ` <span class="small mute">(${isV(m.id, fam, L) ? 'déjà validé' : 'niveau ' + (prochain(m.id, fam) || '–')})</span>`}</span></label>`;
  }).join('')}</div>`;
}
function validationBox(eid, fam, L) {
  const e = eleve(eid);
  if (isV(eid, fam, L)) return `<div class="card valid-box"><h3>Niveau ${L} validé ✓</h3><p class="small">Le ${fmtDate(DB.valid[eid][fam][L].t)}.</p></div>`;
  const p = prochain(eid, fam);
  if (p !== L) return `<div class="card"><p class="mute">Cet atelier n'est pas encore ouvert : ${esc(e.prenom)} travaille le niveau ${p}.</p></div>`;
  if (profUnlocked) return `<div class="card valid-box"><h3>Validation — niveau ${L}</h3>
      <div class="rule">Réussi du premier coup : pas de grosse faute, réception maîtrisée.</div>
      ${matesChecklist(eid, fam, L)}<button class="btn ok block" id="val">Valider le niveau ${L}</button></div>`;
  const d = DB.demandes[dKey(eid, fam, L)];
  return `<div class="card"><h3>Prêt·e à être validé·e ?</h3>
    <p class="small">Seul l'enseignant valide. L'élément doit être réussi du premier coup.</p>
    <div class="row"><button class="btn ${d ? 'ghost' : 'primary'}" id="dem">${d ? 'Demande faite — annuler' : 'Je demande la validation'}</button>
    <button class="btn ok" id="valpin">Validation enseignant</button></div></div>`;
}
function bindValidation(eid, fam, L) {
  const doVal = () => {
    const ids = [...document.querySelectorAll('.who input:checked')].map(i => i.value);
    if (!ids.length) { toast('Cochez au moins un élève'); return false; }
    const n = valider(ids, fam, L); toast(n + ' validation' + (n > 1 ? 's' : '') + ' — niveau ' + L); return true;
  };
  if ($('#val')) $('#val').onclick = () => { if (doVal()) render(false); };
  if ($('#dem')) $('#dem').onclick = () => {
    const k = dKey(eid, fam, L);
    if (DB.demandes[k]) delete DB.demandes[k]; else DB.demandes[k] = now();
    save(); render(false); if (DB.demandes[k]) toast('Demande enregistrée : montrez votre QR au prof');
  };
  if ($('#valpin')) $('#valpin').onclick = () => askPin(() => {
    openSheet(`<h3>Validation — ${esc(famById(fam).court)} niveau ${L}</h3><div class="rule">Réussi du premier coup : pas de grosse faute, réception maîtrisée.</div>
      ${matesChecklist(eid, fam, L)}<div class="row end" style="margin-top:12px"><button class="btn ghost" id="no">Annuler</button><button class="btn ok" id="yes">Valider</button></div>`);
    $('#no').onclick = closeSheet;
    $('#yes').onclick = () => { if (doVal()) { closeSheet(); render(false); } };
  }, { title: 'Code enseignant', sub: 'Validation du niveau ' + L });
}

/* ---------- référentiel / sécurité ---------- */
V.referentiel = (app, { fam }) => {
  setTop('Toutes les fiches', 'Niveaux A à F');
  app.innerHTML = `<div class="seg" style="flex-wrap:wrap;margin-bottom:14px">${FAMILLES.map(f => `<button class="btn ${f.id === fam ? 'on' : ''}" data-f="${f.id}">${esc(f.court)}</button>`).join('')}</div>
    <div class="grid">${LETTRES.map(L => { const F = FICHES[fam][L]; return `<button class="tile" style="padding:0;overflow:hidden" data-l="${L}">
      <img src="media/v${F.m}.jpg" alt="" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#000">
      <div style="padding:12px 14px"><span class="tag">Niveau ${L}</span><div class="big" style="font-size:20px;margin-top:6px">${esc(F.el)}</div>${F.rem ? '<span class="small mute">+ atelier de remédiation</span>' : ''}</div></button>`; }).join('')}</div>`;
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => replace('referentiel', { fam: b.dataset.f }));
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => go('fiche', { fam, L: b.dataset.l }));
};
V.securite = (app) => {
  setTop('Consignes de sécurité', 'À lire avant de pratiquer');
  app.innerHTML = `
    <div class="rule">Interdiction de travailler des éléments d'un niveau supérieur sans avoir validé le précédent.</div>
    <div class="rule">Interdiction de travailler d'autres éléments que ceux indiqués sur la progression.</div>
    <div class="grid" style="margin-top:14px">
      <div class="card"><h3>Parade et aide</h3><p><b>Parade :</b> assurer la sécurité du partenaire en cas de difficulté (déséquilibre, mauvaise impulsion…).</p>
        <p><b>Aide :</b> accompagner le partenaire du début à la fin pour l'aider à réaliser l'élément.</p>
        <ul class="mat"><li>Se placer de manière adaptée (ni trop près, ni trop loin, de profil…)</li><li>Être vigilant du début à la fin de l'élément</li><li>Communication simple et réduite : ne pas crier, utiliser un code simple</li></ul></div>
      <div class="card"><h3>Matériel et espace</h3><p>Un seul élève passe sur l'atelier, les autres libèrent l'espace. Avant chaque passage, le groupe vérifie que :</p>
        <ul class="mat"><li>les tapis sont bien en place, collés les uns aux autres ;</li><li>l'espace de travail est libre.</li></ul>
        <ul class="mat" style="margin-top:8px"><li>« J'attends que l'élève précédent ait terminé »</li><li>« Je ne traverse pas la zone d'atelier »</li></ul></div>
      <div class="card"><h3>Validation des ateliers</h3><p>Seul l'enseignant peut valider un niveau. L'élément doit être réussi du premier coup : pas de grosse faute d'exécution, réception maîtrisée (pas de chute).</p>
        <p><b>« Simple et correct vaut mieux que difficile et incorrect. »</b></p></div>
    </div>`;
};

/* ---------- sauvegarde (prof) ---------- */
V.sauvegarde = (app) => {
  if (!profUnlocked) return reset('home');
  setTop('Sauvegarde', 'Fichier de secours de cet iPad');
  app.innerHTML = `
    <div class="card"><h3>Exporter une sauvegarde</h3><p class="small">Toutes les classes, groupes, élèves et validations de cet iPad, dans un fichier.</p>
      <button class="btn primary" id="all">Créer la sauvegarde</button></div>
    <div class="card"><h3>Restaurer / fusionner</h3><p class="small">Les données du fichier sont ajoutées, rien n'est effacé.</p>
      <div class="row"><label class="btn">Choisir un fichier<input type="file" id="fi" accept=".json,application/json,text/plain" hidden></label><button class="btn ghost" id="paste">Coller le texte</button></div></div>
    <p class="small mute">Les données restent sur l'iPad : rien n'est envoyé sur internet.</p>`;
  $('#all').onclick = () => offerFile('gym-sol-sauvegarde.json', JSON.stringify({ app: 'gym-sol', v: 1, date: now(), pin: DB.pin, classes: DB.classes, eleves: Object.values(DB.eleves), valid: DB.valid, demandes: DB.demandes }), 'application/json');
  $('#fi').onchange = async ev => { const f = ev.target.files[0]; if (f) importBackup(await f.text()); ev.target.value = ''; };
  $('#paste').onclick = () => {
    openSheet(`<h3>Coller le contenu de la sauvegarde</h3><textarea id="ta"></textarea><div class="row end" style="margin-top:14px"><button class="btn ghost" id="no">Annuler</button><button class="btn primary" id="yes">Importer</button></div>`);
    $('#no').onclick = closeSheet; $('#yes').onclick = () => { const t = $('#ta').value; closeSheet(); importBackup(t); };
  };
};
function importBackup(t) {
  let d; try { d = JSON.parse(t); } catch (e) { toast('Fichier illisible'); return; }
  if (!d || d.app !== 'gym-sol') { toast('Ce fichier ne vient pas de l\'outil Gym au sol'); return; }
  if (!DB.pin && d.pin) DB.pin = d.pin;
  const idMap = {}; let ne = 0, nv = 0;
  (d.classes || []).forEach(c0 => {
    const c = ensureClasse(c0.nom, c0.niv);
    (c0.groupes || []).forEach(g0 => { idMap['g' + g0.id] = ensureGroupe(c, g0.nom).id; });
    idMap['c' + c0.id] = c.id;
  });
  (d.eleves || []).forEach(e0 => {
    const cid = idMap['c' + e0.classe]; if (!cid) return;
    const before = Object.keys(DB.eleves).length;
    const e = ensureEleve(cid, idMap['g' + e0.groupe] || '', e0.prenom, e0.nom);
    if (Object.keys(DB.eleves).length > before) ne++;
    const v = (d.valid || {})[e0.id] || {};
    Object.keys(v).forEach(fam => Object.keys(v[fam]).forEach(L => { if (setV(e.id, fam, L, v[fam][L].t, v[fam][L].s)) nv++; }));
    Object.keys(d.demandes || {}).forEach(k => { const [x, fam, L] = k.split('|'); if (x === e0.id && !isV(e.id, fam, L)) DB.demandes[dKey(e.id, fam, L)] = d.demandes[k]; });
  });
  save(); toast(`Import : ${ne} élève(s), ${nv} validation(s) ajoutées`); render(false);
}

/* ---------- fichiers ---------- */
const slug = s => norm(s).replace(/ /g, '-');
function exportCsv(c) {
  const lines = [['Classe', 'Groupe', 'Nom', 'Prénom', ...FAMILLES.map(f => f.nom), 'Niveaux validés']];
  c.groupes.concat([{ id: '', nom: 'Sans groupe' }]).forEach(g => elevesDe(c.id, g.id).forEach(e => {
    lines.push([c.nom, g.nom, e.nom, e.prenom, ...FAMILLES.map(f => acquis(e.id, f.id) || ''), FAMILLES.reduce((n, f) => n + nbValides(e.id, f.id), 0)]);
  }));
  const csv = '﻿' + lines.map(r => r.map(x => { const s = String(x); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
  offerFile('gym-sol-' + slug(c.nom) + '.csv', csv, 'text/csv');
}
function offerFile(name, text, mime) {
  openSheet(`<h3>Fichier prêt</h3><p class="small mute">${esc(name)}</p>
    <div class="row" style="margin-top:10px"><button class="btn primary" id="sh">Partager / Enregistrer</button><button class="btn" id="dl">Télécharger</button><button class="btn ghost" id="cp">Copier le texte</button></div>
    <div class="row end" style="margin-top:14px"><button class="btn ghost" id="no">Fermer</button></div>`);
  const blob = new Blob([text], { type: mime });
  $('#no').onclick = closeSheet;
  $('#sh').onclick = async () => {
    try {
      const file = new File([blob], name, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); closeSheet(); }
      else toast('Partage indisponible ici : utilisez Télécharger');
    } catch (e) { if (e && e.name !== 'AbortError') toast('Partage indisponible ici : utilisez Télécharger'); }
  };
  $('#dl').onclick = () => {
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
    catch (e) { toast('Téléchargement impossible ici : utilisez Copier'); }
  };
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(text); toast('Copié'); } catch (e) { toast('Copie impossible'); } };
}

/* ---------- démarrage ---------- */
window.addEventListener('beforeunload', save);
if (DEV.role === 'prof' && profUnlocked) reset('profHome');
else if (DEV.role === 'eleve') reset('eleveGroupes');
else reset('home');
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
}
