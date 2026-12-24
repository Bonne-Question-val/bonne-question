/* Gribouille, les écrans : écrire, dessiner, décrire, attendre, relire, voter, résultat. Les règles sont sur le serveur (serveur/jeux/gribouille.js). */
import { POINTS } from '../catalogue.js';
import { LONGUEUR, PHRASES, TEMPS, genre, propre } from './gribouille-commun.js';
import { feuille, peint, rejoue, vignette } from './gribouille-feuille.js';

const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const COULEURS = ['#0a0507', '#5b5560', '#a9a3ad', '#ffffff', '#ff2140', '#94112a', '#ff8b9a', '#ffd3b0', '#c98a5b', '#6b3f22', '#ff8a1f', '#ffd21f', '#a4dd3a', '#1f9d49', '#0d5a36', '#39c7d6', '#2b7bff', '#1b2f8a', '#8b3df0', '#ff5fc4'];
const NOMS = ['noir', 'gris foncé', 'gris', 'blanc', 'rouge', 'bordeaux', 'rose clair', 'pêche', 'caramel', 'marron', 'orange', 'jaune', 'vert clair', 'vert', 'vert foncé', 'turquoise', 'bleu', 'bleu nuit', 'violet', 'rose'];
const TAILLES = [3, 6, 14, 32];
const trait = (d, plus = '') => `<svg viewBox="0 0 24 24" width="1.75rem" height="1.75rem" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/>${plus}</svg>`;
const OUTILS = [
  ['crayon', 'Crayon', 'C', trait('M4 20l1-5L16 4l4 4L9 19zM14 6l4 4')], ['gomme', 'Gomme', 'G', trait('M8 20l-5-5L14 4l7 7-9 9zM9 9l7 7M8 20h13')], ['pot', 'Pot de peinture', 'P', trait('M3 12l9-9 8 8-9 9zM3 12h16', '<path d="M21 15q2 3 0 4.500q-2-1.500 0-4.500" fill="currentColor"/>')],
  ['ligne', 'Ligne', 'L', trait('M4 20L20 4')], ['rectangle', 'Rectangle', 'R', trait('M3 6h18v12H3z')], ['rond', 'Rond', 'O', trait('M12 4a8 8 0 1 0 .01 0')],
];
const ACTIONS = [['annule', 'Annuler', trait('M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3')], ['refaire', 'Refaire', trait('M16 5l5 5-5 5M21 10H10a6 6 0 0 0 0 12h3')], ['efface', 'Tout effacer', trait('M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14')]];
const DIT = {
  attente: ['Déjà fini ? Frimeur.', 'Respire. Les autres galèrent encore.', 'On ne se moque pas. Enfin, pas tout de suite.'],
  ecrire: ['Jusqu’ici, tout va bien.', 'Retenez bien cette phrase.', 'Une base solide. Ça ne va pas durer.'],
  dessiner: ['C’est… un choix.', 'Un musée a appelé. Ils ne le veulent pas.', 'J’ai vu pire. Je crois.', 'La perspective a pris sa soirée.', 'On sent l’émotion. Laquelle, bonne question.'],
  decrire: ['Voilà, on l’a perdue.', 'Presque. Mais non.', 'Et la logique est partie dormir.', 'Personne n’a demandé ça, mais merci.'],
  reconnu: ['Attendez, quelqu’un a compris ?!', 'Du premier coup. Respect.'], vide: ['Page blanche. Très moderne.', 'Quelqu’un est parti chercher un kebab.'],
};
/* sur un téléphone, on passe par le menu de partage : Discord, ou « Enregistrer l'image » */
const partage = matchMedia('(hover:none) and (pointer:coarse)').matches && !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] });
const pioche = (l) => l[Math.floor(Math.random() * l.length)];
const photo = (j, plus = '') => `<span class="photo ${plus}" aria-hidden="true">${j.avatar ? `<img src="${e(j.avatar)}" alt="">` : e([...j.nom][0]?.toUpperCase())}</span>`;
const liste = (noms) => noms.length < 2 ? noms.join('') : noms.slice(0, -1).join(', ') + ' et ' + noms.at(-1);
const garde = { lit(k) { try { const o = JSON.parse(sessionStorage.getItem('bq-gribouille')); return o?.k === k ? o.v : null; } catch (x) { return null; } }, ecrit(k, v) { try { sessionStorage.setItem('bq-gribouille', JSON.stringify({ k, v })); } catch (x) { /* stockage fermé */ } } };

export function monte(zone, { envoie }) {
  let v = null, version = -1, decalage = 0, f = null, envoye = false, minute = 0, bulle = '', pages = [];
  zone.classList.add('gribouille');
  zone.innerHTML = '<header class="g-haut"><ol class="g-etapes"></ol><ul class="g-joueurs"></ul><p class="g-temps" role="timer"></p><div class="g-barre"><i></i></div></header><div class="g-scene"></div><p class="g-dit" role="status"></p>';
  const $ = (s) => zone.querySelector(s), scene = $('.g-scene');
  const beku = (texte) => `<div class="g-beku"><p>${texte}</p><img src="images/gamer-petit.webp" alt=""></div>`;
  const dit = (texte) => { const p = $('.g-dit'); p.textContent = texte; clearTimeout(dit.fin); dit.fin = setTimeout(() => { p.textContent = ''; }, 4000); };
  const page = (h, k) => pages.find((x) => x.histoire === h && x.etape === k);
  const cle = () => `${v.id}:${v.etape}`;

  /* ---- le tour : écrire, dessiner ou décrire */
  function tour() {
    const quoi = genre(v.etape), brouillon = garde.lit(cle()); envoye = false; f = null;
    if (quoi === 'dessiner') {
      scene.innerHTML = `<div class="g-atelier"><p class="g-sujet"><span>Dessine</span><strong ${v.sujet.texte.length > 55 ? 'class="long"' : ''}>${e(v.sujet.texte)}</strong></p>
<div class="g-outils" role="group" aria-label="Outils">${OUTILS.map(([id, nom, touche, d]) => `<button data-outil="${id}" title="${nom} (${touche})" aria-label="${nom}">${d}</button>`).join('')}<hr>${ACTIONS.map(([id, nom, d]) => `<button data-fait="${id}" title="${nom}" aria-label="${nom}">${d}</button>`).join('')}</div>
<div class="g-feuille"></div>
<div class="g-couleurs"><div role="group" aria-label="Couleurs">${COULEURS.map((c, i) => `<button data-couleur="${c}" style="background:${c}" aria-label="${NOMS[i]}" title="${NOMS[i]}"></button>`).join('')}<label title="Une autre couleur"><input type="color" value="#ff2140" aria-label="Une autre couleur"></label></div><div class="g-tailles" role="group" aria-label="Épaisseur">${TAILLES.map((t) => `<button data-taille="${t}" aria-label="Épaisseur ${t}"><i style="width:${Math.max(5, t * .9) / 16}rem;height:${Math.max(5, t * .9) / 16}rem"></i></button>`).join('')}</div><button class="bouton rouge" data-g="fini">J’ai fini</button></div></div>`;
      let attente; f = feuille($('.g-feuille'), brouillon, { plein: () => dit('Plus d’encre ! Annule un peu ou valide ton dessin.'), change: () => { boutons(); clearTimeout(attente); const k = cle(); attente = setTimeout(() => f && garde.ecrit(k, f.traits()), 400); } });
      boutons();
    } else {
      const dessin = quoi === 'decrire';
      scene.innerHTML = `<form class="g-ecrit ${dessin ? 'g-devine' : ''}">${dessin ? '<div class="g-vu"></div>' : ''}<div class="g-ticket"><label for="g-texte">${dessin ? (v.sujet.vide ? 'Page blanche. Invente ce que ça devait être.' : 'C’est quoi, ça ?') : 'Écris une phrase, la plus bizarre possible'}</label><textarea id="g-texte" maxlength="${LONGUEUR}" rows="3" enterkeyhint="done" autocomplete="off" spellcheck="true" placeholder="${dessin ? 'Je vois…' : 'Un…'}">${e(brouillon || '')}</textarea><p><span id="g-compte"></span></p></div><div class="g-valide">${dessin ? '' : '<button type="button" class="bouton" data-g="idee">Donne-moi une idée</button>'}<button class="bouton rouge">Valider</button></div></form>`;
      if (dessin) $('.g-vu').append(peint(v.sujet.traits));
      compteLettres(); $('#g-texte').focus({ preventScroll: true });
    }
    if (v.joueurs[v.moi]?.rendu) attente();
  }
  const compteLettres = () => { const t = $('#g-texte'); if (t) { const reste = LONGUEUR - t.value.length; $('#g-compte').textContent = reste > 20 ? 'Appuie sur Entrée ou clique sur Valider' : reste ? `Encore ${reste} caractère${reste > 1 ? 's' : ''} au maximum` : 'C’est le maximum'; } };
  function boutons() {
    if (!f) return;
    for (const b of scene.querySelectorAll('[data-outil]')) b.setAttribute('aria-pressed', b.dataset.outil === f.outil);
    for (const b of scene.querySelectorAll('[data-couleur]')) b.setAttribute('aria-pressed', b.dataset.couleur === f.couleur);
    for (const b of scene.querySelectorAll('[data-taille]')) b.setAttribute('aria-pressed', +b.dataset.taille === f.taille);
    $('[data-fait=annule]').disabled = !f.annulable; $('[data-fait=refaire]').disabled = !f.refaisable; $('[data-fait=efface]').disabled = f.vide;
  }
  /* force : le temps est écoulé, on envoie ce qu'il y a */
  function rend(force) {
    if (envoye || v?.phase !== 'tour' || v.moi < 0) return;
    const quoi = genre(v.etape), m = { g: 'rend', etape: v.etape };
    if (quoi === 'dessiner') { m.traits = f.traits(); if (!m.traits.length && !force) return dit('Ta feuille est vide.'); }
    else { m.texte = $('#g-texte').value; if (!propre(m.texte) && !force) return dit('Écris quelque chose.'); }
    garde.ecrit(cle(), m.traits || m.texte);
    /* avant l'envoi : si tout le monde a déjà fini, la réponse peut ouvrir l'étape suivante pendant l'envoi */
    envoye = true; const ici = version;
    if (envoie(m) === false) { envoye = false; return dit('Connexion perdue, réessaie dans un instant.'); }
    if (force && version === ici) attente(true);
  }
  function attente(fini) {
    envoye = true; if (!$('.g-attente')) { bulle = pioche(DIT.attente); scene.insertAdjacentHTML('beforeend', `<div class="g-attente">${beku(bulle)}<h2></h2><button class="bouton" data-g="modifie">Modifier</button></div>`); scene.firstElementChild.inert = true; }
    const qui = v.joueurs.filter((j) => !j.rendu && j.id !== v.joueurs[v.moi].id).map((j) => j.nom);
    $('.g-attente h2').textContent = fini ? 'Temps écoulé !' : qui.length > 3 ? `On attend encore ${qui.length} joueurs` : qui.length ? `On attend ${liste(qui)}` : 'Tout le monde a fini';
    $('.g-attente').dataset.fini = !!fini; $('.g-attente button').hidden = !!fini || Date.now() + decalage > v.fin - 2000;
  }

  function rouvre() { envoye = false; $('.g-attente')?.remove(); scene.firstElementChild.inert = false; }

  /* ---- la relecture : chaque histoire sort de la machine comme un long ticket */
  const feuillet = (x) => { const j = v.joueurs[x.par]; return `<li class="g-page ${x.quoi} ${x.reconnu ? 'reconnu' : ''}" data-page="${x.histoire}-${x.etape}"><p class="g-qui">${photo(j)}<b>${e(j.nom)}</b> ${{ ecrire: 'écrit', dessiner: 'dessine', decrire: 'voit' }[x.quoi]}</p>${x.quoi === 'dessiner' ? '<div class="g-dessin"></div>' : `<p class="g-phrase">${e(x.texte)}</p>`}${x.vide ? `<p class="g-note">${{ ecrire: 'Rien d’écrit : la machine a choisi à sa place.', dessiner: 'Rien de dessiné.', decrire: 'Rien d’écrit : on a repris la phrase d’avant.' }[x.quoi]}</p>` : ''}${x.reconnu ? '<p class="g-note g-gagne">Reconnu du premier coup</p>' : ''}</li>`; };
  function lecture(nouvelle) {
    const h = v.histoire, n = v.joueurs.length, x = page(h, v.page), fin = v.page === n - 1, texte = pioche(DIT[x.vide ? 'vide' : x.reconnu ? 'reconnu' : x.quoi]);
    if (nouvelle || !$('.g-relit') || $('.g-relit').dataset.h !== String(h)) {
      scene.innerHTML = `<div class="g-relit" data-h="${h}"><nav aria-label="Histoires"><h2>Les histoires</h2><ol>${v.joueurs.map((_, a) => { const j = v.joueurs[page(a, 0)?.par ?? a]; return `<li class="${a === h ? 'ici' : a < h ? 'lue' : ''}">${photo(j)}<span>${e(j.nom)}</span></li>`; }).join('')}</ol></nav><div class="g-machine"><h2>L’histoire de ${e(v.joueurs[page(h, 0).par].nom)}</h2><ol class="g-rouleau"></ol></div><aside>${beku(texte)}<div class="g-suite"></div></aside></div>`;
      for (let k = 0; k < v.page; k++) ajoute(page(h, k), false);
    }
    ajoute(x, true); $('.g-beku p').textContent = texte;
    const prochaine = !fini(h, v.page) ? 'Page suivante' : h < n - 1 ? 'Histoire suivante' : 'Passer au vote', a = page(h, 0), z = [...pages].filter((y) => y.histoire === h && y.quoi !== 'dessiner').at(-1);
    $('.g-suite').innerHTML = `${fin ? `<p class="g-bilan"><span>Au départ</span>${e(a.texte)}<span>À l’arrivée</span>${e(z.texte)}</p>` : ''}<div class="g-tourne"></div>${fin ? enregistre(h) : ''}`;
    $('.g-tourne').dataset.mot = prochaine; hote();
  }
  const fini = (h, k) => k === v.joueurs.length - 1;
  function hote() { const z = $('.g-tourne'); if (!z) return; z.innerHTML = v.hote ? `<button class="bouton rouge" data-g="suite">${z.dataset.mot}</button>` : `<p class="doux">C’est ${v.nomHote ? e(v.nomHote) : 'l’hôte'} qui tourne les pages.</p>`; if (v.hote) z.firstElementChild.focus({ preventScroll: true }); }
  const enregistre = (h) => `<div class="g-garde"><button class="bouton court" data-g="copie" data-h="${h}">Copier l’image</button><button class="bouton court" data-g="image" data-h="${h}">${partage ? 'Partager' : 'Enregistrer'}</button></div>`;
  function ajoute(x, anime) {
    const r = $('.g-rouleau'); if (r.querySelector(`[data-page="${x.histoire}-${x.etape}"]`)) return;
    r.insertAdjacentHTML('beforeend', feuillet(x)); const li = r.lastElementChild; if (anime) li.classList.add('sort');
    if (x.quoi === 'dessiner') li.querySelector('.g-dessin').append(anime ? rejoue(x.traits) : vignette(x.traits, 900));
    if (anime) r.scrollTo({ top: r.scrollHeight, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }

  /* ---- le vote et le résultat */
  const legende = (x) => page(x.histoire, x.etape - 1)?.texte;
  function vote() {
    if (!$('.g-vote')) {
      scene.innerHTML = `<div class="g-vote"><h2>Le meilleur dessin ?</h2><p class="doux">Clique sur ton préféré. Le tien ne compte pas, évidemment.</p><ul></ul></div>`;
      for (const x of pages.filter((y) => y.quoi === 'dessiner' && !y.vide)) {
        const li = document.createElement('li'), mien = x.par === v.moi;
        li.innerHTML = `<button data-vote="${x.histoire}-${x.etape}" ${mien ? 'disabled' : ''}><span class="g-dessin"></span><strong>${e(legende(x))}</strong><span>${mien ? 'Ton dessin' : `Par ${e(v.joueurs[x.par].nom)}`}</span></button>`;
        li.querySelector('.g-dessin').append(vignette(x.traits)); $('.g-vote ul').append(li);
      }
    }
    for (const b of scene.querySelectorAll('[data-vote]')) b.setAttribute('aria-pressed', v.vote?.join('-') === b.dataset.vote);
  }
  function resultat() {
    const gagnants = v.gagnants.map((g) => page(g.histoire, g.etape)).filter(Boolean), noms = [...new Set(v.gagnants.map((g) => g.par))], voix = v.gagnants.length ? v.voix[`${v.gagnants[0].histoire}-${v.gagnants[0].etape}`] : 0;
    scene.innerHTML = `<div class="g-fin"><section><h2>${noms.length ? `${e(liste(noms.map((i) => v.joueurs[i].nom)))} ${noms.length > 1 ? 'gagnent' : 'gagne'} !` : 'Personne ne gagne'}</h2><p class="doux">${noms.length ? `${gagnants.length > 1 ? 'Dessins préférés' : 'Dessin préféré'}, ${voix} voix${gagnants.length > 1 ? ' chacun' : ''}. +${POINTS.partie + POINTS.victoire} points.` : 'Aucun vote. Le jury est sans voix.'} +${POINTS.partie} points pour ${noms.length ? 'les autres' : 'tout le monde'}.</p><ul class="g-gagnants"></ul></section>
<section class="g-toutes"><h2>Garder les histoires</h2><ul>${v.joueurs.map((_, h) => `<li><span>${photo(v.joueurs[page(h, 0).par])}<b>${e(page(h, 0).texte)}</b></span>${enregistre(h)}</li>`).join('')}</ul></section></div>`;
    for (const x of gagnants) { const li = document.createElement('li'); li.innerHTML = `<span class="g-dessin"></span><strong>${e(legende(x))}</strong>`; li.firstChild.append(vignette(x.traits, 900)); $('.g-gagnants').append(li); }
  }

  /* ---- une histoire en une seule image, à poster sur Discord */
  function planche(h) {
    const les = pages.filter((x) => x.histoire === h).sort((a, b) => a.etape - b.etape), col = les.length <= 4 ? 2 : les.length <= 6 ? 3 : 4, L = 600, H = 470, M = 24, T = 110, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = col * L + (col + 1) * M; c.height = T + Math.ceil(les.length / col) * (H + M);
    x.fillStyle = '#0a0507'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.textBaseline = 'middle';
    x.font = '900 60px "Big Shoulders Display"'; x.fillStyle = '#ff2140'; x.fillText('Gribouille', M, 58); const l = x.measureText('Gribouille ').width; x.font = '600 26px Saira'; x.fillStyle = '#d6c3c8'; x.fillText('Bonne Question', M + l + 8, 64);
    les.forEach((p, i) => {
      const X = M + i % col * (L + M), Y = T + Math.floor(i / col) * (H + M), j = v.joueurs[p.par]; x.fillStyle = '#fff'; x.fillRect(X, Y, L, H); x.fillStyle = '#ff2140'; x.fillRect(X, Y, L, 56);
      x.fillStyle = '#0a0507'; x.font = '700 24px Saira'; let titre = `${i + 1}. ${j.nom} ${{ ecrire: 'écrit', dessiner: 'dessine', decrire: 'voit' }[p.quoi]}`; while (x.measureText(titre).width > L - 36) titre = titre.slice(0, -2) + '…'; x.fillText(titre, X + 18, Y + 30);
      if (p.quoi === 'dessiner') { x.drawImage(peint(p.traits), X, Y + 56, L, 390); if (p.vide) { x.fillStyle = '#5b5560'; x.font = '600 26px Saira'; x.textAlign = 'center'; x.fillText('(page blanche)', X + L / 2, Y + 250); x.textAlign = 'left'; } return; }
      let t = 64, rangs; do { x.font = `900 ${t}px "Big Shoulders Display"`; rangs = ['']; for (const m of p.texte.split(' ')) { const essai = (rangs.at(-1) + ' ' + m).trim(); if (x.measureText(essai).width > L - 60 && rangs.at(-1)) rangs.push(m); else rangs[rangs.length - 1] = essai; } t -= 4; } while ((rangs.length * t * 1.15 > H - 110 || rangs.some((r) => x.measureText(r).width > L - 50)) && t > 20);
      x.textAlign = 'center'; rangs.forEach((r, k) => x.fillText(r, X + L / 2, Y + 56 + (H - 56) / 2 + (k - (rangs.length - 1) / 2) * t * 1.15)); x.textAlign = 'left';
    });
    return new Promise((r) => c.toBlob(r, 'image/png'));
  }

  /* ---- gestes */
  const ACTES = {
    fini: () => rend(), idee() { const t = $('#g-texte'), autres = PHRASES.filter((p) => p !== t.value); t.value = pioche(autres); compteLettres(); garde.ecrit(cle(), t.value); t.focus(); },
    modifie() { if (envoie({ g: 'reprend' }) === false) return; rouvre(); },
    suite: () => envoie({ g: 'suite', histoire: v.histoire, page: v.page }),
    async copie(b) { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': planche(+b.dataset.h) })]); dit('Image copiée. Colle-la dans Discord avec Ctrl + V.'); } catch (x) { dit('La copie est refusée ici. Essaie « Enregistrer ».'); } },
    async image(b) { const nom = `gribouille-${+b.dataset.h + 1}.png`; if (partage) try { return await navigator.share({ files: [new File([await planche(+b.dataset.h)], nom, { type: 'image/png' })] }); } catch (x) { if (x.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(await planche(+b.dataset.h)); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  };
  const clic = (ev) => {
    const b = ev.target.closest('button'); if (!b || !zone.contains(b)) return; const d = b.dataset;
    if (d.g) ACTES[d.g](b); else if (d.vote) { const [histoire, etape] = d.vote.split('-').map(Number); envoie({ g: 'vote', histoire, etape }); }
    else if (f && (d.outil || d.couleur || d.taille || d.fait)) { if (d.outil) f.outil = d.outil; if (d.couleur) couleur(d.couleur); if (d.taille) f.taille = +d.taille; if (d.fait) f[d.fait](); boutons(); }
  };
  const couleur = (c) => { f.couleur = c; if (f.outil === 'gomme') f.outil = 'crayon'; };
  const saisie = (ev) => { if (ev.target.type === 'color' && f) { couleur(ev.target.value); boutons(); } if (ev.target.id === 'g-texte') { compteLettres(); garde.ecrit(cle(), ev.target.value); } };
  const valide = (ev) => { ev.preventDefault(); rend(); };
  const touche = (ev) => {
    if (ev.target.id === 'g-texte' && ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); return rend(); }
    if (!f || envoye || v.phase !== 'tour' || ev.target.closest?.('input,textarea')) return;
    const k = ev.key.toLowerCase();
    if (ev.ctrlKey || ev.metaKey) { if (k !== 'z' && k !== 'y') return; ev.preventDefault(); if (k === 'y' || ev.shiftKey) f.refaire(); else f.annule(); return boutons(); }
    const o = !ev.altKey && OUTILS.find((x) => x[2].toLowerCase() === k); if (o) { f.outil = o[0]; boutons(); }
  };
  zone.addEventListener('click', clic); zone.addEventListener('input', saisie); zone.addEventListener('submit', valide); document.addEventListener('keydown', touche);

  function horloge() {
    if (!v) return; const chrono = ['tour', 'vote'].includes(v.phase), reste = Math.max(0, v.fin - Date.now() - decalage), total = v.phase === 'vote' ? 60 : TEMPS[v.rythme][genre(v.etape)];
    $('.g-temps').textContent = chrono ? Math.ceil(reste / 1000) : ''; $('.g-barre i').style.width = chrono ? Math.min(100, reste / total / 10) + '%' : '0'; zone.classList.toggle('presse', chrono && reste < 10_500 && reste > 0);
    if (v.phase === 'tour' && !reste) rend(true);
  }
  minute = setInterval(horloge, 200);

  function bandeau() {
    const n = v.joueurs.length;
    $('.g-etapes').innerHTML = v.phase === 'tour' ? v.joueurs.map((_, k) => `<li class="${k === v.etape ? 'ici' : k < v.etape ? 'fait' : ''}" title="${{ ecrire: 'Écrire', dessiner: 'Dessiner', decrire: 'Décrire' }[genre(k)]}">${genre(k) === 'dessiner' ? trait('M4 20l1-5L16 4l4 4L9 19z') : trait('M4 6h16M4 12h16M4 18h9')}</li>`).join('') : '';
    $('.g-etapes').setAttribute('aria-label', `Étape ${Math.min(n, v.etape + 1)} sur ${n}`);
    const suivi = v.phase === 'tour' || v.phase === 'vote'; $('.g-joueurs').hidden = !suivi;
    $('.g-joueurs').innerHTML = suivi ? v.joueurs.map((j) => `<li class="${j.rendu ? 'rendu' : ''} ${j.la ? '' : 'parti'}">${photo(j)}<span>${e(j.nom)}</span><em>${!j.la ? 'Absent' : j.rendu ? (v.phase === 'vote' ? 'A voté' : 'A fini') : ''}</em></li>`).join('') : '';
  }
  return {
    vue(n, d) {
      const change = n.version !== version, avant = v; if (avant && n.id !== avant.id) pages = [];
      decalage = d; v = { ...n, sujet: n.sujet || (change ? null : avant?.sujet) }; version = n.version;
      for (const x of n.pages || []) if (!page(x.histoire, x.etape)) pages.push(x);
      zone.dataset.phase = v.phase; bandeau(); if (change) $('.g-dit').textContent = '';
      if (v.phase === 'tour') { if (change) tour(); else if (v.joueurs[v.moi]?.rendu) attente(); else if ($('.g-attente')?.dataset.fini !== 'true') rouvre(); }   // pas reçu par le serveur, ou repris avec « Modifier » : on peut renvoyer
      else { f = null; if (v.phase === 'lecture') { if (change) lecture(avant?.phase !== 'lecture'); else hote(); } else if (v.phase === 'vote') vote(); else if (change) resultat(); }
      horloge();
    },
    quitte() { clearInterval(minute); document.removeEventListener('keydown', touche); zone.removeEventListener('click', clic); zone.removeEventListener('input', saisie); zone.removeEventListener('submit', valide); zone.classList.remove('gribouille', 'presse'); },
  };
}
