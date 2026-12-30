/* Les règles du zoo, sans aucun dessin : on peut les faire tourner toutes seules (tests/zoo-regles.mjs). « evenements » dit à l'écran ce qui vient de se passer. */
import { BATIMENTS, CULTURES, DECOS, ENCLOS, EQUIPE, ESPECES, H, JOUR, L, MISSIONS, OBJETS, REGIONS, VARIANTES, grange, prixGrange, xpPour } from './donnees.js';
export const ENTREE = [25, H - 1], VERSION = 1;
const NOMS = 'Biscotte Pépin Ficelle Moka Praline Gustave Pistache Nouille Caramel Bidule Cookie Roquette Tartine Zigzag Crumble Panache Mirabelle Boulon Chausson Flocon Gribouille Pétunia Raclette Sushi Tofu Wasabi Ravioli Mousse Kiwi Patate Loulou Barnabé Câpre Dudule Églantine Fripouille Groseille Hector Igloo Javotte Kébab Lardon Mimosa Nougat Olive Pompon Quenotte Réglisse Saucisse Turbo Ursule Vanille Yaourt Zébulon'.split(' ');
const cle = (x, y) => y * L + x;
export const regionDe = (x, y) => y < 20 ? (x < 26 ? 'jungle' : 'banquise') : x < 16 ? 'foret' : x < 36 ? 'ferme' : 'savane';
const fiche = (o) => o.t === 'enclos' ? { n: 4 } : o.t === 'champ' ? { n: 1 } : o.t === 'deco' ? { n: DECOS[o.k][5] || 1 } : BATIMENTS[o.k];
export const taille = (o) => fiche(o).n;
const VIDE = () => ({ v: VERSION, pieces: 120, coeurs: 5, xp: 0, niv: 1, temps: 40, stock: { foin: 4 }, grange: 0, regions: ['ferme'], chemins: [], objets: [], suite: 1, commandes: [], mission: 0, stat: {}, album: {}, equipe: {}, jour: { gains: 0, visiteurs: 0, naissances: 0 }, meteo: 'soleil', change: 150, ventes: {}, titou: 60, fete: 0, le: 0 });

export class Zoo {
  constructor(j, hasard = Math.random) {
    this.h = hasard; this.evenements = []; this.gens = []; this.agents = []; this.arrivee = 0; this.debit = []; this.vitesse = 0;
    if (j) this.j = { ...VIDE(), ...j }; else { this.j = VIDE(); this.depart(); }
    this.titou = { x: 27, y: 33, ax: 27, ay: 33, route: [], etat: 'balade', t: 3, touches: 0 };
    this.refait();
  }
  /* ---- le terrain de départ */
  depart() {
    const j = this.j; this.trace('ferme');
    this.cree('bat', 'accueil', 20, 35); this.cree('bat', 'grange', 28, 31); this.cree('bat', 'camion', 28, 36);
    const m = this.cree('enclos', 'ferme', 21, 30); m.e = 'mouton'; m.bouffe = 2; m.bon = 60; m.betes.push(this.bete('mouton'), this.bete('mouton')); m.pret = 0; j.album.mouton = { normal: 1 };
    for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const c = this.cree('champ', null, 28 + x, 28 + y - 1); if (y === 0) { c.k = 'foin'; c.p = 1; } }
    for (const [k, x, y] of [['chene', 17, 37], ['pommier', 33, 37], ['buisson', 23, 37], ['parterre', 23, 38], ['parterre', 27, 38], ['chene', 34, 24], ['chene', 17, 23], ['buisson', 33, 34], ['bottes', 32, 31], ['banc', 23, 34], ['epouvantail', 32, 27]]) this.cree('deco', k, x, y);
    j.stat = {};
  }
  /* grands chemins de chaque région, offerts à l'ouverture */
  trace(r) { const c = new Set(this.j.chemins), v = (x, a, b) => { for (let y = a; y <= b; y++) c.add(cle(x, y)); }, h = (y, a, b) => { for (let x = a; x <= b; x++) c.add(cle(x, y)); };
    if (r === 'ferme') { v(25, 21, 39); v(26, 21, 39); h(34, 17, 34); h(26, 17, 34); } if (r === 'foret') { h(26, 2, 17); h(34, 2, 17); v(8, 26, 34); } if (r === 'savane') { h(26, 34, 49); h(34, 34, 49); v(43, 26, 34); }
    if (r === 'banquise') { v(26, 10, 21); h(10, 26, 49); v(38, 4, 16); } if (r === 'jungle') { v(25, 10, 21); h(10, 2, 25); v(13, 4, 16); } this.j.chemins = [...c]; }
  bete(e, v = 'normal', age = 1) { return { id: this.j.suite++, nom: NOMS[this.h() * NOMS.length | 0], v, age, mal: 0 }; }
  cree(t, k, x, y) {
    const o = { id: this.j.suite++, t, k, x, y }; if (t === 'enclos') Object.assign(o, { niv: 1, e: null, bouffe: 0, sale: 0, bon: 50, betes: [], pret: 0, prod: 0, bebe: 0, calin: 0 });
    if (t === 'champ') o.p = 0; const b = BATIMENTS[k]; if (t === 'bat' && b.recettes) Object.assign(o, { niv: 1, file: [], sort: {} }); if (t === 'bat' && b.source) Object.assign(o, { niv: 1, p: 0, pret: 0 }); this.j.objets.push(o); return o;
  }
  /* index de la carte, à refaire après chaque construction */
  refait() {
    const j = this.j; this.occupe = new Int32Array(L * H); this.par = new Map(); this.route = new Uint8Array(L * H); for (const c of j.chemins) this.route[c] = 1;
    for (const o of j.objets) { this.par.set(o.id, o); const n = taille(o); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.occupe[cle(o.x + x, o.y + y)] = o.id; }
    /* chemins reliés à l'entrée, et ce qu'on y voit */
    this.relie = new Uint8Array(L * H); const f = [cle(...ENTREE)]; if (this.route[f[0]]) this.relie[f[0]] = 1; for (let i = 0; i < f.length; i++) for (const v of this.voisins(f[i])) if (this.route[v] && !this.relie[v]) { this.relie[v] = 1; f.push(v); }
    this.buts = []; for (const o of j.objets) { if (o.t === 'champ' || o.t === 'deco' && taille(o) < 2) continue; const n = taille(o), a = []; for (let i = 0; i < n; i++) for (const [x, y] of [[o.x + i, o.y - 1], [o.x + i, o.y + n], [o.x - 1, o.y + i], [o.x + n, o.y + i]]) if (x >= 0 && y >= 0 && x < L && y < H && this.relie[cle(x, y)]) a.push(cle(x, y)); o.vu = a.length > 0; if (a.length) this.buts.push({ o, a }); }
    this.compte2(); this.carte = (this.carte || 0) + 1;
  }
  voisins(c) { const x = c % L, y = c / L | 0, r = []; if (x) r.push(c - 1); if (x < L - 1) r.push(c + 1); if (y) r.push(c - L); if (y < H - 1) r.push(c + L); return r; }
  /* plus court trajet ; libre(c) dit si on peut marcher là */
  trajet(de, vers, libre) { if (de === vers) return []; const avant = new Int32Array(L * H).fill(-1), f = [de]; avant[de] = de; for (let i = 0; i < f.length; i++) for (const v of this.voisins(f[i])) if (avant[v] < 0 && (v === vers || libre(v))) { avant[v] = f[i]; if (v === vers) { const r = []; for (let c = v; c !== de; c = avant[c]) r.push(c); return r.reverse(); } f.push(v); } return null; }
  marche(c) { const o = this.par.get(this.occupe[c]); return this.j.regions.includes(regionDe(c % L, c / L | 0)) && (!o || o.t === 'champ'); }
  compte2() {
    const e = {}; let beaute = 0, confort = 0, attrait = 0; this.nb = {}; for (const o of this.j.objets) { if (o.t === 'deco') { beaute += DECOS[o.k][2]; confort += DECOS[o.k][4] || 0; this.nb.deco = (this.nb.deco || 0) + 1; } if (o.t === 'bat') { this.nb[o.k] = (this.nb[o.k] || 0) + 1; if (o.vu) { attrait += BATIMENTS[o.k].attire || 0; confort += BATIMENTS[o.k].confort || 0; } } if (o.t === 'enclos') { this.nb.enclos = (this.nb.enclos || 0) + 1; this.nb['enclos_' + o.k] = (this.nb['enclos_' + o.k] || 0) + 1; } if (o.t === 'champ') this.nb.champ = (this.nb.champ || 0) + 1;
      if (o.t === 'enclos' && o.e && o.betes.length) { (e[o.e] ||= []).push(o); if (o.vu) attrait += this.valeur(o); } }
    this.especes = Object.keys(e).length; this.beaute = beaute; this.confort = Math.min(60, confort); this.attrait = attrait + Math.min(beaute, 40 + this.especes * 12) * .5 + this.especes * 3;
    const encl = this.j.objets.filter((o) => o.t === 'enclos' && o.betes.length); this.humeur = encl.length ? encl.reduce((a, o) => a + o.bon, 0) / encl.length : 0;
    this.etoiles = Math.max(.5, Math.min(5, .5 + this.especes / 21 * 2 + this.humeur / 100 * (.5 + Math.min(1, this.especes / 6)) + Math.min(.5, beaute / 200) + this.confort / 120));
  }
  valeur(o) { let s = 0; o.betes.forEach((b, i) => { s += (i ? .35 : 1) * VARIANTES[b.v].x * (b.age < 1 ? 1.3 : 1); }); return ESPECES[o.e].attrait * s * (.25 + .75 * o.bon / 100); }

  /* ---- argent, stock, compteurs */
  dit(t, d = {}) { this.evenements.push({ t, ...d }); if (this.evenements.length > 80) this.evenements.shift(); }
  gagne(n, o) { n = Math.round(n * (o && this.j.fete > 0 ? 2 : 1)); this.j.pieces += n; this.j.jour.gains += n; this.compte('gains', n); if (o) this.dit('piece', { n, ...o }); return n; }
  paie(n) { if (this.j.pieces < n) return `Il te manque ${n - this.j.pieces} pièces.`; this.j.pieces -= n; return ''; }
  donneXp(n) { const j = this.j; j.xp += n; while (j.xp >= xpPour(j.niv)) { j.xp -= xpPour(j.niv); j.niv++; const g = 20 + j.niv * 15; j.pieces += g; j.coeurs += 2; this.dit('niveau', { niv: j.niv, g }); } }
  compte(k, n = 1) { this.j.stat[k] = (this.j.stat[k] || 0) + n; }
  total() { let s = 0; for (const k in this.j.stock) s += this.j.stock[k]; return s; }
  place() { return grange(this.j.grange) - this.total(); }
  range(k, n) { const m = Math.min(n, Math.max(0, this.place())); if (m) this.j.stock[k] = (this.j.stock[k] || 0) + m; if (m < n) this.dit('plein'); return m; }
  retire(k, n) { if ((this.j.stock[k] || 0) < n) return false; this.j.stock[k] -= n; if (!this.j.stock[k]) delete this.j.stock[k]; return true; }
  valeurCompteur(k) { const j = this.j; if (k === 'niveau') return j.niv; if (k === 'region') return j.regions.length; if (k === 'album') return this.album(); if (k === 'journee') return Math.max(j.jour.visiteurs, j.stat.record || 0);
    if (k.startsWith('especes.')) return new Set(j.objets.filter((o) => o.t === 'enclos' && o.k === k.slice(8) && o.betes.length).map((o) => o.e)).size; if (k.startsWith('pose.')) { const q = k.slice(5); if (q === 'enclos') return (this.nb.enclos || 0) - 1; if (q === 'deco') return Math.max(0, j.stat[k] || 0); return j.objets.some((o) => o.k === q) ? 1 : 0; } return j.stat[k] || 0; }
  album() { return Object.values(this.j.album).reduce((a, x) => a + Object.keys(x).length, 0); }
  mission() { const n = this.j.mission, m = MISSIONS[n]; if (!m) return null; const v = Math.min(m[2], this.valeurCompteur(m[1])); return { n, texte: m[0], fait: v, sur: m[2], dit: m[3], pieces: Math.round(20 + 3.5 * n ** 1.9), coeurs: 1 + (n / 6 | 0), xp: 6 + n * 7, fini: v >= m[2] }; }
  valideMission() { const m = this.mission(); if (!m?.fini) return 'Pas encore fini.'; this.j.mission++; this.j.coeurs += m.coeurs; this.gagne(m.pieces); this.donneXp(m.xp); this.dit('mission', m); return ''; }

  /* fête au zoo : payée en cœurs, tout rapporte double et les visiteurs accourent */
  prixFete() { return 12 + this.j.niv * 3; }
  fete() { const p = this.prixFete(); if (this.j.niv < 4) return 'Il faut être niveau 4.'; if (this.j.fete > 0) return 'La fête bat déjà son plein.'; if (this.j.coeurs < p) return `Il faut ${p} cœurs.`; this.j.coeurs -= p; this.j.fete = 75; this.compte('fete'); this.dit('fete'); return ''; }

  /* ---- construire */
  prix(t, k) { const nb = (q) => this.nb[q] || 0; if (t === 'enclos') return Math.round(ENCLOS.prix[k] * 1.45 ** Math.max(0, nb('enclos_' + k) - (k === 'ferme' ? 1 : 0))); if (t === 'champ') return Math.round(4 + Math.max(0, nb('champ') - 8) * 1.6); if (t === 'chemin') return 2; if (t === 'deco') return DECOS[k][1]; return Math.round(BATIMENTS[k].prix * 1.6 ** nb(k)); }
  peut(t, k, x, y, sauf = 0) {
    const n = t === 'chemin' ? 1 : taille({ t, k }), r = regionDe(x, y); if (x < 0 || y < 0 || x + n > L || y + n > H) return 'Hors du terrain.';
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const c = cle(x + a, y + b), q = regionDe(x + a, y + b); if (!this.j.regions.includes(q)) return 'Ce terrain n’est pas encore à toi.'; if (t === 'enclos' && q !== k) return `Cet enclos va dans une autre région : ${REGIONS[k].nom.toLowerCase()}.`; if (this.occupe[c] && this.occupe[c] !== sauf) return 'La place est prise.'; if (this.route[c]) return 'Il y a un chemin ici.'; } return r ? '' : '';
  }
  pose(t, k, x, y) {
    const b = t === 'bat' && BATIMENTS[k]; if (b && b.niv > this.j.niv || t === 'deco' && DECOS[k][3] > this.j.niv) return 'Pas encore débloqué.'; const non = this.peut(t, k, x, y) || this.paie(this.prix(t, k)); if (non) return non;
    if (t === 'chemin') { this.j.chemins.push(cle(x, y)); this.refait(); return ''; } const o = this.cree(t, t === 'champ' ? null : k, x, y); this.refait(); if (t === 'deco') this.compte('pose.deco'); if (t !== 'champ') this.donneXp(t === 'deco' ? 1 + DECOS[k][2] / 2 | 0 : t === 'enclos' ? 10 + ENCLOS.prix[k] / 60 | 0 : 10 + b.prix / 40 | 0); this.dit('pose', { x: o.x + taille(o) / 2, y: o.y + taille(o) / 2, o: o.id }); return '';
  }
  deplace(id, x, y) { const o = this.par.get(id); if (!o) return 'Introuvable.'; const non = this.peut(o.t, o.k, x, y, id); if (non) return non; o.x = x; o.y = y; this.refait(); return ''; }
  enleve(id) { const o = this.par.get(id); if (!o) return 'Introuvable.'; if (BATIMENTS[o.k]?.unique) return 'On en a besoin, déplace-le plutôt.'; if (o.betes?.length) return 'Il y a encore des animaux dedans.'; const k = o.t === 'champ' ? 2 : Math.round((o.t === 'enclos' ? ENCLOS.prix[o.k] : o.t === 'deco' ? DECOS[o.k][1] : BATIMENTS[o.k].prix) * .5); this.j.objets = this.j.objets.filter((q) => q !== o); this.j.pieces += k; this.refait(); this.dit('piece', { n: k, x: o.x + .5, y: o.y + .5 }); return ''; }
  effaceChemin(x, y) { const c = cle(x, y); if (!this.route[c]) return ''; if (y === H - 1 && (x === 25 || x === 26)) return 'C’est l’entrée du zoo.'; this.j.chemins = this.j.chemins.filter((q) => q !== c); this.j.pieces += 1; this.refait(); return ''; }
  ouvre(r) { const R = REGIONS[r]; if (this.j.regions.includes(r)) return 'Déjà à toi.'; if (this.j.niv < R.niv) return `Il faut être niveau ${R.niv}.`; const non = this.paie(R.prix); if (non) return non; this.j.regions.push(r); this.trace(r); this.refait(); this.donneXp(30 + R.niv * 14); this.dit('region', { r }); return ''; }

  /* ---- cultures */
  seme(id, k) { const o = this.par.get(id); if (o?.t !== 'champ' || o.k) return 'Cette case est prise.'; if (CULTURES[k].niv > this.j.niv) return 'Pas encore débloqué.'; const non = this.paie(CULTURES[k].cout); if (non) return non; o.k = k; o.p = 0; this.compte('seme'); return ''; }
  recolte(id) { const o = this.par.get(id); if (o?.t !== 'champ' || !o.k || o.p < 1) return 'Pas encore mûr.'; const n = 3 + (this.saison() === 2 ? 1 : 0); if (this.place() < 1) { this.dit('plein'); return 'La grange est pleine.'; } const k = o.k, m = this.range(k, n); o.k = null; o.p = 0; this.compte('recolte'); this.compte('recolte.' + k); this.donneXp(CULTURES[k].xp); this.dit('objet', { k, n: m, x: o.x + .5, y: o.y + .5 }); return ''; }
  engraisse(id) { const o = this.par.get(id); if (o?.t !== 'champ' || !o.k || o.p >= 1) return 'Rien à faire pousser ici.'; if (!this.retire('engrais', 1)) return 'Plus d’engrais. Nettoie les enclos.'; o.p = Math.min(1, o.p + .5); this.dit('pousse', { x: o.x + .5, y: o.y + .5 }); return ''; }

  /* ---- animaux */
  auge(o) { return 10 + o.niv * 6; }
  places(o) { return ENCLOS.places[o.niv - 1]; }
  achete(id, e) { const o = this.par.get(id), E = ESPECES[e]; if (o?.t !== 'enclos' || E.r !== o.k && E.r !== '*') return 'Cet animal ne vit pas ici.'; if (o.e && o.e !== e && o.betes.length) return 'Une seule espèce par enclos.'; if (E.niv > this.j.niv) return `Il faut être niveau ${E.niv}.`; if (o.betes.length + (o.bebe > 0 ? 1 : 0) >= this.places(o)) return 'L’enclos est plein.'; const non = this.paie(this.prixBete(o, e)); if (non) return non; if (o.e !== e) { o.e = e; o.bouffe = 0; o.pret = 0; o.bon = 55; } const b = this.bete(e); o.betes.push(b); this.note(e, 'normal'); this.compte('achat.' + e); this.donneXp(5 + E.niv * 3); this.compte2(); this.dit('arrive', { o: id, b: b.id, nom: b.nom }); return ''; }
  prixBete(o, e) { return Math.round(ESPECES[e].prix * (1 + .3 * (o.e === e ? o.betes.length : 0))); }
  note(e, v) { const a = this.j.album[e] ||= {}, neuf = !a[v]; a[v] = (a[v] || 0) + 1; if (neuf) { this.dit('album', { e, v }); if (v !== 'normal') this.j.coeurs += 5; } return neuf; }
  aliment(o) { return ESPECES[o.e]?.mange.find((k) => this.j.stock[k] > 0); }
  nourris(id, k) { const o = this.par.get(id); if (!o?.e) return 'L’enclos est vide.'; k ||= this.aliment(o); const E = ESPECES[o.e]; if (!k || !E.mange.includes(k)) return `Il faut : ${E.mange.map((q) => OBJETS[q][0].toLowerCase()).join(' ou ')}.`; const n = Math.min(this.auge(o) - Math.ceil(o.bouffe), this.j.stock[k] || 0); if (n < 1) return this.j.stock[k] ? 'La mangeoire est pleine.' : `Plus de ${OBJETS[k][0].toLowerCase()}.`; this.retire(k, n); o.bouffe += n; this.compte('nourri'); this.donneXp(1 + n / 5 | 0); this.dit('nourri', { o: id, k, n }); return ''; }
  nettoie(id) { const o = this.par.get(id); if (!o?.sale) return 'C’est déjà propre.'; const n = o.sale; o.sale = 0; this.compte('crotte', n); this.donneXp(Math.ceil(n / 2)); const a = Math.ceil(n / 2); if (this.place() > 0) this.range('engrais', a); this.dit('propre', { o: id, n: a }); return ''; }
  ramasse(id) { const o = this.par.get(id); if (!o?.pret) return 'Rien à ramasser.'; if (this.place() < 1) { this.dit('plein'); return 'La grange est pleine.'; }
    if (o.t === 'bat') { const k = BATIMENTS[o.k].source[0], m = this.range(k, o.pret); o.pret -= m; this.compte('ramasse.' + k); this.donneXp(Math.ceil(m / 2)); this.dit('objet', { k, n: m, x: o.x + taille(o) / 2, y: o.y + taille(o) / 2 }); return ''; }
    const k = ESPECES[o.e].donne[0]; if (k === 'surprise') { const n = o.pret; o.pret = 0; for (let i = 0; i < n; i++) { const l = Object.keys(OBJETS).filter((q) => q !== 'engrais' && this.connu(q)), q = l[this.h() * l.length | 0]; if (this.h() < .25) this.gagne(30 + this.j.niv * 6, { x: o.x + 2, y: o.y + 2 }); else this.dit('objet', { k: q, n: this.range(q, 1), x: o.x + 2, y: o.y + 2 }); } this.compte('ramasse.surprise'); this.donneXp(3 * n); return ''; }
    const m = this.range(k, o.pret); o.pret -= m; this.compte('ramasse.' + k); this.donneXp(m * 2); this.dit('objet', { k, n: m, x: o.x + 2, y: o.y + 2 }); return ''; }
  caresse(id, bid) { const o = this.par.get(id), b = o?.betes?.find((q) => q.id === bid); if (!b) return ''; if ((b.calin || 0) > this.j.temps) return 'Laisse-le souffler un peu.'; b.calin = this.j.temps + 45; o.calin = Math.min(15, o.calin + 5); this.j.coeurs += 1; this.compte('calin'); this.donneXp(1); this.dit('coeur', { o: id, b: bid }); return ''; }
  soigne(id) { const o = this.par.get(id), b = o?.betes?.find((q) => q.mal); if (!b) return 'Personne n’est malade.'; const p = this.nb.veto ? 0 : 8 + this.j.niv * 4, non = this.paie(p); if (non) return non; b.mal = 0; this.donneXp(4); this.dit('soigne', { o: id, nom: b.nom }); return ''; }
  prixBebe(o) { return 3 + ESPECES[o.e].niv; }
  peutBebe(o) { if (!o.e) return 'L’enclos est vide.'; if (o.bebe > 0) return 'Un bébé arrive déjà.'; if (o.betes.filter((b) => b.age >= 1).length < 2) return 'Il faut deux adultes.'; if (o.betes.length >= this.places(o)) return 'L’enclos est plein.'; if (o.bon < 60) return 'Ils doivent être heureux à 60 %.'; if (this.j.coeurs < this.prixBebe(o)) return `Il faut ${this.prixBebe(o)} cœurs.`; return ''; }
  bebe(id) { const o = this.par.get(id), non = o ? this.peutBebe(o) : 'Introuvable.'; if (non) return non; this.j.coeurs -= this.prixBebe(o); o.bebe = o.dureeBebe = 20 + ESPECES[o.e].niv * 2.5; this.dit('amour', { o: id }); return ''; }
  nait(o) {
    const parents = o.betes.filter((b) => b.age >= 1), lot = (o.bon >= 90 ? 1.5 : 1) * (this.nb.reserve ? 2 : 1); let v = 'normal', t = this.h(); for (const k of ['or', 'neon', 'nuit', 'pastel']) { const c = VARIANTES[k].chance * lot + (parents.some((b) => b.v === k) ? .12 : 0); if (t < c) { v = k; break; } t -= c; }
    const b = this.bete(o.e, v, 0); o.betes.push(b); this.note(o.e, v); this.compte('naissance'); this.j.jour.naissances++; if (v !== 'normal') this.compte('rare'); if (v === 'or') this.compte('dore'); this.donneXp(10 + ESPECES[o.e].niv * 4); this.compte2(); this.dit('naissance', { o: o.id, b: b.id, e: o.e, v, nom: b.nom });
  }
  prixDepart(o, b) { return Math.round(ESPECES[o.e].prix * .55 * VARIANTES[b.v].x * (b.age < 1 ? .5 : 1) * (this.nb.reserve ? 2 : 1)); }
  libere(id, bid) { const o = this.par.get(id), i = o?.betes?.findIndex((q) => q.id === bid) ?? -1; if (i < 0) return 'Introuvable.'; const b = o.betes[i], g = this.prixDepart(o, b); o.betes.splice(i, 1); this.gagne(g, { x: o.x + 2, y: o.y + 2 }); this.compte('libere'); this.donneXp(4 + ESPECES[o.e].niv); if (!o.betes.length) { o.e = null; o.pret = 0; o.bouffe = 0; o.sale = 0; } this.compte2(); return ''; }
  renomme(id, bid, nom) { const b = this.par.get(id)?.betes?.find((q) => q.id === bid); nom = String(nom).trim().slice(0, 16); if (b && nom) b.nom = nom; }
  prixMonte(o) { if (o.t === 'enclos') return o.niv < 4 ? Math.round(ENCLOS.prix[o.k] * ENCLOS.monte[o.niv - 1]) : 0; return o.niv < 3 ? Math.round(BATIMENTS[o.k].prix * (o.niv === 1 ? 2.5 : 8)) : 0; }
  monte(id) { const o = this.par.get(id), p = o?.niv && this.prixMonte(o); if (!p) return 'Déjà au maximum.'; const non = this.paie(p); if (non) return non; o.niv++; this.donneXp(8 + p / 50 | 0); this.dit('monte', { o: id }); return ''; }

  /* ---- ateliers, vente, commandes */
  connu(k) { const n = this.j.niv; if (CULTURES[k]) return CULTURES[k].niv <= n; for (const e in ESPECES) if (ESPECES[e].donne?.[0] === k) return !!this.j.stat['achat.' + e] || e === 'mouton'; for (const b in BATIMENTS) { const B = BATIMENTS[b]; if (B.source?.[0] === k) return !!this.nb[b]; if (B.recettes?.[k]) return B.recettes[k][3] <= n && !!this.nb[b] && Object.keys(B.recettes[k][0]).every((q) => this.connu(q)); } return false; }
  files(o) { return 2 + o.niv * 2; }
  duree(o, r) { return BATIMENTS[o.k].recettes[r][1] / (1 + .5 * (o.niv - 1)); }
  fabrique(id, r) { const o = this.par.get(id), R = BATIMENTS[o?.k]?.recettes?.[r]; if (!R) return 'Introuvable.'; if (R[3] > this.j.niv) return `Il faut être niveau ${R[3]}.`; if (o.file.length >= this.files(o)) return 'La file est pleine.'; for (const k in R[0]) if ((this.j.stock[k] || 0) < R[0][k]) return `Il manque : ${OBJETS[k][0].toLowerCase()}.`; for (const k in R[0]) this.retire(k, R[0][k]); o.file.push({ r, t: 0 }); return ''; }
  recupere(id) { const o = this.par.get(id); if (!o?.sort || !Object.keys(o.sort).length) return 'Rien de prêt.'; if (this.place() < 1) { this.dit('plein'); return 'La grange est pleine.'; } for (const k in o.sort) { const m = this.range(k, o.sort[k]); o.sort[k] -= m; if (m) { this.compte('fabrique.' + k, m); this.donneXp(Math.ceil(OBJETS[k][1] * m / 8)); this.dit('objet', { k, n: m, x: o.x + 1, y: o.y + 1 }); } if (!o.sort[k]) delete o.sort[k]; } return ''; }
  vend(k, n) { n = Math.min(n, this.j.stock[k] || 0); if (n < 1) return 'Tu n’en as plus.'; this.retire(k, n); this.gagne(OBJETS[k][1] * n * .8); this.dit('vendu', { k, n }); return ''; }
  agrandit() { const non = this.paie(prixGrange(this.j.grange)); if (non) return non; this.j.grange++; this.donneXp(6 + this.j.grange * 5); const o = this.j.objets.find((q) => q.k === 'grange'); this.dit('monte', { o: o.id }); return ''; }
  nouvelleCommande() {
    const l = Object.keys(OBJETS).filter((k) => k !== 'engrais' && this.connu(k)), j = this.j, n = 1 + (j.niv > 2) * (this.h() * 2 | 0) + (j.niv > 9) * (this.h() * 2 | 0), d = {}; let v = 0, essais = 0;
    while (Object.keys(d).length < Math.min(n, l.length) && essais++ < 30) { const k = this.h() < .55 ? l[l.length - 1 - (this.h() * Math.min(6, l.length) | 0)] : l[this.h() * l.length | 0]; if (d[k]) continue; const c = !!CULTURES[k], q = Math.max(1, Math.round((c ? 3 + this.h() * 5 : 1 + this.h() * 2) * (1 + j.niv / 22))); d[k] = q; v += q * OBJETS[k][1]; }
    const qui = ['La boulangère', 'Le maire', 'Mamie Josette', 'Le camping', 'La cantine', 'Le facteur', 'L’école', 'Le club de foot', 'La fanfare', 'Tonton Régis', 'Le garagiste', 'La mairie d’à côté'][this.h() * 12 | 0];
    return { qui, d, pieces: Math.round((v * 1.7 + 8) * (1 + .1 * Object.keys(d).length)), xp: Math.round(5 + v ** .72 * .9), coeurs: this.h() < .3 ? 1 : 0, attend: 0 };
  }
  peutLivrer(c) { return !c.attend && Object.keys(c.d).every((k) => (this.j.stock[k] || 0) >= c.d[k]); }
  livre(i) { const c = this.j.commandes[i]; if (!c || !this.peutLivrer(c)) return 'Il manque des choses.'; for (const k in c.d) this.retire(k, c.d[k]); const o = this.j.objets.find((q) => q.k === 'camion'); this.gagne(c.pieces, { x: o.x + 1, y: o.y + 1 }); this.j.coeurs += c.coeurs; this.donneXp(c.xp); this.compte('commande'); this.dit('livre'); this.j.commandes[i] = { attend: 6 }; return ''; }
  refuse(i) { if (this.j.commandes[i]?.d) this.j.commandes[i] = { attend: 18 }; return ''; }
  engage(r) { const E = EQUIPE[r], n = this.j.equipe[r] || 0; if (E.niv > this.j.niv) return `Il faut être niveau ${E.niv}.`; if (n >= 3) return 'Déjà au maximum.'; const non = this.paie(E.prix[n]); if (non) return non; this.j.equipe[r] = n + 1; this.compte('engage'); this.donneXp(15 + n * 30); this.dit('engage', { r }); return ''; }

  /* ---- le temps qui passe */
  saison() { return Math.floor(this.j.temps / JOUR / 2) % 4; }
  heure() { return this.j.temps / JOUR % 1; }   // 0 : lever du jour ; nuit de 0,78 à 1
  nuit() { const h = this.heure(); return h > .8 ? Math.min(1, (h - .8) / .05, (1 - h) / .05) : 0; }
  pas(dt) {
    const j = this.j, avant = Math.floor(j.temps / JOUR); j.temps += dt; j.fete = Math.max(0, j.fete - dt); const S = this.saison(), pluie = j.meteo === 'pluie';
    if (Math.floor(j.temps / JOUR) !== avant) { j.stat.record = Math.max(j.stat.record || 0, j.jour.visiteurs); this.dit('jour', { n: avant + 1, ...j.jour, etoiles: this.etoiles, saison: S }); j.jour = { gains: 0, visiteurs: 0, naissances: 0 }; }
    if ((j.change -= dt) <= 0) { j.meteo = pluie || this.h() < .68 ? 'soleil' : 'pluie'; j.change = j.meteo === 'pluie' ? 35 + this.h() * 30 : 90 + this.h() * 130; this.dit('meteo', { m: j.meteo, saison: S }); }
    const croit = dt * (S === 0 ? 1.25 : 1) * (pluie ? 1.6 : 1);
    for (const o of j.objets) if (o.t === 'champ') { if (o.k && o.p < 1) o.p = Math.min(1, o.p + croit / CULTURES[o.k].duree); } else if (o.t === 'enclos') this.vitEnclos(o, dt); else if (o.file?.length) { const f = o.file[0]; f.t += dt; if (f.t >= this.duree(o, f.r)) { o.file.shift(); o.sort[f.r] = (o.sort[f.r] || 0) + BATIMENTS[o.k].recettes[f.r][2]; this.dit('pret', { o: o.id }); } } else if (o.t === 'bat' && BATIMENTS[o.k].source) { const [, d, m] = BATIMENTS[o.k].source; if (o.pret < m * o.niv) { o.p += dt * (1 + .6 * (o.niv - 1)) / d; if (o.p >= 1) { o.p = 0; o.pret++; } } }
    const nc = Math.min(6, 2 + (j.niv / 3 | 0)); while (j.commandes.length < nc) j.commandes.push(this.nouvelleCommande()); for (let i = 0; i < nc; i++) { const c = j.commandes[i]; if (c.attend && (c.attend -= dt) <= 0) { j.commandes[i] = this.nouvelleCommande(); this.dit('commande'); } }
    if ((this.relache = (this.relache || 0) - dt) <= 0) { this.relache = 1; this.compte2(); }
    this.visiteurs(dt); this.equipe(dt); this.vitTitou(dt);
  }
  vitEnclos(o, dt) {
    if (!o.e) return; const n = o.betes.length, E = ESPECES[o.e]; let mal = 0; o.bouffe = Math.max(0, o.bouffe - n * dt / 85);
    if (o.sale < 6 && o.bouffe > 0 && this.h() < n * dt / 150) o.sale++;
    for (const b of o.betes) { if (b.age < 1) { b.age = Math.min(1, b.age + dt / (70 + E.niv * 6)); if (b.age >= 1) this.dit('grandit', { o: o.id, nom: b.nom }); } if (b.mal) { mal++; if (this.nb.veto && (b.mal += dt) > 12) { b.mal = 0; this.dit('soigne', { o: o.id, nom: b.nom }); } } else if (this.j.niv > 3 && this.h() < dt / 1500 * (o.sale > 3 ? 2.5 : 1)) { b.mal = 1; this.dit('malade', { o: o.id, nom: b.nom }); } }
    o.calin = Math.max(0, o.calin - dt / 25); const but = Math.min(100, (o.bouffe > 0 ? 42 : 0) + 24 * (1 - o.sale / 6) + 10 + o.niv * 4 + (n > 1 ? 8 : 0) + o.calin - (mal ? 25 : 0)); o.bon += Math.max(-dt * 1.2, Math.min(dt * 2.5, but - o.bon));
    if (o.bebe > 0 && (o.bebe -= dt) <= 0) { o.bebe = 0; this.nait(o); }
    if (E.donne && o.bouffe > 0) { const a = o.betes.reduce((s, b) => s + (b.age >= 1 ? 1 : 0), 0), max = 4 + o.niv * 3; if (o.pret < max && (o.prod += a * dt * (.5 + o.bon / 200) / E.donne[1]) >= 1) { o.prod = 0; o.pret++; } }
  }
  /* déplacement commun : suit une liste de cases, rend vrai à l'arrivée */
  avance(p, d) { p.ax = p.x; p.ay = p.y; while (d > 0 && p.route.length) { const c = p.route[0], tx = c % L + .5 + (p.dx || 0), ty = (c / L | 0) + .5 + (p.dy || 0), l = Math.hypot(tx - p.x, ty - p.y); if (l <= d) { p.x = tx; p.y = ty; p.route.shift(); d -= l; } else { p.sx = (tx - p.x) / l; p.sy = (ty - p.y) / l; p.x += p.sx * d; p.y += p.sy * d; d = 0; } } return !p.route.length; }
  case(p) { return cle(Math.max(0, Math.min(L - 1, Math.floor(p.x))), Math.max(0, Math.min(H - 1, Math.floor(p.y)))); }
  debitMax() { const S = this.saison(); return Math.min(46, (this.j.fete > 0 ? 1.6 : 1) * (3 + Math.sqrt(this.attrait) * 1.35) * (S === 1 ? 1.2 : 1) * (this.j.meteo === 'pluie' ? .7 : 1) * (this.nuit() > .3 ? .3 : 1) * (1 + this.confort / 200)); }   // par minute
  billet() { return Math.round(3 + this.attrait ** .62 * .45); }
  visiteurs(dt) {
    const S = this.saison(); if (this.relie[cle(...ENTREE)] && this.gens.length < 48 && (this.arrivee += this.debitMax() * dt / 60) >= 1) {
      this.arrivee = 0; const g = { id: this.j.suite++, q: this.h() * 8 | 0, x: 25.5 + this.h(), y: 41.5, route: [cle(25 + (this.h() * 2 | 0), H - 1)], dx: (this.h() - .5) * .6, dy: (this.h() - .5) * .6, reste: 3 + (this.h() * 3 | 0) + (this.confort / 25 | 0), vus: [], t: 0, v: .9 + this.h() * .4 }; g.ax = g.x; g.ay = g.y; this.gens.push(g); this.gagne(this.billet()); this.j.jour.visiteurs++; this.compte('visiteurs'); }
    for (const g of this.gens) {
      if (g.t > 0) { g.ax = g.x; g.ay = g.y; if ((g.t -= dt) > 0) continue; this.profite(g, S); } if (!this.avance(g, g.v * dt)) continue;
      if (g.part) { g.fin = true; continue; } if (g.but) { const o = this.par.get(g.but); g.but = 0; if (o) { g.voit = o.id; g.t = 2.5 + this.h() * 3; const n = taille(o); g.sx = o.x + n / 2 - g.x; g.sy = o.y + n / 2 - g.y; continue; } }
      const c = this.case(g); if (g.reste-- > 0 && this.route[c]) {
        const l = this.buts.filter(({ o }) => !g.vus.includes(o.id) && (o.t === 'enclos' ? o.betes.length : BATIMENTS[o.k]?.attire || o.t === 'deco')); if (l.length) { const poids = l.map(({ o, a }) => { const d = Math.abs(a[0] % L - g.x) + Math.abs((a[0] / L | 0) - g.y); return (o.t === 'enclos' ? 10 + this.valeur(o) : o.k === 'boutique' ? 25 : 14) / (6 + d); }); let t = this.h() * poids.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (t -= poids[i]) > 0) i++; const { o, a } = l[i], r = this.trajet(c, a[this.h() * a.length | 0], (q) => this.route[q]); g.vus.push(o.id); if (r) { g.route = r; g.but = o.id; continue; } } }
      g.part = true; const r = this.route[c] && this.trajet(c, cle(25 + (g.id & 1), H - 1), (q) => this.route[q]); g.route = r || []; if (!r && this.case(g) !== cle(25, H - 1)) g.fin = true;
    }
    if (this.gens.some((g) => g.fin)) this.gens = this.gens.filter((g) => !g.fin);
    if (!this.envie && this.gens.length > 3 && (this.dEnvie = (this.dEnvie ?? 30) - dt) <= 0) { const l = Object.keys(OBJETS).filter((k) => this.j.stock[k] > 0 && !CULTURES[k] && !['engrais', 'farine', 'croquettes'].includes(k)), g = this.gens.filter((q) => !q.part && q.y < H)[0]; this.dEnvie = 22 + this.h() * 25; if (l.length && g) { g.veut = l[this.h() * l.length | 0]; this.envie = g; g.jusque = this.j.temps + 25; } }
    if (this.envie && (this.envie.fin || this.j.temps > this.envie.jusque)) { this.envie.veut = null; this.envie = null; }
  }
  /* un visiteur touché alors qu'il réclame quelque chose : payé deux fois et demie */
  sert(gid) { const g = this.envie; if (!g || g.id !== gid) return ''; if (!this.retire(g.veut, 1)) return 'Tu n’en as plus.'; this.gagne(OBJETS[g.veut][1] * 2.5, { x: g.x, y: g.y }); this.j.coeurs++; this.compte('envie'); this.donneXp(5); g.veut = null; this.envie = null; this.dit('merci', { g: gid }); return ''; }
  profite(g, S) {
    const o = this.par.get(g.voit); g.voit = 0; if (!o) return; const k = S === 3 ? 1.2 : 1;
    if (o.t === 'enclos' && o.betes.length) { const v = this.valeur(o); this.gagne(Math.max(1, (1 + v ** .9 * .32) * k), { x: g.x, y: g.y, petit: 1 }); if (this.h() < o.bon / 100 * .09) { this.j.coeurs++; this.dit('coeur', { x: g.x, y: g.y }); } if (this.h() < .35) this.donneXp(1); }
    else if (o.k === 'boutique') { for (let i = 0; i < 2; i++) { const l = Object.keys(this.j.stock).filter((q) => this.enVente(q) && this.j.stock[q] > this.reserve(q)); if (!l.length) return; const q = l[this.h() * l.length | 0]; this.retire(q, 1); this.compte('vente'); this.donneXp(1 + OBJETS[q][1] / 30 | 0); this.gagne(OBJETS[q][1] * 1.35 * k, { x: g.x, y: g.y, k: q }); if (this.h() > .3 + this.confort / 150) return; } }
    else if (o.t === 'bat' && BATIMENTS[o.k].billet) this.gagne(BATIMENTS[o.k].billet * k, { x: g.x, y: g.y, petit: 1 });
  }
  /* la boutique garde de côté ce que les commandes demandent */
  reserve(k) { return this.j.commandes.reduce((a, c) => a + (c.d?.[k] || 0), 0); }
  /* par défaut, la boutique vend ce qui sort des ateliers et des animaux, pas ce qui se mange */
  enVente(k) { return this.j.ventes[k] ?? (!CULTURES[k] && !['engrais', 'farine', 'croquettes', 'poisson', 'miel'].includes(k)); }

  /* ---- l'équipe */
  equipe(dt) {
    for (const r in this.j.equipe) { const niv = this.j.equipe[r]; let a = this.agents.find((q) => q.r === r); if (!a) { a = { r, x: 22.5, y: 38.5, ax: 22.5, ay: 38.5, route: [], t: 1 }; this.agents.push(a); }
      const v = [2.4, 3.2, 4.2][niv - 1]; if (a.pause > 0) { a.pause -= dt; a.ax = a.x; a.ay = a.y; continue; } if (!this.avance(a, v * dt)) continue;
      if (a.cible) { const o = this.par.get(a.cible); a.cible = 0; if (o) this.travaille(a, o, niv); a.pause = [.9, .5, .25][niv - 1]; continue; }
      if ((a.t -= dt) > 0) continue; a.t = .6; let mieux = null, dm = 1e9; for (const o of this.j.objets) { if (!this.utile(r, o, niv) || this.agents.some((q) => q !== a && q.cible === o.id)) continue; const d = Math.abs(o.x - a.x) + Math.abs(o.y - a.y); if (d < dm) { dm = d; mieux = o; } }
      if (mieux) { const n = taille(mieux), de = this.case(a); let but = -1, d2 = 1e9; if (n === 1) but = cle(mieux.x, mieux.y); else for (let i = 0; i < n; i++) for (const [x, y] of [[mieux.x + i, mieux.y - 1], [mieux.x + i, mieux.y + n], [mieux.x - 1, mieux.y + i], [mieux.x + n, mieux.y + i]]) if (x >= 0 && y >= 0 && x < L && y < H && this.marche(cle(x, y))) { const d = Math.abs(x - a.x) + Math.abs(y - a.y); if (d < d2) { d2 = d; but = cle(x, y); } } const t = but < 0 ? null : this.trajet(de, but, (c) => this.marche(c)); a.cible = mieux.id; if (t) a.route = t; else if (!this.marche(de)) { a.x = 25.5; a.y = 36.5; a.cible = 0; } }
    }
  }
  utile(r, o, niv) { if (r === 'jardinier') return o.t === 'champ' && (o.k ? o.p >= 1 && this.place() > 2 : !!o.der && this.j.pieces > 60); if (o.t !== 'enclos' || !o.e) return r === 'soigneur' && niv > 1 && o.t === 'bat' && BATIMENTS[o.k].source && o.pret >= 4 && this.place() > 4; if (r === 'balayeur') return o.sale > 1; return o.bouffe < this.auge(o) * .4 && !!this.aliment(o) || niv > 1 && o.pret > 1 && this.place() > 4; }
  travaille(a, o, niv) { if (a.r === 'jardinier') { if (o.t !== 'champ') return; const k = o.k || o.der; if (o.k && o.p >= 1) this.recolte(o.id); if (!o.k && k) this.seme(o.id, k); o.der = k; } else if (a.r === 'balayeur') this.nettoie(o.id); else { if (o.t === 'enclos' && o.bouffe < this.auge(o) * .5) this.nourris(o.id); if (niv > 1 && o.pret) this.ramasse(o.id); } }

  /* ---- Titou, dit Sale gosse : se promène, et fait une bêtise de temps en temps */
  vitTitou(dt) {
    const t = this.titou, j = this.j; if (t.etat === 'dort') { t.ax = t.x; t.ay = t.y; if ((t.t -= dt) <= 0) t.etat = 'balade'; return; }
    const fini = this.avance(t, (t.etat === 'vol' ? 2.3 : 1.1) * dt);
    if (t.etat === 'vol') { if ((t.t -= dt) <= 0) { this.dit('titou', { quoi: 'gagne', k: t.k, n: t.n }); t.etat = 'balade'; t.k = null; t.t = 2; return; } } else if (t.etat === 'cadeau') { t.ax = t.x; t.ay = t.y; if ((t.t -= dt) <= 0) t.etat = 'balade'; return; }
    if ((j.titou -= dt) <= 0 && t.etat === 'balade') {
      j.titou = 70 + this.h() * 60; const l = Object.keys(j.stock).filter((k) => j.stock[k] >= 3 && k !== 'engrais'), d = this.h(), evade = j.niv > 3 && j.objets.filter((o) => o.t === 'enclos' && o.betes.length > 1 && !o.fugue);
      if (d < .5 && l.length) { const k = l[this.h() * l.length | 0], n = Math.min(5, Math.ceil(j.stock[k] * .25)); this.retire(k, n); Object.assign(t, { etat: 'vol', k, n, t: 26, touches: 0 }); this.dit('titou', { quoi: 'vol', k, n }); }
      else if (d < .72 || !evade?.length) { Object.assign(t, { etat: 'cadeau', t: 22, route: [] }); this.dit('titou', { quoi: 'cadeau' }); }
      else { const o = evade[this.h() * evade.length | 0]; const a = this.buts.find((q) => q.o === o); if (a) { const c = a.a[this.h() * a.a.length | 0]; this.fugue = { o: o.id, b: o.betes[0].id, x: c % L + .5, y: (c / L | 0) + .5, ax: 0, ay: 0, route: [], t: 40 }; this.fugue.ax = this.fugue.x; this.fugue.ay = this.fugue.y; o.fugue = o.betes[0].id; this.dit('titou', { quoi: 'fugue', o: o.id, nom: o.betes[0].nom, e: o.e }); } }
    }
    if (fini && (t.pause = (t.pause || 0) - dt) <= 0) { t.pause = t.etat === 'vol' ? 0 : 1.5 + this.h() * 4; const de = this.case(t), x = Math.floor(t.x + (this.h() - .5) * 14), y = Math.floor(t.y + (this.h() - .5) * 14); if (x >= 0 && y >= 0 && x < L && y < H && this.marche(cle(x, y))) t.route = this.trajet(de, cle(x, y), (c) => this.marche(c)) || []; if (!this.marche(de)) { t.x = 26.5; t.y = 33.5; t.route = []; } if (this.nuit() > .8 && t.etat === 'balade' && this.h() < .5) { t.etat = 'dort'; t.t = 25; } }
    const f = this.fugue; if (f) { const o = this.par.get(f.o); if (!o || (f.t -= dt) <= 0) { if (o) delete o.fugue; this.fugue = null; return; } if (this.avance(f, 1.2 * dt)) { const de = this.case(f), v = this.voisins(de).filter((c) => this.route[c]); if (v.length) f.route = [v[this.h() * v.length | 0]]; } }
  }
  toucheTitou() {
    const t = this.titou, j = this.j; if (t.etat === 'vol') { if (++t.touches < 3) { t.route = []; t.pause = 0; this.dit('titou', { quoi: 'rate', reste: 3 - t.touches }); return; } this.range(t.k, t.n); const g = 10 + j.niv * 8; this.gagne(g, { x: t.x, y: t.y }); this.donneXp(6 + j.niv * 2); this.compte('titou'); this.dit('titou', { quoi: 'attrape', k: t.k, n: t.n }); Object.assign(t, { etat: 'balade', k: null, touches: 0, route: [], pause: 2 }); return; }
    if (t.etat === 'cadeau') { t.etat = 'balade'; this.compte('titou'); if (this.h() < .5) { this.gagne(15 + j.niv * 12, { x: t.x, y: t.y }); this.dit('titou', { quoi: 'tresor' }); } else { j.coeurs += 3; this.dit('titou', { quoi: 'coeurs' }); this.dit('coeur', { x: t.x, y: t.y }); } return; }
    if (t.etat === 'dort') { t.etat = 'balade'; this.dit('titou', { quoi: 'reveil' }); return; } this.dit('titou', { quoi: 'blague' });
  }
  rattrape() { const f = this.fugue, o = f && this.par.get(f.o); if (!f) return ''; if (o) delete o.fugue; this.fugue = null; this.gagne(12 + this.j.niv * 9, { x: f.x, y: f.y }); this.j.coeurs += 2; this.donneXp(8 + this.j.niv * 2); this.compte('fugue'); this.dit('rattrape', { nom: o?.betes.find((b) => b.id === f.b)?.nom }); return ''; }

  /* ---- au retour : le zoo a continué tout seul, au ralenti, quatre heures au plus */
  absence(s) {
    s = Math.min(s, 14400); if (s < 60) return null; const j = this.j, a = { s, pieces: 0, pret: 0 }; for (const o of j.objets) { if (o.t === 'champ' && o.k && o.p < 1) o.p = Math.min(1, o.p + s / CULTURES[o.k].duree); if (o.t === 'enclos' && o.e) { const r = Math.min(s, 900); for (const b of o.betes) b.age = Math.min(1, b.age + s / (70 + ESPECES[o.e].niv * 6)); if (o.bebe > 0 && (o.bebe -= s) <= 0) { o.bebe = 0; this.nait(o); } if (ESPECES[o.e].donne && o.bouffe > 0) o.pret = Math.max(o.pret, Math.min(4 + o.niv * 3, o.pret + (o.betes.length * r / ESPECES[o.e].donne[1] | 0))); o.bouffe = Math.max(j.equipe.soigneur ? 2 : 0, o.bouffe - o.betes.length * r / 85); o.sale = Math.min(j.equipe.balayeur ? 1 : 4, o.sale + (r / 200 | 0)); }
      if (o.file) { let r = s; while (o.file.length && r > 0) { const f = o.file[0], d = this.duree(o, f.r) - f.t; if (d > r) { f.t += r; r = 0; } else { r -= d; o.file.shift(); o.sort[f.r] = (o.sort[f.r] || 0) + BATIMENTS[o.k].recettes[f.r][2]; a.pret++; } } } if (o.t === 'bat' && BATIMENTS[o.k].source) o.pret = Math.min(BATIMENTS[o.k].source[2] * o.niv, o.pret + (s / BATIMENTS[o.k].source[1] | 0)); }
    this.compte2(); a.pieces = Math.round(this.debitMax() * s / 60 * this.billet() * .35); j.pieces += a.pieces; return a;
  }
  sauve() { this.j.le = Date.now(); return JSON.stringify(this.j, (k, v) => k === 'vu' || k === 'fugue' ? undefined : typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(3) : v); }
}
