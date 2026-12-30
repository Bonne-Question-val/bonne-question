/* Fin d'une partie : points, classement du mois, records et badges. Appelé par le serveur seulement, jamais par le navigateur. */
import { BADGES, POINTS, jeu as jeuDe } from '../public/js/catalogue.js';

const paris = (t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(t).map((x) => [x.type, x.value])); return { jour: `${p.year}-${p.month}-${p.day}`, heure: +p.hour }; };
export const moisDe = (t = Date.now()) => paris(t).jour.slice(0, 7);
/* une soirée va de 18 h à 6 h, heure de Paris, et porte la date de son début */
export function soiree(t) {
  const { jour, heure } = paris(t);
  if (heure >= 18) return jour;
  return heure < 6 ? new Date(Date.parse(jour + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10) : null;
}

/* resultats : [{ joueur, gagne, records: { cle: valeur }, badges: ['mutin'] }]. Rend les nouveaux badges, par joueur. */
export async function finDePartie(DB, idJeu, resultats, t = Date.now()) {
  const jeu = jeuDe(idJeu), mois = moisDe(t), soir = soiree(t), { heure } = paris(t), nouveaux = {};
  for (const r of resultats) {
    const gagne = r.gagne ? 1 : 0, points = POINTS.partie + gagne * POINTS.victoire;
    const suite = [
      DB.prepare('UPDATE joueurs SET points = points + ?1, defaites = CASE WHEN ?2 THEN 0 ELSE defaites + 1 END WHERE id = ?3 RETURNING defaites').bind(points, gagne, r.joueur),
      DB.prepare('INSERT INTO mois (joueur, mois, jeu, parties, victoires, points) SELECT ?1, ?2, ?3, 1, ?4, ?5 WHERE EXISTS (SELECT 1 FROM joueurs WHERE id = ?1) ON CONFLICT DO UPDATE SET parties = parties + 1, victoires = victoires + ?4, points = points + ?5').bind(r.joueur, mois, idJeu, gagne, points),
    ];
    if (soir) suite.push(DB.prepare('INSERT OR IGNORE INTO soirees (joueur, soir) SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM joueurs WHERE id = ?1)').bind(r.joueur, soir));
    for (const d of jeu.records) {
      const v = r.records?.[d.cle]; if (!Number.isInteger(v)) continue;
      suite.push(DB.prepare(`INSERT INTO records (joueur, jeu, cle, valeur, le) SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM joueurs WHERE id = ?1) ON CONFLICT DO UPDATE SET valeur = excluded.valeur, le = excluded.le WHERE excluded.valeur ${d.petit ? '<' : '>'} records.valeur`).bind(r.joueur, idJeu, d.cle, v, t));
    }
    const [maj] = await DB.batch(suite);
    const serie = maj.results[0]?.defaites; if (serie === undefined) continue;   // compte supprimé pendant la partie
    const n = await avancement(DB, r.joueur), gagnes = BADGES.filter((b) => b.deLui ? b.deLui === idJeu && r.badges?.includes(b.id)
      : { premiere: gagne, tous: n.tous >= BADGES.find((b) => b.id === 'tous').sur, question: serie >= 5, soirees: n.soirees >= 10, tard: heure >= 3 && heure < 6 }[b.id]);
    if (!gagnes.length) continue;
    const faits = await DB.batch(gagnes.map((b) => DB.prepare('INSERT OR IGNORE INTO badges (joueur, badge, le) VALUES (?, ?, ?) RETURNING badge').bind(r.joueur, b.id, t)));
    const neufs = faits.flatMap((f) => f.results.map((x) => x.badge)); if (neufs.length) nouveaux[r.joueur] = neufs;
  }
  return nouveaux;
}
export async function avancement(DB, joueur) {
  const [a, b, c] = await DB.batch([
    DB.prepare('SELECT COUNT(DISTINCT jeu) AS n FROM mois WHERE joueur = ?').bind(joueur),
    DB.prepare('SELECT COUNT(*) AS n FROM soirees WHERE joueur = ?').bind(joueur),
    DB.prepare('SELECT defaites AS n FROM joueurs WHERE id = ?').bind(joueur),
  ]);
  return { tous: a.results[0].n, soirees: b.results[0].n, question: Math.min(5, c.results[0]?.n || 0) };
}
