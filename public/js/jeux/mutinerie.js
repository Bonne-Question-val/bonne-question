/* Mutinerie, l'écran du jeu. Les règles sont sur le serveur (serveur/jeux/mutinerie.js) ; ici on affiche ce qu'il veut bien dire, et l'on envoie ce que fait le joueur.
   Dessin de la map et des robots : mutinerie/rendu.js. Petits jeux : mutinerie/missions.js. Écrans (vestiaire, règles, plan, réunion, fin) : mutinerie/ecrans.js. */
import { ACCUEIL, PORTEE, PRES, ROLES, TRAPPE, VITESSE, avance, carte, regard, salleDe } from './mutinerie/commun.js';
import { developpe, foulee, planche, scene2d, trie, photographie, CO, SI } from './mutinerie/rendu.js';
import { JEUX, REPARE } from './mutinerie/missions.js';
import { ecrans } from './mutinerie/ecrans.js';
import { joue, son } from './mutinerie/sons.js';
import { COULEURS } from './mutinerie/tenues.js';
import { vocal } from './mutinerie/voix.js';
import { horloge, note, place } from './mutinerie/suivi.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), pi = Math.PI;
const ico = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO = {
  utiliser: ico('<path d="M18 26V10a4 4 0 0 1 8 0v12l9 3c4 1 5 4 4 8l-2 9H20L9 29c-2-4 3-7 6-4z"/>'), signaler: ico('<path d="M8 20v8h8l14 9V11L16 20zM36 18q5 6 0 12M12 28l3 12h6l-3-10"/>'), tuer: ico('<path d="M38 6L18 26l4 4L42 10zM14 24l10 10M17 31L7 41"/>'),
  micro: ico('<path d="M24 5a6 6 0 0 0-6 6v12a6 6 0 0 0 12 0V11a6 6 0 0 0-6-6zM11 22a13 13 0 0 0 26 0M24 35v8"/><path class="barre" d="M8 6l32 36"/>'), plein: ico('<path d="M8 18V8h10M30 8h10v10M40 30v10H30M18 40H8V30"/>'), trappe: ico('<rect x="7" y="14" width="34" height="22"/><path d="M14 21h20M14 29h20"/>'), saboter: ico('<path d="M27 5L11 27h11l-3 16 18-24H25z"/>'), pouvoir: ico('<path d="M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 19l14-1z"/>'),
  plan: ico('<path d="M6 11l12-4 12 4 12-4v30l-12 4-12-4-12 4zM18 7v30M30 11v30"/>'), reglages: ico('<circle cx="24" cy="24" r="6"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l5 5M32 32l5 5M37 11l-5 5M16 32l-5 5"/>'), vestiaire: ico('<path d="M17 8l-11 7 4 8 5-2v20h18V21l5 2 4-8-11-7q-7 6-14 0z"/>'), regles: ico('<path d="M10 6h28v36H10zM17 16h14M17 24h14M17 32h8"/>'),
};
const TOUCHES = { KeyW: 'h', ArrowUp: 'h', KeyS: 'b', ArrowDown: 'b', KeyA: 'g', ArrowLeft: 'g', KeyD: 'd', ArrowRight: 'd' };
const garde = { lit() { try { return JSON.parse(localStorage.getItem('bq-mutinerie')) || {}; } catch (x) { return {}; } }, ecrit(o) { try { localStorage.setItem('bq-mutinerie', JSON.stringify(o)); } catch (x) { /* stockage fermé */ } } };

/* pas d'affichage 3D pour l'instant : on le dit, et l'on réessaie tout seul, avec la dernière vue reçue */
function patiente(zone, outils) {
  zone.innerHTML = '<p class="attente">L’affichage 3D (WebGL) ne répond pas, je réessaie… Si ça dure, active l’accélération matérielle de ton navigateur, puis recharge la page.</p>'; let page = null, vue = null, direct = null;
  const essaie = setInterval(() => { const g = document.createElement('canvas').getContext('webgl'); if (!g) return; g.getExtension('WEBGL_lose_context')?.loseContext(); clearInterval(essaie); page = monte(zone, outils); if (vue) page.vue(...vue); if (direct) page.vif(...direct); }, 1500);
  return { vue(...a) { vue = a; page?.vue(...a); }, vif(...a) { direct = a; page?.vif(...a); }, quitte() { clearInterval(essaie); page?.quitte(); } };
}
export function monte(zone, { envoie, vif, essai, signale, relais }) {
  zone.classList.add('mutinerie');
  zone.innerHTML = `<canvas class="m-monde"></canvas><canvas class="m-voile" tabindex="0" aria-label="La map"></canvas><div class="m-rouge" hidden></div>
<section class="m-missions ${innerHeight < 480 || innerWidth < 600 ? 'replie' : ''}" hidden><button class="m-replie" aria-expanded="true"><span>Missions</span><b class="m-avance"><i></i></b></button><ul></ul></section>
<nav class="m-coin"><button data-m="vocal" hidden>${ICO.micro}</button><button data-m="reglages" title="Affichage et sons" aria-label="Affichage et sons">${ICO.reglages}</button><button data-m="plan" title="Plan (Tab)" aria-label="Plan">${ICO.plan}</button>${document.fullscreenEnabled && matchMedia('(pointer:coarse)').matches ? `<button data-m="plein" title="Plein écran" aria-label="Plein écran">${ICO.plein}</button>` : ''}</nav>
<p class="m-alerte" role="alert" hidden></p><p class="m-role" hidden></p><div class="m-fleches"></div><div class="m-actions"></div><div class="m-prepa" hidden></div>
<section class="m-bavarde" hidden><ul class="m-messages" aria-label="Messages"></ul><form data-m-dit><input maxlength="140" autocomplete="off" placeholder="Écrire (Entrée)" aria-label="Ton message"><button aria-label="Envoyer">➤</button></form></section>
<div class="m-manche" hidden><i></i></div><div class="m-couche" hidden></div><div class="m-panneau" hidden></div>`;
  const $ = (s) => zone.querySelector(s), monde = $('.m-monde'), voile = $('.m-voile'), g = voile.getContext('2d'), ombre = document.createElement('canvas'), og = ombre.getContext('2d', { willReadFrequently: true }); let sc = scene2d(monde);
  if (!sc) return patiente(zone, { envoie, vif, essai, signale, relais });
  const pref = { couleurs: false, son: true, ...garde.lit() }; son.coupe = !pref.son;
  let v = null, dec = 0, o = null, C = null, idC = '', venir = '', x = 0, z = 0, f = -1, d = 0, marche = false, parcouru = 0, envoi = 0, arrete = true, vit = true, W = 1, H = 1, R = 1, S = 40, cx = 0, cz = 0, vision = 8, prec = performance.now(), autres = new Map(), touches = {}, manche = null, souris = null, panneau = null, cible = null, victime = null, epave = null, hud = 0, dernierPas = 0, secousse = 0, fixe = false, net0 = 1, duree = 0, vues = 0, avantNet = null, attend = 0, heure = horloge(), cleTenues = '';
  const t = () => Date.now() + dec, moi = () => v.joueurs[v.moi], couleur = (id) => COULEURS.find(([k]) => k === id), nomme = (j) => pref.couleurs ? couleur(j.tenue.couleur)[1] : j.nom, prepa = () => v.phase === 'prepa', enJeu = () => v.phase === 'jeu', peutAgir = () => enJeu() && moi() && !moi().parti;
  const jeu = { e, zone, $, envoie, vif, essai, pref, ICO, nomme, couleur, t, moi, get v() { return v; }, get o() { return o; }, get ici() { return [x, z]; }, ouvre, ferme, habille, garde: () => garde.ecrit(pref), get sc() { return sc; }, get V() { return V; }, signale, cible: () => cible };
  const E = ecrans(jeu);

  /* ---- fenêtres */
  function ouvre({ titre, classe = '', html = '', quitte = null, maj = null, marche: libre = false, id = '' }) {
    ferme(); const p = $('.m-panneau'); p.className = `m-panneau ${classe}`; p.innerHTML = `<div class="m-fenetre" role="dialog" aria-label="${e(titre)}"><header><h2>${e(titre)}</h2><button class="m-ferme" aria-label="Fermer (Échap)">✕</button></header><div class="m-dedans">${html}</div></div>`; p.hidden = false; panneau = { quitte, maj, libre, id, dedans: p.querySelector('.m-dedans') }; if (!libre) touches = {}; habille(p); joue.clic(); return panneau;
  }
  function ferme() { const p = panneau; if (!p) return; panneau = null; const n = $('.m-panneau'); n.hidden = true; n.innerHTML = ''; try { p.quitte?.(); } catch (y) { console.error(y); } voile.focus({ preventScroll: true }); }
  /* dessine les portraits demandés dans un morceau de page : <canvas data-j="numéro du joueur"> ou <canvas data-tenue="…"> */
  function habille(racine) { for (const c of racine.querySelectorAll('canvas[data-j],canvas[data-tenue]')) { const q = c.dataset.tenue ? JSON.parse(c.dataset.tenue) : v.joueurs[c.dataset.j]?.tenue; if (q) photographie(c, q); } }

  /* ---- ce que l'on peut faire ici */
  function cherche() {
    if (!v || !C) return null; const pres = (a, b, r = PRES - .15) => Math.hypot(a - x, b - z) <= r, l = [];
    if (prepa()) { for (const p of C.postes) if (pres(p.x, p.z, 2.6)) l.push({ type: p.id, x: p.x, z: p.z, nom: { vestiaire: 'Vestiaire', carte: 'Choisir la map', regles: 'Règles' }[p.id] }); return l[0] || null; }
    if (!peutAgir() || v.trappe) return null; const s = v.sab;
    if (s && v.vivant) for (const p of C.postes) if ((p.id === s.type || p.id.startsWith(s.type)) && !s.faits?.includes(p.id) && pres(p.x, p.z)) l.push({ type: 'repare', id: p.id, x: p.x, z: p.z, nom: REPARE[s.type].titre, q: -9 });
    if (!v.mutin && s?.type !== 'radio') v.taches.forEach((q) => { if (q.n >= q.e.length) return; const T = C.taches.find((k) => k.id === q.t), p = T.e[q.e[q.n]]; if (pres(p[1], p[2])) l.push({ type: 'tache', T, x: p[1], z: p[2], nom: T.n, q: 0 }); });
    if (v.vivant) for (const p of C.postes) { const n = { bouton: 'Bouton d’urgence', cameras: 'Caméras', registre: 'Table des présences', constantes: 'Constantes' }[p.id]; if (n && pres(p.x, p.z) && !(v.regles.mode === 'cache' && p.id === 'bouton')) l.push({ type: p.id, x: p.x, z: p.z, nom: n, q: 1 }); }
    return l.sort((a, b) => (a.q + Math.hypot(a.x - x, a.z - z)) - (b.q + Math.hypot(b.x - x, b.z - z)))[0] || null;
  }
  const proche = (filtre, max) => { let b = null, m = max; for (const q of o?.v || []) { if (q[5] & 2 || !filtre(q)) continue; const r = Math.hypot(q[2] - x, q[3] - z); if (r <= m) { m = r; b = q; } } return b; };
  const AGIT = {
    utiliser() { const c = cible; if (!c) return; if (c.type === 'tache') return mission(c.T); if (c.type === 'repare') return repare(c.id); if (c.type === 'bouton') return E.urgence(); if (['cameras', 'registre', 'constantes'].includes(c.type)) return E[c.type](); E[c.type]?.(); },
    signaler() { if (epave) envoie({ g: 'signale', i: epave[0] }); },
    tuer() { if (victime && t() >= v.tue) { envoie({ g: 'tue', k: victime[0] }); joue.elimine(); } },
    trappe() { if (v.trappe) envoie({ g: 'trappe', sort: 1 }); else envoie({ g: 'trappe' }); joue.trappe(); },
    saboter() { panneau?.id === 'plan' ? ferme() : E.plan(true); }, vocal() { V.la ? V.bascule() : E.vocal(); }, plan() { panneau?.id === 'plan' ? ferme() : E.plan(false); }, reglages() { E.reglages(); }, plein() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); },
    pouvoir() { const r = v.role, actif = v.actif > t(); if (r === 'infirmier' && actif) return E.constantes(); if (r === 'usurpateur' && !actif) { if (t() >= v.pret) E.copie(); return; } if (!actif && t() < v.pret) return; const k = r === 'pisteur' || r === 'ange' ? proche(() => true, 4.4)?.[0] : undefined; envoie({ g: 'pouvoir', k }); joue.pouvoir(); if (r === 'infirmier') E.constantes(); },
  };
  function mission(T) { const J = JEUX[T.j]; let r = null, fait = false; const p = ouvre({ titre: T.n, classe: 'm-mission', html: `<p class="m-aide">${J.aide}</p><div class="m-boite"></div>`, quitte: () => typeof r === 'function' && r() }); r = J.monte(p.dedans.querySelector('.m-boite'), () => { if (fait) return; fait = true; envoie({ g: 'tache', t: T.id }); joue.fait(); setTimeout(() => panneau === p && ferme(), 260); }, { envoie }); }
  function repare(poste) { const q = REPARE[v.sab.type], type = v.sab.type; let r = null; const p = ouvre({ titre: q.titre, classe: 'm-mission m-urgent', id: 'repare', html: `<p class="m-aide">${q.aide}</p><div class="m-boite"></div>`, quitte: () => r?.quitte?.(), maj: () => { if (v.sab?.type !== type) { joue.fait(); ferme(); } else r?.maj?.(); } }); r = q.monte(p.dedans.querySelector('.m-boite'), { envoie, etat: () => v.sab, poste }); }

  /* ---- le vocal du jeu. On ne montre jamais qui parle pendant la partie : ça trahirait un usurpateur ou un robot caché */
  const V = vocal({ envoie, signale, relais, change(parole) { if (!vit || !v) return; montreVocal(); if (!parole && panneau?.id === 'vocal') E.vocal(); } });
  function montreVocal() { const b = $('.m-coin [data-m=vocal]'), dit = !V.la ? 'Rejoindre le vocal' : V.ouvert ? 'Couper mon micro (B)' : 'Ouvrir mon micro (B)'; b.hidden = v.regles.voix === 'discord'; b.title = dit; b.setAttribute('aria-label', dit); b.className = V.la ? (V.ouvert ? 'ouvert' : 'coupe') : 'dehors'; const la = !enJeu(); for (const q of zone.querySelectorAll('.m-votes li')) q.classList.toggle('parle', la && V.parle(+q.querySelector('[data-k]').dataset.k)); }
  /* ---- commandes */
  const ecrit = () => /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
  function touche(ev) {
    if (!v) return; if (ev.code === 'Escape') { if (panneau) { ferme(); ev.preventDefault(); } else if (ecrit()) voile.focus(); return; } if (ecrit() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (TOUCHES[ev.code]) { if (panneau && !panneau.libre) return; touches[TOUCHES[ev.code]] = 1; ev.preventDefault(); return; } if (ev.repeat) return;
    if (ev.code === 'Tab' && enJeu() || ev.key === 'm' || ev.key === 'M') { ev.preventDefault(); if (!panneau || panneau.id === 'plan') AGIT.plan(); return; }
    if (ev.code === 'Enter' && !panneau) { const i = [...zone.querySelectorAll('form[data-m-dit] input')].find((q) => q.offsetParent); if (i) { i.focus(); ev.preventDefault(); } return; }
    if (panneau) { if (ev.code === 'KeyE' && panneau.id !== 'plan') { ferme(); ev.preventDefault(); } if (panneau.id !== 'plan') return; }
    const a = { KeyE: 'utiliser', Space: 'utiliser', KeyR: 'signaler', KeyF: 'tuer', KeyC: 'pouvoir', KeyV: 'trappe', KeyX: 'saboter' }[ev.code]; if (ev.code === 'KeyB' && v.regles.voix !== 'discord') return AGIT.vocal(); if (!a) return; ev.preventDefault(); const b = $(`.m-actions [data-m=${a}]`); if (b && !b.disabled && !b.hidden) AGIT[a](); else if (a === 'utiliser') AGIT.utiliser();
  }
  const relache = (ev) => { if (TOUCHES[ev.code]) touches[TOUCHES[ev.code]] = 0; }, tout = () => { touches = {}; souris = manche = null; leve(); };
  addEventListener('keydown', touche); addEventListener('keyup', relache); addEventListener('blur', tout);
  voile.addEventListener('pointerdown', (ev) => { voile.setPointerCapture(ev.pointerId); voile.focus({ preventScroll: true }); const r = zone.getBoundingClientRect(), q = [ev.clientX - r.left, ev.clientY - r.top]; if (ev.pointerType === 'mouse') { if (ev.button === 0) souris = q; } else { if (manche) return; manche = { id: ev.pointerId, x: q[0], y: q[1], a: 0, b: 0 }; const m = $('.m-manche'); m.hidden = false; m.classList.remove('repos'); m.style.left = q[0] + 'px'; m.style.top = q[1] + 'px'; m.firstChild.style.transform = ''; } });
  voile.addEventListener('pointermove', (ev) => { const r = zone.getBoundingClientRect(), a = ev.clientX - r.left, b = ev.clientY - r.top; if (souris) souris = [a, b]; if (manche?.id === ev.pointerId) { const l = Math.hypot(a - manche.x, b - manche.y), k = Math.min(1, 48 / (l || 1)); manche.a = (a - manche.x) / 48; manche.b = (b - manche.y) / 48; $('.m-manche').firstChild.style.transform = `translate(${(a - manche.x) * k}px,${(b - manche.y) * k}px)`; } });
  const doigts = matchMedia('(pointer:coarse)').matches, repos = () => { const m = $('.m-manche'); m.hidden = !doigts || !v || !(prepa() || enJeu()); m.classList.add('repos'); m.style.left = m.style.top = ''; m.firstChild.style.transform = ''; };
  const leve = (ev) => { if (ev?.pointerType === 'mouse' || !ev) souris = null; if (ev && manche && manche.id !== ev.pointerId) return; manche = null; repos(); }; voile.addEventListener('pointerup', leve); voile.addEventListener('pointercancel', leve);
  zone.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) { if (ev.target.classList.contains('m-panneau')) ferme(); return; } if (b.classList.contains('m-ferme')) return ferme(); if (b.classList.contains('m-replie')) { const s = $('.m-missions'), k = s.classList.toggle('replie'); b.setAttribute('aria-expanded', !k); return; } if (b.dataset.m && !b.disabled) AGIT[b.dataset.m]?.(); if (b.dataset.vers !== undefined) { envoie({ g: 'trappe', vers: +b.dataset.vers }); joue.trappe(); } E.clic(b, ev); });
  zone.addEventListener('submit', (ev) => { if (!('mDit' in ev.target.dataset)) return; ev.preventDefault(); const i = ev.target.querySelector('input'); if (i.value.trim()) envoie({ g: 'dit', texte: i.value }); i.value = ''; if (v.phase !== 'reunion') voile.focus(); });

  /* ---- taille de l'écran */
  function taille() { const r = zone.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const dpr = devicePixelRatio || 1; let s = Math.max(W / 28, H / 17); s = Math.min(s, W / 13); const entier = Math.min(W / 30, (H - 120) / 16); fixe = !!v && prepa() && entier > 26; if (fixe) s = entier; /* le hall entier s'il y a la place */ S = s; const net = Math.max(.6, Math.min(dpr, 2, 74 / s)) * net0; R = net; monde.width = Math.round(W * net); monde.height = Math.round(H * net); const q = Math.min(dpr, 2) * Math.max(.6, net0); voile.width = Math.round(W * q); voile.height = Math.round(H * q); g.setTransform(q, 0, 0, q, 0, 0); ombre.width = Math.ceil(W / 6); ombre.height = Math.ceil(H / 6); }
  const oeil = new ResizeObserver(taille); oeil.observe(zone);
  const ecran = (a, b, h = 0) => { const q = sc.ecran(a, b, h); return [q[0] / R, q[1] / R]; };

  /* moins de 45 images par seconde : on dessine moins fin, par paliers, et on revient en arrière si ça ne change rien (un téléphone en économie d'énergie reste à 30, par exemple) */
  function allege(p) {
    vues = duree = 0; const n = performance.now(); if (avantNet) { const [net, avant] = avantNet; avantNet = null; if (p > avant * .92) { net0 = net; attend = n + 30_000; return taille(); } }
    if (n > attend && (p > 22 && net0 > .6 || p > 45 && net0 > .4)) { avantNet = [net0, p]; net0 *= .75; taille(); }
  }
  /* ---- une image */
  function tour(n) {
    if (!vit) return; requestAnimationFrame(tour); if (document.hidden) { prec = n; return; } const passe = Math.min(.25, (n - prec) / 1000), dt = Math.min(.05, passe); /* la marche suit le vrai temps, même sur un ordinateur lent */ { /* trop lent pour cet écran : on dessine moins fin, par paliers */ const p = n - prec; if (!developpe() && p < 600 && !document.hidden) { vues++; duree += p; if (vues >= 30) allege(duree / vues); } } prec = n; if (!v || !C || document.hidden) return;
    /* marcher */
    const bouge = (prepa() || enJeu()) && moi() && !v.trappe && (!panneau || panneau.libre) && v.moi >= 0 && $('.m-couche').hidden; let a = 0, b = 0;
    if (bouge) { a = (touches.d || 0) - (touches.g || 0); b = (touches.b || 0) - (touches.h || 0); if (manche && Math.hypot(manche.a, manche.b) > .25) { a = manche.a; b = manche.b / CO; } else if (souris && !a && !b) { const [X, Y] = ecran(x, z, 1); a = souris[0] - X; b = (souris[1] - Y) / CO; if (Math.hypot(a, b) < 16) a = b = 0; } }
    const l = Math.hypot(a, b), fantome = enJeu() && !v.vivant; marche = false;
    if (l) { const p = (v.vitesse || VITESSE * v.regles.vitesse) * passe, X = x, Z = z; [x, z] = avance(C, x, z, a / l * p, b / l * p, enJeu() ? v.fermees : [], fantome); d = Math.round(Math.atan2(a, b) / pi * 4 + 8) % 8; const q = Math.hypot(x - X, z - Z); parcouru += q; marche = q > p * .15; if (marche && !fantome && parcouru - dernierPas > 1) { dernierPas = parcouru; joue.pas(); } }
    if (f >= 0 && (marche ? n - envoi > 95 : !arrete && n - envoi > 40)) { vif({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, d, p: marche ? 1 : 0, f, t: Math.round(n) }); envoi = n; arrete = !marche; }
    /* la caméra */
    const k = v.trappe ? 1 - Math.exp(-dt * 9) : 1; if (fixe) { cx = 14; cz = 8.6 + 55 / S / CO; } else { cx += (x - cx) * k; cz += (z - cz) * k; }
    secousse = Math.max(0, secousse - dt * 3); sc.vue(cx + (Math.random() - .5) * secousse * .5, cz + (Math.random() - .5) * secousse * .5, S * R);
    if (['prepa', 'jeu'].includes(v.phase) && sc.pret === idC) anime(n, dt, passe * 1000); else g.clearRect(0, 0, W, H);
    if (n - hud > 90) { hud = n; affiche(); }
  }
  function anime(n, dt, brut) {
    const T = heure.avance(Date.now(), brut), l = [], noms = []; cible = cherche(); epave = null; victime = null; g.clearRect(0, 0, W, H);
    if (enJeu() && v.vivant) { if (!panneau || panneau.libre) epave = (o?.b || []).filter((q) => Math.hypot(q[1] - x, q[2] - z) < 3.2).sort((p, q) => Math.hypot(p[1] - x, p[2] - z) - Math.hypot(q[1] - x, q[2] - z))[0] || null; if (v.mutin) victime = proche((q) => !v.joueurs[q[1]]?.mutin, PORTEE[v.regles.portee]); }
    for (const q of o?.b || []) l.push([q[2] - .1, () => { const reste = q[3] < 0 ? 1 : q[3] / 30; sc.ombre(q[1], q[2], .8); sc.robot(v.joueurs[q[0]].tenue, q[1], q[2], 'ko', 0, { alpha: reste < 1 ? Math.max(.1, Math.round(reste * 8) / 8) : 1, teinte: reste < 1 ? [.3, .9, .3, .5] : null }); }]);
    for (const [cle, q] of autres) {
      if (q.parti && Date.now() - q.parti > 150) { autres.delete(cle); continue; } const [X, Z] = place(q.s, T, q.f & 1), j = v.joueurs[q.a]; if (!j) continue; const pas = Math.hypot(X - (q.x ?? X), Z - (q.z ?? Z)); q.pas += pas; q.x = X; q.z = Z; while (q.gestes[1]?.[0] <= T) q.gestes.shift(); /* la pose et le côté qu'il avait à l'heure montrée, pas ceux qu'il a déjà pris depuis */ const [, dir, enMarche] = q.gestes[0], F = q.f & 2, va = enMarche && pas > .0005;
      l.push([Z, () => { if (!F) sc.ombre(X, Z); sc.robot(j.tenue, X, Z, va ? foulee(q.pas) : 0, dir, { alpha: F ? .5 : q.f & 8 ? .35 : 1, haut: F ? .35 + Math.sin(n / 400) * .12 : 0, teinte: victime?.[0] === cle ? [1, .13, .25, .35] : null }); }]); noms.push([X, Z, nomme(j), j.mutin && !F ? '#ff5c70' : F ? '#cfd8ff' : '#fff', q.f]);
    }
    if (!v.trappe && moi()) { const F = enJeu() && !v.vivant, j = v.joueurs[v.deguise ?? v.moi], cache = v.role === 'ombre' && v.actif > t(); l.push([z, () => { if (!F) sc.ombre(x, z); sc.robot(j.tenue, x, z, marche ? foulee(parcouru) : 0, d, { alpha: F ? .55 : cache ? .4 : 1, haut: F ? .35 + Math.sin(n / 400) * .12 : 0 }); }]); noms.push([x, z, nomme(j), v.mutin ? '#ff5c70' : '#fff', o?.p ? 16 : 0]); }
    if (enJeu()) for (const p of C.portes) if (v.fermees?.includes(p.s)) l.push([p.r[1] + p.r[3], () => porte(p.r)]);
    l.sort((p, q) => p[0] - q[0]).forEach((q) => q[1]());
    const F = !v.vivant && enJeu(); if (enJeu() && !F) brouillard(dt);
    /* par-dessus : les noms, ce que l'on peut utiliser, les flèches */
    g.textAlign = 'center'; g.textBaseline = 'middle'; const tn = Math.max(12, Math.min(20, S * .34)); g.font = `700 ${tn}px Saira, sans-serif`; g.lineJoin = 'round'; for (const [X, Z, nom, col, fl] of noms) { const [a, b] = ecran(X, Z, 3.75); const et = etiquette(nom, col, tn); g.drawImage(et.c, a - et.l / 2, b - et.h / 2, et.l, et.h); if (fl & 16) { const [c1, c2] = ecran(X, Z, 1.2); g.strokeStyle = 'rgba(160,220,255,.9)'; g.lineWidth = 3; g.beginPath(); g.ellipse(c1, c2, S * 1, S * 1.35, 0, 0, 7); g.stroke(); } if (fl & 4) { const [c1, c2] = ecran(X, Z, 1.3 + Math.sin(n / 250) * 1.1); g.strokeStyle = 'rgba(61,220,132,.9)'; g.lineWidth = 4; g.beginPath(); g.ellipse(c1, c2, S * .9, S * .4, 0, 0, 7); g.stroke(); } }
    const repere = (X, Z, col, signe, gros) => { const [a, b] = ecran(X, Z, 2.4), r = Math.max(11, S * .27) * (gros ? 1.25 : 1), y = b + Math.sin(n / 260 + X) * 4; if (a < -50 || b < -50 || a > W + 50 || b > H + 50) return; g.fillStyle = 'rgba(10,5,7,.75)'; g.beginPath(); g.arc(a, y, r + 3, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(a, y, r, 0, 7); g.fill(); g.beginPath(); g.moveTo(a - r * .5, y + r * .8); g.lineTo(a + r * .5, y + r * .8); g.lineTo(a, y + r * 1.7); g.fill(); g.fillStyle = '#0a0507'; g.font = `900 ${r * 1.4}px Saira, sans-serif`; g.fillText(signe, a, y + 1); }, loin = (X, Z) => !F && Math.hypot(X - x, Z - z) > (v.vision || 9);
    if (prepa()) for (const p of C.postes) repere(p.x, p.z, cible?.type === p.id ? '#fff' : '#ff2140', { vestiaire: '✦', carte: '◆', regles: '?' }[p.id], cible?.type === p.id);
    if (enJeu()) {
      if (v.sab?.type !== 'radio') for (const q of v.taches) if (q.n < q.e.length) { const E2 = C.taches.find((m) => m.id === q.t).e[q.e[q.n]]; if (!loin(E2[1], E2[2])) repere(E2[1], E2[2], v.mutin ? '#8d6d75' : cible?.T?.id === q.t ? '#fff' : '#ffd21f', '!', cible?.T?.id === q.t); }
      if (cible && !['tache', 'repare'].includes(cible.type)) repere(cible.x, cible.z, '#fff', '◉', 1);
      const vise = []; if (v.sab) for (const p of C.postes) if ((p.id === v.sab.type || p.id.startsWith(v.sab.type)) && !v.sab.faits?.includes(p.id)) { if (!loin(p.x, p.z)) repere(p.x, p.z, '#ff2140', '!', 1); vise.push([p.x, p.z, '#ff2140']); } if (o?.g) vise.push([o.g[1], o.g[2], couleur(v.joueurs[o.g[0]].tenue.couleur)[2]]); if (v.alerte) vise.push([v.alerte.x, v.alerte.z, '#ff8a1f']); for (const q of o?.r || []) vise.push([q[0], q[1], '#ffd21f']);
      for (const [X, Z, col] of vise) { const [a, b] = ecran(X, Z, .5), q = [a - W / 2, b - H / 2], r = Math.hypot(...q), m = Math.min((W / 2 - 46) / Math.abs(q[0] || 1), (H / 2 - 60) / Math.abs(q[1] || 1)); if (m > 1 && !loin(X, Z)) continue; const w = Math.min(m, Math.min(1, m)), an = Math.atan2(q[1], q[0]), s = 1 + Math.sin(n / 130) * .12; if (r * w < 90) continue; g.save(); g.translate(W / 2 + q[0] * w, H / 2 + q[1] * w); g.rotate(an); g.scale(s, s); g.fillStyle = col; g.strokeStyle = '#0a0507'; g.lineWidth = 4; g.beginPath(); g.moveTo(22, 0); g.lineTo(-12, 17); g.lineTo(-5, 0); g.lineTo(-12, -17); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      if (o?.o) for (const q of C.cameras) if (!loin(q.x, q.z)) { const [a, b] = ecran(q.x, q.z, 2.6); g.fillStyle = Math.sin(n / 150) > 0 ? '#ff2140' : '#5a0d1d'; g.beginPath(); g.arc(a, b, 7, 0, 7); g.fill(); }
    }
  }
  function porte([X, Z, w, h]) { const pl = w > h, haut = 2.1; sc.pose(`porte${pl ? 'H' : 'V'}${w.toFixed(1)}-${h.toFixed(1)}`, (q, A, B) => { const top = Math.round(h * CO * 64); q.fillStyle = '#94112a'; q.fillRect(0, 0, A, B); q.fillStyle = '#cf1a34'; q.fillRect(0, 0, A, top); q.fillStyle = '#5a0d1d'; q.fillRect(0, top, A, 5); if (pl) { q.fillStyle = '#12070b'; q.fillRect(A / 2 - 3, top, 6, B); q.fillStyle = '#ffd21f'; for (let i = -1; i < A / 26; i += 2) { q.beginPath(); q.moveTo(i * 26, B - 8); q.lineTo(i * 26 + 26, B - 8); q.lineTo(i * 26 + 42, B - 26); q.lineTo(i * 26 + 16, B - 26); q.fill(); } } }, X, Z * CO - haut * SI, w, h * CO + haut * SI, -1); }
  let cleBrume = '';
  function brouillard(dt) {
    vision += ((v.vision || 8) - vision) * Math.min(1, dt * 4); if (Math.abs(v.vision - vision) < .004) vision = v.vision; const net = [x, z, cx, cz, vision, S, W, H, v.fermees].join(); if (net === cleBrume && !secousse) return sc.voile(ombre, 6 * R, false); cleBrume = net; const w = ombre.width, h = ombre.height, q = 1 / 6; og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'source-over'; og.fillStyle = 'rgba(8,3,6,.9)'; og.clearRect(0, 0, w, h); og.fillRect(0, 0, w, h);
    const [X, Y] = ecran(x, z), max = vision + .8; og.globalCompositeOperation = 'destination-out'; og.beginPath(); const N = 300;
    for (let i = 0; i < N; i++) { const a = i / N * 2 * pi, p = Math.sin(a), r = Math.cos(a), l = regard(C, x, z, p, r, max, v.fermees), mur = l < max - .05, m = l + (mur ? .3 : 0), s = ecran(x + p * m, z + r * m, mur && r < -.02 ? 2.45 : 0); i ? og.lineTo(s[0] * q, s[1] * q) : og.moveTo(s[0] * q, s[1] * q); }
    og.closePath(); const G = S * max * q; og.setTransform(1, 0, 0, CO, X * q, Y * q); const gr = og.createRadialGradient(0, 0, G * .72, 0, 0, G * 1.02); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); og.fillStyle = gr; og.fill();
    /* on se voit toujours soi-même */
    og.setTransform(1, 0, 0, 1, 0, 0); const s = ecran(x, z, 1); const r2 = og.createRadialGradient(s[0] * q, s[1] * q, 0, s[0] * q, s[1] * q, S * 1.6 * q); r2.addColorStop(.5, '#000'); r2.addColorStop(1, 'rgba(0,0,0,0)'); og.fillStyle = r2; og.fillRect(0, 0, w, h); sc.voile(ombre, 6 * R, true);
  }
  /* un nom, écrit une seule fois puis recopié : écrire coûte bien plus cher */
  const noms2 = new Map(); function etiquette(nom, col, tn) { const q = voile.width / W, k = nom + col + tn + q; let t = noms2.get(k); if (t) return t; if (noms2.size > 60) noms2.clear(); const c = document.createElement('canvas'), x2 = c.getContext('2d'), police = `700 ${tn}px Saira, sans-serif`; x2.font = police; t = { c, l: Math.ceil(x2.measureText(nom).width) + 10, h: Math.ceil(tn * 1.6) + 6 }; c.width = Math.ceil(t.l * q); c.height = Math.ceil(t.h * q); t.l = c.width / q; t.h = c.height / q; x2.scale(q, q); x2.font = police; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.lineJoin = 'round'; x2.lineWidth = 4; x2.strokeStyle = 'rgba(10,5,7,.85)'; x2.strokeText(nom, t.l / 2, t.h / 2); x2.fillStyle = col; x2.fillText(nom, t.l / 2, t.h / 2); if (document.fonts?.check(police) !== false) noms2.set(k, t); return t; }

  /* ---- boutons et textes autour */
  const secondes = (q) => Math.max(0, Math.ceil((q - t()) / 1000));
  function bouton(id, on, dit, touche, { reste = 0, gris = false, plein = false } = {}) { let b = $(`.m-actions [data-m=${id}]`); if (!on) { b?.remove(); return; } if (!b) { b = document.createElement('button'); b.dataset.m = id; b.innerHTML = `${ICO[id]}<span></span><kbd>${touche}</kbd><strong></strong>`; $('.m-actions').append(b); } const s = b.querySelector('span'), k = b.querySelector('strong'); if (s.textContent !== dit) s.textContent = dit; const r = reste ? String(reste) : ''; if (k.textContent !== r) k.textContent = r; const g2 = id !== 'saboter' && !!(gris || reste); if (b.disabled !== g2) b.disabled = g2; b.classList.toggle('plein', plein); }
  function affiche() {
    const j = peutAgir(), ok = j && v.vivant, tr = j && !!v.trappe, cl = v.regles.mode !== 'cache';
    bouton('saboter', j && v.mutin && cl, 'Saboter', 'X', { reste: v.sab ? 0 : secondes(v.pretSab || 0) }); bouton('trappe', ok && v.peutTrappe || tr, tr ? 'Sortir' : 'Trappe', 'V', { gris: !tr && !C.trappes.flat().some(([a, b]) => Math.hypot(a - x, b - z) < TRAPPE + .3), reste: !tr && v.role === 'mecano' ? secondes(v.pret) : 0 });
    const R2 = ROLES[v.role], act = v.actif > t(); bouton('pouvoir', j && !tr && R2?.duree && (v.role === 'ange' ? !v.vivant : v.vivant), act ? `${R2.bouton} (${secondes(v.actif)})` : R2?.bouton || '', 'C', { reste: act ? 0 : secondes(v.pret), plein: act, gris: !act && ((v.role === 'pisteur' || v.role === 'ange') && !proche(() => true, 4.4) || v.role === 'chimiste' && !epave) });
    bouton('tuer', ok && v.mutin, 'Éliminer', 'F', { reste: Math.max(secondes(v.tue), v.cacheDebut ? secondes(v.cacheDebut) : 0), gris: !victime || tr, plein: !!victime }); bouton('signaler', ok && cl, 'Signaler', 'R', { gris: !epave || tr, plein: !!epave }); bouton('utiliser', j || prepa(), cible ? cible.nom : 'Utiliser', 'E', { gris: !cible, plein: !!cible });
    const al = $('.m-alerte'), s = v.sab; let txt = ''; if (enJeu() && s) txt = C.sabotages[s.type] + (s.limite ? ` : ${secondes(s.limite)}` : ''); else if (enJeu() && v.alerte) txt = `La vigie a été éliminée : ${salleDe(C, v.alerte.x, v.alerte.z)?.n || 'dans un couloir'} !`; else if (enJeu() && !cl) txt = t() < v.cacheDebut ? (v.mutin ? `Compte jusqu’à dix… ${secondes(v.cacheDebut)}` : `Cache-toi ! ${secondes(v.cacheDebut)}`) : `${v.finale ? 'Dernière ligne droite' : 'Temps restant'} : ${secondes(v.fin)}`; if (al.textContent !== txt) { al.textContent = txt; al.hidden = !txt; } $('.m-rouge').hidden = !(enJeu() && s?.limite); if (enJeu() && s?.limite && Math.floor(t() / 1000) % 2 && affiche.s !== Math.floor(t() / 1000)) { affiche.s = Math.floor(t() / 1000); joue.alarme(); }
    E.seconde();
  }
  let listeM = '';
  function dessineMissions() {
    const m = $('.m-missions'); m.hidden = !peutAgir(); const ro = $('.m-role'); ro.hidden = !peutAgir(); if (!peutAgir()) return; const r = ROLES[v.role]; const tr = !v.vivant ? (r && v.role === 'ange' ? 'Ange gardien : ' + r.aide : v.mutin ? 'Tu es hors jeu. Tu peux encore saboter.' : 'Tu es un fantôme : finis tes missions.') : r ? `${r.nom} : ${r.aide}` : v.mutin ? 'Tu es un mutin. Ne te fais pas prendre.' : 'Équipage : finis tes missions et trouve les mutins.'; ro.textContent = tr; ro.classList.toggle('mutin', !!v.mutin);
    const barre = $('.m-avance'); barre.hidden = v.barre === null || v.barre === undefined; barre.firstChild.style.width = (v.barre || 0) * 100 + '%';
    const h = (v.mutin ? '<li class="faux">Fausses missions, pour faire semblant</li>' : '') + (v.sab?.type === 'radio' ? '<li class="faux">Radio brouillée : liste illisible</li>' : v.taches.map((q) => { const T = C.taches.find((k) => k.id === q.t), fini = q.n >= q.e.length, s = T.e[q.e[Math.min(q.n, q.e.length - 1)]][0]; return `<li class="${fini ? 'fini' : q.n ? 'debut' : ''}"><b>${C.salles.find((k) => k.id === s).n}</b> ${T.n}${q.e.length > 1 ? ` (${q.n}/${q.e.length})` : ''}</li>`; }).join('')); if (h !== listeM) m.querySelector('ul').innerHTML = listeM = h;
  }
  function dessineTrappes() { const l = $('.m-fleches'); if (!v.trappe || !enJeu()) { l.innerHTML = ''; return; } const r = C.trappes[v.trappe[0]], ici = r[v.trappe[1]]; let prec2 = -9; l.innerHTML = r.map(([a, b], i) => [Math.atan2((b - ici[1]) * CO, a - ici[0]), a, b, i]).filter((q) => q[3] !== v.trappe[1]).sort((p, q) => p[0] - q[0]).map(([vrai, a, b, i]) => { const an = prec2 = Math.max(vrai, prec2 + .6); return `<button data-vers="${i}" style="--x:${(Math.cos(an) * 11).toFixed(1)}rem;--y:${(Math.sin(an) * 7).toFixed(1)}rem;--a:${vrai}rad"><i>➤</i><span>${salleDe(C, a, b)?.n || 'Couloir'}</span></button>`; }).join(''); }

  /* ---- ce qui arrive du serveur */
  function vue(n, decalage) {
    const avant = v; dec = decalage; v = n; V.vue(n); montreVocal(); const id = v.phase === 'prepa' ? ACCUEIL[v.carte] : v.carte; if (id !== idC) { idC = id; C = carte(id); sc.map(C).catch(() => { $('.m-alerte').hidden = false; $('.m-alerte').textContent = 'La map ne s’est pas chargée. Recharge la page.'; }); autres.clear(); }
    if (v.phase === 'prepa' && venir !== v.carte) { const q = venir = v.carte; setTimeout(() => { if (vit && venir === q) sc.avance(carte(q)); }, 4000); }
    if (!avant && prepa()) { if (pref.tenue) envoie({ g: 'tenue', tenue: { ...pref.tenue } }); if (v.hote) { if (pref.regles) envoie({ g: 'regle', toutes: pref.regles }); if (pref.carte) envoie({ g: 'carte', v: pref.carte }); } }
    if (avant?.phase !== v.phase) { taille(); autres.clear(); zone.dataset.phase = v.phase; if (!manche) repos(); if (panneau && !(avant?.phase === 'prepa' && v.phase === 'prepa')) ferme(); if (v.phase === 'jeu') vision = v.vision; }
    if (cleTenues !== (cleTenues = v.joueurs.map((j) => JSON.stringify(j.tenue)).join())) { trie(v.joueurs.map((j) => j.tenue), sc); for (const j of v.joueurs) planche(j.tenue); }
    if (enJeu() && avant?.phase === 'jeu') {
      if (avant.vivant && !v.vivant) { ferme(); if (v.par !== undefined) { joue.elimine(); E.mort(v.par); } } if (v.sab && !avant.sab) { if (v.sab.limite) joue.alarme(); if (v.sab.type === 'lumieres') joue.porte(); } if (v.fermees.length > avant.fermees.length) joue.porte();
      if (v.eclat && avant.eclat?.t !== v.eclat.t) { secousse = .6; joue.pouvoir(); }
    }
    panneau?.maj?.(); dessineMissions(); dessineTrappes(); E.vue(avant);
  }
  function direct(n, h) {
    if (!v || !n) return; o = n; if (v.phase !== 'fin') V.niveaux(n); if (n.c[2] !== f) { const saut = Math.hypot(n.c[0] - x, n.c[1] - z); [x, z, f] = n.c; if (saut > 6 && !v.trappe) { cx = x; cz = z; } }
    /* le serveur n'envoie rien tant que rien ne bouge : un robot n'a disparu que s'il manque dans le dernier message */
    const q = Date.now(); h ??= q; heure.recu(q, h, Math.max(0, ...(n.v || []).map((w) => w[6] || 0))); const la = new Set((n.v || []).map((w) => w[0])); for (const [k, a] of autres) if (!la.has(k)) a.parti ||= q; for (const w of n.v || []) { let a = autres.get(w[0]); if (!a) autres.set(w[0], a = { s: [], pas: 0, gestes: [] }); Object.assign(a, { a: w[1], d: w[4], f: w[5], parti: 0 }); const quand = h - (w[6] || 0), der = a.gestes.at(-1); note(a.s, quand, w[2], w[3]); if (!der || der[1] !== w[4] || der[2] !== (w[5] & 1)) { a.gestes.push([quand, w[4], w[5] & 1]); if (a.gestes.length > 14) a.gestes.shift(); } } panneau?.maj?.(true);
  }
  /* au téléphone : l'écran reste allumé, et rien ne reste enfoncé quand on revient d'une autre application */
  let eveil = null; const veille = async () => { if (document.hidden) return tout(); prec = performance.now(); try { if (vit && doigts && (!eveil || eveil.released)) eveil = await navigator.wakeLock?.request('screen'); if (!vit) eveil?.release(); } catch (x) { /* refusé : tant pis */ } };
  document.addEventListener('visibilitychange', veille); veille(); zone.addEventListener('contextmenu', (q) => q.preventDefault());
  /* la carte graphique peut redémarrer en pleine partie : on refait la scène au lieu de laisser un écran noir */
  monde.addEventListener('webglcontextlost', (q) => { if (vit) q.preventDefault(); }); monde.addEventListener('webglcontextrestored', () => { if (!vit) return; cleBrume = ''; sc = scene2d(monde); if (C) sc.map(C).catch(() => {}); });
  taille(); requestAnimationFrame(tour); voile.focus({ preventScroll: true });
  return { vue, vif: direct, signal: V.signal, V, touches: (o2) => { touches = o2; }, test: envoie, etat: () => ({ x, z, f, v, o, C, S, cible, victime, sc }), quitte() { V.ferme(); vit = false; document.removeEventListener('visibilitychange', veille); eveil?.release(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); ferme(); E.quitte(); oeil.disconnect(); removeEventListener('keydown', touche); removeEventListener('keyup', relache); removeEventListener('blur', tout); sc.ferme(); } };
}
