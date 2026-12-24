/* Le tower defense, côté joueur : l'écran de choix, le terrain, les boutons. Le moteur (rempart/moteur.js) tourne ici aussi, au même pas que le serveur :
   le serveur envoie les ordres de chacun et le pas atteint, la page rejoue, puis lisse l'image entre deux pas. */
import { BONUS, CONSTRUIRE, COTES, DEFIS, ENERGIE, ENNEMIS, ENTRE, MANCHE, MODES, NIVEAUX, PALIERS, PANNE, PRIORITES, RAGE, SURPRISES, TOURS, VAGUES } from './rempart/donnees.js';
import { combien, contenu, empreinte, envois, interdit, nombres, pas, peutSuite, plan, prixDe, prixEnvoi, prixHausse, seuil } from './rempart/moteur.js';
import { icone } from './rempart/dessins.js';
import { couleur, miniature, nomTour, radar, rendu } from './rempart/rendu.js';
import * as infos from './rempart/infos.js';
import { eteint, joue, son } from './rempart/sons.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), pluriel = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, temps = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const NON = 'aria-disabled="true"';   // éteint, mais on peut encore lire ce qu'il fait
const TAMPON = 1.6;   // pas gardés d'avance pour absorber les hoquets de la connexion

/* ne touche qu'à ce qui a changé : un bouton remplacé pendant qu'on appuie dessus perdrait le clic, et une rangée reviendrait au début pendant qu'on la fait défiler */
const modele = document.createElement('template');
function accorde(a, b) {
  const l = [...a.childNodes], n = [...b.childNodes];
  n.forEach((y, i) => {
    const x = l[i]; if (!x) return a.append(y); if (x.nodeName !== y.nodeName) return x.replaceWith(y); if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; return; } if (x.isEqualNode(y)) return;
    for (const { name } of [...x.attributes]) if (!y.hasAttribute(name) && x.nodeName !== 'CANVAS') x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
    accorde(x, y); if (x.nodeName === 'SELECT') x.value = y.value;
  });
  for (const x of l.slice(n.length)) x.remove();
}

export function monte(zone, { envoie, vif, moi, essai }) {
  let m = null, seq = 0, recus = [], cible = 0, t = 0, avant = 0, v = null, outil = null, choisie = 0, caseVide = null, survol = null, pointe = null, attente = null, onglet = 'defense', cibleJ = -1, entree = 0, pouvoir = null, vise = null, dernierVise = 0, boucle = 0, fini = false, empreintes = {}, demande = 0, R = null, mots = {}, replie = false, annonce = null, tactile = matchMedia('(pointer: coarse)').matches, ecoute = null;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s) => zone.querySelector(s), ordre = (...o) => vif({ o: [o] });
  const je = () => m.joueurs.find((j) => j.id === moi) || m.joueurs[0], bossOui = () => m.mode === 'boss' && m.boss === je().i, montre = () => m.terrains[je().vivant ? je().t : regarde()], regarde = () => { const l = m.joueurs.filter((j) => j.vivant); return (l.find((j) => j.i === cibleJ) || l[0] || je()).t; };
  const met = (sel, html) => { if (mots[sel] === html) return false; mots[sel] = html; const n = $(sel); if (n) { modele.innerHTML = html; accorde(n, modele.content); } return true; };

  /* ---- avant la partie : l'hôte choisit le mode */
  function choix() {
    const c = v.choix, seul = v.seuls < 2, defi = DEFIS[v.jour % DEFIS.length], carte = (k) => `<button class="td-mode" data-mode="${k}" aria-pressed="${c.mode === k}" ${v.hote ? '' : 'disabled'}><strong>${MODES[k].nom}</strong><span>${MODES[k].phrase}</span><em>${k === 'jour' ? `Aujourd’hui : ${defi.nom.toLowerCase()}. ${defi.texte}` : seul && (k === 'envoyeur' || k === 'boss') ? 'Seul, tu joues contre des robots.' : MODES[k].but}</em></button>`;
    const html = `<div class="td-choix"><section><h2>Seul ou ensemble</h2><div class="td-modes">${['marathon', 'rempart', 'jour'].map(carte).join('')}</div></section><section><h2>Les uns contre les autres</h2><div class="td-modes deux">${['envoyeur', 'boss'].map(carte).join('')}</div></section>
${c.mode === 'marathon' || c.mode === 'rempart' ? `<section><h2>Difficulté</h2><div class="td-modes">${Object.entries(NIVEAUX).map(([k, n]) => `<button class="td-mode" data-niveau="${k}" aria-pressed="${c.niveau === k}" ${v.hote ? '' : 'disabled'}><strong>${n.nom}</strong><span>${n.texte}</span></button>`).join('')}</div></section>` : ''}
<div class="td-lance">${v.hote ? '<button class="bouton rouge" data-td="lancer">Lancer la partie</button>' : '<p class="doux">L’hôte choisit le mode et lance la partie.</p>'}</div></div>`;
    if (mots.choix !== html) { const f = document.activeElement?.dataset || {}, y = zone.querySelector('.td-choix')?.scrollTop; mots.choix = html; zone.innerHTML = html; if (y) zone.firstChild.scrollTop = y; const q = f.mode ? `[data-mode=${f.mode}]` : f.niveau ? `[data-niveau=${f.niveau}]` : ''; if (q) $(q)?.focus(); }
  }

  /* ---- l'écran de jeu */
  function installe() {
    mots = {}; zone.innerHTML = `<div class="td" data-mode="${m.mode}"><div class="td-haut"><div class="td-vague"></div><div class="td-vies"></div><div class="td-pieces"></div><div class="td-boutons"></div></div>
<div class="td-corps"><div class="td-scene"><canvas class="td-terrain" tabindex="0" aria-label="Le terrain"></canvas><canvas class="td-radar" hidden></canvas><div class="td-dit" role="status"></div><div class="td-cartes"></div><div class="td-fin"></div></div><aside class="td-cote"></aside></div>
<nav class="td-onglets"></nav><div class="td-bas"></div><div class="td-bulle" role="tooltip" id="td-bulle" hidden></div></div>`;
    R = rendu($('.td-terrain')); const c = $('.td-terrain');
    c.addEventListener('pointerdown', (ev) => { tactile = ev.pointerType !== 'mouse'; pointe = lit(ev); survol = pointe; if (tactile && !outil && !pouvoir) { c.setPointerCapture(ev.pointerId); bouge(ev, true); } });
    c.addEventListener('pointermove', (ev) => { survol = lit(ev); bouge(ev, ev.pointerType === 'mouse' || ev.buttons > 0); });
    c.addEventListener('pointerleave', () => { survol = null; if (!bulle?.fin) range(); }); c.addEventListener('contextmenu', (ev) => { ev.preventDefault(); lache(); });
    c.addEventListener('pointerup', (ev) => { if (ev.button) return; const q = lit(ev); if (pointe && Math.abs(q[0] - pointe[0]) + Math.abs(q[1] - pointe[1]) < .6 && !(tactile && !outil && !pouvoir && vise1(ev, true))) touche(q); pointe = null; if (tactile) survol = null; });
    c.addEventListener('pointercancel', () => { pointe = null; });
    taille(); regard?.disconnect(); regard = new ResizeObserver(() => taille()); regard.observe($('.td-scene'));
  }
  const lit = (ev) => { const b = $('.td-terrain').getBoundingClientRect(); return R.vers(ev.clientX - b.left, ev.clientY - b.top); };
  function bouge(ev, oui) {   // la tourelle du Dernier rempart suit le doigt ou la souris
    const j = je(); if (!j.vise || !oui || fini || outil || pouvoir) return; const q = lit(ev), h = performance.now(), d = vise ? Math.abs(q[0] - vise[0]) + Math.abs(q[1] - vise[1]) : 9; vise = [q[0], q[1], 1];
    if (h - dernierVise > 110 && d > .05) { dernierVise = h; ordre('w', +q[0].toFixed(2), +q[1].toFixed(2), 1); vise.envoye = true; }
  }
  const lache = () => { outil = null; choisie = 0; caseVide = null; pouvoir = null; bas(); };
  function touche([x, y]) {
    if (fini || !m) return; const j = je(), T = montre();
    if (pouvoir) { ordre(pouvoir === 'beku' ? 'k' : 'x', +x.toFixed(2), +y.toFixed(2)); pouvoir = null; bas(); return; }
    const a = Math.round(x), b = Math.round(y); if (bossOui() || !j.vivant) return;
    let q = T.tours.find((z) => z.k !== 'canon' && z.x === a && z.y === b) || T.tours.find((z) => z.k === 'canon' && Math.abs(z.x - x) < .7 && Math.abs(z.y - y) < .7);
    if (q) { range(); outil = null; caseVide = null; choisie = q.j === j.i ? q.i : 0; if (!choisie) dit(`${nomTour(q)} de ${m.joueurs[q.j].nom}`); bas(); return; }
    const libre = plan(T.k).permis.has(a + ',' + b); if (outil && libre) return construis(outil, a, b);
    choisie = 0; outil = null; caseVide = libre && !j.vise ? { x: a, y: b } : null; bas();
  }
  function construis(k, a, b) { const j = je(); if (j.pieces < prixDe(k, j)) { dit(`Il te manque ${pluriel(prixDe(k, j) - j.pieces, 'pièce')}.`); return; } ordre('b', k, a, b); attente = { k, x: a, y: b, t: performance.now() }; if (!maj) outil = null; caseVide = null; bas(); }
  let maj = false, regard = null;
  function taille() {
    if (!m || !R) return; const s = $('.td-scene'), l = s.clientWidth, h = s.clientHeight; if (l < 50 || h < 50) return; const T = montre(), { w: a, h: b } = plan(T.k), debout = Math.min(l / b, h / a) > Math.min(l / a, h / b);
    R.cadre(T.k, l, h, debout ? 'debout' : 'droit', T.k === 'fort' && (l < 700) ? je().cote : null); $('.td-radar').hidden = !(T.k === 'fort' && l < 700);
  }
  const dit = (texte, d = 2600) => { annonce = { texte, jusqu: performance.now() + d }; met('.td-dit', `<p>${e(texte)}</p>`); };

  /* ---- ce qui change autour du terrain, redessiné seulement quand le texte change */
  function haut() {
    const j = je(), T = montre(), boss = m.mode === 'boss', reste = boss ? Math.max(0, (MANCHE - (m.n - m.debut)) / 10) : (m.tv - m.n) / 10;
    met('.td-vague', boss ? `<strong>Manche ${m.manche + 1} sur ${m.manches}</strong><span>${m.n - m.debut < m.pose ? `Préparation, ${Math.ceil((m.pose - m.n + m.debut) / 10)} s` : `Encore ${temps(reste)}`}</span>` : `<strong>Vague ${m.vague}${m.vague > VAGUES || m.mode === 'envoyeur' ? '' : ` sur ${VAGUES}`}</strong><span>${m.vague ? 'La suite' : 'Début'} dans ${Math.max(0, Math.ceil(reste))} s</span>`);
    met('.td-vies', `<span class="td-jauge" role="img" aria-label="${m.mode === 'rempart' ? 'Le fort' : 'Le serveur'} : ${Math.ceil(T.vies)} sur ${T.max}"><i style="width:${T.vies / T.max * 100}%"></i></span><span>${m.mode === 'rempart' ? 'Fort' : 'Serveur'} <b>${Math.ceil(T.vies)}</b> sur ${T.max}</span>`);
    met('.td-pieces', `${icone('piece', 1.5)}<b>${j.pieces}</b><span class="td-large">pièces</span>`);
    const pret = j.beku <= m.n, seul = m.solo;
    met('.td-boutons', `${bossOui() ? '' : `<button class="td-bt td-beku" data-td="beku" aria-pressed="${pouvoir === 'beku'}" ${pret && j.vivant ? '' : NON} data-info="Bé-Ku|Il tombe où tu veux, frappe et étourdit tout le monde autour. Il met ensuite un moment à revenir. Touche B.">${icone('beku', 1.75)}<span>${pret ? 'Bé-Ku' : Math.ceil((j.beku - m.n) / 10) + ' s'}</span></button>`}
${!boss && m.mode !== 'envoyeur' ? `<button class="td-bt" data-td="suite" ${j.pret === m.vague + 1 || !peutSuite(m) ? NON : ''} data-info="Vague suivante|Lance la vague tout de suite et te donne quelques pièces. Possible quand la vague en cours est entrée en entier. Touche Espace.">${m.vague ? '<span class="td-large">Vague suivante</span><span class="td-petit">Suivante</span>' : 'Commencer'}</button>` : ''}
${seul ? `<span class="td-vitesse" role="group" aria-label="Vitesse">${[0, 1, 2, 3].map((x) => `<button class="td-bt" data-vitesse="${x}" aria-pressed="${m.vitesse === x}" aria-label="${x ? 'Vitesse ' + x : 'Pause'}">${x ? '×' + x : 'Pause'}</button>`).join('')}</span>` : ''}
${m.vague > VAGUES && !boss && m.mode !== 'envoyeur' ? `<button class="td-bt rouge" data-td="assez" ${j.assez ? 'disabled' : ''}>Terminer</button>` : ''}<button class="td-bt" data-td="son" aria-pressed="${!son.coupe}">${son.coupe ? 'Son coupé' : 'Son'}</button>`);
  }
  function cote() {
    const j = je(); let h = '';
    if (m.mode === 'envoyeur') {
      if (cibleJ < 0 || !m.joueurs[cibleJ]?.vivant || cibleJ === j.i) cibleJ = m.joueurs.find((x) => x.vivant && x.i !== j.i)?.i ?? -1;
      h = `<h2>${j.vivant ? 'Tu envoies à qui ?' : 'Tu regardes'}</h2><ul class="td-rivaux">${m.joueurs.filter((x) => x.i !== j.i).map((x) => `<li><button data-rival="${x.i}" aria-pressed="${x.i === cibleJ}" ${x.vivant ? '' : 'disabled'}><canvas data-mini="${x.t}"></canvas><span><b>${e(x.nom)}</b><span>${x.vivant ? pluriel(m.terrains[x.t].vies, 'vie') : `Hors jeu, ${x.rang}e`}</span></span></button></li>`).join('')}</ul>${j.vivant ? boutique(j) : ''}`;
    } else if (m.mode === 'boss') {
      h = bossOui() ? `<h2>Tu es le boss</h2><p class="td-aide">Casse leur serveur avant la fin du temps.</p><div class="td-jeton" role="group" aria-label="Entrée"><button data-entree="0" aria-pressed="${entree === 0}">Entrée du haut</button><button data-entree="1" aria-pressed="${entree === 1}">Entrée du bas</button></div>${boutique(j)}`
        : `<h2>${e(m.joueurs[m.boss].nom)} est le boss</h2><p class="td-aide">Tenez jusqu’à la fin du temps. Son énergie : ${Math.floor(m.energie)} sur ${ENERGIE}.</p>${equipe()}`;
    } else h = `<h2>${m.mode === 'jour' ? m.defi.nom : MODES[m.mode].nom}</h2><p class="td-aide">${m.mode === 'jour' ? m.defi.texte : `${NIVEAUX[m.niv].nom}. ${MODES[m.mode].but}`}</p>${m.mode === 'rempart' ? cotes(j) : ''}${equipe()}${suivante()}${j.cartes.length ? `<h3>Tes cartes</h3><ul class="td-mesc">${j.cartes.map((k) => `<li data-info="${BONUS[k].nom}|${BONUS[k].texte}">${BONUS[k].nom}</li>`).join('')}</ul>` : ''}`;
    met('.td-cote', h);
  }
  const suivante = () => { const l = contenu(m.vague + 1), k = [...new Set(l.map((x) => x[0]))]; return `<h3>Prochaine vague</h3><ul class="td-vient">${k.map((x) => `<li>${icone(x, 2)}${ENNEMIS[x].nom}</li>`).join('')}</ul><p class="td-aide">${ENNEMIS[k[k.length - 1]].texte}</p>`; };
  const equipe = () => m.joueurs.length < 2 ? '' : `<ul class="td-equipe">${m.joueurs.map((x) => `<li><i style="background:${couleur(x.i)}"></i><b>${e(x.nom)}</b><span>${m.mode === 'boss' ? pluriel(x.score, 'point') : pluriel(x.battus, 'battu')}</span></li>`).join('')}</ul>`;
  const cotes = (j) => { const n = COTES.map(() => 0); for (const x of m.terrains[0].ennemis) n[Math.floor(x.c / 2)]++; return `<div class="td-cotes" role="group" aria-label="Ton côté">${COTES.map((c, i) => i < m.cotes ? `<button data-cote="${i}" aria-pressed="${j.cote === i}">${c.nom}<span>${n[i] > 9 ? 'Débordé' : n[i] ? 'Attaqué' : 'Calme'}</span></button>` : '').join('')}</div>`; };
  /* les ennemis à envoyer : acheter le droit, envoyer, améliorer */
  function boutique(j) {
    const b = m.mode === 'boss', l = envois(m), s = seuil(m);
    return `<div class="td-reserve"><span>${b ? `Énergie <b>${Math.floor(m.energie)}</b> sur ${ENERGIE}` : `Renvois prêts <b>${j.stock}</b> sur 6`}</span><span class="td-jauge"><i style="width:${b ? m.energie * 10 : Math.min(100, Math.floor(j.jauge / s * 20) * 5)}%"></i></span></div>
<ul class="td-envois">${Object.keys(l).map((k) => { const n = j.envoi[k] || 0, p = prixEnvoi(m, j, k), a = n && (b ? m.energie : j.stock) >= l[k].prix; return `<li class="${n ? '' : 'clos'}"><button data-envoie="${k}" ${a ? '' : NON}>${icone(k, 2.25)}<b>${n ? combien(m, j, k) + ' ' : ''}${ENNEMIS[k].nom}</b><span>${n ? `${l[k].prix} ${b ? 'énergie' : l[k].prix > 1 ? 'renvois' : 'renvoi'}` : 'À débloquer'}</span></button>${p ? `<button class="td-achat" data-achete="${k}" ${j.pieces >= p ? '' : NON}>${n ? 'Améliorer' : 'Débloquer'} <b>${p}</b></button>` : '<span class="td-achat">Au maximum</span>'}</li>`; }).join('')}</ul>
${b ? `<div class="td-jeton"><button data-td="rage" ${m.energie >= RAGE ? '' : NON} data-info="Colère|Tes ennemis auront 22 % de vie en plus jusqu’à la fin de la manche. Coûte ${RAGE} d’énergie.">${icone('colere', 1.5)}Colère, ${RAGE}</button><button data-td="panne" aria-pressed="${pouvoir === 'panne'}" ${m.energie >= PANNE ? '' : NON} data-info="Panne|Éteint les tours d’une zone pendant 4 secondes. Coûte ${PANNE} d’énergie.">${icone('eclair', 1.5)}Panne, ${PANNE}</button></div>` : ''}`;
  }
  function bas() {
    if (!m) return; const j = je(), T = montre(), q = choisie && T.tours.find((x) => x.i === choisie); if (choisie && !q) choisie = 0;
    met('.td-onglets', m.mode === 'envoyeur' && j.vivant ? `<button data-onglet="defense" aria-pressed="${onglet === 'defense'}">Défendre</button><button data-onglet="attaque" aria-pressed="${onglet === 'attaque'}">Envoyer${j.stock ? ` (${j.stock})` : ''}</button>` : ''); $('.td').dataset.onglet = bossOui() ? 'attaque' : m.mode === 'envoyeur' && j.vivant ? onglet : 'defense'; $('.td').dataset.boss = bossOui() ? 'oui' : 'non';
    if (bossOui() || !j.vivant) return met('.td-bas', '');
    if (q) return met('.td-bas', fiche(q, j));
    met('.td-bas', `<div class="td-tours">${CONSTRUIRE.map((k, i) => { const p = prixDe(k, j), non = interdit(m, k); return `<button class="td-outil" data-outil="${k}" aria-pressed="${outil === k}" ${non || j.pieces < p ? 'data-cher' : ''} ${non ? NON : ''}><kbd>${i + 1}</kbd>${icone(k, 3)}<b>${TOURS[k].nom}</b><span>${non ? 'Interdit' : p}</span></button>`; }).join('')}${m.mode === 'rempart' ? `<button class="td-outil" data-td="repare" ${j.pieces >= 60 && T.vies < T.max ? '' : 'data-cher'} data-info="Réparer|Rend 8 points au fort, contre 60 pièces.">${icone('reparer', 3)}<b>Réparer</b><span>60</span></button><button class="td-outil" data-td="tourelle" data-info="Ta tourelle|C’est toi qui vises avec elle, avec la souris ou le doigt. Ouvre sa fiche pour l’améliorer.">${icone('canon', 3)}<b>Tourelle</b><span>Améliorer</span></button>` : ''}</div>
<p class="td-aide">${outil ? `${TOURS[outil].texte} ${tactile ? 'Touche' : 'Clique sur'} une case sombre pour la poser${tactile ? '' : ', Maj pour en poser plusieurs'}.` : caseVide ? 'Quelle tour ici ?' : T.tours.some((x) => x.j === j.i && x.k !== 'canon') ? `${tactile ? 'Touche' : 'Clique sur'} une de tes tours pour l’améliorer.${tactile ? ' Reste appuyé sur un bouton pour savoir ce qu’il fait.' : ''}` : 'Choisis une tour, puis une case sombre au bord du chemin.'}</p>`);
  }
  function fiche(q, j) {
    const b = TOURS[q.k], p = prixHausse(q, j), s = q.s, cher = j.pieces < p ? 'data-cher' : '', parS = (x) => Math.round(x.degats / x.cadence * 10);
    return `<div class="td-fiche"><div class="td-qui">${icone(q.k, 3.5)}<div><b>${nomTour(q)}</b><span>Niveau ${q.n}${q.aide ? ', accélérée' : ''}</span><span>${q.n < 3 ? infos.change(q, j).slice(0, 2).map(([a, x, y]) => `${a} : ${x} puis ${y}`).join('</span><span>') : s.degats ? `${parS(s)} dégâts par seconde` : b.texte}</span></div></div>
<div class="td-hausses">${q.n < 3 ? `<button class="td-gros" data-hausse ${cher}><b>Améliorer</b><span>${p} pièces</span></button>` : q.n === 3 ? b.branches.map((z, i) => `<button class="td-gros" data-hausse="${i}" ${cher}><b>${z.nom}, ${p}</b><span>${z.texte}</span></button>`).join('') : `<p class="td-aide">${b.branches[q.b].texte} C’est son maximum.</p>`}</div>
<div class="td-reste">${q.k === 'canon' || !['viseur', 'neon', 'colis', 'rallonge', 'modo'].includes(q.k) ? '' : `<label>Vise <select data-priorite>${Object.entries(PRIORITES).map(([k, t]) => `<option value="${k}" ${q.p === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}${q.k === 'canon' ? '' : `<button class="td-bt" data-td="vendre">Vendre, ${Math.floor(q.mis * .7)}</button>`}<button class="td-bt" data-td="ferme">Fermer</button></div></div>`;
  }
  function cartes() { const j = je(); met('.td-cartes', j.offre && j.vivant && !fini ? replie ? '<button class="bouton rouge court" data-td="deplie">Choisir ma carte bonus</button>' : `<div class="td-offre"><h2>Choisis une carte bonus</h2><ul>${j.offre.map((k) => `<li><button data-carte="${k}"><b>${BONUS[k].nom}</b><span>${BONUS[k].texte}</span></button></li>`).join('')}</ul><button class="lien" data-td="replie">Plus tard</button></div>` : ''); if (!j.offre) replie = false; }
  function fin() {
    fini = true; const j = je(), g = m.fin.gagnants.includes(j.i), boss = m.mode === 'boss', l = [...m.joueurs].sort((a, b) => (a.rang || 0) - (b.rang || 0) || b.degats - a.degats), titre = m.mode === 'envoyeur' || boss ? g ? 'Tu gagnes' : `Tu finis ${j.rang}e` : m.fin.tenu ? 'Serveur sauvé' : 'Le serveur est tombé'; joue(g ? 'gagne' : 'perdu');
    met('.td-dit', ''); met('.td-cartes', ''); met('.td-fin', `<div class="td-bilan"><h2>${titre}</h2><p>${boss ? `${m.manches} manches jouées.` : `${m.mode === 'envoyeur' ? 'La partie a duré' : m.fin.tenu ? 'Tenu jusqu’à la vague' : 'Tombé à la vague'} ${m.mode === 'envoyeur' ? pluriel(m.vague, 'vague') : m.vague}${m.niv && m.mode !== 'jour' ? `, en ${NIVEAUX[m.niv].nom.toLowerCase()}` : ''}. ${temps(m.n / 10)} de jeu.`}${v.court ? ' Moins de trois minutes : pas de points cette fois.' : ''}</p>
<table><thead><tr><th>Joueur</th>${boss ? '<th>Points</th>' : ''}<th>Battus</th><th class="td-large">Dégâts</th>${m.mode === 'envoyeur' || boss ? '<th>Envoyés</th>' : ''}</tr></thead><tbody>${l.map((x) => `<tr ${x === j ? 'class="moi"' : ''}><td>${x.rang ? x.rang + '. ' : ''}${e(x.nom)}</td>${boss ? `<td>${x.score}</td>` : ''}<td>${x.battus}</td><td class="td-large">${Math.round(x.degats).toLocaleString('fr-FR')}</td>${m.mode === 'envoyeur' || boss ? `<td>${x.envoyes}</td>` : ''}</tr>`).join('')}</tbody></table></div>`);
  }
  /* ---- le temps : rejoue les ordres du serveur, avance doucement jusqu'à son pas */
  let bilan = 0, vagueVue = 0, stockVu = 0;
  function rejoue(l) {
    pas(m, l); if (m.n % 50 === 0) { empreintes[m.n] = empreinte(m); delete empreintes[m.n - 500]; }
    const T = montre(), h = performance.now(); R.effet(T.fx, h, T);
    for (const f of T.fx) { if (f[0] === 'renvoi') dit(`${m.joueurs[f[1]].nom} t’envoie : ${ENNEMIS[f[3]].nom}`); if (f[0] === 'rage') dit('Le boss est en colère : ses ennemis sont plus solides.'); joue(f[0] === 'boum' ? 'colis' : f[0]); }
    if (m.vague !== vagueVue) { vagueVue = m.vague; if (m.surprise) dit(`${SURPRISES[m.surprise].nom}. ${SURPRISES[m.surprise].texte}`, 4500); else if (m.vague === VAGUES + 1 && m.mode !== 'boss' && m.mode !== 'envoyeur') dit('20 vagues tenues, serveur sauvé. Continue pour le record, ou termine.', 6000); }
    if (m.bilan && m.bilan.n !== bilan) { bilan = m.bilan.n; if (!m.fin) { R.vide(); lache(); dit(`${m.bilan.vies ? `Le serveur a tenu avec ${pluriel(m.bilan.vies, 'vie')}` : 'Le serveur est tombé'}. Au tour de ${m.joueurs[m.boss].nom}.`, 5000); } }
    if (attente && T.tours.some((x) => x.x === attente.x && x.y === attente.y)) attente = null;
    const s = je().stock; if (s > stockVu && m.mode === 'envoyeur') dit('Un renvoi est prêt. Choisis à qui l’offrir.'); stockVu = s;
  }
  function avanceM(h) {
    const d = Math.min(250, h - avant); avant = h; if (!m) return; const V = m.vitesse || 1, retard = cible - t; t += d / 100 * V * (retard > 12 * V ? 3 : retard > (TAMPON + 1.2) * V ? 1.12 : retard < TAMPON * .5 * V ? .9 : 1); if (t > cible) t = cible;
    let garde = 0; while (garde++ < 400) { const q = recus[0]; if (q && q.n <= m.n) { recus.shift(); if (q.s <= seq) continue; if (q.s !== seq + 1 || q.n < m.n) return recale(); seq = q.s; rejoue(q.l); } else if (m.n < t && m.n < cible && m.vitesse && !m.fin) rejoue([]); else break; }
    if (m.fin && !fini) { fin(); haut(); cote(); bas(); }
  }
  function recale() { recus = []; const h = performance.now(); if (h - demande > 1500) { demande = h; envoie({ t: 'recale' }); } }
  let dernierHud = 0, tour = 0, mini = 0, vueCle = '';
  const vueChange = () => { const c = montre().k + je().cote; if (c !== vueCle) { vueCle = c; taille(); } };   // un autre terrain ou un autre côté : on recadre
  function image(h) {
    boucle = requestAnimationFrame(image); if (!m) return; avanceM(h); if (!m) return; const T = montre(), j = je();
    /* un seul petit travail par image, à tour de rôle : à 144 images par seconde, une image n'a que 7 ms */
    if (h - dernierHud > 24) { dernierHud = h; const q = tour = (tour + 1) % 6; if (q === 4 && bulle) { if (bulle.fin && h > bulle.fin) bulle = null; montreBulle(); } if (q === 5) { const rd = $('.td-radar'); if (T.k === 'fort' && !rd.hidden) radar(rd, m, j.cote); const l = zone.querySelectorAll('[data-mini]'); if (l.length) { const c = l[mini = (mini + 1) % l.length]; miniature(c, m.terrains[c.dataset.mini]); } if (annonce && h > annonce.jusqu) { annonce = null; met('.td-dit', ''); } } else if (!fini) [haut, cote, bas, cartes, vueChange][q](); }
    if (vise && !vise.envoye && h - dernierVise > 110) { dernierVise = h; vise.envoye = true; ordre('w', +vise[0].toFixed(2), +vise[1].toFixed(2), 1); }
    if (attente && h - attente.t > 1500) attente = null;
    let fantome = attente && { ...attente }, q = choisie && T.tours.find((x) => x.i === choisie), sel = q ? { x: q.x, y: q.y, portee: q.k === 'canon' ? 0 : q.s.portee } : caseVide;
    if (pouvoir && survol) sel = { x: survol[0], y: survol[1], portee: pouvoir === 'beku' ? 1.7 : 1.8 };
    if (outil && survol) { const a = Math.round(survol[0]), b = Math.round(survol[1]), ok = plan(T.k).permis.has(a + ',' + b) && !T.tours.some((x) => x.x === a && x.y === b); fantome = { k: outil, x: a, y: b, non: !ok, portee: nombres({ k: outil, n: 1, b: -1 }, j).portee }; }
    R.image(m, T, Math.max(0, Math.min(1, t - m.n + 1)), { moi: j.i, choisie: sel, fantome, vise, temps: h, calme });
  }

  /* ---- les bulles d'explication : au survol, au clavier, ou en restant appuyé ; sur le terrain, en touchant un ennemi */
  let bulle = null, long = false, minuterie = 0;
  function contenuBulle() {
    const j = je(), n = bulle.n, d = n?.dataset; if (n && !n.isConnected) return '';
    if (bulle.ennemi) { const v = montre().ennemis.find((x) => x.i === bulle.ennemi); return v ? infos.ennemi(v, m.n) : ''; }
    if (bulle.tour) { const t = montre().tours.find((x) => x.i === bulle.tour); return t ? infos.posee(t, t.j === j.i ? '' : e(m.joueurs[t.j].nom)) : ''; }
    if (d.info) return infos.libre(d.info); if (d.outil) return infos.tour(d.outil, j); if (d.envoie || d.achete) return infos.envoi(m, j, d.envoie || d.achete, !!d.achete);
    if ('hausse' in d) { const t = montre().tours.find((x) => x.i === choisie); return t && t.n < 4 ? infos.hausse(t, j, d.hausse ? +d.hausse : undefined) : ''; } return '';
  }
  function montreBulle() {
    const b = $('.td-bulle'); if (!b) return; const h = bulle && m && !fini ? contenuBulle() : ''; if (!h) { bulle = null; if (!b.hidden) b.hidden = true; return; }
    met('.td-bulle', h); b.hidden = false; const c = $('.td').getBoundingClientRect(), W = b.offsetWidth, H = b.offsetHeight; let r;
    if (bulle.n) r = bulle.n.getBoundingClientRect(); else { const t = $('.td-terrain').getBoundingClientRect(), q = bulle.ennemi ? R.ou(bulle.ennemi) : R.ecran(bulle.x, bulle.y - .3), k = R.taille() * .5; if (!q) return; r = { left: t.left + q[0] - k, right: t.left + q[0] + k, top: t.top + q[1] - k, bottom: t.top + q[1] + k }; }
    const cote = bulle.n ? !!bulle.n.closest('.td-cote') && innerWidth > 820 : innerWidth > 820; let x = (r.left + r.right - W) / 2, y = r.top - H - 8;
    if (cote) { x = r.left - W - 10; if (x < c.left + 8) x = r.right + 10; y = (r.top + r.bottom - H) / 2; } else if (y < 8) y = bulle.n ? 8 : r.bottom + 8;   // jamais sous le doigt
    b.style.left = Math.max(8, Math.min(innerWidth - W - 8, x)) + 'px'; b.style.top = Math.max(8, Math.min(innerHeight - H - 8, y)) + 'px';
  }
  const EXPLIQUE = '[data-info],[data-outil],[data-envoie],[data-achete],[data-hausse]', explique = (q) => { bulle = q; montreBulle(); }, range = () => { if (bulle) explique(null); };
  function survole(ev) {
    if (!m || fini) return; const n = ev.target.closest?.(EXPLIQUE); if (ev.pointerType !== 'mouse') return;
    if (n) { if (bulle?.n !== n) explique({ n }); } else if (ev.target.classList?.contains('td-terrain') && !outil && !pouvoir) vise1(ev, false); else range();
  }
  function vise1(ev, doigt) {   // ce qui est sous le curseur : un ennemi d'abord, sinon une tour
    const t = $('.td-terrain').getBoundingClientRect(), dessus = doigt && montre().tours.some((z) => { const [a, b] = lit(ev); return Math.abs(z.x - a) < .42 && Math.abs(z.y - b) < .42; }), i = !dessus && R.sous(ev.clientX - t.left, ev.clientY - t.top); if (i) { if (bulle?.ennemi !== i) explique({ ennemi: i, fin: doigt ? performance.now() + 6000 : 0 }); return true; }
    const [x, y] = lit(ev), q = doigt ? null : montre().tours.find((z) => Math.abs(z.x - x) < .5 && Math.abs(z.y - y) < .5); if (q && q.i !== choisie) { if (bulle?.tour !== q.i) explique({ tour: q.i, x: q.x, y: q.y }); } else range(); return false;
  }
  function appuie(ev) { if (ev.pointerType === 'mouse') { if (ev.target.closest?.(EXPLIQUE)) range(); return; } long = false; clearTimeout(minuterie); const n = ev.target.closest?.(EXPLIQUE); if (!n) { range(); return; } range(); minuterie = setTimeout(() => { long = true; explique({ n, tenu: 1 }); }, 380); }
  function relache(ev) { clearTimeout(minuterie); if (ev.type === 'pointercancel') long = false; if (bulle?.tenu) { range(); setTimeout(() => { long = false; }, 60); } }
  const clavierBulle = (ev) => { const n = ev.target.closest?.(EXPLIQUE); if (n && n.matches(':focus-visible') && !tactile) explique({ n }); else if (bulle?.n) range(); }, menuLong = (ev) => { if (ev.target.closest?.('.td button')) ev.preventDefault(); };

  /* ---- les boutons et le clavier */
  function clic(ev) {
    const b = ev.target.closest('button'); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return; if (long) { long = false; return; } const d = b.dataset;
    if (d.mode) return envoie({ t: 'choix', mode: d.mode }); if (d.niveau) return envoie({ t: 'choix', niveau: d.niveau }); if (d.td === 'lancer') { b.disabled = true; return envoie({ t: 'lancer' }); }
    if (!m) return; const j = je();
    if (d.outil) return prends(d.outil);
    if (d.carte) { ordre('c', d.carte); joue('carte'); return; }
    if ('hausse' in d) { const q = montre().tours.find((x) => x.i === choisie); if (!q) return; const p = prixHausse(q, j); if (j.pieces < p) return dit(`Il te manque ${pluriel(p - j.pieces, 'pièce')}.`); return d.hausse ? ordre('u', choisie, +d.hausse) : ordre('u', choisie); }
    if (d.envoie) return m.mode === 'boss' ? ordre('g', d.envoie, entree) : ordre('r', d.envoie, cibleJ);
    if (d.achete) return ordre('l', d.achete);
    if (d.rival) { cibleJ = +d.rival; return cote(); } if (d.entree) { entree = +d.entree; return cote(); } if (d.onglet) { onglet = d.onglet; return bas(); } if (d.vitesse) return ordre('z', b.getAttribute('aria-pressed') === 'true' ? +d.vitesse % 3 + 1 : +d.vitesse);   // retoucher la vitesse en cours passe à la suivante
    if (d.cote) { vise = null; return ordre('d', +d.cote); }
    ({ beku() { pouvoir = pouvoir ? null : 'beku'; outil = null; if (pouvoir) dit(tactile ? 'Touche l’endroit où Bé-Ku doit tomber.' : 'Clique où Bé-Ku doit tomber.'); }, panne() { pouvoir = pouvoir ? null : 'panne'; if (pouvoir) dit('Choisis la zone à éteindre.'); }, rage: () => ordre('m'), suite: () => ordre('n'), assez: () => ordre('e'), son() { son.coupe = !son.coupe; try { localStorage.setItem('td-son', son.coupe ? 'non' : 'oui'); } catch (x) { /* stockage refusé */ } haut(); }, vendre() { ordre('v', choisie); choisie = 0; }, ferme: lache, repare: () => ordre('h'), tourelle() { choisie = montre().tours.find((x) => x.k === 'canon' && x.j === j.i)?.i || 0; }, replie() { replie = true; }, deplie() { replie = false; } })[d.td]?.();
    bas(); cartes();
  }
  function prends(k) { if (interdit(m, k)) return; if (caseVide) return construis(k, caseVide.x, caseVide.y); const p = prixDe(k, je()); outil = outil === k ? null : k; choisie = 0; pouvoir = null; if (outil && je().pieces < p) dit(`Il te manque ${pluriel(p - je().pieces, 'pièce')}.`); bas(); }
  function touches(ev) {
    maj = ev.shiftKey; if (ev.type === 'keyup' || !m || fini || ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return; const n = ev.code.match(/^(?:Digit|Numpad)([1-8])$/)?.[1], j = je();
    if (n && !bossOui() && j.vivant) return prends(CONSTRUIRE[n - 1]); const k = ev.key.toLowerCase();
    if (k === 'escape') { range(); lache(); } else if (k === 'b' && !bossOui() && j.beku <= m.n) { pouvoir = 'beku'; outil = null; } else if (k === ' ' && ev.target.tagName !== 'BUTTON') { ev.preventDefault(); ordre('n'); }
  }
  const change = (ev) => { if ('priorite' in ev.target.dataset) ordre('p', choisie, ev.target.value); };
  zone.addEventListener('click', clic); zone.addEventListener('change', change); const BULLES = { pointermove: survole, pointerleave: (ev) => { if (ev.pointerType === 'mouse') range(); }, pointerdown: appuie, pointerup: relache, pointercancel: relache, focusin: clavierBulle, focusout: clavierBulle, contextmenu: menuLong }; for (const k in BULLES) zone.addEventListener(k, BULLES[k]); addEventListener('keydown', touches); addEventListener('keyup', touches); addEventListener('resize', taille);
  try { son.coupe = localStorage.getItem('td-son') === 'non'; } catch (x) { /* stockage refusé */ }
  return {
    vue(nv) {
      v = nv; if (!v.parti) { m = null; fini = false; choix(); return; }
      if (v.m) {   // tout l'état : au lancement, au retour d'une connexion, après un écart, à la fin
        const neuve = !m; m = v.m; seq = v.s; recus = recus.filter((q) => q.s > seq); cible = Math.max(cible * (neuve ? 0 : 1), m.n); t = m.n; empreintes = {}; if (neuve || !R) { cible = m.n; vagueVue = m.vague; bilan = m.bilan?.n || 0; stockVu = je().stock; fini = false; installe(); if (!boucle) boucle = requestAnimationFrame(image); }
        haut(); cote(); bas(); if (m.fin && !fini) fin();
      }
    },
    vif(o) {
      if (!o || !m) return; for (const q of o.o) if (q.s > seq && !recus.some((x) => x.s === q.s)) recus.push(q); recus.sort((a, b) => a.s - b.s); cible = Math.max(cible, o.n);
      if (o.h && empreintes[o.h[0]] !== undefined && empreintes[o.h[0]] !== o.h[1]) { empreintes = {}; if (essai) console.error('écart avec le serveur', o.h[0]); recale(); }
    },
    quitte() { cancelAnimationFrame(boucle); regard?.disconnect(); clearTimeout(minuterie); for (const k in BULLES) zone.removeEventListener(k, BULLES[k]); zone.removeEventListener('click', clic); zone.removeEventListener('change', change); removeEventListener('keydown', touches); removeEventListener('keyup', touches); removeEventListener('resize', taille); eteint(); },
    /* pour les essais automatiques */
    etat: () => ({ m, t, cible, seq, R, ordre, fini }),
  };
}
