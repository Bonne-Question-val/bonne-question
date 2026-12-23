/* Les autres robots glissent-ils sans à-coup ? Un robot marche tout droit, avec trois connexions plus ou moins régulières ; on mesure sa vitesse à l'écran, image par image. */
import { horloge, note, place } from '../public/js/jeux/mutinerie/suivi.js';
let ko = 0; const V = 6.2, IMAGE = 16.7;
for (const [nom, base, jeu, max] of [['fibre', 20, 5, 6], ['wifi moyen', 40, 40, 25], ['4G irrégulière', 70, 120, 25]]) {
  let g = 1; const hasard = () => { g = g * 16807 % 2147483647; return g / 2147483647; }, monte = [], descend = [];
  /* il envoie sa position toutes les 85 ms environ, le serveur parle dix fois par seconde, et chaque trajet dure plus ou moins longtemps */
  for (let t = 0, der = 0, arrive = 0; t < 20_000; t += IMAGE) if (t - der > 85) { der = t; arrive = Math.max(arrive, t + base + hasard() * jeu); monte.push([arrive, V * t / 1000, t]); }
  for (let h = 100, vus = 0, ecart = Infinity, quand = 0, x = null, arrive = 0; h < 20_000; h += 100) { while (monte[vus]?.[0] <= h) { const z = monte[vus++]; ecart = Math.min(z[0] - z[2], ecart + .5); quand = z[2] + ecart; x = z[1]; } if (x === null) continue; arrive = Math.max(arrive, h + base + hasard() * jeu); descend.push([arrive, h, x, Math.max(0, h - quand)]); }
  const heure = horloge(), s = [], vitesses = []; let avant = null;
  for (let q = 0, k = 0; q < 19_000; q += IMAGE) { while (descend[k]?.[0] <= q) { const [, h, x, age] = descend[k++]; heure.recu(q, h, age); note(s, h - age, x, 0); } if (!s.length) continue; const [x] = place(s, heure.avance(q, IMAGE), true); if (avant !== null && q > 3000) vitesses.push((x - avant) / IMAGE * 1000); avant = x; }
  const moyenne = vitesses.reduce((a, b) => a + b) / vitesses.length, ecart = Math.sqrt(vitesses.reduce((a, b) => a + (b - moyenne) ** 2, 0) / vitesses.length) / moyenne * 100, bon = ecart < max && Math.abs(moyenne - V) < .2; if (!bon) ko++;
  console.log(bon ? 'ok ' : 'KO ', `${nom} : vitesse à l'écran régulière à ${ecart.toFixed(0)} % près, retard ${Math.round(heure.retard)} ms`);
}
console.log('KO', ko); process.exit(ko ? 1 : 0);
