/* « Ferraille », côté joueur : la scène 3D, les commandes (clavier et souris, ou doigts) et l'affichage par-dessus. */
import * as T from './mutinerie/three.js';
import { ARMES, CASES_MAIN, CASE, COURSE, DEMI, MATIERES, NIVEAUX, OBJETS, OEIL, PIECES, RESSOURCES, SAUT, SOL, VITESSE, boiteNoeud, boites, carte, deplace, emplacement, rayon, refusPose } from './ferraille/commun.js';
import * as F from './ferraille/modeles.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NOMS_RES = { bois: 'Bois', pierre: 'Pierre', metal: 'Métal' };
const TEINTES = ['#ff2140', '#3f7be0', '#8fc95a', '#f2d04a', '#b083e0', '#ff8b3d', '#3fd0c0', '#f4f5f8'];
const prix = (o) => Object.entries(o).map(([k, n]) => `${n} ${NOMS_RES[k].toLowerCase()}`).join(', ');

export function monte(zone, { vif, joueurs, moi }) {
  const tactile = matchMedia('(pointer: coarse)').matches, noms = Object.fromEntries(joueurs.map((x) => [x.id, x.nom]));
  zone.innerHTML = `<div class="fe ${tactile ? 'doigts' : ''}"><canvas class="fe-scene" tabindex="0" aria-label="La partie"></canvas>
<div class="fe-mire" aria-hidden="true"></div>
<div class="fe-haut"><span class="fe-temps"></span><span class="fe-res"></span></div>
<p class="fe-dit" role="status" hidden></p>
<div class="fe-bas"><div class="fe-vie"><i></i><b></b></div><div class="fe-pieces" hidden></div><div class="fe-main"></div></div>
<div class="fe-actions"><button data-a="fabriquer">Fabriquer</button><button data-a="soin">Soin</button></div>
<div class="fe-pouces"><div class="fe-manche"><i></i></div><button data-t="frappe">Action</button><button data-t="saut">Sauter</button><button data-t="porte">Porte</button><button data-t="ameliore">Améliorer</button><button data-t="recharge">Recharger</button></div>
<div class="fe-volet" hidden></div>
<div class="fe-accueil"><div><h2>Ferraille</h2><p>Récolte, construis ta base, arme-toi. Élimination : 10 points. Pièce debout à la fin : 1 point.</p>
<p>${tactile ? 'Pouce gauche : avancer. Pouce droit sur l’image : regarder. « Action » : frapper, tirer ou poser.' : '<kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> bouger, <kbd>Maj</kbd> courir, <kbd>Espace</kbd> sauter, <kbd>1</kbd> à <kbd>5</kbd> main, <kbd>C</kbd> fabriquer, <kbd>R</kbd> recharger ou tourner, <kbd>E</kbd> porte, <kbd>H</kbd> bandage.<br>Au marteau : molette pour choisir la pièce, clic gauche poser, clic droit améliorer, <kbd>X</kbd> démolir.'}</p><button class="bouton rouge" data-a="jouer">Jouer</button></div></div></div>`;
  const $ = (s) => zone.querySelector(s), racine = $('.fe'), toile = $('.fe-scene');

  /* ---- la scène */
  const rendu = new T.WebGLRenderer({ canvas: toile, antialias: !tactile, powerPreference: 'high-performance' });
  const scene = new T.Scene(), oeil = new T.PerspectiveCamera(75, 1, 0.05, 220); scene.background = new T.Color('#e8a48a'); scene.fog = new T.Fog('#e8a48a', 45, 130); oeil.rotation.order = 'YXZ'; scene.add(oeil);
  const soleil = new T.DirectionalLight('#fff1dd', 1.9); soleil.position.set(30, 60, 20); scene.add(new T.HemisphereLight('#ffe9e0', '#5a4636', 1.6), soleil);
  const sol = new T.Mesh(new T.PlaneGeometry(DEMI * 2, DEMI * 2, 40, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ vertexColors: true }));
  { const n = sol.geometry.attributes.position.count, c = new Float32Array(n * 3), t = new T.Color(); for (let i = 0; i < n; i++) { t.set('#8a7a52').offsetHSL(0, 0, ((i * 7919) % 17) / 250 - 0.03); c.set([t.r, t.g, t.b], i * 3); } sol.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); }
  scene.add(sol);
  const rien = new T.Matrix4().makeScale(0, 0, 0), mx = new T.Matrix4();
  const lots = F.MATIERES.map((m) => { const x = new T.InstancedMesh(F.PIECE, m, 2500); x.count = 0; x.frustumCulled = false; scene.add(x); return x; });
  const fantome = new T.Group(), verre = new T.MeshBasicMaterial({ color: '#6f6', transparent: true, opacity: 0.35, depthWrite: false }); scene.add(fantome);
  const traits = Array.from({ length: 24 }, () => { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#ffe28a', transparent: true })); l.frustumCulled = false; l.visible = false; scene.add(l); return l; }); let trait = 0;

  /* ---- l'état */
  let graine = null, noeuds = [], arbres = null, P = {}, seq = -1, fin = 0, decalage = 0, S = null, cor = -1, choix = 0, sens = 0, volet = false, parti = false, boucle = 0, avant = 0, coup = 0, envoi = 0, dit = 0, classe = null, recul = 0, mainVue = '', main = null, liste = [], listeVieille = true, cible = null, pose = null, appui = false;
  const moiC = { x: 0, y: 0, z: 0, vy: 0, pose: true }, vise = { r: 0, p: 0 }, touches = new Set(), manche = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, regard = { id: null, x: 0, y: 0 };
  const autres = new Map(), sacs = new Map(), epuises = new Set(), mots = {};
  const met = (sel, html) => { if (mots[sel] !== html) { mots[sel] = html; $(sel).innerHTML = html; } };
  const annonce = (t) => { $('.fe-dit').textContent = t; $('.fe-dit').hidden = false; dit = performance.now() + 2600; };

  function plante(g) {
    graine = g; noeuds = carte(g);
    arbres = Object.entries(F.NOEUDS).map(([type, morceaux]) => { const qui = noeuds.map((o, i) => [o, i]).filter(([o]) => o.type === type); return { qui, lots: morceaux.map((m) => { const x = new T.InstancedMesh(m.forme, m.couleur, qui.length); x.frustumCulled = false; scene.add(x); return x; }) }; });
    repousse();
  }
  function repousse() { for (const a of arbres || []) for (const l of a.lots) { a.qui.forEach(([o, i], k) => l.setMatrixAt(k, epuises.has(i) ? rien : mx.makeRotationY(i * 2.4).setPosition(o.x, 0, o.z))); l.instanceMatrix.needsUpdate = true; } listeVieille = true; }
  function batit() {
    const n = [0, 0, 0];
    for (const q of Object.values(P)) for (const b of boites(q)) { const l = lots[q.m]; if (n[q.m] >= 2500) continue; l.setMatrixAt(n[q.m]++, mx.makeScale(b[3] - b[0] - 0.01, b[4] - b[1] - 0.01, b[5] - b[2] - 0.01).setPosition((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2)); }
    lots.forEach((l, i) => { l.count = n[i]; l.instanceMatrix.needsUpdate = true; }); listeVieille = true;
  }
  const solides = () => { if (listeVieille) { listeVieille = false; liste = [...Object.entries(P).flatMap(([cle, q]) => boites(q).map((b) => Object.assign(b, { cle }))), ...noeuds.flatMap((o, i) => epuises.has(i) ? [] : [boiteNoeud(o)])]; } return liste; };
  function sacMet(k, pos) { const m = sacs.get(k); if (m) { scene.remove(m); sacs.delete(k); } if (pos) { const x = F.sac(); x.position.set(...pos); scene.add(x); sacs.set(k, x); } }
  function evenement([, , type, a, b, c]) {
    if (type === 'piece') { if (b) P[a] = b; else delete P[a]; batit(); }
    else if (type === 'noeud') { b ? epuises.add(a) : epuises.delete(a); repousse(); }
    else if (type === 'sac') sacMet(a, b);
    else if (type === 'dit') annonce(b);
    else if (type === 'mort') annonce(a === moi ? `Tu as été éliminé${b ? ` par ${noms[b]}` : ''}. Ton butin est resté par terre.` : `${b ? noms[b] : 'Le hasard'} a éliminé ${noms[a]}.`);
    else if (type === 'tir') { const l = traits[trait++ % traits.length], p = l.geometry.attributes.position; p.setXYZ(0, b[0], b[1] - 0.12, b[2]); p.setXYZ(1, ...c); p.needsUpdate = true; l.visible = true; l.fin = performance.now() + 90; }
  }

  /* ---- ce qu'on envoie */
  const oeilPos = () => [moiC.x, moiC.y + OEIL, moiC.z];
  const direction = () => [-Math.sin(vise.r) * Math.cos(vise.p), Math.sin(vise.p), -Math.cos(vise.r) * Math.cos(vise.p)];
  const action = (a, x = {}) => vif({ a, ...x });
  const prend = (n) => { if (S && (n === 'outil' || n === 'marteau' || S.armes[n])) action('arme', { n }); else annonce(`Fabrique d’abord : ${ARMES[n].nom.toLowerCase()}.`); };
  function frappe(t) {
    if (!S || S.mort || volet) return;
    const a = ARMES[S.arme]; if (t - coup < a.cadence) return; coup = t;
    if (S.arme === 'marteau') { if (pose && !pose.non) action('pose', pose.piece); else if (pose) annonce(pose.non); return; }
    if (a.chargeur && !S.chargeur[S.arme]) { action('recharge'); if (!S.inv[a.munition]) annonce('Plus de munitions.'); return; }
    action('frappe', { o: oeilPos(), d: direction(), t: Date.now() + decalage - 100 }); recul = 1;
  }
  const ameliore = () => cible && action('ameliore', { cle: cible }), porte = () => cible && action('porte', { cle: cible });

  function ouvreVolet(oui) {
    volet = oui; $('.fe-volet').hidden = !oui; appui = false; touches.clear();
    if (oui) { document.exitPointerLock?.(); peintVolet(); }
  }
  function peintVolet() {
    if (!volet || !S) return;
    const ligne = (k, nom, p, deja) => `<button data-fab="${k}" ${deja || Object.entries(p).some(([r, n]) => S.inv[r] < n) ? 'disabled' : ''}><b>${nom}</b><span>${deja ? 'Déjà fabriqué' : prix(p)}</span></button>`;
    met('.fe-volet', `<div><h2>Fabriquer</h2>${Object.entries(ARMES).filter(([, a]) => a.prix).map(([k, a]) => ligne(k, a.nom, a.prix, S.armes[k])).join('')}${Object.entries(OBJETS).map(([k, o]) => ligne(k, o.nom, o.prix)).join('')}<button class="bouton court" data-a="ferme">Fermer</button></div>`);
  }
  function hud() {
    if (!S) return;
    $('.fe-vie i').style.width = `${S.pv}%`; met('.fe-vie b', `${S.pv}`);
    met('.fe-res', Object.values(RESSOURCES).map((k) => `<span class="${k}">${NOMS_RES[k]} <b>${S.inv[k]}</b></span>`).join('') + (S.inv.bandage ? `<span>Bandages <b>${S.inv.bandage}</b></span>` : ''));
    met('.fe-main', CASES_MAIN.map((k, i) => { const a = ARMES[k], a_ = k === 'outil' || k === 'marteau' || S.armes[k]; return `<button data-main="${k}" aria-pressed="${S.arme === k}" class="${a_ ? '' : 'non'}"><small>${i + 1}</small>${a.nom}${a.chargeur && a_ ? `<em>${S.recharge && S.arme === k ? '…' : `${S.chargeur[k] || 0} / ${S.inv[a.munition]}`}</em>` : ''}</button>`; }).join(''));
    const m = S.arme === 'marteau'; $('.fe-pieces').hidden = !m; racine.classList.toggle('batit', m);
    if (m) met('.fe-pieces', Object.entries(PIECES).map(([k, n], i) => `<button data-piece="${i}" aria-pressed="${choix === i}">${n}<em>${k === 'lit' ? 60 : MATIERES[0].prix} bois</em></button>`).join(''));
    peintVolet();
  }

  /* ---- viser une pièce ou un emplacement */
  function regarde() {
    const o = oeilPos(), d = direction();
    let t = d[1] < 0 ? -o[1] / d[1] : Infinity, cle = null;
    for (const b of solides()) { const u = rayon(o, d, b); if (u < t) { t = u; cle = b.cle || null; } }
    cible = t < 6 ? cle : null;
    pose = null; if (S?.arme !== 'marteau') return;
    const u = Math.min(t - 0.05, 4.5), x = (o[0] + d[0] * u) / CASE, z = (o[2] + d[2] * u) / CASE, type = Object.keys(PIECES)[choix];
    const piece = { t: type, cx: Math.floor(x), cz: Math.floor(z), n: type === 'fondation' ? 0 : Math.max(0, Math.min(NIVEAUX - 1, Math.floor((moiC.y - SOL + 0.3) / CASE))), o: 0 };
    if (type === 'mur' || type === 'porte') {
      const fx = x - piece.cx, fz = z - piece.cz, m = Math.min(fx, 1 - fx, fz, 1 - fz);
      if (m === fz) piece.o = 0; else if (m === 1 - fz) { piece.o = 0; piece.cz++; } else if (m === fx) piece.o = 1; else { piece.o = 1; piece.cx++; }
    }
    if (type === 'escalier') piece.o = ([2, 3, 0, 1][((Math.round(vise.r / (Math.PI / 2)) % 4) + 4) % 4] + sens) % 4;   // il monte devant soi
    pose = { piece, non: refusPose(P, noeuds, moi, piece) };
  }
  let dessine = '';
  function montreFantome() {
    const k = pose ? emplacement(pose.piece) + pose.piece.t + pose.piece.o + !!pose.non : '';
    if (k === dessine) return; dessine = k; fantome.clear(); if (!pose) return;
    verre.color.set(pose.non ? '#ff3040' : '#66ff88');
    for (const b of boites(pose.piece)) { const m = new T.Mesh(F.PIECE, verre); m.scale.set(b[3] - b[0] + 0.02, b[4] - b[1] + 0.02, b[5] - b[2] + 0.02); m.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); fantome.add(m); }
  }

  /* ---- la boucle */
  function image(t) {
    boucle = requestAnimationFrame(image);
    const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
    const vivant = S && !S.mort && !classe && parti && !volet;
    if (S && !S.mort && !classe) {
      let av = 0, co = 0;
      if (vivant) {
        av = (touches.has('KeyW') || touches.has('ArrowUp') ? 1 : 0) - (touches.has('KeyS') || touches.has('ArrowDown') ? 1 : 0) - manche.dy;
        co = (touches.has('KeyD') || touches.has('ArrowRight') ? 1 : 0) - (touches.has('KeyA') || touches.has('ArrowLeft') ? 1 : 0) + manche.dx;
        if (touches.has('Space') && moiC.pose) moiC.vy = SAUT;
      }
      const l = Math.max(1, Math.hypot(av, co)), v = (touches.has('ShiftLeft') || manche.dy < -0.95 ? COURSE : VITESSE) * dt / l, s = Math.sin(vise.r), c = Math.cos(vise.r);
      deplace(moiC, solides(), (-s * av + c * co) * v, (-c * av - s * co) * v, dt);
      if (t - envoi > 70) { envoi = t; action('pos', { x: moiC.x, y: moiC.y, z: moiC.z, r: vise.r, p: vise.p, cor }); }
      if (appui && vivant && (S.arme === 'outil' || ARMES[S.arme].auto || S.arme === 'marteau' && t - coup > 300)) frappe(t);
    }
    oeil.position.set(moiC.x, moiC.y + (S?.mort ? 0.3 : OEIL), moiC.z); oeil.rotation.set(vise.p, vise.r, 0);
    regarde(); montreFantome();
    recul = Math.max(0, recul - dt * 8);
    if (main) { const a = S.arme === 'outil' || S.arme === 'marteau'; main.position.set(0.28, -0.27, -0.5 + (a ? 0 : recul * 0.06)); main.rotation.set(a ? -recul * 1.1 - 0.2 : recul * 0.08, a ? 0.15 : 0, 0); main.visible = !S.mort; }
    for (const a of autres.values()) { const k = Math.min(1, dt * 12); a.g.position.lerp(a.vers, k); a.g.rotation.y += Math.atan2(Math.sin(a.r - a.g.rotation.y), Math.cos(a.r - a.g.rotation.y)) * k; }
    for (const l of traits) if (l.visible && t > l.fin) l.visible = false;
    if (dit && t > dit) { dit = 0; $('.fe-dit').hidden = true; }
    const reste = Math.max(0, Math.ceil((fin - Date.now() - decalage) / 1000));
    met('.fe-temps', classe ? 'Terminé' : `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}${S ? ` · ${S.elim} élim.` : ''}`);
    rendu.render(scene, oeil);
  }
  function taille() { const l = racine.clientWidth, h = racine.clientHeight; if (!l || !h) return; rendu.setPixelRatio(Math.min(devicePixelRatio, tactile ? 1.25 : 1.75)); rendu.setSize(l, h, false); oeil.aspect = l / h; oeil.updateProjectionMatrix(); }
  const veille = new ResizeObserver(taille); veille.observe(racine);

  /* ---- les commandes */
  const tourne = (dx, dy, k) => { vise.r -= dx * k; vise.p = Math.max(-1.5, Math.min(1.5, vise.p - dy * k)); };
  const clavier = (ev) => {
    if (ev.repeat || classe || ev.target.closest?.('input,textarea,select')) return;
    const c = ev.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) ev.preventDefault();
    if (c === 'KeyC' || c === 'Tab') { ev.preventDefault(); return ouvreVolet(!volet); }
    if (volet) { if (c === 'Escape') ouvreVolet(false); return; }
    touches.add(c);
    const n = /^Digit([1-5])$/.exec(c)?.[1];
    if (n) prend(CASES_MAIN[n - 1]);
    if (c === 'KeyR') { if (S?.arme === 'marteau') sens = (sens + 1) % 4; else action('recharge'); }
    if (c === 'KeyE') porte();
    if (c === 'KeyH') action('soin');
    if (c === 'KeyX' && cible) action('demolit', { cle: cible });
  };
  const leve = (ev) => touches.delete(ev.code);
  const souris = (ev) => { if (document.pointerLockElement === toile) tourne(ev.movementX, ev.movementY, 0.0022); };
  const relache = () => { appui = false; };
  const molette = (ev) => { ev.preventDefault(); if (S?.arme !== 'marteau') return; const n = Object.keys(PIECES).length; choix = (choix + Math.sign(ev.deltaY) + n) % n; hud(); };
  const verrouille = () => { if (!tactile) toile.requestPointerLock?.()?.catch?.(() => {}); };
  toile.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse') { if (document.pointerLockElement !== toile) verrouille(); if (ev.button === 0) { appui = true; frappe(performance.now()); } if (ev.button === 2) ameliore(); return; }
    if (regard.id === null) Object.assign(regard, { id: ev.pointerId, x: ev.clientX, y: ev.clientY });
  });
  const bouge = (ev) => {
    if (ev.pointerId === regard.id) { tourne(ev.clientX - regard.x, ev.clientY - regard.y, 0.006); regard.x = ev.clientX; regard.y = ev.clientY; }
    if (ev.pointerId === manche.id) { const dx = (ev.clientX - manche.x) / 50, dy = (ev.clientY - manche.y) / 50, l = Math.max(1, Math.hypot(dx, dy)); manche.dx = dx / l; manche.dy = dy / l; $('.fe-manche i').style.transform = `translate(${manche.dx * 2}rem,${manche.dy * 2}rem)`; }
  };
  const lache = (ev) => { if (ev.pointerId === regard.id) regard.id = null; if (ev.pointerId === manche.id) { manche.id = null; manche.dx = manche.dy = 0; $('.fe-manche i').style.transform = ''; } appui = false; touches.delete('Space'); };
  toile.addEventListener('contextmenu', (ev) => ev.preventDefault());
  toile.addEventListener('wheel', molette, { passive: false });
  $('.fe-manche').addEventListener('pointerdown', (ev) => { const r = ev.currentTarget.getBoundingClientRect(); Object.assign(manche, { id: ev.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 }); });
  racine.addEventListener('pointerdown', (ev) => {
    const t = ev.target.closest('[data-t]')?.dataset.t; if (!t) return; ev.preventDefault();
    if (t === 'frappe') { appui = true; frappe(performance.now()); } else if (t === 'saut') touches.add('Space'); else if (t === 'porte') porte(); else if (t === 'ameliore') ameliore(); else action('recharge');
  });
  racine.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; b.blur();
    if (d.a === 'jouer') { parti = true; $('.fe-accueil').hidden = true; toile.focus(); verrouille(); }
    if (d.a === 'fabriquer') ouvreVolet(!volet);
    if (d.a === 'ferme') ouvreVolet(false);
    if (d.a === 'soin') action('soin');
    if (d.fab) action('fabrique', { k: d.fab });
    if (d.main) prend(d.main);
    if (d.piece) { choix = +d.piece; hud(); }
  });
  addEventListener('keydown', clavier); addEventListener('keyup', leve); addEventListener('mousemove', souris); addEventListener('pointermove', bouge); addEventListener('pointerup', lache); addEventListener('pointercancel', lache); addEventListener('blur', relache);
  boucle = requestAnimationFrame(image);

  return {
    vue(v, d) {
      decalage = d; fin = v.fin;
      if (v.graine !== graine) plante(v.graine);
      if (v.tout) { P = { ...v.tout.pieces }; seq = v.tout.seq; epuises.clear(); for (const i of v.tout.epuises) epuises.add(i); for (const k of [...sacs.keys()]) sacMet(k); for (const [k, pos] of v.tout.sacs) sacMet(k, pos); batit(); repousse(); }
      if (v.classement && !classe) {
        classe = v.classement; document.exitPointerLock?.(); $('.fe-accueil').hidden = true; ouvreVolet(false);
        const t = $('.fe-volet'); t.hidden = false; mots['.fe-volet'] = null;
        t.innerHTML = `<div><h2>${classe[0]?.points ? `${e(classe[0].nom)} l’emporte` : 'Personne n’a marqué'}</h2><ol>${classe.map((x) => `<li><b>${e(x.nom)}</b><span>${x.points} points · ${x.elim} élim. · ${x.bati} pièces</span></li>`).join('')}</ol></div>`;
      }
    },
    vif(o) {
      if (!o?.m) return;
      const avantMort = S?.mort; S = o.m;
      if (S.cor !== cor) { cor = S.cor; [moiC.x, moiC.y, moiC.z] = S.pos; moiC.vy = 0; if (!S.mort) listeVieille = true; }
      if (S.mort && !avantMort) { appui = false; ouvreVolet(false); }
      if (S.arme !== mainVue) { mainVue = S.arme; if (main) oeil.remove(main); main = F.ARMES[S.arme](); main.scale.setScalar(0.7); oeil.add(main); }
      const la = new Set();
      for (const [id, x, y, z, r, arme] of o.j) {
        la.add(id);
        let a = autres.get(id);
        if (!a) { a = { g: F.joueur(TEINTES[Math.max(0, joueurs.findIndex((q) => q.id === id)) % TEINTES.length]), vers: new T.Vector3(x, y, z), r, arme: '' }; a.g.position.set(x, y, z); scene.add(a.g); autres.set(id, a); }
        if (a.arme !== arme) { if (a.main) a.g.remove(a.main); a.arme = arme; a.main = F.ARMES[arme](); a.main.position.set(0.39, 1, -0.2); a.g.add(a.main); }
        a.vers.set(x, y, z); a.r = r;
      }
      for (const [id, a] of autres) if (!la.has(id)) { scene.remove(a.g); autres.delete(id); }
      for (const ev of o.e) if (ev[0] > seq) { seq = ev[0]; evenement(ev); }
      hud();
    },
    quitte() {
      cancelAnimationFrame(boucle); veille.disconnect(); document.exitPointerLock?.(); rendu.dispose(); rendu.forceContextLoss();
      removeEventListener('keydown', clavier); removeEventListener('keyup', leve); removeEventListener('mousemove', souris); removeEventListener('pointermove', bouge); removeEventListener('pointerup', lache); removeEventListener('pointercancel', lache); removeEventListener('blur', relache);
    },
  };
}
