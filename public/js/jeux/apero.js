/* Apéro Party, l'écran : un seul téléphone qu'on se passe. Les règles sont dans apero-regles.js, les questions dans apero-questions.js. */
import { JEUX_APERO, NIVEAUX, ROIS, VALEURS, gorgees } from './apero-commun.js';
import { GESTES, PAR_ID, milieu, neuve, noms, relue } from './apero-regles.js';
import { scene } from './apero-autoroute.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), CLE = 'bq-apero';
const lit = () => { try { return relue(JSON.parse(localStorage.getItem(CLE))); } catch (x) { return neuve(); } };
const garde = (p) => { try { localStorage.setItem(CLE, JSON.stringify({ noms: p.noms, reg: p.reg, vues: p.vues })); } catch (x) { /* stockage fermé */ } };
/* pique, cœur, carreau, trèfle, dans 24 x 24 */
const SIGNES = ['M12 2Q3 9 3 14.5A4.5 4.5 0 0 0 11 17L9 22H15L13 17A4.5 4.5 0 0 0 21 14.5Q21 9 12 2Z', 'M12 21Q2 13 2 8A5 5 0 0 1 12 6A5 5 0 0 1 22 8Q22 13 12 21Z', 'M12 1L21 12L12 23L3 12Z', 'M12 2A5 5 0 0 1 16 10A5 5 0 1 1 13.5 17L15 22H9L10.5 17A5 5 0 1 1 8 10A5 5 0 0 1 12 2Z'];
const COULEURS = ['pique', 'cœur', 'carreau', 'trèfle'];
const signe = (c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGNES[Math.floor(c / 13)]}" fill="currentColor"/></svg>`;
const carte = (c, classe = '') => `<span class="a-carte ${classe} ${[1, 2].includes(Math.floor(c / 13)) ? 'rouge' : ''}" role="img" aria-label="${VALEURS[c % 13]} de ${COULEURS[Math.floor(c / 13)]}"><b>${c % 13 > 9 ? VALEURS[c % 13][0] : VALEURS[c % 13]}</b>${signe(c)}</span>`;

/* les étapes de l'autoroute : une case par carte, le péage au milieu. Une carte ratée affiche ses gorgées */
const etapes = (x) => { const l = Array.from({ length: x.n }, (_, k) => { const i = k + 1, faux = x.ratees.includes(i), la = i === x.i && x.peage !== 'ici' && !x.rate; return `<li class="${faux ? 'faux' : i < x.i ? 'passe' : la ? 'la' : ''}" ${la ? 'aria-current="step"' : ''} aria-label="Carte ${i}${faux ? `, ratée, ${gorgees(i)}` : i < x.i ? ', réussie' : ''}">${faux ? '+' : ''}${i}</li>`; });
  l.splice(milieu(x.n), 0, `<li class="peage ${x.peage === 'paye' ? 'faux' : x.peage === 'ici' ? 'la' : ''}" aria-label="Péage, ${x.peage === 'paye' ? 'payé, ' : ''}1 gorgée">${x.peage === 'paye' ? '+1' : 'P'}</li>`); return `<ol class="a-etapes">${l.join('')}</ol>`; };

export function monte(zone) {
  let p = lit(), saisie = p.noms.length ? [...p.noms] : ['', ''], ecran = p.noms.length > 1 ? 'choix' : 'noms', faute = '', roule = 0, geste = '', verrou = null;
  zone.classList.add('apero');
  const niveaux = () => `<div class="a-niveaux" role="group" aria-label="Niveau des questions">${Object.entries(NIVEAUX).map(([k, t]) => `<button data-g="niveau" data-v="${k}" aria-pressed="${p.reg.niv.includes(k)}">${t}</button>`).join('')}</div>`;
  const pas = (k, titre, dit = p.reg[k], de = 1) => `<div class="nombre"><strong>${titre}</strong><button data-g="regle" data-v="${k}" data-de="${-de}" aria-label="${titre} : moins">-</button><output>${dit}</output><button data-g="regle" data-v="${k}" data-de="${de}" aria-label="${titre} : plus">+</button></div>`;

  const ECRANS = {
    noms: () => `<form class="a-noms"><h2>Qui joue ?</h2><p class="doux">Un seul téléphone suffit, on se le passe. Pas besoin de compte.</p><ol>${saisie.map((n, i) => `<li><input type="text" maxlength="16" value="${e(n)}" placeholder="Prénom" aria-label="Joueur ${i + 1}" autocomplete="off" autocapitalize="words" enterkeyhint="next" data-i="${i}">${saisie.length > 2 ? `<button type="button" data-g="enleve" data-v="${i}" aria-label="Enlever le joueur ${i + 1}">${CROIX}</button>` : ''}</li>`).join('')}</ol>
${saisie.length < 20 ? '<button type="button" class="bouton" data-g="ajoute">Ajouter un joueur</button>' : ''}<p class="faute" role="alert">${faute}</p><button class="bouton rouge a-grand">C’est parti</button></form>`,
    choix: () => `<section class="a-choix"><p class="a-joueurs"><span>${p.noms.map(e).join(', ')}</span><button class="lien" data-g="noms">Changer les joueurs</button></p>
<h2>Niveau des questions</h2>${niveaux()}<p class="petit">Coche-en autant que tu veux, tout est mélangé au hasard.</p>
<h2>Choisis un jeu</h2><ul>${Object.entries(JEUX_APERO).map(([k, j]) => `<li><button data-g="lance" data-v="${k}" class="${k === 'mix' ? 'vedette' : ''}"><strong>${j.nom}</strong><span>${j.phrase}</span></button></li>`).join('')}</ul>
<details><summary>Réglages</summary>${pas('min', 'Gorgées au minimum')}${pas('max', 'Gorgées au maximum')}${pas('cul', 'Chances de cul sec', p.reg.cul + ' %', 5)}${pas('n', 'Cartes de l’autoroute')}<label class="a-case"><input type="checkbox" data-g="reprise" ${p.reg.reprise ? 'checked' : ''}> L’autoroute repart du début après une erreur</label></details>
<p class="petit a-avertit">Réservé aux majeurs. L’abus d’alcool est dangereux pour la santé, à consommer avec modération. De l’eau ou du jus, ça marche aussi. Si tu bois, tu ne conduis pas.</p></section>`,
    question() {
      const { x } = p, q = PAR_ID[x.q], pen = x.pen ? `boit <b>${gorgees(x.pen)}</b>` : 'fait <b>cul sec</b>', t = e(q.t);
      const [avant, texte, regle] = {
        never: () => ['Je n’ai jamais…', t, 'Ceux qui l’ont déjà fait boivent <b>1 gorgée</b>.'],
        likely: () => ['Qui est le plus susceptible de…', t, `À trois, tout le monde pointe quelqu’un du doigt. Le plus désigné ${pen}.`],
        prefer: () => ['Tu préfères…', `<span class="a-ou">${t.split(' | ').map((c, i) => `<span><i>${i + 1}</i>${c}</span>`).join('')}</span>`, `À trois, un doigt ou deux doigts. ${x.pen ? `La minorité boit <b>${gorgees(x.pen)}</b>` : 'La minorité fait <b>cul sec</b>'}. Égalité, tout le monde boit.`],
        truth: () => [`Vérité pour <strong>${e(x.qui)}</strong>`, t, x.pen ? `Réponds, ou bois <b>${gorgees(x.pen)}</b>.` : 'Réponds, ou fais <b>cul sec</b>.'],
      }[q.type]();
      return `<section class="a-question"><div class="a-panneau"><p class="a-avant">${avant}</p><h2 class="${q.t.length > 70 ? 'long' : ''}">${texte}</h2><p class="a-regle">${regle}</p><p class="petit">${p.jeu === 'mix' ? JEUX_APERO[q.type].nom + ', ' : ''}${NIVEAUX[q.niv]}, question ${x.n}</p></div><button class="bouton rouge a-grand" data-g="suivant">Question suivante</button>${niveaux()}</section>`;
    },
    bus() {
      const { x } = p, d = x.dernier, ici = x.peage === 'ici', nom = e(x.qui);
      const verdict = d ? d.juste ? '<b>Bien vu.</b>' : `<b>Raté.</b> ${nom} boit ${gorgees(d.pen)}.` : x.peage === 'paye' ? '<b>Péage payé.</b> Bonne route.' : 'Plus haute, ou plus basse ?';
      const panneau = x.fini ? ['Terminus', !x.faux ? 'Aucune erreur, juste le péage' : `${x.faux} erreur${x.faux > 1 ? 's' : ''}, ${gorgees(x.gorgees)} en tout`] : x.rate ? ['Demi-tour', 'Retour à la carte 1'] : ici ? ['Péage', '1\u00a0gorgée, erreur ou pas'] : [`Carte ${x.i}`, `Erreur : ${gorgees(x.i)}`];
      return `<section class="a-question"><p class="a-conduit"><span>C’est à <strong>${nom}</strong></span><span>Total : <b>${x.gorgees ? gorgees(x.gorgees) : '0'}</b></span></p><p class="a-verdict a-centre" role="status">${verdict}</p>
${scene({ avant: geste === 'parie' ? carte(x.paquet[x.i - 2]) : '', carte: carte(x.paquet[x.i - 1]), panneau, peage: ici, paye: geste === 'paye', rate: d && !d.juste })}${etapes(x)}
${x.fini ? '<button class="bouton rouge a-grand" data-g="depart">Au joueur suivant</button>'
    : x.rate ? '<button class="bouton rouge a-grand" data-g="depart">Repartir du début</button>' : ici ? '<button class="bouton rouge a-grand" data-g="paye">Payer : 1\u00a0gorgée</button>' : `<div class="a-deux"><button class="bouton rouge a-grand" data-g="parie" data-v="1">Plus haute</button><button class="bouton a-grand" data-g="parie" data-v="">Plus basse</button></div>`}<p class="petit a-centre">L’As est la plus basse, le Roi la plus haute. Même valeur, c’est raté.</p></section>`;
    },
    rois() {
      const { x } = p, c = x.i ? x.paquet[x.i - 1] : null, r = c === null ? null : ROIS[c % 13];
      return `<section class="a-question"><div class="a-panneau">${r ? `<p class="a-avant">Tirée par <strong>${e(x.par)}</strong></p>${carte(c, 'grande')}<h2>${r[0]}</h2><p class="a-regle">${r[1]}</p>${c % 13 === 12 ? `<p class="a-verdict"><b>${x.rois === 4 ? `Quatrième roi, ${e(x.par)} boit le verre central.` : `Roi ${x.rois} sur 4.`}</b></p>` : ''}` : '<span class="a-carte grande dos">?</span><p class="a-regle">Posez un verre vide au milieu de la table.</p>'}</div>
<button class="bouton rouge a-grand" data-g="tire">${x.i >= 52 ? 'Remélanger et tirer' : `${e(x.qui)} tire une carte`}</button><p class="petit a-centre">${52 - x.i} carte${52 - x.i > 1 ? 's' : ''} dans le paquet</p></section>`;
    },
    roulette() {
      const { x } = p;
      return `<section class="a-question"><div class="a-panneau a-roulette"><p class="a-avant">${x.n ? 'Le hasard a parlé' : 'Qui va boire ?'}</p><h2 role="status">${x.n ? e(x.qui) : '?'}</h2><p class="a-regle">${x.n ? `<b>${x.pen ? gorgees(x.pen) : 'Cul sec'}</b>` : 'Lance, et on verra bien.'}</p></div><button class="bouton rouge a-grand" data-g="tourne">${x.n ? 'Relancer' : 'Lancer'}</button></section>`;
    },
  };
  const page = () => ecran !== 'jeu' ? ecran : ({ bus: 'bus', rois: 'rois', roulette: 'roulette' })[p.jeu] || 'question';
  function dessine(haut) {
    clearInterval(roule); const a = zone.contains(document.activeElement) && document.activeElement.dataset, ouvert = zone.querySelector('details')?.open;
    zone.innerHTML = (ecran === 'jeu' ? `<p class="a-titre"><button class="lien" data-g="menu">Changer de jeu</button><strong>${JEUX_APERO[p.jeu].nom}</strong></p>` : '') + ECRANS[page()]();
    zone.dataset.ecran = page(); if (ouvert && zone.querySelector('details')) zone.querySelector('details').open = true;
    if (haut) scrollTo(0, 0);
    if (a?.g) zone.querySelector(`[data-g="${a.g}"]${a.v !== undefined ? `[data-v="${CSS.escape(a.v)}"]` : ''}${a.de ? `[data-de="${a.de}"]` : ''}`)?.focus({ preventScroll: true });
  }
  /* la roulette fait défiler les noms avant de s'arrêter ; tout de suite si la personne a demandé moins d'animations */
  function tourne() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const h = zone.querySelector('h2'), r = zone.querySelector('.a-regle'), b = zone.querySelector('[data-g=tourne]'), avant = zone.querySelector('.a-avant'), fin = Date.now() + 1300, fige = [h.innerHTML, r.innerHTML, avant.innerHTML]; let i = 0;
    b.disabled = true; r.innerHTML = '&nbsp;'; avant.textContent = 'Ça tourne…'; h.setAttribute('role', 'presentation');
    roule = setInterval(() => { if (Date.now() < fin) { h.textContent = p.noms[i++ % p.noms.length]; return; } clearInterval(roule); h.setAttribute('role', 'status'); [h.innerHTML, r.innerHTML, avant.innerHTML] = fige; b.disabled = false; b.focus({ preventScroll: true }); navigator.vibrate?.(80); }, 80);
  }
  const PAGE = {
    ajoute() { saisie.push(''); dessine(); zone.querySelector(`[data-i="${saisie.length - 1}"]`).focus(); }, enleve(v) { saisie.splice(v, 1); dessine(); },
    noms() { saisie = [...p.noms]; faute = ''; ecran = 'noms'; dessine(true); }, menu() { GESTES.menu(p); ecran = 'choix'; dessine(true); },
    regle(v, b) { GESTES.regle(p, v, p.reg[v] + +b.dataset.de); garde(p); dessine(); },
    lance(v) { GESTES.lance(p, v); geste = 'lance'; ecran = 'jeu'; garde(p); dessine(true); },
  };
  let dernier = 0;
  const clic = (ev) => {
    const b = ev.target.closest('[data-g]'); if (!b || !zone.contains(b)) return; const { g, v } = b.dataset;
    if (PAGE[g]) return PAGE[g](v, b);
    if (['suivant', 'tire', 'parie', 'paye', 'depart'].includes(g)) { if (ev.timeStamp - dernier < 350) return; dernier = ev.timeStamp; }   // un double appui ne saute pas une question
    const non = GESTES[g](p, v); geste = g; garde(p); dessine(['suivant', 'tire'].includes(g)); if (non) dit(non);
    if (g === 'parie' && p.x.dernier && !p.x.dernier.juste) navigator.vibrate?.([120, 60, 120]); if (g === 'tourne') tourne();
  };
  function dit(t) { const a = document.createElement('p'); a.className = 'a-dit'; a.setAttribute('role', 'status'); a.textContent = t; zone.querySelector('.a-dit')?.remove(); zone.append(a); setTimeout(() => a.remove(), 2500); }
  const ecrit = (ev) => { if (ev.target.dataset.i) saisie[ev.target.dataset.i] = ev.target.value; };
  /* Entrée passe au nom suivant, et le dernier en ajoute un */
  const touche = (ev) => { if (ev.key !== 'Enter' || !ev.target.dataset?.i) return; ev.preventDefault(); const s = zone.querySelector(`[data-i="${+ev.target.dataset.i + 1}"]`); if (s) s.focus(); else if (ev.target.value.trim() && saisie.length < 20) PAGE.ajoute(); };
  const valide = (ev) => { ev.preventDefault(); const l = noms(saisie), pleins = saisie.filter((n) => n.trim()).length; faute = pleins !== l.length ? 'Deux joueurs ont le même nom. Change l’un des deux.' : l.length < 2 ? 'Il faut au moins deux joueurs.' : ''; if (!faute) { GESTES.joueurs(p, l); ecran = 'choix'; garde(p); } dessine(!faute); };
  /* l'écran reste allumé pendant qu'on se passe le téléphone */
  const veille = async () => { try { if (!document.hidden) { const w = await navigator.wakeLock?.request('screen'); if (verrou === 'fini') w?.release(); else verrou = w; } } catch (x) { /* refusé : tant pis */ } };
  zone.addEventListener('click', clic); zone.addEventListener('input', ecrit); zone.addEventListener('keydown', touche); zone.addEventListener('submit', valide); document.addEventListener('visibilitychange', veille);
  dessine(); veille();
  return { quitte() { clearInterval(roule); document.removeEventListener('visibilitychange', veille); verrou?.release?.(); verrou = 'fini'; } };
}
const CROIX = '<svg viewBox="0 0 24 24" width="1.5rem" height="1.5rem" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19" stroke="currentColor" stroke-width="4"/></svg>';
