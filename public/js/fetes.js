/* Les fêtes de l'année, montrées sur l'accueil le jour même : un mot au néon, des dessins qui bougent, Bé-Ku déguisé.
   Pour en ajouter une : une ligne dans fetesDe(), avec un décor de DECORS et une coiffe de COIFFES. */
const DECORS = {
  neige: { bouge: 'tombe', nombre: 26, dessins: ['<circle cx="20" cy="20" r="9" fill="#fff"/>', '<path d="M20 4V36M6 12L34 28M34 12L6 28" stroke="#fff" stroke-width="4"/>', '<circle cx="20" cy="20" r="6" fill="#ffd6db"/>'] },
  confettis: { bouge: 'tombe', nombre: 24, dessins: ['<path d="M10 14L28 8L32 24L14 30Z" fill="#ff2140"/>', '<path d="M14 6H26V34H14Z" fill="#fff"/>', '<circle cx="20" cy="20" r="9" fill="#ff8b9a"/>'] },
  coeurs: { bouge: 'monte', nombre: 16, dessins: ['<path d="M20 35L5 19V9L11 4H16L20 9L24 4H29L35 9V19Z" fill="#ff2140"/>', '<path d="M20 35L5 19V9L11 4H16L20 9L24 4H29L35 9V19Z" fill="#ff8b9a"/>', '<path d="M20 31L9 19V11L14 8L20 14L26 8L31 11V19Z" fill="#fff"/>'] },
  oeufs: { bouge: 'tombe', nombre: 15, dessins: ['<path d="M20 3C29 3 34 16 34 24A14 13 0 0 1 6 24C6 16 11 3 20 3Z" fill="#ff2140"/><path d="M7 20L13 15L20 20L27 15L33 20V26L27 21L20 26L13 21L7 26Z" fill="#fff"/>', '<path d="M20 3C29 3 34 16 34 24A14 13 0 0 1 6 24C6 16 11 3 20 3Z" fill="#fff"/><path d="M8 16H32L34 22H6ZM7 28H33L29 33H11Z" fill="#ff2140"/>', '<path d="M20 3C29 3 34 16 34 24A14 13 0 0 1 6 24C6 16 11 3 20 3Z" fill="#ff8b9a"/><circle cx="15" cy="15" r="3.5" fill="#fff"/><circle cx="26" cy="20" r="3.5" fill="#fff"/><circle cx="16" cy="28" r="3.5" fill="#fff"/>'] },
  crepes: { bouge: 'saute', nombre: 9, dessins: ['<ellipse cx="20" cy="20" rx="18" ry="8" fill="#a9623a"/><ellipse cx="20" cy="18" rx="18" ry="8" fill="#f2c27a"/><path d="M10 17h6M20 21h8M22 14h6" stroke="#a9623a" stroke-width="2.5"/>'] },
  galettes: { bouge: 'tombe', nombre: 14, dessins: ['<path d="M4 28L34 6L38 20Z" fill="#f2c27a"/><path d="M4 28L38 20V27L4 34Z" fill="#a9623a"/><path d="M14 23L31 12M20 23L34 17" stroke="#a9623a" stroke-width="2.5"/>', '<path d="M5 32V11L13 20L20 6L27 20L35 11V32Z" fill="#fff"/><path d="M5 27H35V32H5Z" fill="#ff2140"/>'] },
  poissons: { bouge: 'nage', nombre: 9, dessins: ['<path d="M2 20L16 9H25L34 17L39 10V30L34 23L25 31H16Z" fill="#ff2140"/><path d="M8 17l5 5M13 17l-5 5" stroke="#fff" stroke-width="2.5"/><path d="M20 14V26M26 15V25" stroke="#0a0507" stroke-width="2"/>', '<path d="M2 20L16 9H25L34 17L39 10V30L34 23L25 31H16Z" fill="#fff"/><circle cx="11" cy="18" r="2.5" fill="#0a0507"/><path d="M20 14V26M26 15V25" stroke="#ff2140" stroke-width="2"/>'] },
  muguet: { bouge: 'tombe', nombre: 16, dessins: ['<path d="M20 4V12" stroke="#5c9a6b" stroke-width="3"/><path d="M12 24A8 13 0 0 1 28 24L32 31L25 28L20 33L15 28L8 31Z" fill="#fff"/>', '<path d="M6 34Q6 12 32 5Q36 26 6 34Z" fill="#5c9a6b"/>'] },
  notes: { bouge: 'monte', nombre: 16, dessins: ['<path d="M13 30V7L33 3V26" fill="none" stroke="#fff" stroke-width="4"/><ellipse cx="9" cy="31" rx="6" ry="5" fill="#fff"/><ellipse cx="29" cy="27" rx="6" ry="5" fill="#fff"/>', '<path d="M18 31V4L31 14" fill="none" stroke="#ff2140" stroke-width="4"/><ellipse cx="13" cy="32" rx="7" ry="5" fill="#ff2140"/>'] },
  feux: { bouge: 'eclate', nombre: 9, dessins: ['#ff2140', '#fff', '#ff8b9a'].map((c) => `<path d="M20 13V1M20 27V39M13 20H1M27 20H39M15 15L7 7M25 15L33 7M15 25L7 33M25 25L33 33" stroke="${c}" stroke-width="2"/>`) },
  chauves: { bouge: 'nage', nombre: 9, dessins: ['<path d="M20 14L23 10V15Q30 6 39 12Q32 14 33 24Q28 19 25 24L20 31L15 24Q12 19 7 24Q8 14 1 12Q10 6 17 15V10Z" fill="#94112a"/>', '<path d="M20 14L23 10V15Q30 6 39 12Q32 14 33 24Q28 19 25 24L20 31L15 24Q12 19 7 24Q8 14 1 12Q10 6 17 15V10Z" fill="#ff2140"/>'] },
};
/* dessins de 120 sur 100, posés par le bas sur la tête de Bé-Ku et sur le coin de l'enseigne */
const COIFFES = {
  bonnet: '<path d="M14 82Q18 26 62 12Q100 14 110 56L98 60Q92 44 84 42L104 82Z" fill="#ff2140"/><path d="M84 42Q80 60 90 82H104Z" fill="#a80d25"/><path d="M8 74H112V98H8Z" fill="#fff"/><path d="M92 74H112V98H92Z" fill="#c9ccd6"/><circle cx="105" cy="62" r="13" fill="#fff"/>',
  fete: '<path d="M60 12L98 98H22Z" fill="#ff2140"/><path d="M60 12L98 98H76Z" fill="#a80d25"/><path d="M44 48L82 62L87 74L38 61ZM30 80L68 98H46L25 91Z" fill="#fff"/><path d="M60 0L64 9L74 8L67 15L72 24L60 19L48 24L53 15L46 8L56 9Z" fill="#fff"/>',
  couronne: '<path d="M12 98V34L36 62L60 22L84 62L108 34V98Z" fill="#f2c27a"/><path d="M88 58L108 34V98H88Z" fill="#c98f4a"/><path d="M12 82H108V98H12Z" fill="#ff2140"/><circle cx="12" cy="32" r="7" fill="#fff"/><circle cx="60" cy="20" r="8" fill="#ff2140"/><circle cx="108" cy="32" r="7" fill="#fff"/>',
  toque: '<path d="M24 98V58Q4 54 8 34Q14 16 34 22Q42 4 60 4Q78 4 86 22Q106 16 112 34Q116 54 96 58V98Z" fill="#fff"/><path d="M84 98V58Q92 40 86 22Q106 16 112 34Q116 54 96 58V98Z" fill="#c9ccd6"/><path d="M24 82H96V98H24Z" fill="#ff2140"/>',
  coeurs: '<path d="M12 98Q60 66 108 98" fill="none" stroke="#fff" stroke-width="7"/><path d="M34 84L26 52M86 84L94 52" stroke="#c9ccd6" stroke-width="4"/><path d="M26 56L4 34V20L12 12H20L26 19L32 12H40L48 20V34Z" fill="#ff2140"/><path d="M94 56L72 34V20L80 12H88L94 19L100 12H108L116 20V34Z" fill="#ff2140"/>',
  lapin: '<path d="M46 98Q16 50 30 4Q58 30 58 98Z" fill="#fff"/><path d="M48 92Q28 52 34 22Q50 46 52 92Z" fill="#ff8b9a"/><path d="M62 98Q66 34 98 8Q106 56 76 98Z" fill="#fff"/><path d="M68 92Q72 48 92 26Q96 56 74 92Z" fill="#ff8b9a"/>',
  poisson: '<path d="M8 66L38 36H66L92 54L112 34V92L92 76L66 98H38Z" fill="#fff"/><path d="M66 36L92 54L112 34V92L92 76L66 98Q82 66 66 36Z" fill="#c9ccd6"/><path d="M22 56l12 12M34 56l-12 12" stroke="#ff2140" stroke-width="5"/><path d="M48 46V88M60 46V88" stroke="#ff2140" stroke-width="4"/>',
  brin: '<path d="M60 98Q8 70 22 20Q62 40 60 98ZM60 98Q112 74 104 26Q66 46 60 98Z" fill="#5c9a6b"/><path d="M60 98Q58 40 76 8M66 44L50 38M70 26L92 32M63 62L84 62" fill="none" stroke="#9ccba8" stroke-width="4"/><g fill="#fff"><path d="M40 52A10 14 0 0 1 60 52L64 60L50 56L36 60Z"/><path d="M82 46A10 14 0 0 1 102 46L106 54L92 50L78 54Z"/><path d="M74 76A10 14 0 0 1 94 76L98 84L84 80L70 84Z"/><path d="M66 18A10 14 0 0 1 86 18L90 26L76 22L62 26Z"/></g>',
  sorciere: '<path d="M30 84L58 6L88 22L76 26L92 84Z" fill="#3a3d4d"/><path d="M58 6L88 22L76 26L92 84H74Z" fill="#2b2e3b"/><path d="M35 68H88L92 84H30Z" fill="#ff2140"/><path d="M52 70H68V84H52Z" fill="#fff"/><path d="M2 98L24 82H98L118 98Z" fill="#3a3d4d"/>',
  bicorne: '<path d="M2 92Q18 24 60 16Q102 24 118 92Q60 68 2 92Z" fill="#3a3d4d"/><path d="M2 92Q60 58 118 92L116 82Q60 48 4 82Z" fill="#fff"/><circle cx="60" cy="44" r="17" fill="#ff2140"/><circle cx="60" cy="44" r="11" fill="#fff"/><circle cx="60" cy="44" r="6" fill="#2f55c8"/>',
};

const JOUR = 86_400_000, cle = (t) => new Date(t).toISOString().slice(0, 10);
/* dimanche de Pâques, calcul de Meeus pour le calendrier grégorien */
export function paques(an) {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return Date.UTC(an, Math.floor(n / 31) - 1, n % 31 + 1);
}
/* [jours, mot, décor, coiffe, vannes de Bé-Ku]. Deux fêtes le même jour : la première de la liste gagne. */
function fetesDe(an) {
  const p = paques(an), le = (mois, jour) => cle(Date.UTC(an, mois - 1, jour)), rois = [2, 3, 4, 5, 6, 7, 8].map((j) => Date.UTC(an, 0, j)).find((t) => !new Date(t).getUTCDay()), age = an - 2025;
  return [
    [[le(1, 1)], `Bonne année ${an}`, 'feux', 'fete', [`Ma résolution pour ${an} : poser de meilleures questions.`, 'Nouvelle année, mêmes excuses quand tu perds.']],
    [age > 0 ? [le(1, 2)] : [], `Bonne Question a ${age} an${age > 1 ? 's' : ''}`, 'confettis', 'fete', [`${age} an${age > 1 ? 's' : ''} de serveur, et toujours pas de réponse.`, 'Joyeux anniversaire à nous. Qui paie le gâteau ? Bonne question.']],
    [[cle(rois)], 'Bonne galette', 'galettes', 'couronne', ['La fève ? Je l’ai avalée. Je suis un robot, ça passe.', 'Celui qui a la fève crée la prochaine partie.']],
    [[le(2, 2)], 'Bonne Chandeleur', 'crepes', 'toque', ['Crêpe au plafond : zéro point.', 'Je vise mieux avec une poêle qu’avec une souris.']],
    [[cle(p - 47 * JOUR)], 'Joyeux Mardi gras', 'confettis', 'fete', ['Je me suis déguisé en robot. Réussi, non ?', 'Un mutin déguisé reste un mutin.']],
    [[le(2, 14)], 'Bonne Saint-Valentin', 'coeurs', 'coeurs', ['Célibataire ? Câble rouge se joue à deux. Je dis ça.', 'Mon cœur bat à 60 images par seconde.']],
    [[cle(p), cle(p + JOUR)], 'Joyeuses Pâques', 'oeufs', 'lapin', ['J’ai caché un œuf sur le site. Ou pas.', 'Ces oreilles captent très bien le wifi.']],
    [[le(4, 1)], 'Poisson d’avril', 'poissons', 'poisson', ['J’ai un truc sur la tête ? Non, pourquoi ?', 'Aujourd’hui, tous les scores comptent double. Poisson d’avril.']],
    [[le(5, 1)], 'Joyeux 1er mai', 'muguet', 'brin', ['Fête du travail : je ne fais rien, par respect.', 'Un brin de muguet, et tu perds avec le sourire.']],
    [[le(6, 21)], 'Bonne Fête de la musique', 'notes', 'fete', ['Je connais une chanson : bip, bip, boup.', 'Promis, je ne chante pas en vocal.']],
    [[le(7, 14)], 'Bon 14 juillet', 'feux', 'bicorne', ['Feu d’artifice ce soir. Ne coupez pas le câble rouge.', 'Liberté, égalité, revanche.']],
    [[le(10, 31)], 'Joyeux Halloween', 'chauves', 'sorciere', ['Des bonbons ou une partie de Mutinerie.', 'Le plus effrayant, c’est ton score.']],
    [[le(12, 24), le(12, 25)], 'Joyeux Noël', 'neige', 'bonnet', ['Le Père Noël joue mutin, il entre toujours sans se faire voir.', 'J’ai demandé des mains à Noël. J’ai eu des moufles.']],
    [[le(12, 31)], 'Bon réveillon', 'confettis', 'fete', ['Dernière chance de gagner une partie cette année.', `On se retrouve en ${an + 1}. C’est-à-dire demain.`]],
  ];
}
/* la fête du jour à l'heure de Paris, ou null ; « jour » (2027-03-28) sert aux essais */
export function feteDu(jour = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())) {
  const f = fetesDe(Number(jour.slice(0, 4))).find(([jours]) => jours.includes(jour));
  return f ? { mot: f[1], decor: f[2], coiffe: f[3], vannes: f[4] } : null;
}

export const coiffe = (f) => `<svg class="coiffe" viewBox="0 0 120 100" aria-hidden="true">${COIFFES[f.coiffe]}</svg>`;
/* Toujours la même disposition, étalée sans tirage au sort. Tout bouge par « transform » et « opacity », sans calcul de mise en page. */
export function decor(f) {
  const { bouge, nombre, dessins } = DECORS[f.decor];
  return `<div class="ciel ${bouge}" aria-hidden="true">${Array.from({ length: nombre }, (_, i) => { const x = (i * 61.8 + 4) % 100, duree = 7 + i * 37 % 6; return `<svg viewBox="0 0 40 40" style="--x:${x.toFixed(1)}%;--y:${(i * 38.2 + 9) % 80}%;--t:${[1.25, 2, 1.625, 1][i % 4]}rem;--d:${duree}s;--r:-${(i * 5.3 % duree).toFixed(1)}s;--v:${(i % 5 - 2) * 2}rem">${dessins[i % dessins.length]}</svg>`; }).join('')}</div>`;
}
