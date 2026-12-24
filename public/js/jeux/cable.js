/* Câble rouge, les écrans : l'annonce des rôles, la machine, la notice, la fin. Les règles sont sur le serveur (serveur/jeux/cable.js). */
import { POINTS } from '../catalogue.js';
import { CHIFFRES, CONDITIONS, COTE, COULEURS, COUPES, EPREUVES, ERREURS, MACHINES, SENS, VOYANTS, ZONES, aiguille, dit, nomCase } from './cable-commun.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const TEINTES = { rouge: '#ff2140', blanc: '#ffffff', bleu: '#3d8bff', jaune: '#ffd21f' };
const maj = (t) => t[0].toUpperCase() + t.slice(1), pioche = (l) => l[Math.floor(Math.random() * l.length)], duree = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const SIGNES = ['<path d="M12 4L21 20H3Z" fill="currentColor"/>', '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="4"/>', '<path d="M5 5L19 19M19 5L5 19" stroke="currentColor" stroke-width="5"/>'];
const signe = (i, t = 1.75) => `<svg viewBox="0 0 24 24" width="${t}rem" height="${t}rem" aria-hidden="true">${SIGNES[i]}</svg>`;
/* douze dessins qui ne ressemblent à rien de précis : tout le jeu est de les décrire */
const DESSINS = [
  '<path d="M25 25a4 4 0 0 1 5-5a9 9 0 0 1 2 15a14 14 0 0 1-20-7a18 18 0 0 1 12-21"/>', '<path d="M33 7a18 18 0 1 0 6 27a14 14 0 0 1-6-27z"/><circle cx="37" cy="22" r="3" fill="currentColor"/>',
  '<path d="M24 42V8M10 8v10q0 10 14 10t14-10V8M16 42h16"/>', '<path d="M24 6L43 40H5z"/><circle cx="24" cy="29" r="5"/>',
  '<path d="M10 6h28L10 42h28z"/><path d="M18 24h12"/>', '<path d="M4 34h32q8 0 8-8t-8-8M36 18l-3-10M41 18l3-9"/><circle cx="20" cy="22" r="12"/>',
  '<circle cx="30" cy="16" r="9"/><path d="M23 22L6 40M17 28l6 6M11 34l5 5"/>', '<path d="M6 24a18 16 0 0 1 36 0zM18 24v16h12V24"/><circle cx="20" cy="16" r="2.5"/><circle cx="29" cy="18" r="2.5"/>',
  '<path d="M4 18q7-12 13 0t13 0t13 0M4 34q7-12 13 0t13 0t13 0"/>', '<path d="M10 42V20a14 14 0 0 1 28 0v22l-7-6l-7 6l-7-6z"/><path d="M19 18v5M29 18v5"/>',
  '<path d="M24 24q-8-14-15-7t0 14t15-7q8-14 15-7t0 14t-15-7zM24 6v8M24 34v8"/>', '<path d="M24 4v40M8 14l32 20M40 14L8 34"/><circle cx="24" cy="24" r="6" fill="var(--fond)"/>',
];
const dessin = (i) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESSINS[i]}</svg>`;
const ICONES = { cables: '<path d="M6 3v18M12 3q5 5 0 9t0 9M18 3v18"/>', symboles: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', jauge: '<path d="M3 18a9 9 0 0 1 18 0zM12 18l4-6"/>', leviers: '<path d="M7 3v18M17 3v18M4 8h6M14 16h6"/>', mots: '<path d="M3 5h18v11H10l-5 4v-4H3zM8 9h8M8 12h5"/>', cadenas: '<path d="M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3"/>', sol: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>' };
const icone = (q) => `<svg viewBox="0 0 24 24" width="1.625rem" height="1.625rem" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true">${ICONES[q]}</svg>`;
const PLANTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15h10l-2 7H9z" fill="#ff8b9a"/><path d="M12 15V8M12 11Q4 11 4 4Q11 4 12 11Q13 2 20 3Q20 10 12 11" stroke="#1f9d49" stroke-width="2.5" fill="#1f9d49"/></svg>';
const SORTIE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3h14v19" fill="none" stroke="#fff" stroke-width="3"/><path d="M9 7l8-2v15l-8 2z" fill="#fff"/></svg>';
const FLECHES = { haut: 'M12 19V5M5 12l7-7 7 7', bas: 'M12 5v14M5 12l7 7 7-7', gauche: 'M19 12H5M12 5l-7 7 7 7', droite: 'M5 12h14M12 5l7 7-7 7' };
const DIT = {
  debut: ['Respire. C’est qu’une machine qui fait tic-tac.', 'Le rouge. Enfin, un des rouges.', 'Restez calmes. Surtout toi.'], reussie: ['Propre. Presque suspect.', 'Vous vous parlez mieux que la plupart des couples.', 'Encore une. Elles sont têtues.'],
  explose: ['C’était l’autre rouge.', 'Bon. On va dire que c’était l’échauffement.', 'J’avais une machine de rechange. J’avais.'], gagne: ['Je n’y croyais pas une seconde. Bravo.', 'Bonne équipe. Bonne question.'], perdu: ['Au moins, vous êtes tombés d’accord sur la fin.', 'La notice était pourtant claire. Non ?'],
};

/* les sons, fabriqués sur place */
let audio = null; const coupe = { get: () => { try { return localStorage.getItem('bq-cable-muet') === 'oui'; } catch (x) { return false; } }, set: (v) => { try { localStorage.setItem('bq-cable-muet', v ? 'oui' : ''); } catch (x) { /* stockage fermé */ } } };
let muet = coupe.get();
function note(f, F, d, { t = 0, type = 'square', v = .5 } = {}) { if (muet) return; try { audio ||= new AudioContext(); if (audio.state !== 'running') audio.resume(); const o = audio.createOscillator(), g = audio.createGain(), q = audio.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, q); o.frequency.exponentialRampToValueAtTime(F, q + d); g.gain.setValueAtTime(v * .16, q); g.gain.exponentialRampToValueAtTime(.0001, q + d); o.connect(g).connect(audio.destination); o.start(q); o.stop(q + d); } catch (x) { /* pas de son ici */ } }
const SONS = { tic: () => note(1100, 900, .04, { v: .35 }), clic: () => note(620, 480, .05, { v: .3 }), fait: () => { note(523, 523, .1); note(784, 784, .2, { t: .09 }); }, erreur: () => note(170, 70, .4, { type: 'sawtooth', v: 1 }), reussie: () => [523, 659, 784, 1046].forEach((f, i) => note(f, f, .25, { t: i * .11 })), explose: () => { note(220, 25, 1.1, { type: 'sawtooth', v: 1.6 }); note(90, 20, 1.3, { t: .05, v: 1.6 }); } };

export function monte(zone, { envoie }) {
  let v = null, cle = '', decalage = -Infinity, signalVu = 0, local = [], page = 'cables', image = 0, derniere = 0, dernierTic = 0; const rendu = [];
  zone.classList.add('cable'); zone.innerHTML = '<div class="c-scene"></div><p class="c-dit" role="status"></p>';
  const $ = (s) => zone.querySelector(s), scene = $('.c-scene'), maintenant = () => Date.now() + decalage, moi = () => v.joueurs.find((j) => j.moi) || v.joueurs[0], autre = () => v.joueurs.find((j) => !j.moi) || v.joueurs[1];
  const photo = (j) => `<span class="photo" aria-hidden="true">${j.avatar ? `<img src="${e(j.avatar)}" alt="">` : e([...j.nom][0]?.toUpperCase())}</span>`;
  const beku = (t) => `<div class="c-beku"><p>${t}</p><img src="images/gamer-petit.webp" alt=""></div>`;
  const parle = (t) => { const p = $('.c-dit'); p.textContent = t; clearTimeout(parle.fin); parle.fin = setTimeout(() => { p.textContent = ''; }, 2500); };

  /* ---- entre deux machines */
  function annonce() {
    const m = v.role === 'machine', a = v.avant, titre = !a ? 'Cinq machines à désamorcer' : a.quoi === 'reussie' ? `Désamorcée en ${duree(a.temps)}` : 'Boum';
    scene.innerHTML = `<div class="c-avant ${a?.quoi === 'explose' ? 'boum' : ''}">${beku(pioche(DIT[a?.quoi || 'debut']))}<div><h2>${titre}</h2><p class="c-sous">${a?.quoi === 'explose' ? `${a.raison} Il reste une machine de rechange, c’est la dernière. ` : ''}Machine ${v.n + 1} sur ${MACHINES.length}, ${v.nombre > 1 ? `${v.nombre} épreuves` : 'une épreuve'}, ${duree(v.temps * 1000)}.</p>
<div class="c-role"><strong>${v.essai ? 'Dans l’essai, tu as tout' : m ? 'À toi la machine' : 'À toi la notice'}</strong><p>${v.essai ? 'La machine et la notice, côte à côte. En vrai, chacun n’en voit qu’une moitié et il faut se parler.' : m ? `Décris ce que tu vois : les épreuves, les voyants, le numéro de série. ${e(autre().nom)} a les instructions.` : `Demande à ${e(autre().nom)} ce qu’il y a sur la machine, ouvre la bonne page et lis à voix haute.`}</p></div>
<div class="c-pret"><button class="bouton rouge" data-g="pret">Je suis prêt</button><span class="doux" id="c-attend"></span></div></div></div>`;
  }
  function attend() { const m = moi(), a = autre(); $('[data-g=pret]').disabled = m.pret; $('#c-attend').textContent = !a.la ? `${a.nom} n’est plus là.` : m.pret ? `On attend ${a.nom}.` : a.pret ? `${a.nom} t’attend.` : 'La machine démarre quand vous êtes prêts tous les deux.'; }

  /* ---- la machine */
  const EPREUVE = {
    cables(x, l) { const s = x.cables[l.v]; return `<div class="c-fils" role="group" aria-label="Câbles">${x.cables.map((c, i) => { const w = [[8, -8], [-9, 7], [6, 9], [-7, -9], [9, -5], [-5, 8]][(i * 5 + x.cables.length) % 6], ch = `M20 0C${20 + w[0]} 60 ${20 + w[1]} 130 20 200`, cut = x.coupes.includes(i); return `<button data-pose="${i}" aria-pressed="${l.v === i}" ${cut ? 'disabled' : ''} aria-label="Câble ${i + 1}, ${c.c}${c.r ? ' rayé' : ''}${cut ? ', coupé' : ''}"><svg viewBox="0 0 40 200" aria-hidden="true"><g fill="none" stroke-width="11"><path d="${ch}" stroke="${TEINTES[c.c]}"/>${c.r ? `<path d="${ch}" stroke="#14161f" stroke-dasharray="9 13"/>` : ''}</g>${cut ? '<path d="M0 88L40 76V112L0 124Z" fill="#2b2e3b"/>' : ''}</svg><b>${i + 1}</b></button>`; }).join('')}</div><button class="bouton rouge" data-va ${s ? '' : 'disabled'}>${s ? `Couper le câble ${l.v + 1}` : 'Choisis un câble'}</button>`; },
    symboles: (x) => `<div class="c-touches">${x.touches.map((s, i) => `<button data-joue="${s}" ${x.appuis.includes(s) ? 'disabled class="oui"' : ''} aria-label="Touche ${i + 1}, dessin ${s + 1}">${dessin(s)}${x.appuis.includes(s) ? `<b>${x.appuis.indexOf(s) + 1}</b>` : ''}</button>`).join('')}</div><p class="c-aide">Appuie dans le bon ordre.</p>`,
    jauge(x) { const c = TEINTES[COULEURS[x.couleur]], pt = (a, r) => `${(100 - Math.cos(a * Math.PI) * r).toFixed(1)} ${(104 - Math.sin(a * Math.PI) * r).toFixed(1)}`;
      return `<svg class="c-cadran" viewBox="0 0 200 116" role="img" aria-label="Cadran ${COULEURS[x.couleur]}, dessin ${VOYANTS[x.signe]}"><path d="M4 104A96 96 0 0 1 196 104Z" fill="${c}"/>${Array.from({ length: ZONES }, (_, i) => `<path d="M${pt(i / ZONES, 90)}L${pt(i / ZONES, 58)}" stroke="#14161f" stroke-width="${i ? 3 : 0}"/><text x="${pt((i + .5) / ZONES, 74).split(' ')[0]}" y="${+pt((i + .5) / ZONES, 74).split(' ')[1] + 7}">${i + 1}</text>`).join('')}<path d="M${pt(0, 56)}A56 56 0 0 1 ${pt(1, 56)}Z" fill="#14161f"/><g class="c-aiguille"><path d="M100 104L16 104" stroke="#14161f" stroke-width="9"/><path d="M100 104L16 104" stroke="#fff" stroke-width="4"/></g><circle cx="100" cy="104" r="9" fill="#fff"/></svg><div class="c-stop"><span>${signe(x.signe, 2.25)}</span><button class="bouton rouge" data-stop>Arrêter l’aiguille</button></div>`; },
    leviers: (x, l) => `<div class="c-leviers" role="group" aria-label="Leviers">${l.pos.map((h, i) => `<button data-levier="${i}" aria-pressed="${h}" aria-label="Levier ${i + 1}, en ${h ? 'haut' : 'bas'}"><i></i><b>${i + 1}</b></button>`).join('')}</div><button class="bouton rouge" data-va>Valider les leviers</button>`,
    mots: (x) => `<p class="c-ecran"><span>Écran ${x.tour + 1} sur 2</span>${x.mot}</p><div class="c-mots">${x.choix.map((m) => `<button data-joue="${m}">${m}</button>`).join('')}</div>`,
    cadenas: (x, l) => `<div class="c-code">${l.code.map((d, i) => `<div role="group" aria-label="Chiffre ${i + 1}"><button data-roue="${i}" data-de="1" aria-label="Plus">${fleche('haut')}</button><output>${d}</output><button data-roue="${i}" data-de="9" aria-label="Moins">${fleche('bas')}</button></div>`).join('')}</div><button class="bouton rouge" data-va>Ouvrir le cadenas</button>`,
    sol: (x) => `<div class="c-sol">${grille((k) => k === x.moi ? '<img src="images/gamer-petit.webp" alt="Bé-Ku">' : k === x.plante ? PLANTE : k === x.sortie ? SORTIE : '', (k) => k === x.moi ? 'Bé-Ku' : k === x.plante ? 'plante' : k === x.sortie ? 'sortie' : '')}<div class="c-fleches">${SENS.map((s) => `<button data-joue="${s}" style="grid-area:${s}" aria-label="${maj(s)}">${fleche(s)}</button>`).join('')}</div></div><p class="c-aide">Mène Bé-Ku à la porte.</p>`,
  };
  const fleche = (s) => `<svg viewBox="0 0 24 24" width="1.75rem" height="1.75rem" fill="none" stroke="currentColor" stroke-width="3.5" aria-hidden="true"><path d="${FLECHES[s]}"/></svg>`;
  const grille = (dedans, nom, classe = () => '') => `<div class="c-grille"><i></i>${Array.from({ length: COTE }, (_, x) => `<b>${x + 1}</b>`).join('')}${Array.from({ length: COTE * COTE }, (_, k) => `${k % COTE ? '' : `<b>${nomCase(k)[0]}</b>`}<span class="${classe(k)}" ${nom(k) ? `role="img" aria-label="${nomCase(k)}, ${nom(k)}"` : ''}>${dedans(k)}</span>`).join('')}</div>`;
  function depart(x) { return { v: null, pos: x.pos && [...x.pos], code: [0, 0, 0] }; }
  function epreuve(i) {
    const x = v.machine.epreuves[i], z = scene.querySelector(`[data-i="${i}"] .c-dedans`); if (!z) return; const a = z.contains(document.activeElement) && document.activeElement, quoi = a && [...a.attributes].filter((q) => /^data-/.test(q.name)).map((q) => `[${q.name}="${q.value}"]`).join('');
    if (local[i].v !== null && x.coupes?.includes(local[i].v)) local[i].v = null;
    z.parentElement.classList.toggle('fait', x.fait); z.innerHTML = EPREUVE[x.q](x, local[i]); z.inert = x.fait; z.parentElement.querySelector('em').textContent = x.fait ? 'Désamorcé' : ''; if (quoi && !x.fait) z.querySelector(quoi)?.focus({ preventScroll: true });
  }
  const laMachine = () => `<section class="c-machine" aria-label="La machine"><header><p class="c-temps" role="timer"></p><ul class="c-voyants">${v.machine.voyants.map((a, i) => `<li class="${a ? 'oui' : ''}" title="${maj(VOYANTS[i])} ${a ? 'allumé' : 'éteint'}">${signe(i)}<span>${a ? 'allumé' : 'éteint'}</span></li>`).join('')}</ul><p class="c-serie"><span>Numéro de série</span><b>BQ-${v.machine.serie}</b></p></header><div class="c-epreuves n${v.nombre}">${v.machine.epreuves.map((x, i) => `<article data-i="${i}"><h3>${icone(x.q)}${EPREUVES[x.q]}<em></em></h3><div class="c-dedans"></div></article>`).join('')}</div></section>`;

  /* ---- la notice */
  const PAGE = {
    cables: (n) => `<p class="c-lis">Lis dans l’ordre, et arrête-toi à la première phrase vraie.</p><ol>${n.cables.map((r) => `<li>${r.si ? `${maj(dit(CONDITIONS, r.si))}\u00a0? Coupe ` : 'Sinon, coupe '}<b>${dit(COUPES, r.coupe)}</b>.</li>`).join('')}</ol><p class="c-note">On compte de gauche à droite. Un câble rayé garde sa couleur : un rouge rayé est un rouge. Après une erreur, la réponse ne change pas.</p>`,
    symboles: (n) => `<p class="c-lis">Quatre dessins de cette liste sont sur la machine. Il faut appuyer dessus dans l’ordre de la liste, du 1 au 12.</p><ol class="c-liste">${n.symboles.ordre.map((s, i) => `<li><b>${i + 1}</b>${dessin(s)}</li>`).join('')}</ol><p class="c-attention">Mais si ${dit(CONDITIONS, [n.symboles.envers])}, c’est à l’envers, du 12 au 1.</p>`,
    jauge: (n) => `<p class="c-lis">Demande la couleur du cadran et le dessin sous le cadran. Il faut arrêter l’aiguille sur ce chiffre.</p><table><thead><tr><th scope="col">Cadran</th>${VOYANTS.map((x, i) => `<th scope="col">${signe(i, 1.5)}${maj(x)}</th>`).join('')}</tr></thead><tbody>${n.jauge.map((l, c) => `<tr><th scope="row"><i style="background:${TEINTES[COULEURS[c]]}"></i>${maj(COULEURS[c])}</th>${l.map((z) => `<td>${z}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
    leviers: (n) => `<p class="c-lis">Un levier est en haut si sa phrase est vraie, en bas sinon.</p><ol>${n.leviers.map((c) => `<li><b>En haut</b> si ${dit(CONDITIONS, c)}.</li>`).join('')}</ol><p class="c-note">Les voyants et le numéro de série sont en haut de la machine. Il faut les cinq bons avant de valider.</p>`,
    mots: (n) => `<p class="c-lis">Demande le mot écrit à l’écran, et comment il s’écrit. Deux écrans de suite.</p><div class="c-dico">${n.mots.familles.map((f) => `<table><thead><tr><th scope="col">L’écran dit</th><th scope="col">Appuie sur</th></tr></thead><tbody>${f.map((m) => `<tr><th scope="row">${m}</th><td>${n.mots.table[m]}</td></tr>`).join('')}</tbody></table>`).join('')}</div>`,
    cadenas: (n) => `<p class="c-lis">Trois chiffres à trouver, de gauche à droite.</p><ol>${n.cadenas.map((c) => `<li>${maj(dit(CHIFFRES, c))}</li>`).join('')}</ol>`,
    sol: (n) => `<p class="c-lis">Demande où est la plante : elle dit quel plan est le bon. Puis guide Bé-Ku sans marcher sur un piège.</p><div class="c-plans">${n.sol.map((p) => `<div><h4>Plante en ${nomCase(p.plante)}</h4>${grille((k) => k === p.plante ? PLANTE : p.pieges.includes(k) ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19" stroke="currentColor" stroke-width="4"/></svg>' : '', (k) => k === p.plante ? 'plante' : p.pieges.includes(k) ? 'piège' : '', (k) => p.pieges.includes(k) ? 'piege' : '')}</div>`).join('')}</div><p class="c-note">Les croix sont des pièges. La plante bloque le passage.</p>`,
  };
  const laNotice = () => `<section class="c-notice" aria-label="La notice"><nav aria-label="Pages de la notice">${Object.entries(EPREUVES).map(([q, nom]) => `<button data-page="${q}">${icone(q)}<span>${nom}</span></button>`).join('')}</nav><div class="c-papier" tabindex="-1"></div></section>`;
  function ouvre(q) { page = q; for (const b of scene.querySelectorAll('[data-page]')) b.setAttribute('aria-pressed', b.dataset.page === q); $('.c-papier').innerHTML = `<h2>${EPREUVES[q]}</h2>${PAGE[q](v.notice)}`; }

  function table() {
    local = (v.machine?.epreuves || []).map(depart); rendu.length = 0;
    scene.innerHTML = `<div class="c-bande"><p class="c-qui">${v.essai ? 'Tu as la machine et la notice' : v.role === 'machine' ? `Tu as la machine, ${e(autre().nom)} a la notice` : `Tu as la notice, ${e(autre().nom)} a la machine`}</p>${v.machine ? '' : '<p class="c-temps" role="timer"></p>'}<p class="c-etat"></p><p class="c-erreurs"></p><button class="c-son" data-son></button><div class="c-barre"><i></i></div></div><div class="c-table ${v.essai ? 'c-deux' : ''}">${v.machine ? laMachine() : ''}${v.notice ? laNotice() : ''}</div><div class="c-pause" hidden></div>`;
    if (v.notice) ouvre(v.essai ? v.machine.epreuves[0].q : page); son();
  }
  function son() { const b = $('[data-son]'); if (b) { b.textContent = muet ? 'Remettre le son' : 'Couper le son'; } }
  function suit() {
    $('.c-etat').textContent = `Machine ${v.n + 1} sur ${MACHINES.length}${v.nombre > 1 ? `, ${v.faites} épreuve${v.faites > 1 ? 's' : ''} sur ${v.nombre}` : ''}`; const reste = ERREURS - v.erreurs;
    $('.c-erreurs').innerHTML = `${Array.from({ length: ERREURS }, (_, i) => `<i class="${i < v.erreurs ? 'oui' : ''}"></i>`).join('')}<span>${v.erreurs ? `${v.erreurs} erreur${v.erreurs > 1 ? 's' : ''}` : 'Aucune erreur'}${reste === 1 ? ', plus le droit à l’erreur' : ''}</span>`;
    (v.machine?.epreuves || []).forEach((x, i) => { const t = JSON.stringify(x); if (rendu[i] === t) return; if (x.pos && rendu[i]) local[i].pos = [...x.pos]; rendu[i] = t; epreuve(i); });
    const p = $('.c-pause'); p.hidden = !v.pause; $('.c-table').inert = !!v.pause; if (v.pause) p.innerHTML = `${beku('Personne ne touche à rien.')}<h2>${e(v.joueurs.filter((j) => !j.la).map((j) => j.nom).join(' et ') || 'Quelqu’un')} a perdu la connexion</h2><p class="doux">Le temps est arrêté. Sans retour dans les 45 secondes, la partie est finie.</p>`;
    if (v.machine?.epreuves.some((x) => x.q === 'jauge' && !x.fait)) { if (!image) image = requestAnimationFrame(bouge); }
  }
  function bouge() {
    image = 0; if (v?.phase !== 'jeu') return; const x = v.machine?.epreuves.find((y) => y.q === 'jauge' && !y.fait), g = x && $('.c-aiguille'); if (!g) return;
    if (!v.pause) g.setAttribute('transform', `rotate(${(aiguille(maintenant(), x.depart) * 180).toFixed(1)} 100 104)`); image = requestAnimationFrame(bouge);
  }

  function fin() {
    const g = v.gagne, parti = v.avant?.quoi === 'parti';
    scene.innerHTML = `<div class="c-avant c-fin ${g || parti ? '' : 'boum'}">${beku(pioche(DIT[g ? 'gagne' : 'perdu']))}<div><h2>${g ? 'Tout est désamorcé' : parti ? 'Partie arrêtée' : 'Boum'}</h2><p class="c-sous">${g ? `Cinq machines en <b>${duree(v.passe)}</b>.` : parti ? 'Il faut être deux, et l’un de vous est parti.' : `${v.avant.raison} Vous étiez à la machine ${v.n + 1} sur ${MACHINES.length}.`}</p><ul class="c-equipe">${v.joueurs.map((j) => `<li>${photo(j)}<b>${e(j.nom)}</b></li>`).join('')}</ul><p class="doux">+${POINTS.partie + (g ? POINTS.victoire : 0)} points chacun.${g ? '' : ' La notice change à chaque partie, la prochaine sera différente.'}</p></div></div>`;
  }

  /* ---- gestes */
  const joue = (i, valeur) => { if (envoie({ g: 'joue', k: v.k, i, v: valeur }) === false) parle('Connexion perdue, réessaie dans un instant.'); };
  const clic = (ev) => {
    const b = ev.target.closest('button'); if (!b || !zone.contains(b) || !v) return; const d = b.dataset, i = +b.closest('[data-i]')?.dataset.i, l = local[i], x = v.machine?.epreuves[i];
    if ('son' in d) { muet = !muet; coupe.set(muet); return son(); }
    if (d.g === 'pret') { note(1, 1, .01, { v: .001 }); return envoie({ g: 'pret', k: v.k }); }
    if (d.page) { ouvre(d.page); return scrollTo({ top: Math.min(scrollY, scene.offsetTop) }); }
    if (!x) return;
    if ('stop' in d) return joue(i, maintenant()); SONS.clic();
    if (d.joue !== undefined) return joue(i, x.q === 'symboles' ? +d.joue : d.joue);
    if ('va' in d) return joue(i, { cables: l.v, leviers: l.pos, cadenas: l.code }[x.q]);
    if (d.pose) l.v = +d.pose; if (d.levier) l.pos[d.levier] = !l.pos[d.levier]; if (d.roue) l.code[d.roue] = (l.code[d.roue] + +d.de) % 10;
    epreuve(i);
  };
  const touche = (ev) => { const s = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite' }[ev.key], i = v?.phase === 'jeu' && !v.pause && s ? (v.machine?.epreuves || []).findIndex((x) => x.q === 'sol' && !x.fait) : -1; if (i < 0 || !/^[^]*\bjoue|^$/.test(Object.keys(document.activeElement?.dataset || {}).join()) || ev.target.closest?.('input')) return; ev.preventDefault(); if (!ev.repeat) joue(i, s); };
  zone.addEventListener('click', clic); document.addEventListener('keydown', touche);

  function horloge() {
    if (v?.phase !== 'jeu') return; const reste = Math.max(0, v.fin - (v.pause ? v.pause.le : maintenant())), s = Math.ceil(reste / 1000);
    for (const t of zone.querySelectorAll('.c-temps')) if (derniere !== s || !t.textContent) t.textContent = duree(s * 1000); derniere = s;
    $('.c-barre i').style.transform = `scaleX(${Math.min(1, reste / v.temps / 1000)})`; zone.classList.toggle('presse', s <= 20 && s > 0);
    if (s <= 10 && s > 0 && s !== dernierTic && !v.pause) { dernierTic = s; SONS.tic(); }
  }
  const minute = setInterval(horloge, 200);

  function effet(s) {
    SONS[s.quoi]?.(); if (s.quoi === 'erreur') { navigator.vibrate?.(120); parle('Mauvaise réponse, une erreur de plus.'); const z = $(`[data-i="${s.i}"]`) || $('.c-erreurs'); z?.classList.remove('rate'); void z?.offsetWidth; z?.classList.add('rate'); }
    if (s.quoi === 'fait') parle('Épreuve désamorcée.'); if (s.quoi === 'explose') navigator.vibrate?.([200, 80, 400]);
  }
  return {
    vue(n, d) {
      const premiere = !v || v.id !== n.id; decalage = Math.max(decalage, d); v = n;   // le plus grand écart est celui du message arrivé le plus vite
      const c = [n.id, n.phase, n.k].join(); if (c !== cle) { cle = c; $('.c-dit').textContent = ''; zone.classList.remove('presse'); ({ avant: annonce, jeu: table, fin })[n.phase](); }
      zone.dataset.phase = n.phase; if (n.phase === 'avant') attend(); if (n.phase === 'jeu') { suit(); horloge(); }
      if (n.signal && n.signal.n !== signalVu) { signalVu = n.signal.n; if (!premiere) effet(n.signal); }
    },
    quitte() { clearInterval(minute); cancelAnimationFrame(image); document.removeEventListener('keydown', touche); zone.removeEventListener('click', clic); zone.classList.remove('cable', 'presse'); },
  };
}
