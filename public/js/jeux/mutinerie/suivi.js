/* Faire glisser les autres robots sans à-coup, même quand les messages arrivent irrégulièrement.
   Le serveur date chaque message (son heure) et dit depuis combien de temps il connaît chaque position : on rejoue donc les déplacements à leur vraie vitesse, un peu en retard.
   Le retard s'adapte à la connexion : 150 ms quand elle est bonne, plus quand elle est irrégulière. */
const MINI = 150, MAXI = 500, DEVINE = 90;
export function horloge() {
  let ecart = null, gigue = 0, R = null;   // ecart : notre heure moins celle du serveur, pour le message le plus rapide
  return {
    get retard() { return Math.min(MAXI, Math.max(MINI, gigue + 25)); },
    /* un message daté h arrive à l'heure q ; age : celui de sa plus vieille position */
    recu(q, h, age = 0) { const e = q - h; ecart = ecart === null || e < ecart || e - ecart > 3000 ? e : ecart + Math.min(.5, e - ecart); gigue = Math.max(Math.min(MAXI, e - ecart + age), gigue * .99); },
    /* l'heure du serveur à montrer pour cette image. Elle avance au rythme de l'écran et rattrape son but sans saut */
    avance(q, dt) { if (ecart === null) return 0; const but = q - ecart - this.retard, e = but - (R ?? but) - dt; R = R === null || Math.abs(e) > 400 ? but : R + dt + Math.max(-.12 * dt, Math.min(.12 * dt, e)); return R; },
  };
}
/* s : les positions connues [heure, x, z]. Ajoute une position, sans doublon */
export function note(s, h, x, z) {
  const d = s.at(-1); if (d && h <= d[0]) { if (x !== d[1] || z !== d[2]) { d[1] = x; d[2] = z; } return; }
  if (d && d[1] === x && d[2] === z) { if (s.at(-2) && s.at(-2)[1] === x && s.at(-2)[2] === z) { d[0] = h; return; } }
  else if (d && h - d[0] > 260) s.push([h - 90, d[1], d[2]]);   // il était à l'arrêt : il ne part que maintenant
  s.push([h, x, z]); if (s.length > 14) s.shift();
}
/* où le montrer à l'heure t. marche : il continue sans doute tout droit si le message suivant tarde */
export function place(s, t, marche) {
  while (s.length > 2 && s[1][0] <= t) s.shift(); const [A, B] = s; if (!B) return [A[1], A[2]];
  const u = (t - A[0]) / (B[0] - A[0] || 1), k = u < 0 ? 0 : u <= 1 ? u : marche && B[0] - A[0] < 200 ? 1 + Math.min(DEVINE, t - B[0]) / (B[0] - A[0]) : 1; return [A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
}
