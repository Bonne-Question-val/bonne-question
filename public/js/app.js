/* Les pages du site. L'adresse après # dit laquelle montrer : #classements, #classements-quiz, #profil, #borne-quiz, #salle-K7QP, #jeu-gelee, #soiree, #apero. */
import { BADGES, JEUX, SOIREE, SOLO, TENUES, jeu as jeuDe, niveau, valeur } from './catalogue.js';
import { ART, BADGE, COUPE, NEONS } from './dessins.js';
import { coiffe, decor, feteDu } from './fetes.js';
const { appel, connexion, salon, essai } = await import(document.querySelector('meta[name=version][content=essai]') ? './essai.js' : './reseau.js');

const $ = (id) => document.getElementById(id);
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const VANNES = ['Pourquoi « Bonne Question » ? Bonne question.', 'Rater, c’est viser ailleurs avec conviction.', 'Le traître dit toujours « c’est pas moi ». D’ailleurs, c’est pas moi.', 'Très beau dessin. C’est quoi ?', 'Coupe le câble rouge. Non, l’autre rouge.', 'Dernier au classement ? Vu d’en bas, tu es premier.'];
const TEINTES = ['#fff', '#ff8b9a', '#e4e5ea', '#ff2140', '#c9ccd6'];
/* pour la borne de l'aim training, touchée depuis un téléphone */
const VANNES_POUCE = ['Tu comptes viser avec ton pouce ? Reviens avec une souris, champion.', '800 DPI sur un écran tactile… respect. Mais non.', 'Même moi, j’ai une souris. Et j’ai pas de mains.', 'Ton pouce cache la cible. Et le reste du jeu aussi.', 'Headshot à l’index ? Garde ça pour ton CV.', 'Sensibilité recommandée sur téléphone : aucune.'];
const tactile = matchMedia('(hover:none) and (pointer:coarse)').matches, enAppli = navigator.standalone || matchMedia('(display-mode:standalone)').matches, iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
let installe = null, pouce = Math.floor(Math.random() * VANNES_POUCE.length);   // installe : la question d'installation que Chrome nous confie
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installe = ev; });
let moi = null, vocal = { adresse: '', nom: '', la: 0 }, lienPage = '', partage = false, presence = null, vanne = Math.floor(Math.random() * VANNES.length), branchement = null, tour = 0, fete = null, vannes = VANNES;

/* ---- morceaux communs */
const art = (id, classe = '') => `<svg class="${classe}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[id]}</svg>`;
const coupe = (t) => `<svg viewBox="0 0 64 64" width="${t / 16}rem" height="${t / 16}rem" aria-hidden="true">${COUPE}</svg>`;
const photo = (j) => `<span class="photo" aria-hidden="true" style="background:${TEINTES[[...String(j.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]}">${j.avatar ? `<img src="${e(j.avatar)}" alt="">` : e([...j.nom][0]?.toUpperCase())}</span>`;
const beku = (tenue, alt = 'Bé-Ku, la mascotte de Bonne Question') => `<img src="images/${tenue}-petit.webp" alt="${alt}">`;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const place = (n) => n === 1 ? '1er' : n + 'e';
const nomMois = (m) => new Intl.DateTimeFormat('fr', { month: 'long', timeZone: 'UTC' }).format(new Date(m + '-15'));
const boutonVocal = (texte = 'Rejoindre le vocal', classe = '') => vocal.adresse ? `<a class="bouton ${classe}" href="${e(vocal.adresse)}" target="_blank" rel="noopener" data-act="discord">${texte}</a>` : `<button class="bouton ${classe}" data-act="vocal">${texte}</button>`;
let minuterie;
function avis(texte) { clearTimeout(minuterie); $('avis').textContent = texte; if ($('fenetre').open) $('fenetre').append($('avis')); else document.body.append($('avis')); minuterie = setTimeout(() => { $('avis').textContent = ''; }, 5000); }

function entete(page) {
  const lien = (h, t, ou) => `<a href="${h}" ${ou === page ? 'aria-current="page"' : ''}>${t}</a>`;
  document.body.className = ['accueil', 'soiree', 'jeu'].includes(page) ? page : '';
  $('tete').innerHTML = `${essai ? '<p class="version">Version d’essai : joueurs, scores et parties inventés, rien n’est enregistré.</p>' : partage ? '<p class="version">Site d’essai : les jeux pas encore sortis, avec de vrais joueurs. Les scores restent ici.</p>' : ''}<header class="entete"><a class="marque" href="#accueil" aria-label="Bonne Question, accueil"><svg viewBox="46 46 420 420" width="3.125rem" height="3.125rem" aria-hidden="true"><circle cx="256" cy="256" r="146" fill="none" stroke="#ff2140" stroke-width="42"/><path d="M256 52V120M52 256H120M392 256H460M256 392V460" stroke="#ff2140" stroke-width="28"/><path d="M312 312L430 430" stroke="#10060a" stroke-width="76"/><path d="M300 344L344 300L436 420L420 436Z" fill="#ff2140"/><g transform="translate(256 252) skewX(-9) translate(-254 -254)"><path d="M206 188H264.88L288.8 204.56V239.432L275.552 252.68L298 269.24V303.44L281.44 320H206Z M206 252.68H272.24" fill="none" stroke="#fff" stroke-width="34"/></g></svg>${page === 'accueil' ? '' : 'Bonne Question'}</a>
<nav aria-label="Menu">${lien('#accueil', 'Mini-jeux', ['salle', 'jeu'].includes(page) ? page : 'accueil')}${lien('#soiree', 'Soirée', 'soiree')}${lien('#classements', coupe(26) + 'Classements', 'classements')}${lien('#profil', 'Profil', 'profil')}</nav>
<span class="droite">${page === 'accueil' && presence ? `<span class="doux presents">${presence.enLigne} en ligne${presence.vocal ? `, ${presence.vocal} en vocal` : ''}</span>` : ''}${page === 'accueil' && moi ? boutonVocal() : ''}${moi ? `<a class="moi" href="#profil" aria-label="Ton profil"><b>${e(moi.nom)}</b>${photo(moi)}</a>` : partage ? '' : '<button class="bouton" data-act="connexion">Connexion Discord</button>'}</span></header>`;
}
/* pages réservées aux membres du serveur : dit quoi faire à la place */
const porte = (quoi) => moi?.membre ? '' : `<section class="beku">${beku('armure')}<div><h2>${moi ? 'Réservé au serveur Bonne Question' : 'Connecte-toi d’abord'}</h2><p>${moi ? `Ton compte Discord n’est pas sur le serveur. Rejoins-le, puis reconnecte-toi pour ${quoi}.` : `Il faut ton compte Discord pour ${quoi}.`}</p><p style="margin-top:1.25rem"><button class="bouton rouge" data-act="${moi ? 'deconnexion' : 'connexion'}">${moi ? 'Changer de compte' : 'Connexion Discord'}</button></p></div></section>`;

/* ---- accueil */
const image = (id) => `jeux/images/${id}.webp`;
const borne = (j) => `<li><a class="borne ${j.vedette ? 'vedette' : ''}" href="#borne-${j.id}"><svg viewBox="0 0 250 500" aria-hidden="true"><ellipse cx="128" cy="488" rx="122" ry="10" fill="#000" opacity=".6"/><path d="M216 14L244 34V200L232 268V486H212Z" fill="#4e0a17"/><path d="M12 14H218V84L206 96V246L222 286V488H8V286L24 246V96L12 84Z" fill="${j.vedette ? '#cf1a34' : '#94112a'}"/><path d="M20 22H210V78H20Z" fill="#ece7ea"/><text x="115" y="60" text-anchor="middle" font-family="Big Shoulders Display, Arial Narrow, sans-serif" font-weight="900" font-size="${[30, 24, 21][((j.enseigne || j.nom).length > 12) + ((j.enseigne || j.nom).length > 15)]}" fill="#080910">${j.enseigne || j.nom}</text><path d="M30 92H200V240H30Z" fill="#080910"/>${ART[j.id] ? `<svg x="38" y="100" width="154" height="132" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">${ART[j.id]}</svg>` : `<image href="${image(j.id)}" x="38" y="100" width="154" height="132" preserveAspectRatio="xMidYMid slice"/>`}<path d="M38 100H98L58 232H38Z" fill="#fff" opacity=".09"/><path d="M24 246H206L222 288H8Z" fill="#2b2e3b"/><path d="M8 288H222V302H8Z" fill="#11131b"/><path d="M62 272V250" stroke="#b9bdca" stroke-width="6"/><circle cx="62" cy="246" r="11" fill="#ff2140"/><ellipse cx="128" cy="268" rx="11" ry="7" fill="#fff"/><ellipse cx="156" cy="262" rx="11" ry="7" fill="#ff2140"/><ellipse cx="184" cy="268" rx="11" ry="7" fill="#fff"/><path d="M70 330H160V430H70Z" fill="#11131b"/><path d="M84 344H110V382H84ZM120 344H146V382H120Z" fill="#2b2e3b"/><path d="M95 352h4v18h-4zM131 352h4v18h-4z" fill="#ff2140"/><path d="M84 396H146V416H84Z" fill="#2b2e3b"/><path d="M8 462H222V488H8Z" fill="#11131b"/></svg><strong>${j.nom}</strong>${j.genre ? `<span>${j.genre}</span>` : ''}</a></li>`;
const jourVoulu = essai && new URLSearchParams(location.search).get('jour') || undefined;   // version d'essai : ?jour=2027-03-28 montre la fête de ce jour-là
function accueil() {
  const f = feteDu(jourVoulu); if (f?.mot !== fete?.mot) { vannes = f ? [...f.vannes, ...VANNES] : VANNES; vanne = f ? 0 : Math.floor(Math.random() * VANNES.length); } fete = f;
  entete('accueil');
  $('page').innerHTML = `${fete ? decor(fete) : ''}<div class="enseigne"><h1>Bonne Question${fete ? coiffe(fete) : ''}</h1>${fete ? `<p class="fete">${fete.mot}</p>` : ''}<p>Choisis une borne, appelle les autres, c’est parti.</p></div>
<main class="salle"><div class="rangee"><ul>${JEUX.map(borne).join('')}</ul></div>
<section class="seul"><h2>Tout seul, tout de suite</h2><ul>${SOLO.map(borne).join('')}</ul></section></main>
${PORTE}
${tactile && !enAppli && !essai ? '<section class="appli"><img src="images/icone-180.png" alt=""><div><h2>Sur ton téléphone</h2><p>Garde Bonne Question sur ton écran d’accueil, comme une appli.</p></div><button class="bouton" data-act="appli">Ajouter</button></section>' : ''}
<section class="beku">${fete ? `<div class="deguise ${moi?.tenue || 'armure'}">${beku(moi?.tenue || 'armure')}${coiffe(fete)}</div>` : beku(moi?.tenue || 'armure')}<div><button class="bulle" data-act="vanne" title="Une autre">${vannes[vanne]}</button><div id="ouverte"></div></div><div id="rejoindre" style="flex:none"></div></section>`;
  const r = document.querySelector('.rangee'); r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2;
  majAccueil();
}
async function majAccueil() {
  if (feteDu(jourVoulu)?.mot !== fete?.mot && !$('fenetre').open) return accueil();   // minuit est passé, page restée ouverte
  let o; try { o = await appel('GET', 'accueil'); } catch (x) { return; }
  if (!$('ouverte')) return;
  if (JSON.stringify([presence, vocal]) !== JSON.stringify([o.presence, o.vocal])) { presence = o.presence; vocal = o.vocal; entete('accueil'); }
  const s = o.salles.find((x) => x.joueurs < x.maximum), libres = s && s.maximum - s.joueurs;
  $('ouverte').innerHTML = s ? `<h2>Partie ouverte sur ${jeuDe(s.jeu).nom}</h2><p>${s.joueurs > 1 ? `${s.joueurs} joueurs attendent` : `${e(s.hote)} attend`}, il reste ${pluriel(libres, 'place')}.</p>` : `<h2>Aucune partie ouverte</h2><p>${moi?.membre ? 'Clique sur une borne pour en créer une.' : 'Connecte-toi pour en créer une ou en rejoindre une.'}</p>`;
  $('rejoindre').innerHTML = s ? `<a class="bouton rouge" href="#salle-${s.code}">Rejoindre la partie</a>` : '';
}

/* ---- fenêtre d'une borne : règles, records, parties, création */
let creation = null;
async function fenetre(id) {
  const d = $('fenetre'), seul = SOLO.find((x) => x.id === id), j = seul || jeuDe(id); if (!j) return ferme();
  d.setAttribute('aria-label', j.nom); creation = null;
  d.innerHTML = `<header><div><h1>${j.nom}</h1><span>${seul ? 'Seul' : `${j.genre}, ${j.duree}`}</span></div><button class="ferme" data-act="ferme" aria-label="Fermer"><svg viewBox="0 0 24 24" width="1.75rem" height="1.75rem" aria-hidden="true"><path d="M4 4L20 20M20 4L4 20" stroke="#fff" stroke-width="4"/></svg></button></header>
<div class="volets"><section>${seul ? `<img class="image" src="${image(id)}" alt="">` : art(j.id, 'image')}${j.regles.length ? `<h2>Les règles</h2><ol class="regles">${j.regles.map((r) => `<li>${r}</li>`).join('')}</ol>` : ''}<div id="records"></div></section><section id="volet"></section></div>`;
  if (!d.open) d.showModal();
  if (seul) { $('volet').innerHTML = `<h2>${j.phrase}</h2><p class="doux">Ta partie est gardée dans ce navigateur. Un jeu de NEON GAMES.</p><div class="bas"><a class="bouton rouge" href="#jeu-${id}">Jouer</a></div>`;
    if (seul.classe && moi?.membre) appel('GET', 'ancien?jeu=' + id).then((o) => { if (location.hash === '#borne-' + id && o.lignes.length) $('records').innerHTML = `<h2>Classement</h2>${anciens(o.lignes.slice(0, 3))}<p style="margin-top:.75rem"><a class="lien" href="#classements-${id}">Voir tout</a></p>`; }).catch(() => {});
    return; }
  if (j.aPart && tactile) { $('volet').previousElementSibling.remove(); $('volet').innerHTML = `<div class="pouce"><button class="bulle" data-act="pouce" title="Une autre">${VANNES_POUCE[pouce]}</button><img src="images/armure-petit.webp" alt="Bé-Ku"></div><p class="doux">L’aim training se joue sur ordinateur, avec une souris.</p>`; return; }
  if (j.aPart) { $('volet').innerHTML = `<h2>${j.phrase}</h2><p class="doux">S’ouvre dans un nouvel onglet. Ton niveau, tes skins et ton classement de l’aim training sont là-bas.</p><div class="bas"><a class="bouton rouge" href="${j.adresse}" target="_blank" rel="noopener">Jouer</a></div>`; return; }
  if (!moi?.membre) { $('volet').innerHTML = `<h2>Jouer</h2><p class="doux">${moi ? 'Les parties sont réservées aux membres du serveur Bonne Question.' : 'Connecte-toi avec Discord pour créer une partie ou en rejoindre une.'}</p><div class="bas">${moi ? '' : '<button class="bouton rouge" data-act="connexion">Connexion Discord</button>'}</div>`; return; }
  $('volet').innerHTML = '<p class="doux">Chargement…</p>';
  let o; try { o = await appel('GET', 'borne?jeu=' + id); } catch (x) { o = { salles: [], records: [], erreur: x.message }; }
  if (location.hash !== '#borne-' + id || creation) return;
  if (o.records.length) $('records').innerHTML = `<h2>Les records</h2><ul class="records">${o.records.map((r) => { const c = j.records.find((x) => x.cle === r.cle); return `<li><span>${c.titre}</span><strong>${r.nom ? `${e(r.nom)}, ${valeur(c, r.valeur)}` : 'À prendre'}</strong></li>`; }).join('')}</ul>`;
  voletParties(j, o);
}
function voletParties(j, o) {
  creation = null;
  $('volet').innerHTML = `<h2>Parties publiques</h2>${o.erreur ? `<p class="faute" style="margin-bottom:1.875rem">${e(o.erreur)}</p>` : o.salles.length ? `<ul class="parties">${o.salles.map((s) => `<li><span><strong>Partie de ${e(s.hote)}</strong><span class="petit">${pluriel(s.joueurs, 'joueur')} sur ${s.maximum}</span></span>${s.joueurs < s.maximum ? `<a class="bouton court" href="#salle-${s.code}">Rejoindre</a>` : '<span class="petit" style="flex:none">Complète</span>'}</li>`).join('')}</ul>` : '<p class="rien">Aucune pour l’instant. Crée la première.</p>'}
<h2>Partie privée</h2><form data-form="code"><label for="code" class="doux">Entre le code qu’on t’a donné</label><div class="ligne"><input id="code" type="text" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button class="bouton">Entrer</button></div><p class="faute" id="faute" role="alert"></p></form>
<div class="bas"><button class="bouton rouge" data-act="nouvelle" data-jeu="${j.id}">Créer une partie</button></div>`;
}
function voletCreation(j) {
  creation = { jeu: j.id, maximum: j.joueurs[1] };
  const [mini, maxi] = j.joueurs;
  $('volet').innerHTML = `<form data-form="creer" style="display:contents"><h2>Nouvelle partie</h2><div class="choix"><label><input type="radio" name="publique" value="oui" checked><span><strong>Publique</strong><span class="petit">Tout le serveur la voit et peut entrer.</span></span></label><label><input type="radio" name="publique" value=""><span><strong>Privée</strong><span class="petit">Il faut un code pour entrer. Il s’affiche dans le salon.</span></span></label></div>
${mini === maxi ? `<p class="nombre"><strong>Joueurs</strong><output>${maxi}</output></p>` : `<div class="nombre"><strong>Joueurs au maximum</strong><button type="button" data-act="moins" aria-label="Moins">-</button><output id="maximum">${maxi}</output><button type="button" data-act="plus" aria-label="Plus">+</button></div>`}
<p class="faute" id="faute" role="alert"></p><div class="bas"><button type="button" class="bouton" data-act="retour" data-jeu="${j.id}">Retour</button><button class="bouton rouge">Créer la partie</button></div></form>`;
}
const regle = (d) => { const [mini, maxi] = jeuDe(creation.jeu).joueurs; creation.maximum = Math.min(maxi, Math.max(mini, creation.maximum + d)); $('maximum').textContent = creation.maximum; };
/* Ajouter le site à l'écran d'accueil. Chrome sait le demander ; sur iPhone, il n'existe que la marche à suivre. */
async function appli() {
  if (installe) { const q = installe; installe = null; q.prompt(); if ((await q.userChoice).outcome === 'accepted') document.querySelector('.appli')?.remove(); return; }
  const d = $('fenetre'), pas = iphone ? ['Ouvre cette page dans <b>Safari</b>.', 'Touche <b>Partager</b>, le carré avec une flèche vers le haut. Tu ne le vois pas ? Touche d’abord <b>…</b>', 'Descends et touche <b>Sur l’écran d’accueil</b>.', 'Laisse <b>Ouvrir comme une app web</b> allumé, puis touche <b>Ajouter</b>.'] : ['Ouvre cette page dans <b>Chrome</b>.', 'Touche les <b>trois points</b>, en haut à droite.', 'Touche <b>Ajouter à l’écran d’accueil</b>, puis <b>Installer</b>.'];
  d.setAttribute('aria-label', 'Sur ton téléphone');
  d.innerHTML = `<header><div><h1>Sur ton téléphone</h1></div><button class="ferme" data-act="ferme" aria-label="Fermer"><svg viewBox="0 0 24 24" width="1.75rem" height="1.75rem" aria-hidden="true"><path d="M4 4L20 20M20 4L4 20" stroke="#fff" stroke-width="4"/></svg></button></header><div class="volets"><section><ol class="regles pas">${pas.map((x) => `<li>${x}</li>`).join('')}</ol><p class="doux">L’icône s’ajoute à côté de tes applis. Rien à télécharger.</p></section></div>`;
  if (!d.open) d.showModal();
}
function ferme() { if ($('fenetre').open) { document.body.append($('avis')); $('fenetre').close(); } if (location.hash.startsWith('#borne')) location.hash = 'accueil'; }

/* ---- un jeu solo, en grand */
function joue(id) {
  const j = SOLO.find((x) => x.id === id); if (!j) { location.hash = 'accueil'; return; }
  entete('jeu'); document.title = j.nom + ', Bonne Question';
  $('page').innerHTML = `<div class="cadre"><div class="barre-jeu"><a class="bouton court" href="#accueil">Retour</a><h1>${j.nom}</h1>${document.fullscreenEnabled ? '<button class="bouton court" data-act="grand">Plein écran</button>' : ''}</div><div class="ecran"><iframe id="ecran" src="jeux/${j.id}/index.html" title="${j.nom}" allow="fullscreen; autoplay"></iframe>${j.debout ? '<div class="tourne"><img src="images/gamer-petit.webp" alt=""><p>Tourne ton téléphone, ce jeu se joue debout.</p><button class="lien" data-act="couche">Jouer quand même</button></div>' : ''}</div></div>`; taille();
  $('ecran').addEventListener('load', () => $('ecran')?.contentWindow.focus());   // les touches vont tout de suite au jeu
}
/* Bubble Merge et Ligne demandent leur classement à cette page (bqClassement, dans jeux/pont.js) */
addEventListener('message', async (ev) => {
  const jeu = ev.data?.bq === 'classement' && ev.source === $('ecran')?.contentWindow && SOLO.find((x) => x.classe && x.id === ev.data.jeu); if (!jeu || !ev.ports[0]) return;
  if (!moi) { ev.ports[0].postMessage({ erreur: 'Connecte-toi avec Discord pour voir le classement.' }); return; }
  try {
    if (Number.isInteger(ev.data.record) && ev.data.record > 0) await appel('POST', 'score', { jeu: jeu.id, score: ev.data.record });
    ev.ports[0].postMessage({ lignes: (await appel('GET', 'ancien?jeu=' + jeu.id)).lignes.map((x) => ({ ...x, toi: x.id === moi?.id })) });
  } catch (x) { ev.ports[0].postMessage({ erreur: x.message }); }
});

/* ---- la salle Soirée, derrière sa porte au néon */
const PORTE = `<a class="porte" href="#soiree"><svg viewBox="0 0 230 300" aria-hidden="true"><path d="M22 300V34Q22 12 44 12H186Q208 12 208 34V300" fill="none" stroke="#ff2140" stroke-width="7"/><path d="M38 300V42Q38 28 52 28H178Q192 28 192 42V300Z" fill="#050203"/><path d="M38 300V42Q38 28 52 28H64V300Z" fill="#ff2140"/><path d="M64 28L64 300L166 284V46Z" fill="#2a0711"/><path d="M80 66L150 74V148L80 152Z" fill="none" stroke="#ff8b9a" stroke-width="4"/><path d="M97 88L115 110L133 91M115 110V131M103 132L127 131" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="153" cy="180" r="6" fill="#fff"/></svg><span><strong>Soirée</strong><span>Jeux à boire et casino, derrière la porte. Réservé aux majeurs.</span></span></a>`;
function soiree() {
  entete('soiree');
  $('page').innerHTML = `<main class="boite"><div class="faisceaux" aria-hidden="true"><i></i><i></i><i></i><i></i></div><svg class="boule" viewBox="0 0 160 220" aria-hidden="true"><path d="M80 0V62" stroke="#94112a" stroke-width="4"/><circle cx="80" cy="130" r="68" fill="#cf1a34"/><g fill="none" stroke="#1d0c12" stroke-width="4"><path d="M80 62V198M12 130H148M22 95H138M22 165H138M43 72H117M43 188H117"/><ellipse cx="80" cy="130" rx="28" ry="68"/><ellipse cx="80" cy="130" rx="52" ry="68"/></g><path d="M54 97H79V128H52ZM109 132H129L124 163H106Z" fill="#fff"/><path d="M83 132H106V163H83Z" fill="#ff8b9a"/></svg>
<h1>Soirée</h1><p class="sous">Sortez les verres et les jetons.</p>
<ul class="neons">${SOIREE.map((j) => `<li><svg viewBox="0 0 300 260" aria-hidden="true">${NEONS[j.id]}</svg><h2>${j.nom}</h2><p class="genre">${j.genre}</p><p>${j.phrase}</p><ol class="regles">${j.regles.map((r) => `<li>${r}</li>`).join('')}</ol>${j.ici ? `<a class="bouton rouge" href="#${j.ici}">Jouer</a><a class="lien" href="${j.adresse}" target="_blank" rel="noopener">Chacun son téléphone, sur NEON GAMES</a>` : `<a class="bouton rouge" href="${j.adresse}" target="_blank" rel="noopener">Ouvrir ${j.nom}</a>`}</li>`).join('')}</ul>
<p class="avertit">Des jeux de NEON GAMES. Casino Duel s’ouvre sur leur site, avec ses propres salles. Réservé aux majeurs. L’abus d’alcool est dangereux pour la santé, à consommer avec modération. Si tu bois, tu ne conduis pas.</p></main>`;
}

/* Apéro Party : un seul téléphone qu'on se passe, sans compte ni salon */
async function apero() {
  entete('jeu'); document.title = 'Apéro Party, Bonne Question';
  $('page').innerHTML = '<div class="partie seule"><header><h1>Apéro Party</h1><a class="lien" href="#soiree">Quitter</a></header><main id="zone"><p class="attente">Chargement…</p></main></div>';
  const t = table = { vues: [], page: null, fini: false }; feuille('apero');
  try { const { monte } = await import('./jeux/apero.js'); if (table !== t) return; $('zone').innerHTML = ''; t.page = monte($('zone')); }
  catch (x) { console.error(x); if (table === t) $('zone').innerHTML = '<p class="attente">Le jeu ne s’est pas chargé. Recharge la page.</p>'; }
}

/* ---- salon d'attente */
let etat = null;
function attente(j) {
  $('page').innerHTML = `<section class="banniere">${art(j.id)}<div><h1>${j.nom}</h1><p>${j.phrase}</p></div></section>
<div class="corps"><main><div class="entre"><h2 id="combien">Connexion…</h2><span class="doux" id="genre"></span></div><ul class="places" id="places"></ul><div class="lancer" id="lancer"></div></main>
<aside><section class="vocal"><h2>On se parle sur Discord</h2><p>${vocal.la ? `${vocal.la > 1 ? vocal.la + ' personnes sont' : 'Quelqu’un est'} dans ${e(vocal.nom)}.` : vocal.nom ? `Rendez-vous dans ${e(vocal.nom)}.` : 'Choisis un salon vocal sur le serveur.'}</p>${boutonVocal('Rejoindre le vocal', 'rouge')}</section>
<section class="messages"><h2>Messages de la partie</h2><ul id="messages" tabindex="0" aria-label="Messages"></ul><form data-form="message"><label for="texte" class="petit">Ton message</label><div class="ligne"><input id="texte" type="text" maxlength="200" autocomplete="off"><button class="bouton">Envoyer</button></div></form></section></aside></div>`;
}
async function salle(code) {
  entete('salle'); const n = tour;
  if (!moi?.membre) { $('page').innerHTML = porte('entrer dans la partie'); return; }
  $('page').innerHTML = '<p class="attente">Ouverture du salon…</p>';
  let s, o; try { [s, o] = await Promise.all([appel('GET', 'salle?code=' + encodeURIComponent(code)), appel('GET', 'accueil')]); vocal = o.vocal; } catch (x) { if (n === tour) perdu(x.message); return; }
  if (n !== tour) return;
  const j = jeuDe(s.jeu); etat = null;
  attente(j);
  branchement = salon(code, (m) => {
    if (n !== tour) return;
    if (m.t === 'erreur') return avis(m.texte);
    if (m.t === 'coupure') { if ($('combien')) $('combien').textContent = 'Connexion perdue, je réessaie…'; else avis('Connexion perdue, je réessaie…'); return; }
    if (m.t === 'vif') { if (table) table.vif = m; try { table?.page?.vif?.(m.v, m.h); } catch (x) { console.error(x); } return; }
    if (m.t === 'signal') { table?.page?.signal?.(m.de, m.m); return; }
    if (m.t === 'partie') return enJeu(j, m);
    if (m.etat !== 'attente') { etat = m; if (table) majFin(table.fini); return; }
    if (table) { quitteTable(); etat = null; attente(j); }   // l'hôte relance : retour au salon
    dessineSalon(j, m);
  }, (raison) => n === tour && perdu({ pleine: 'Cette partie est complète.', commencee: 'La partie a déjà commencé. Attends la suivante.', ailleurs: 'Tu as ouvert ce salon dans un autre onglet.' }[raison] || 'Le salon ne répond plus.'));
}
/* ---- la partie elle-même : chaque jeu a sa page dans js/jeux/, avec monte(zone, outils) qui rend { vue, quitte } */
let table = null;
function quitteTable() { const t = table; table = null; try { t?.page?.quitte(); } catch (x) { console.error(x); } }
function feuille(id) { if (document.querySelector(`link[data-jeu="${id}"]`)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `js/jeux/${id}.css`; l.dataset.jeu = id; document.head.append(l); }
async function enJeu(j, m) {
  if (table) { table.vues.push(m); if (table.page) montreVues(); return; }
  const t = table = { vues: [m], page: null, fini: false };
  $('page').innerHTML = `<div class="partie"><header><h1>${j.nom}</h1><span id="fin"></span>${boutonVocal('Vocal', 'court')}<a class="lien" href="#accueil">Quitter</a></header><main id="zone"></main></div>`;
  feuille(j.id);
  try { const { monte } = await import(`./jeux/${j.id}.js`); if (table !== t) return; t.page = monte($('zone'), { moi: etat?.moi || moi.id, joueurs: etat?.joueurs || [], essai, envoie: (g) => branchement?.envoie({ t: 'geste', m: g }), vif: (g) => branchement?.envoie({ t: 'vif', m: g }), signale: essai ? null : (vers, m) => branchement?.envoie({ t: 'signal', vers, m }), relais: () => appel('GET', 'relais') }); if (essai) globalThis.partie = t.page; montreVues(); if (t.vif) t.page.vif?.(t.vif.v, t.vif.h); }   // le dernier message direct a pu arriver pendant le chargement
  catch (x) { console.error(x); if (table === t) $('zone').innerHTML = '<p class="attente">Le jeu ne s’est pas chargé. Recharge la page.</p>'; }
}
/* toutes les vues, dans l'ordre : un jeu peut n'envoyer que ce qui est nouveau */
function montreVues() { while (table?.vues.length) montreVue(table.vues.shift()); }
function montreVue(m) {
  table.page.vue(m.v, m.maintenant - Date.now());
  if (m.fini !== table.fini || m.fini && m.badges.length) { if (m.fini && m.badges.length && !table.dit) { table.dit = true; avis(`Nouveau badge : ${m.badges.map((b) => BADGES.find((x) => x.id === b)?.nom).join(', ')} !`); } table.fini = m.fini; majFin(m.fini); }
}
function majFin(fini) { if ($('fin')) $('fin').innerHTML = !fini ? '' : etat?.hote === etat?.moi ? '<button class="bouton court rouge" data-act="rejouer">Rejouer</button>' : '<span class="doux">L’hôte peut relancer.</span>'; }

function perdu(texte) { quitteTable(); branchement = null; $('page').innerHTML = `<section class="beku">${beku('armure')}<div><h2>Pas de partie ici</h2><p>${e(texte)}</p><p style="margin-top:1.25rem"><a class="bouton rouge" href="#accueil">Retour aux bornes</a></p></div></section>`; }
function dessineSalon(j, m) {
  const avant = etat; etat = m;
  const n = m.joueurs.length, hote = m.hote === m.moi, pret = m.joueurs.find((x) => x.id === m.moi)?.pret, attendus = m.joueurs.filter((x) => !x.pret && x.id !== m.hote).length, manque = j.joueurs[0] - n;
  $('combien').textContent = `${pluriel(n, 'joueur')}, ${m.maximum} au maximum`;
  $('genre').innerHTML = `Partie ${m.publique ? 'publique' : 'privée'}, code <span class="code">${m.code}</span>`;
  $('places').innerHTML = m.joueurs.map((x) => `<li>${photo(x)}<strong>${e(x.nom)}</strong><span class="${x.pret || x.id === m.hote ? '' : 'doux'}" style="font-size:1rem">${x.id === m.hote ? 'Hôte' : x.pret ? 'Ça joue' : 'Se prépare'}</span></li>`).join('') + '<li class="libre"><button data-act="inviter">Inviter</button></li>'.repeat(Math.max(0, m.maximum - n));
  const garde = document.activeElement?.dataset?.act || document.activeElement?.id, boutonDe = hote ? 'lancer' : 'pret';
  $('lancer').innerHTML = `${hote ? `<button class="bouton rouge" data-act="lancer" ${manque > 0 || attendus ? 'disabled' : ''}>Lancer la partie</button>` : `<button class="bouton ${pret ? '' : 'rouge'}" data-act="pret" aria-pressed="${!!pret}">${pret ? 'Annuler' : 'C’est bon pour moi'}</button>`}<span class="doux">${manque > 0 ? `Il manque ${pluriel(manque, 'joueur')}.` : attendus ? `On attend encore ${pluriel(attendus, 'joueur')}.` : hote ? 'Tout le monde est prêt.' : 'L’hôte peut lancer la partie.'}</span><a class="lien" href="#accueil">Quitter le salon</a>`;
  if (j.reglage) $('lancer').insertAdjacentHTML('afterbegin', hote ? `<label class="reglage">${j.reglage.titre} <select id="reglage">${j.reglage.choix.map(([v, t]) => `<option value="${v}" ${v === m.reglage ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : `<span class="reglage doux">${j.reglage.titre} : ${j.reglage.choix.find(([v]) => v === m.reglage)[1]}</span>`);
  if (garde === 'reglage') $('reglage')?.focus();
  if (garde === boutonDe) document.querySelector(`[data-act=${boutonDe}]`)?.focus();
  if (JSON.stringify(avant?.messages) !== JSON.stringify(m.messages)) { const u = $('messages'); u.innerHTML = m.messages.length ? m.messages.map((x) => `<li><strong>${e(x.nom)}</strong> <span>${e(x.texte)}</span></li>`).join('') : '<li><span>Personne n’a encore rien dit.</span></li>'; u.scrollTop = u.scrollHeight; }
}
async function copie(texte, dit) { try { await navigator.clipboard.writeText(texte); avis(dit); } catch (x) { avis(`À envoyer aux autres : ${texte}`); } }

/* ---- classements */
const anciens = (l) => l.length ? `<ol class="suite">${l.map((x, i) => `<li${x.id ? '' : ' class="vieux"'}><span>${i + 1}</span>${x.id ? `<a href="#profil-${e(x.id)}">${e(x.nom)}</a>` : `<span>${e(x.nom)}</span>`}<em>${x.score.toLocaleString('fr-FR')}</em></li>`).join('')}</ol>` : '<p class="doux">Aucun score pour l’instant.</p>';
async function classements(id) {
  entete('classements'); const n = tour, j = id && jeuDe(id), vieux = SOLO.find((x) => x.classe && x.id === id);
  if (!moi?.membre) { $('page').innerHTML = porte('voir les classements'); return; }
  const onglets = `<nav class="onglets" aria-label="Classement de"><a href="#classements" ${j || vieux ? '' : 'aria-current="page"'}>Général</a>${[...JEUX.filter((x) => !x.aPart), ...SOLO.filter((x) => x.classe)].map((x) => `<a href="#classements-${x.id}" ${x === j || x === vieux ? 'aria-current="page"' : ''}>${x.nom}</a>`).join('')}</nav>`;
  if (vieux) {
    const o = await appel('GET', 'ancien?jeu=' + id).catch((x) => ({ faute: x.message })); if (n !== tour) return;
    $('page').innerHTML = `<div class="titre">${coupe(84)}<div><h1>Classements</h1><p class="doux">Depuis toujours, anciens et nouveaux scores</p></div></div>${onglets}
<main class="deux marge" style="padding-bottom:2.5rem"><section style="flex:999 1 35rem"><h2>${vieux.nom}</h2><p class="legende"><span>Nouveaux scores</span><span class="vieux">Anciens scores, faits sur NEON GAMES</span></p>${o.faute ? `<p class="faute">${e(o.faute)}</p>` : anciens(o.lignes)}</section><section style="flex:1 1 25rem"><img class="image" src="${image(id)}" alt=""><p class="doux" style="margin:1rem 0 1.375rem">Connecté avec Discord, ton meilleur score s’ajoute tout seul. Ce classement ne donne pas de points.</p><a class="bouton rouge" href="#jeu-${id}">Jouer</a></section></main>`;
    return;
  }
  const o = await charge('classement?jeu=' + (j ? j.id : ''), n); if (!o) return;
  const haut = o.lignes.slice(0, 3), ordre = [haut[1], haut[0], haut[2]].filter(Boolean), pts = (l) => pluriel(l.points, 'point'), jeux = JEUX.filter((x) => !x.aPart);
  $('page').innerHTML = `<div class="titre">${coupe(84)}<div><h1>Classements</h1><p class="doux">${nomMois(o.mois).replace(/^./, (c) => c.toUpperCase())}, remis à zéro chaque mois</p></div></div>
${onglets}
<main class="deux marge" style="padding-bottom:2.5rem"><section style="flex:999 1 35rem"><h2>${j ? j.nom : 'Tous les jeux'}</h2>${haut.length ? `<ol class="podium">${ordre.map((l) => { const r = haut.indexOf(l) + 1; return `<li class="p${r}">${photo(l)}<a href="#profil-${e(l.id)}">${e(l.nom)}</a><div><b>${r}</b>${pts(l)}</div></li>`; }).join('')}</ol><ol class="suite" start="4">${o.lignes.slice(3).map((l, i) => `<li><span>${i + 4}</span><a href="#profil-${e(l.id)}">${e(l.nom)}</a><em>${pts(l)}</em></li>`).join('')}</ol>${o.moi && o.moi.rang > 50 ? `<p class="doux" style="margin-top:.875rem">Toi : ${place(o.moi.rang)}, ${pts(o.moi)}</p>` : ''}` : '<p class="doux">Personne n’a encore joué ce mois-ci. La première place est libre.</p>'}</section>
<section style="flex:1 1 25rem"><h2>Premier de chaque jeu</h2><ul class="premiers">${jeux.map((x) => { const p = o.premiers.find((y) => y.jeu === x.id); return `<li>${art(x.id)}<span><strong>${x.nom}</strong><span class="petit">${p ? `${e(p.nom)}, ${pts(p)}` : 'Place libre'}</span></span>${coupe(26)}</li>`; }).join('')}</ul></section></main>`;
}

/* ---- profil */
async function profil(id) {
  entete('profil'); const n = tour;
  if (!moi) { $('page').innerHTML = porte('voir ton profil'); return; }
  if (!moi.membre) { $('page').innerHTML = porte('avoir un profil') + compte(); return; }
  const p = await charge('profil' + (id ? '?id=' + encodeURIComponent(id) : ''), n); if (!p) return;
  const toi = p.id === moi.id, v = niveau(p.points), avance = (b) => b.sur && !p.badges.includes(b.id) ? `<span>${Math.min(b.sur, p.avancement[b.id] || 0)} sur ${b.sur}</span>` : '';
  if (toi) { moi.points = p.points; moi.tenue = p.tenue; }
  const tenues = TENUES.map((t) => { const libre = !t.auto && v.niveau >= t.niveau, portee = p.tenue === t.id, dedans = `${beku(t.id, '')}<strong>${t.nom}</strong><span>${t.auto ? 'Automatique' : portee ? 'Portée' : libre ? 'Porter' : 'Au niveau ' + t.niveau}</span>`; return `<li class="tenue">${libre ? `<button data-act="tenue" data-tenue="${t.id}" class="${portee ? 'portee' : ''}" aria-pressed="${portee}">${dedans}</button>` : `<div class="${t.auto ? '' : 'non'}">${dedans}</div>`}</li>`; }).join('');
  const cartes = JEUX.filter((x) => !x.aPart).map((x) => { const d = x.records[0], r = d && p.records.find((y) => y.jeu === x.id && y.cle === d.cle), m = p.jeux.find((y) => y.jeu === x.id) || { victoires: 0, parties: 0 }; return `<li class="carte">${art(x.id)}<div><strong>${x.nom}</strong><b>${r ? (d.unite === 'temps' ? valeur(d, r.valeur) : r.valeur) : m.victoires}</b><span class="petit">${r ? (d.unite === 'temps' ? 'meilleur temps' : `${d.unite} en une partie`) : (m.victoires > 1 ? 'victoires' : 'victoire')}, ${pluriel(m.parties, 'partie')}</span></div></li>`; }).join('');
  $('page').innerHTML = `<section class="bande">${photo(p)}<div><h1>${e(p.nom)}</h1><p class="doux" style="margin:2px 0 1.125rem">Pseudo et photo repris de Discord</p><div class="entre" style="max-width:42.5rem"><strong style="font-size:1.5rem">Niveau ${v.niveau}</strong><span class="doux">Encore ${pluriel(v.sur - v.dans, 'point')} pour le niveau ${v.niveau + 1}</span></div><div class="barre" role="img" aria-label="${v.dans} points sur ${v.sur}"><i style="width:${Math.round(100 * v.dans / v.sur)}%"></i></div><p class="petit">Chaque partie rapporte des points, même perdue. Gagner donne un bonus.</p></div><div class="place">${coupe(56)}<span><strong>${p.place ? place(p.place.rang) + ' ce mois-ci' : 'Pas encore classé'}</strong><span class="doux">${p.place ? pluriel(p.place.points, 'point') : 'Une partie suffit'}</span></span></div></section>
<main class="marge"><div class="deux" style="padding-top:2.125rem"><section style="flex:1 1 35rem"><h2>Badges, ${p.badges.length} sur ${BADGES.length}</h2><ul class="grille">${BADGES.map((b) => `<li class="badge ${p.badges.includes(b.id) ? '' : 'non'}"><svg viewBox="0 0 64 64" width="4.5rem" height="4.5rem" aria-hidden="true">${BADGE[b.id]}</svg><strong>${b.nom}</strong><span>${b.aide}</span>${avance(b)}</li>`).join('')}</ul></section>
${toi ? `<section style="flex:1 1 35rem"><h2>Les tenues de Bé-Ku</h2><ul class="grille">${tenues}</ul><p class="doux" style="margin-top:.875rem">La tenue choisie s’affiche sur ton accueil. En partie, Bé-Ku met toujours son casque.</p></section>` : ''}</div>
<section style="padding-top:2.125rem"><h2>${toi ? 'Tes records' : 'Ses records'}</h2><ul class="cartes">${cartes}</ul></section></main>${toi && p.lien !== undefined ? `<section class="marge" style="padding-top:2.125rem;max-width:56.25rem"><h2>Ton ancien pseudo</h2>${ancien(p.lien)}</section>` : ''}${toi ? compte() : ''}`;
}
/* Lier le pseudo déjà utilisé sur Bubble Merge. La preuve : l'identifiant que ce jeu a rangé dans le navigateur, lu par une page posée sur son site. */
const ancien = (l) => l ? `<p>Bubble Merge : <strong>${e(l.pseudo)}</strong>${l.score ? `, record ${l.score.toLocaleString('fr')}` : ''}. C’est bien toi.</p>` : `<form data-form="lien"><label for="ancien" class="doux">Tu jouais déjà à Bubble Merge ? Entre ton pseudo, on vérifie que c’est bien ton navigateur.</label><div class="ligne"><input id="ancien" type="text" maxlength="30" autocomplete="off" required><button class="bouton">C’était moi</button></div><p class="faute" id="faute-lien" role="alert"></p>${essai ? '<p class="petit" style="margin-top:.625rem">Dans l’essai : « Toi » est accepté, tout le reste est refusé.</p>' : ''}</form>`;
function proposeLien() {
  try { if (localStorage.getItem('bq-ancien')) return; localStorage.setItem('bq-ancien', '1'); } catch (x) { return; }
  const d = $('fenetre'); d.setAttribute('aria-label', 'Ton ancien pseudo');
  d.innerHTML = `<header><div><h1>On se connaît ?</h1></div><button class="ferme" data-act="ferme" aria-label="Fermer"><svg viewBox="0 0 24 24" width="1.75rem" height="1.75rem" aria-hidden="true"><path d="M4 4L20 20M20 4L4 20" stroke="#fff" stroke-width="4"/></svg></button></header><div class="volets"><section>${ancien(null)}<p style="margin-top:1.25rem"><button class="lien" data-act="ferme">Non, plus tard. Ce sera dans mon profil.</button></p></section></div>`;
  if (!d.open) d.showModal();
}
async function lie(pseudo, id) {
  try { const o = await appel('POST', 'lien', { pseudo, id }); ferme(); if (location.hash === '#profil') await profil(''); else location.hash = 'profil'; avis(`C’est bon, ${o.lien.pseudo}, on t’a reconnu direct.`); }
  catch (x) { if ($('faute-lien')) $('faute-lien').textContent = x.message; else avis(x.message); }
}
const compte = () => '<div class="compte marge"><button class="lien" data-act="deconnexion">Se déconnecter</button><button class="lien" data-act="supprimer">Supprimer mon compte et mes scores</button></div>';

async function charge(route, n) {
  if (!$('page').querySelector('.titre, .bande')) $('page').innerHTML = '<p class="attente">Chargement…</p>';
  try { const o = await appel('GET', route); return n === tour ? o : null; } catch (x) { if (n === tour) $('page').innerHTML = `<p class="attente">${e(x.message)}</p>`; return null; }
}

/* ---- gestes */
const ACTES = {
  connexion() { try { sessionStorage.setItem('bq-retour', location.hash); } catch (x) { /* stockage fermé */ } connexion(); },
  async deconnexion() { await appel('POST', 'deconnexion'); await identite(); aller(); },
  async supprimer(b) { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Clique encore pour tout effacer, c’est définitif'; return; } await appel('DELETE', 'compte'); await identite(); location.hash = 'accueil'; avis('Ton compte et tes scores sont effacés.'); },
  pouce(b) { pouce = (pouce + 1) % VANNES_POUCE.length; b.textContent = VANNES_POUCE[pouce]; }, appli,
  vanne(b) { vanne = (vanne + 1) % vannes.length; b.textContent = vannes[vanne]; },
  /* sur ordinateur, ouvre l'application Discord ; sur téléphone, le lien ordinaire l'ouvre déjà. L'adresse web reste proposée si rien ne s'ouvre. */
  discord(b, ev) {
    if (matchMedia('(pointer:coarse)').matches || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault(); location.href = b.href.replace('https://discord.com/', 'discord://-/');
    avis('J’ouvre Discord. Rien ne se passe ? '); const a = document.createElement('a'); a.href = b.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Ouvre-le dans le navigateur'; $('avis').append(a);
    clearTimeout(minuterie); minuterie = setTimeout(() => { $('avis').textContent = ''; }, 12_000);
  },
  vocal() { avis(essai ? 'Sur le vrai site, ce bouton ouvrira le salon Gaming, ou celui où il y a du monde.' : 'Le salon vocal n’est pas encore réglé.'); },
  couche: (b) => b.parentElement.remove(),
  grand: () => $('ecran').parentElement.requestFullscreen().catch(() => avis('Le plein écran est refusé ici.')),
  ferme, nouvelle: (b) => voletCreation(jeuDe(b.dataset.jeu)), retour: (b) => fenetre(b.dataset.jeu), moins: () => regle(-1), plus: () => regle(1),
  pret: (b) => { branchement?.envoie({ t: 'pret', v: b.getAttribute('aria-pressed') !== 'true' }); }, lancer: () => { branchement?.envoie({ t: 'lancer' }); }, rejouer: () => { branchement?.envoie({ t: 'rejouer' }); },
  inviter: () => essai ? copie(etat.code, `Code copié : ${etat.code}`) : copie(`${location.origin}/${partage ? `?cle=${encodeURIComponent(cle())}` : ''}#salle-${etat.code}`, 'Lien copié. Colle-le sur Discord.'),
  async tenue(b) { await appel('PUT', 'tenue', { tenue: b.dataset.tenue }); moi.tenue = b.dataset.tenue; await profil(''); document.querySelector(`[data-tenue=${moi.tenue}]`)?.focus(); },
};
const FORMES = {
  async code() { const c = $('code').value.trim().toUpperCase(); await appel('GET', 'salle?code=' + encodeURIComponent(c)); location.hash = 'salle-' + c; },
  async creer(f) { const o = await appel('POST', 'salles', { ...creation, publique: !!new FormData(f).get('publique') }); location.hash = 'salle-' + o.code; },
  async lien() {
    const pseudo = $('ancien').value.trim(); if (essai) return lie(pseudo, 'essai');
    const jeton = crypto.randomUUID().slice(0, 8); sessionStorage.setItem('bq-lien', JSON.stringify({ pseudo, jeton })); location.href = lienPage + '#' + jeton;
  },
  async pseudo() { await appel('POST', 'entree', { nom: $('pseudo').value, cle: cle() }); await identite(); await aller(); },
  message() { const t = $('texte').value.trim(); if (t && branchement?.envoie({ t: 'message', texte: t })) $('texte').value = ''; },
};
document.addEventListener('click', async (ev) => { const b = ev.target.closest('[data-act]'); if (!b) return; try { await ACTES[b.dataset.act](b, ev); } catch (x) { avis(x.message); } });
document.addEventListener('change', (ev) => { if (ev.target.id === 'reglage') branchement?.envoie({ t: 'reglage', v: ev.target.value }); });
document.addEventListener('submit', async (ev) => {
  const f = ev.target.closest('[data-form]'); if (!f) return; ev.preventDefault(); const b = f.querySelector('.bouton:not([type=button])'); b.disabled = true;
  try { await FORMES[f.dataset.form](f); } catch (x) { if ($('faute')) $('faute').textContent = x.message; else avis(x.message); } finally { b.disabled = false; }
});
$('fenetre').addEventListener('close', () => { if (!$('fenetre').open) ferme(); });   // déjà rouverte pour une autre borne : on n'y touche pas
$('fenetre').addEventListener('click', (ev) => { if (ev.target === $('fenetre')) { const r = $('fenetre').getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) ferme(); } });

/* ---- le site d'essai à partager : on entre avec un pseudo. La clé vient du lien, et reste dans ce navigateur pour la fois suivante. */
function cle() { const c = new URLSearchParams(location.search).get('cle'); try { if (c) localStorage.setItem('bq-cle', c); return c || localStorage.getItem('bq-cle') || ''; } catch (x) { return c || ''; } }
function entree() {
  entete(''); document.title = 'Bonne Question, site d’essai';
  $('page').innerHTML = `<section class="beku">${beku('armure')}<div><h2>Comment tu t’appelles ?</h2><p>Choisis un pseudo et c’est parti, pas besoin de compte.</p><form data-form="pseudo" style="margin-top:1.25rem"><label for="pseudo" class="doux">Ton pseudo</label><div class="ligne"><input id="pseudo" type="text" maxlength="20" autocomplete="nickname" required><button class="bouton rouge">Entrer</button></div><p class="faute" id="faute" role="alert"></p></form></div></section>`;
  $('pseudo').focus();
}

/* ---- aiguillage */
let ou = '';
async function aller() {
  const [page, ...reste] = location.hash.slice(1).split('-'), id = reste.join('-'), borneOuverte = page === 'borne';
  tour++; quitteTable(); branchement?.quitte(); branchement = null;
  if (!borneOuverte) ferme();
  if (partage && !moi) { ou = ''; return entree(); }
  if (page === 'lien') return retourLien(reste);
  if (borneOuverte || !['classements', 'profil', 'salle', 'soiree', 'jeu', 'apero'].includes(page)) { if (ou !== 'accueil' || !borneOuverte && !$('ouverte')) { accueil(); scrollTo(0, 0); } else majAccueil(); ou = 'accueil'; document.title = 'Bonne Question'; if (borneOuverte) fenetre(id); return; }
  if (ou !== page) scrollTo(0, 0); ou = page;
  document.title = { classements: 'Classements', profil: 'Profil', salle: 'Salon', soiree: 'Soirée', jeu: 'Jeu' }[page] + ', Bonne Question';
  if (page === 'soiree') return soiree(); if (page === 'apero') return apero(); if (page === 'jeu') return joue(id);
  if (page === 'classements') return classements(id); if (page === 'profil') return profil(id); return salle(id.toUpperCase());
}
/* retour de la page de vérification : #lien-<jeton>-<identifiant>. L'identifiant est secret, il quitte tout de suite la barre d'adresse. */
async function retourLien([jeton, ...id]) {
  history.replaceState(null, '', '#profil'); let d = null; try { d = JSON.parse(sessionStorage.getItem('bq-lien')); sessionStorage.removeItem('bq-lien'); } catch (x) { /* rien de gardé */ }
  await aller(); if (d && d.jeton === jeton) await lie(d.pseudo, id.join('-'));
}
async function identite() { try { const o = await appel('GET', 'moi'); moi = o.joueur; vocal = o.vocal; lienPage = o.lien || ''; partage = !!o.partage; } catch (x) { avis(x.message); } ou = ''; }
addEventListener('hashchange', aller);
/* Les jeux solo sont dessinés pour un écran ordinaire : sur un plus grand, on les agrandit autant que le reste du site (voir « html » dans style.css). */
function taille() { document.documentElement.style.setProperty('--echelle', Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)); }
addEventListener('resize', taille);
addEventListener('connecte', async () => { await identite(); await aller(); proposeLien(); });
setInterval(() => document.visibilityState === 'visible' && ou === 'accueil' && majAccueil(), 20_000);

const suite = new URLSearchParams(location.search).get('connexion');
if (suite) { let h = ''; try { h = sessionStorage.getItem('bq-retour') || ''; sessionStorage.removeItem('bq-retour'); } catch (x) { /* stockage fermé */ } history.replaceState(null, '', '/' + h); }
await identite(); await aller();
if (suite === 'ok' && moi?.membre && lienPage) proposeLien();
if (suite === 'refus') avis('Connexion annulée.'); if (suite === 'erreur') avis('Discord n’a pas répondu comme prévu. Réessaie.'); if (suite === 'horsserveur') avis('Connecté, mais ton compte n’est pas sur le serveur Bonne Question.');
