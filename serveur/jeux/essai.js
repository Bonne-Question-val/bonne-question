/* Petit jeu des essais automatiques, éteint sur le vrai site : chacun choisit un nombre en secret, le plus grand gagne. */
export default {
  debut: (c) => ({ choix: {}, ordre: c.joueurs.map((j) => j.id), echeance: c.maintenant + 4000 }),
  geste(p, id, m) { if (!Number.isInteger(m.nombre)) return 'Un nombre, s’il te plaît.'; p.choix[id] = m.nombre; if (Object.keys(p.choix).length === p.ordre.length) this.fin(p); },
  minuteur(p) { this.fin(p); },
  fin(p) { p.echeance = 0; const max = Math.max(...Object.values(p.choix), 0); p.resultats = p.ordre.map((id) => ({ joueur: id, gagne: p.choix[id] === max })); },
  vue: (p, id, c) => ({ hote: c.hote === id, complet: c.complet || undefined, mien: p.choix[id] ?? null, faits: Object.keys(p.choix).length, presents: c.presents.length, tous: p.resultats ? p.choix : undefined }),
};
