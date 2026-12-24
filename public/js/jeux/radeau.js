/* « Prout qui peut », côté joueur. Le moteur (radeau/moteur.js) tourne ici avec un peu d'avance sur le serveur, pour que chaque touche réponde tout de suite.
   Dix fois par seconde, le serveur envoie son cliché : on repart de lui, on rejoue les gestes qu'il n'a pas encore vus, et l'écart qui reste s'efface en douceur. */
import { CARTES, MODES, NIVEAUX, ORDRE, carte } from './radeau/cartes.js';
import { DEPART, TOUR, applique, contour, neuf, part, pas, remet } from './radeau/moteur.js';
import { rendu, vignette } from './radeau/rendu.js';
import { lamantin } from './radeau/dessins.js';
import { CHAPEAUX, NOMS_RADEAUX, NUAGES, PLACES, RADEAUX } from './radeau/tenues.js';
import { ACTIONS, PREREGLAGES, SENS, action, change, garde, manette, nomTouche, preregle, reglages } from './radeau/touches.js';
import { eteint, joue, pete, silence, son } from './radeau/sons.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), pluriel = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, temps = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const AVANCE = 4, modele = document.createElement('template');   // pas d'avance voulus à l'arrivée d'un geste sur le serveur
/* ne touche qu'à ce qui a changé : un bouton remplacé pendant qu'on appuie dessus perdrait le clic */
function accorde(a, b) {
  const l = [...a.childNodes], n = [...b.childNodes];
  n.forEach((y, i) => { const x = l[i]; if (!x) return a.append(y); if (x.nodeName !== y.nodeName) return x.replaceWith(y); if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; return; } if (x.isEqualNode(y)) return; for (const { name } of [...x.attributes]) if (!y.hasAttribute(name) && x.nodeName !== 'CANVAS') x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value); accorde(x, y); });
  for (const x of l.slice(n.length)) x.remove();
}
const ico = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO = { pete: ico('<path d="M14 36a8 8 0 0 1-1-16 11 11 0 0 1 21-4 9 9 0 0 1 1 20zM19 26h.1M28 26h.1"/>'), saute: ico('<path d="M24 34V8M14 18L24 8l10 10M8 42h32"/>'), coeur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v5H3zM3 11h18v5H3zM5 18h14v3H5z" fill="currentColor"/></svg>' };

export function monte(zone, { envoie, vif, moi, essai }) {
  let v = null, m = null, num = -1, R = null, boucle = 0, avant = 0, tic = 0, vitesse = 1, moiI = -1, seq = 0, gestes = [], envoi = [], dernierEnvoi = 0, dernierG = [0, 0], saut = 0, ecart = [], ecartU = [], prec = null, vus = null, mots = {}, volet = false, attend = null, message = '', annonce = 0, regard = null, tactile = matchMedia('(pointer: coarse)').matches, dernierHaut = 0, moyenne = 0, images = 0, lent = 0, compte = -1, fini = false, recu = 0, grand = 0;
  const tenues = {}, touches = new Set(), manche = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, boutons = { pete: 0, saute: 0 }, dates = {}; let manetteSaut = 0;
  const $ = (s) => zone.querySelector(s), met = (sel, html) => { if (mots[sel] === html) return; mots[sel] = html; const n = $(sel); if (n) { modele.innerHTML = html; accorde(n, modele.content); } };
  son.volume = reglages.volume; const maTenue = () => envoie({ t: 'tenue', chapeau: reglages.chapeau in CHAPEAUX ? reglages.chapeau : 'rien', nuage: reglages.nuage in NUAGES ? reglages.nuage : 'vert' });

  /* ---- avant la partie */
  const jeton = (d, k, actif, texte, non) => `<button class="ra-jeton" data-${d}="${k}" aria-pressed="${actif}" ${non ? 'disabled' : ''}>${texte}</button>`;
  function choix() {
    if (!$('.ra-choix')) { mots = {}; zone.innerHTML = '<div class="ra-choix"></div><div class="ra-volet" hidden></div>'; }
    const c = v.choix, non = !v.hote, course = c.mode === 'course';
    met('.ra-choix', `<section class="ra-cartes"><h2>Le parcours</h2><ul>${ORDRE.map((k) => `<li><button class="ra-carte" data-carte="${k}" aria-pressed="${c.carte === k}" ${non ? 'disabled' : ''}>${vignettes[k] ||= vignette(k)}<span><strong>${CARTES[k].nom}</strong><span>${CARTES[k].phrase}</span></span></button></li>`).join('')}<li class="tout"><button class="ra-carte" data-carte="tournee" aria-pressed="${c.carte === 'tournee'}" ${non ? 'disabled' : ''}><span><strong>La tournée</strong><span>Les six parcours à la suite, du plus simple au plus dur. Une quinzaine de minutes.</span></span></button></li></ul><div class="ra-regles"><h2>Comment on joue</h2><p>${tactile ? 'Le pouce gauche te déplace sur ta part du bord, le bouton nuage pète.' : `<kbd>${e(nomTouche(reglages.t.haut[0]))}</kbd><kbd>${e(nomTouche(reglages.t.gauche[0]))}</kbd><kbd>${e(nomTouche(reglages.t.bas[0]))}</kbd><kbd>${e(nomTouche(reglages.t.droite[0]))}</kbd> te déplacent sur ta part du bord, <kbd>${e(nomTouche(reglages.t.pete[0]))}</kbd> pète.`} Le radeau part à l’opposé de ton derrière.</p><p>Devant un tronc, appuyez tous en même temps sur ${tactile ? 'la flèche' : `<kbd>${e(nomTouche(reglages.t.saute[0]))}</kbd>`} : le radeau saute. Et garde un peu de gaz, sinon c’est l’accident.</p></div></section>
<div class="ra-cote"><section><h2>La partie</h2><div class="ra-rang">${Object.entries(MODES).map(([k, x]) => jeton('mode', k, c.mode === k, x.nom, non)).join('')}</div><p class="ra-aide">${MODES[c.mode].texte}</p>
${course ? `<div class="ra-equipes">${Array.from({ length: c.nb }, (_, r) => `<button data-equipe="${r}" aria-pressed="${v.equipes[moi] === r}"><b><i style="background:${RADEAUX[r]}"></i>${NOMS_RADEAUX[r]}</b><span>${noms.filter(([id]) => v.equipes[id] === r).map(([, n]) => e(n)).join(', ') || 'Personne'}</span></button>`).join('')}</div>${v.hote && v.seuls > 2 ? `<div class="ra-rang">${[2, 3, 4].filter((n) => n <= v.seuls).map((n) => jeton('nb', n, c.nb === n, `${n} radeaux`)).join('')}</div>` : ''}` : ''}
</section><section><h2>La difficulté</h2><div class="ra-niveaux">${Object.entries(NIVEAUX).map(([k, x]) => `<button data-niveau="${k}" aria-pressed="${c.niveau === k}" ${non ? 'disabled' : ''}><b>${x.nom}</b>${x.texte.map((l) => `<span>${l}</span>`).join('')}</button>`).join('')}</div></section>
<section><h2>Ton lamantin</h2><div class="ra-tenue"><canvas class="ra-portrait" width="240" height="300" aria-hidden="true"></canvas><div><div class="ra-rang serre" role="group" aria-label="Chapeau">${Object.entries(CHAPEAUX).map(([k, n]) => jeton('chapeau', k, reglages.chapeau === k, n)).join('')}</div><div class="ra-rang serre" role="group" aria-label="Couleur du nuage">${Object.entries(NUAGES).map(([k, [n, a]]) => `<button class="ra-nuage" data-nuage="${k}" aria-pressed="${reglages.nuage === k}" aria-label="Nuage ${n.toLowerCase()}" title="${n}"><i style="background:${a || 'conic-gradient(#ff5a70,#f2d04a,#8fc95a,#6fb0ec,#b083e0,#ff5a70)'}"></i></button>`).join('')}</div></div></div></section>
<div class="ra-lance"><button class="bouton court" data-ra="reglages">Touches et réglages</button>${v.hote ? '<button class="bouton rouge" data-ra="lancer">Lancer la partie</button>' : '<p class="doux">L’hôte choisit et lance la partie.</p>'}</div></div>`);
    portrait();
  }
  const vignettes = {}; let noms = [];
  function portrait() { const c = $('.ra-portrait'); if (!c) return; const cle = reglages.chapeau; if (c.dataset.vu === cle) return; c.dataset.vu = cle; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height * .63); x.scale(125, 125); lamantin(x, { bouee: PLACES[0], chapeau: reglages.chapeau }); }

  /* ---- touches et réglages, avant et pendant la partie */
  function montreVolet(oui) { volet = oui; attend = null; message = ''; relacheTout(); peintVolet(); if (oui) $('.ra-volet button')?.focus(); }
  function peintVolet() {
    const n = $('.ra-volet'); if (!n) return; n.hidden = !volet; if (!volet) return;
    met('.ra-volet', `<div class="ra-boite" role="dialog" aria-label="Touches et réglages"><header><h2>Touches et réglages</h2><button class="bouton court" data-ra="ferme">Fermer</button></header>
<div class="ra-deux"><section><h3>Clavier</h3><div class="ra-rang">${Object.entries(PREREGLAGES).map(([k, p]) => `<button class="ra-jeton" data-pre="${k}">${p.nom}</button>`).join('')}</div><ul class="ra-touches">${Object.entries(ACTIONS).map(([k, n]) => `<li><span>${n}</span>${[0, 1].map((i) => `<button data-touche="${k}" data-rang="${i}" class="${attend?.[0] === k && attend[1] === i ? 'attend' : ''}" aria-label="${n}, touche ${i + 1} : ${e(nomTouche(reglages.t[k][i]))}">${attend?.[0] === k && attend[1] === i ? 'Appuie…' : e(nomTouche(reglages.t[k][i]))}</button>`).join('')}</li>`).join('')}</ul><p class="ra-aide" role="status">${message ? e(message) : 'Clique sur une touche, puis appuie sur la nouvelle. Échap annule. Une manette marche aussi : stick gauche, A pour péter, B pour sauter.'}</p></section>
<section><h3>Ce que les directions déplacent</h3><div class="ra-rang">${Object.entries(SENS).map(([k, [n]]) => jeton('sens', k, reglages.sens === k, n)).join('')}</div><p class="ra-aide">${SENS[reglages.sens][1]}</p><h3>Caméra</h3><div class="ra-rang">${jeton('camera', 'fixe', reglages.camera === 'fixe', 'Fixe')}${jeton('camera', 'tourne', reglages.camera === 'tourne', 'Tourne avec le radeau')}</div><h3>Secousses de l’écran</h3><div class="ra-rang">${jeton('secousses', 1, !!reglages.secousses, 'Oui')}${jeton('secousses', 0, !reglages.secousses, 'Non')}</div><h3>Son</h3><div class="ra-rang">${[[0, 'Coupé'], [.4, 'Doux'], [.8, 'Normal'], [1.3, 'Fort']].map(([k, n]) => jeton('volume', k, reglages.volume === k, n)).join('')}</div>${m && v.hote && !fini ? '<h3>La partie</h3><button class="bouton court" data-ra="abandon">Arrêter pour tout le monde</button>' : ''}</section></div></div>`);
  }

  /* ---- l'écran de jeu */
  function installe() {
    mots = {}; zone.innerHTML = `<div class="ra"><div class="ra-scene"><canvas class="ra-eau" tabindex="0" aria-label="Le radeau et le parcours"></canvas><div class="ra-haut"><div class="ra-temps"></div><div class="ra-vies"></div><div class="ra-boutons"><button class="ra-bt" data-ra="reglages">Touches</button></div></div><div class="ra-piste"><i></i></div><div class="ra-dit" role="status"></div><div class="ra-compte" aria-live="assertive"></div><div class="ra-fin"></div>
<div class="ra-pouce" hidden><i></i></div><div class="ra-pouces"><button data-pouce="saute" aria-label="Grand saut">${ICO.saute}</button><button data-pouce="pete" aria-label="Péter">${ICO.pete}</button></div></div><div class="ra-volet" hidden></div></div>`;
    R = rendu($('.ra-eau')); $('.ra').classList.toggle('doigt', tactile); taille(); regard?.disconnect(); regard = new ResizeObserver(taille); regard.observe($('.ra-scene'));
    const c = $('.ra-eau'); c.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') { c.focus(); return; } passeTactile(); if (manche.id !== null) return; manche.id = ev.pointerId; try { c.setPointerCapture(ev.pointerId); } catch (x) { /* doigt déjà parti */ } const r = c.getBoundingClientRect(); manche.x = ev.clientX; manche.y = ev.clientY; manche.dx = manche.dy = 0; const p = $('.ra-pouce'); p.hidden = false; p.style.transform = `translate(${ev.clientX - r.left}px,${ev.clientY - r.top}px)`; p.firstChild.style.transform = ''; });
    c.addEventListener('pointermove', (ev) => { if (ev.pointerId !== manche.id) return; let x = ev.clientX - manche.x, y = ev.clientY - manche.y; const h = Math.hypot(x, y), max = 46; if (h > max) { x *= max / h; y *= max / h; } manche.dx = x / max; manche.dy = y / max; $('.ra-pouce').firstChild.style.transform = `translate(${x}px,${y}px)`; });
    const lache = (ev) => { if (ev.pointerId !== manche.id) return; manche.id = null; manche.dx = manche.dy = 0; $('.ra-pouce').hidden = true; }; c.addEventListener('pointerup', lache); c.addEventListener('pointercancel', lache); c.addEventListener('contextmenu', (ev) => ev.preventDefault());
    for (const b of zone.querySelectorAll('[data-pouce]')) { const k = b.dataset.pouce; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (ev.pointerType !== 'mouse') passeTactile(); try { b.setPointerCapture(ev.pointerId); } catch (x) { /* doigt déjà parti */ } boutons[k] = 1; if (k === 'saute') saut = 1; b.classList.add('tenu'); }); const f = () => { boutons[k] = 0; b.classList.remove('tenu'); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); b.addEventListener('contextmenu', (ev) => ev.preventDefault()); }
    c.focus({ preventScroll: true });
  }
  const passeTactile = () => { if (!tactile) { tactile = true; $('.ra')?.classList.add('doigt'); } };
  function taille() { const s = $('.ra-scene'); if (!s || !R) return; if (s.clientWidth > 50 && s.clientHeight > 50) R.taille(s.clientWidth, s.clientHeight); }
  const dit = (texte, d = 2200) => { met('.ra-dit', texte ? `<p>${texte}</p>` : ''); annonce = performance.now() + d; };

  function nouvelle() {   // un parcours commence
    num = v.num; m = neuf({ carte: v.carte, niveau: v.niveau, joueurs: v.joueurs, radeaux: v.nb }); remet(m, v.c); moiI = m.joueurs.findIndex((j) => j.id === moi); tic = m.n + 12; seq = m.joueurs[moiI]?.seq || 0; gestes = []; envoi = []; dernierG = [0, 0]; ecart = m.radeaux.map(() => [0, 0, 0]); ecartU = m.joueurs.map(() => 0); prec = photo(); vus = null; fini = false; compte = -1; images = moyenne = lent = 0;
    if (!R || !$('.ra')) installe(); R.carte(v.carte); R.vide(); taille(); met('.ra-fin', ''); met('.ra-compte', ''); dit(`${CARTES[v.carte].nom}. ${v.nb > 1 ? 'Premier arrivé, premier servi.' : 'Tous ensemble jusqu’au drapeau.'}`, 3000); if (!boucle) { avant = 0; boucle = requestAnimationFrame(image); }
  }
  const photo = () => ({ r: m.radeaux.map((q) => [q.x, q.y, q.a]), u: m.joueurs.map((j) => j.u) });
  const tour = (d) => ((d + TOUR / 2) % TOUR + TOUR) % TOUR - TOUR / 2, angle = (d) => ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

  /* où aller sur ma part du contour, d'après la direction tenue */
  function commande() {
    const j = m.joueurs[moiI]; if (!j) return [0, 0]; const g = manette(); let x = (touches.has('droite') ? 1 : 0) - (touches.has('gauche') ? 1 : 0) + manche.dx + (g?.x || 0), y = (touches.has('bas') ? 1 : 0) - (touches.has('haut') ? 1 : 0) + manche.dy + (g?.y || 0); const p = touches.has('pete') || boutons.pete || g?.pete ? 1 : 0; if (g?.saute && !manetteSaut) saut = 1; manetteSaut = g?.saute || 0;
    if (volet) return [0, 0]; const h = Math.hypot(x, y); if (h < .3) return [0, p]; if (reglages.sens === 'bord') return [Math.abs(x) > .3 ? Math.sign(x) : 0, p]; if (reglages.sens === 'cap') { x = -x; y = -y; }
    const a = R.angle - m.radeaux[j.r].a, c = Math.cos(a), s = Math.sin(a), X = (x * c - y * s) / h, Y = (x * s + y * c) / h, [d, f] = part(j), n = 36, seul = j.nb < 2; let mieux = -9, ou = j.u; for (let i = 0; i <= n; i++) { const u = seul ? d + (f - d) * i / n : d + .42 + (f - d - .84) * i / n, q = contour(u), k = q.x * X + q.y * Y + (q.nx * X + q.ny * Y) * .5; if (k > mieux + 1e-4) { mieux = k; ou = u; } }
    const e = seul ? tour(ou - j.u) : ou - j.u; return [Math.abs(e) > .14 ? Math.sign(e) : 0, p];
  }
  /* un pas chez moi : lire les commandes, noter le geste daté, avancer */
  function avancer() {
    const c = m.n < DEPART - 30 ? [commande()[0], 0] : commande(); if (c[0] !== dernierG[0] || c[1] !== dernierG[1] || saut) { dernierG = c; const g = [++seq, m.n + 1, c[0], c[1], saut]; saut = 0; gestes.push(g); envoi.push(g); if (gestes.length > 200) gestes.shift(); if (moiI >= 0) applique(m.joueurs[moiI], g); }
    pas(m, bruit);
  }
  function envoieGestes(t) { if ((envoi.length && t - dernierEnvoi > 45) || t - dernierEnvoi > 400) { vif({ num, n: m.n, i: envoi }); envoi = []; dernierEnvoi = t; } }
  /* le cliché du serveur */
  function recale(o) {
    const { c, q } = o; recu = c.n; if (q !== null && q !== undefined) vitesse = q < AVANCE ? 1 + Math.min(.12, (AVANCE - q) * .02) : q > AVANCE + 6 ? 1 - Math.min(.08, (q - AVANCE - 6) * .01) : 1;
    let but = Math.floor(tic); if (c.n > but + 2 || but - c.n > 75) { but = c.n + 14; tic = but; gestes = gestes.filter((g) => g[0] > (c.j[moiI]?.[8] ?? 0)); }
    const la = photo(); remet(m, c); const j = m.joueurs[moiI], vue = j?.seq ?? 0; gestes = gestes.filter((g) => g[0] > vue); let i = 0; while (m.n < but) { while (i < gestes.length && gestes[i][1] <= m.n + 1) applique(j, gestes[i++]); pas(m); }
    const ici = photo(); ici.r.forEach((p, k) => { const E = ecart[k]; for (let z = 0; z < 2; z++) { E[z] += la.r[k][z] - p[z]; prec.r[k][z] += p[z] - la.r[k][z]; } E[2] += angle(la.r[k][2] - p[2]); prec.r[k][2] += p[2] - la.r[k][2]; const saut = Math.hypot(la.r[k][0] - p[0], la.r[k][1] - p[1]); if (saut > grand) grand = saut; if (Math.hypot(E[0], E[1]) > 4) { E[0] = E[1] = E[2] = 0; prec.r[k] = [...p]; } });
    ici.u.forEach((u, k) => { const D = tour(la.u[k] - u); ecartU[k] += D; prec.u[k] = u; if (Math.abs(ecartU[k]) > 2) ecartU[k] = 0; });
  }

  /* ---- sons et effets : ce qui a changé depuis la dernière image, quelle que soit la façon dont on l'a appris */
  const bruit = (k, q, f) => { if (k === 'choc' && f > 1.2 && q.i === m.joueurs[moiI]?.r) { joue('choc'); secoue(f * 1.6); } };
  const secoue = (f) => { if (reglages.secousses) R.secoue(performance.now(), Math.min(12, f)); }, unefois = (k, t, d = 700) => { if (t - (dates[k] || -1e9) < d) return false; dates[k] = t; return true; };
  const derriere = (j, d = .8) => { const q = contour(j.u), A = m.radeaux[j.r], c = Math.cos(A.a), s = Math.sin(A.a), nx = q.nx * c - q.ny * s, ny = q.nx * s + q.ny * c, X = q.x + q.nx * d, Y = q.y + q.ny * d; return [A.x + X * c - Y * s, A.y + X * s + Y * c, nx, ny, A]; };
  function effets(t) {
    const mr = m.joueurs[moiI]?.r ?? 0, l = { r: m.radeaux.map((q) => ({ pv: q.pv, coule: !!q.coule, etape: q.etape, z: q.z > 0, fini: !!q.fini })), j: m.joueurs.map((j) => ({ ko: !!j.ko, f: j.f > 0, rates: j.rates })), h: m.haricots.map((n) => n > m.n) }; const o = vus; vus = l; if (!o) return;
    m.radeaux.forEach((q, i) => { const a = o.r[i], b = l.r[i], mien = i === mr, n = (k) => k + i;
      if (b.pv < a.pv && !b.coule && unefois(n('casse'), t)) { R.eclats(q.x, q.y, t); if (mien) { joue('casse'); secoue(9); R.cri('CRAC', q.x, q.y - 2, t, 1.1); } }
      if (b.coule && !a.coule && unefois(n('coule'), t)) { R.eclats(q.x, q.y, t, '#c99a63', 16); if (mien) { joue('casse'); joue('coule'); secoue(12); dit('Le radeau coule. On repart du dernier drapeau.'); } } if (!b.coule && a.coule && mien) joue('retour');
      if (b.etape > a.etape && mien && unefois(n('etape'), t)) { joue('etape'); dit('Étape atteinte, radeau réparé.', 1500); }
      if (b.z && !a.z && unefois(n('saut'), t, 400)) { R.explose(q.x, q.y, tenues[m.joueurs.find((j) => j.r === i)?.id]?.nuage || 'vert', t, 14); if (mien) { joue('saut'); R.cri('HOP', q.x, q.y - 2, t, 1.3); } } if (!b.z && a.z && !b.coule && unefois(n('plouf'), t, 400)) { R.onde(q.x, q.y, t, 3); R.onde(q.x, q.y, t + 120, 2.2); if (mien) { joue('plouf'); secoue(4); } }
      if (b.fini && !a.fini && unefois(n('fini'), t)) { for (let k = 0; k < 4; k++) R.explose(q.x + (Math.random() - .5) * 3, q.y + (Math.random() - .5) * 3, 'fete', t + k * 160, 12); if (mien) { joue('arrivee'); R.cri('ARRIVÉE', q.x, q.y - 2.4, t, 1.6); } else dit(`${NOMS_RADEAUX[i]} est arrivé.`); }
      if (!q.coule && !q.z && Math.hypot(q.vx, q.vy) > 1.2 && unefois(n('sillage'), t, 240)) R.onde(q.x, q.y, t); });
    m.joueurs.forEach((j, i) => { const a = o.j[i], b = l.j[i], q = m.radeaux[j.r]; if (!j.la) { pete(i, 0); return; } const loin = j.r === mr ? 1 : .25;
      if (j.f && unefois('n' + i, t, 38)) { const [x, y, nx, ny, A] = derriere(j); R.pete(x, y, nx, ny, j.f, tenues[j.id]?.nuage || 'vert', t, A.vx, A.vy); if (j.f > .92 && unefois('cri' + i, t, 1500)) R.cri('', x + nx * 1.3, y + ny * 1.3, t, .9); }
      pete(i, j.f, (i === moiI ? .5 : .32) * loin); if (b.ko && !a.ko && !q.coule && unefois('ko' + i, t)) { const [x, y] = derriere(j, .5); R.explose(x, y, 'or', t, 18); R.cri('OUPS', x, y, t, 1.3); if (j.r === mr) { joue('accident'); secoue(6); if (i === moiI) dit('Plus de gaz : petit accident. Laisse remonter la jauge.'); } }
      if (b.rates > a.rates && j.r === mr && unefois('rate' + i, t)) { joue('rate'); if (m.joueurs.filter((z) => z.r === mr && z.la).length > 1) dit('Saut raté : il faut appuyer tous ensemble.'); } if (i === moiI && m.n - j.sa === 0) joue('elan'); });
    l.h.forEach((h, i) => { if (h && !o.h[i] && unefois('h' + i, t)) { const z = carte(m.carte).zones[i]; R.eclats(z.x, z.y, t, '#ff2140', 6); const q = m.radeaux[mr]; if (Math.hypot(q.x - z.x, q.y - z.y) < 5) { joue('haricots'); R.cri('PLEIN DE GAZ', z.x, z.y - 1, t); } } });
  }

  function image(t) {
    boucle = requestAnimationFrame(image); if (!m || document.hidden) { avant = 0; return; } const dt = Math.min(100, avant ? t - avant : 16); avant = t; surveille(dt);
    tic += dt * .06 * vitesse; let k = 0; while (m.n < Math.floor(tic) && k++ < 8) { if (m.n === Math.floor(tic) - 1 || k > 7) prec = photo(); avancer(); } if (k > 8) tic = m.n; envoieGestes(t); effets(t);
    const a = tic - Math.floor(tic), f = Math.exp(-dt / 90), ici = photo(), S = { n: m.n - 1 + a, h: (m.n - 1 + a) * NIVEAUX[m.niveau].vite, t, dt, moi: moiI < 0 ? 0 : moiI, haricots: m.haricots, vies: NIVEAUX[m.niveau].vies, tourne: reglages.camera === 'tourne', noms: m.joueurs.length > 1 };
    S.radeaux = m.radeaux.map((q, i) => { const p = prec.r[i], c = ici.r[i], E = ecart[i]; E[0] *= f; E[1] *= f; E[2] *= f; const loin = Math.hypot(c[0] - p[0], c[1] - p[1]) > 2 ? 1 : a; return { ...q, x: p[0] + (c[0] - p[0]) * loin + E[0], y: p[1] + (c[1] - p[1]) * loin + E[1], a: p[2] + angle(c[2] - p[2]) * loin + E[2] }; });
    S.joueurs = m.joueurs.map((j, i) => { ecartU[i] *= f; return { ...j, u: prec.u[i] + tour(j.u - prec.u[i]) * a + ecartU[i] }; }); R.dessine(S);
    if (t - dernierHaut > 120) { dernierHaut = t; haut(t); }
  }
  /* si l'appareil peine, dessiner moins fin, par paliers */
  function surveille(dt) { if (dt > 90 || lent < 0) return; moyenne += dt; if (++images < 60) return; const q = moyenne / images; images = moyenne = 0; if (lent) { if (q > lent * .96) { R.finesse(R.finesse() / .75); lent = -1; } else lent = 0; return; } if (q > 21 && R.finesse() > .5) { lent = q; R.finesse(R.finesse() * .75); } }
  function haut(t) {
    const j = m.joueurs[moiI] || m.joueurs[0], q = m.radeaux[j.r], C = carte(m.carte), s = Math.max(0, ((q.fini || m.n) - DEPART) / 60), N = NIVEAUX[m.niveau];
    met('.ra-temps', `<strong>${temps(s)}</strong><span>${C.nom}, ${N.nom.toLowerCase()}</span>`); met('.ra-vies', `<span role="img" aria-label="${q.pv} planches sur ${N.vies}">${Array.from({ length: N.vies }, (_, i) => `<i class="${i < q.pv && !q.coule ? '' : 'perdue'}">${ICO.coeur}</i>`).join('')}</span>`);
    met('.ra-piste', `<i></i>${C.etapes.slice(1).map((x) => `<u style="left:${(x / C.arrivee * 100).toFixed(1)}%"></u>`).join('')}${m.radeaux.map((r) => `<b style="left:${Math.min(100, Math.max(0, r.s / C.arrivee * 100)).toFixed(0)}%;background:${m.radeaux.length > 1 ? RADEAUX[r.i] : 'var(--neon)'}"></b>`).join('')}`);
    const c = m.n < DEPART ? Math.ceil((DEPART - m.n) / 60) : m.n < DEPART + 50 ? 0 : -1; if (c !== compte) { compte = c; met('.ra-compte', c > 0 ? `<b>${c}</b>` : c === 0 ? '<b>Prout !</b>' : ''); if (c > 0) joue('compte'); else if (c === 0) joue('partez'); }
    if (annonce && t > annonce) { annonce = 0; met('.ra-dit', ''); }
  }

  /* ---- la fin d'un parcours, puis de la partie */
  const etoiles = (b, x) => { const [a, c] = CARTES[b.carte].medailles; return !x.temps ? 0 : 1 + (x.temps <= c) + (x.temps <= a); };
  function bilan() {
    const L = v.bilan, b = L.at(-1); if (v.arret) return met('.ra-fin', '<div class="ra-bilan"><h2>Partie arrêtée</h2><p>L’hôte a mis fin à la partie. Elle ne compte pas.</p></div>'); if (!b || !(v.attente || fini)) return met('.ra-fin', ''); const course = b.radeaux.length > 1, g = b.radeaux[0], mien = b.joueurs.find((j) => j.id === moi)?.r ?? 0, tout = fini && L.length > 1, n = etoiles(b, g), total = tout && !course ? L.reduce((a, x) => a + x.radeaux[0].temps, 0) : 0, pire = (k) => [...b.joueurs].sort((x, y) => y[k] - x[k])[0], [P, A] = [pire('litres'), pire('accidents')], vain = fini && course ? v.vainqueur : g.r;
    const titre = course ? vain === mien ? 'Vous gagnez' : `${NOMS_RADEAUX[vain]} gagne` : tout ? 'Tournée terminée' : 'Arrivés entiers';
    met('.ra-fin', `<div class="ra-bilan"><h2>${titre}</h2>${course ? `<ol>${b.radeaux.map((x) => `<li><i style="background:${RADEAUX[x.r]}"></i><b>${NOMS_RADEAUX[x.r]}</b><span>${x.temps ? temps(x.temps) : 'Pas arrivé'}</span></li>`).join('')}</ol>` : `<p class="ra-grand">${temps(tout ? total : g.temps)}</p><p>${tout ? `${L.length} parcours à la suite.` : `${pluriel(n, 'étoile')} sur 3. ${n < 3 ? `La suivante : ${temps(CARTES[b.carte].medailles[n === 2 ? 0 : 1])}.` : 'Rien à redire.'} ${g.naufrages ? pluriel(g.naufrages, 'naufrage') + '.' : 'Aucun naufrage.'}`}</p>${tout ? '' : `<div class="ra-etoiles" aria-hidden="true">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24"><path d="M12 1l3.2 7.3 7.8.8-5.900 5.200 1.700 7.700L12 18l-6.800 4 1.700-7.700L1 9.100l7.800-.8z" fill="${i < n ? '#ff2140' : '#4a202b'}"/></svg>`).join('')}</div>`}`}
<table><thead><tr><th>Joueur</th><th>Pets</th><th>Litres</th><th>Accidents</th></tr></thead><tbody>${b.joueurs.map((j) => `<tr class="${j.id === moi ? 'moi' : ''}"><td>${e(j.nom)}</td><td>${j.pets}</td><td>${j.litres}</td><td>${j.accidents}</td></tr>`).join('')}</tbody></table>${b.joueurs.length > 1 ? `<p>Plus gros péteur : ${e(P.nom)}.${A.accidents ? ` Plus gros accident : ${e(A.nom)}.` : ''}</p>` : ''}${!fini && v.reste ? `<p class="ra-suite">Parcours suivant dans un instant. Encore ${v.reste}.</p>` : ''}</div>`);
  }

  /* ---- boutons et clavier */
  function clic(ev) {
    const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.carte) return envoie({ t: 'choix', carte: d.carte }); if (d.mode) return envoie({ t: 'choix', mode: d.mode }); if (d.niveau) return envoie({ t: 'choix', niveau: d.niveau }); if (d.nb) return envoie({ t: 'choix', nb: +d.nb }); if (d.equipe) return envoie({ t: 'equipe', r: +d.equipe });
    if (d.chapeau || d.nuage) { if (d.chapeau) reglages.chapeau = d.chapeau; if (d.nuage) { reglages.nuage = d.nuage; pete(99, .9, .5); setTimeout(() => pete(99, 0), 260); } garde(); maTenue(); return choix(); }
    if (d.touche) { attend = [d.touche, +d.rang]; message = ''; return peintVolet(); } if (d.pre) { preregle(d.pre); attend = null; message = `${PREREGLAGES[d.pre].nom} : touches remises.`; peintVolet(); return !m && choix(); }
    for (const k of ['sens', 'camera', 'secousses', 'volume']) if (k in d) { reglages[k] = k === 'secousses' || k === 'volume' ? +d[k] : d[k]; if (k === 'volume') { son.volume = reglages.volume; if (!son.volume) silence(); else joue('rate'); } garde(); return peintVolet(); }
    if (d.ra === 'reglages') return montreVolet(true); if (d.ra === 'ferme') { montreVolet(false); return $('.ra-eau')?.focus(); } if (d.ra === 'lancer') { joue('elan'); return envoie({ t: 'lancer' }); } if (d.ra === 'abandon') { montreVolet(false); return envoie({ t: 'abandon' }); }
  }
  function relacheTout() { touches.clear(); boutons.pete = boutons.saute = 0; manche.id = null; manche.dx = manche.dy = 0; const p = $('.ra-pouce'); if (p) p.hidden = true; for (const b of zone.querySelectorAll('.tenu')) b.classList.remove('tenu'); }
  function enfonce(ev) {
    if (attend) { ev.preventDefault(); if (ev.code === 'Escape') message = ''; else { const autre = change(...attend, ev); message = autre ? `Cette touche servait à « ${autre} ». Pense à lui en donner une autre.` : 'Touche changée.'; } attend = null; peintVolet(); if (!m) choix(); return; }
    if (ev.code === 'Escape' && volet) return montreVolet(false); if (volet || !m || fini || ev.ctrlKey && !['ControlLeft', 'ControlRight'].includes(ev.code) || ev.metaKey || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
    const k = action(ev.code); if (!k) return; ev.preventDefault(); if (ev.repeat) return; if (tactile) { tactile = false; $('.ra')?.classList.remove('doigt'); } touches.add(k); if (k === 'saute') saut = 1;
  }
  const relache = (ev) => { const k = action(ev.code); if (k && !reglages.t[k].some((c) => c !== ev.code && enBas.has(c))) touches.delete(k); }, enBas = new Set(), suit = (ev) => { ev.type === 'keydown' ? enBas.add(ev.code) : enBas.delete(ev.code); }, cache = () => { enBas.clear(); relacheTout(); if (document.hidden) silence(); };
  zone.addEventListener('click', clic); addEventListener('keydown', suit, true); addEventListener('keyup', suit, true); addEventListener('keydown', enfonce); addEventListener('keyup', relache); addEventListener('blur', cache); document.addEventListener('visibilitychange', cache);

  const page = {
    vue(nv) {
      const premiere = !v; v = nv; noms = Object.entries(v.noms); for (const id in v.tenues) tenues[id] = v.tenues[id]; if (premiere) maTenue();
      if (!v.parti) { choix(); return; } if (v.num !== num) { volet = false; nouvelle(); } R.tenues(tenues); if (v.fini && !fini) { fini = true; relacheTout(); montreVolet(false); } bilan();
    },
    vif(o) { if (!o || !m || o.num !== num) return; recale(o); },
    quitte() { cancelAnimationFrame(boucle); boucle = 0; regard?.disconnect(); zone.removeEventListener('click', clic); removeEventListener('keydown', suit, true); removeEventListener('keyup', suit, true); removeEventListener('keydown', enfonce); removeEventListener('keyup', relache); removeEventListener('blur', cache); document.removeEventListener('visibilitychange', cache); eteint(); },
    /* pour les essais automatiques */
    etat: () => ({ m, R, v, tic, vitesse, ecart, moiI, touches, reglages, recu, grand, raz: () => { grand = 0; } }),
  };
  dispatchEvent(new CustomEvent('radeau', { detail: page })); return page;
}
