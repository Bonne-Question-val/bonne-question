/* Le dessin de l'autoroute d'Apéro Party : la route de nuit, le portique, la voiture qui porte la carte, le péage. Les mouvements sont dans apero.css.
   Repère du décor : le point de fuite est en 0,0 et la route descend jusqu'à y = 120. Un objet à l'échelle s est à la position (x s, y s). */
const RAISON = .6, ECHELLES = Array.from({ length: 13 }, (_, k) => RAISON ** (k - 3)), f = (n) => +n.toFixed(2);
/* les objets se suivent dans un rapport constant : agrandir tout le calque de ce rapport le fait retomber sur lui-même, un seul calque suffit donc pour rouler */
const trait = (s, c) => { const t = s * .78, d = c * 30; return `M${f((d - 1.6) * s)} ${f(120 * s)}L${f((d + 1.6) * s)} ${f(120 * s)}L${f((d + 1.6) * t)} ${f(120 * t)}L${f((d - 1.6) * t)} ${f(120 * t)}Z`; };
const mat = (s, c) => `M${f(106 * c * s)} ${f(112 * s)}V${f(-64 * s)}H${f(84 * c * s)}`;
const LIGNES = `<svg class="a-lignes" viewBox="-100 0 200 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path fill="#fff" d="${ECHELLES.flatMap((s) => [trait(s, -1), trait(s, 1)]).join('')}"/>${ECHELLES.map((s) => `<path d="${mat(s, -1)}${mat(s, 1)}" fill="none" stroke="#8e92a3" stroke-width="${f(2.4 * s)}"/><path d="M${f(-92 * s)} ${f(-63 * s)}h${f(16 * s)}M${f(92 * s)} ${f(-63 * s)}h${f(-16 * s)}" stroke="#ffd6db" stroke-width="${f(5 * s)}"/>`).join('')}</svg>`;

/* la ville au loin : largeur et hauteur de chaque immeuble, puis ses fenêtres */
const VILLE = [[14, 17], [9, 27], [12, 13], [8, 34], [13, 21], [10, 11], [15, 8], [18, 5], [15, 9], [10, 15], [12, 29], [9, 19], [13, 38], [10, 15], [14, 24], [12, 12]];
const immeubles = (() => { let x = -194, murs = '', vitres = ''; for (const [l, h] of [...VILLE, ...VILLE]) { murs += `M${x} 1V${-h}h${l}V1Z`; for (let y = 4; y < h - 3; y += 5) for (let c = 2.5; c < l - 2; c += 3.5) if ((x * 7 + y * 13 + c * 11 & 7) < 2) vitres += `M${x + c} ${y - h}h1.6v2h-1.6z`; x += l; } return `<path d="${murs}" fill="#12060a"/><path d="${vitres}" fill="#ffd6db"/>`; })();
const ETOILES = [[-88, -62], [-70, -78], [-52, -50], [-34, -84], [-12, -70], [18, -88], [38, -66], [57, -82], [74, -54], [90, -74], [-140, -60], [-120, -84], [125, -64], [150, -80]].map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');
const DECOR = `<svg class="a-decor" viewBox="-100 0 200 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><linearGradient id="a-nuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0507"/><stop offset="1" stop-color="#6b1024"/></linearGradient></defs>
<path d="M-900-110H900V1H-900Z" fill="url(#a-nuit)"/><path d="${ETOILES}" fill="#fff"/><circle cy="-8" r="66" fill="#ff2140"/><path d="M-59-38H59v1.5H-59ZM-63-28H63v2.5H-63ZM-65-17H65v3.5H-65ZM-66-6H66v6H-66Z" fill="#6b1024"/>${immeubles}
<path d="M-900 0H900V900H-900Z" fill="#1d0c12"/><path d="M-1 0H1L675 900H-675Z" fill="#2b2e3b"/><path d="M-1 0L-675 900H-645ZM1 0L675 900H645Z" fill="#fff"/></svg>`;

const VOITURE = `<div class="a-auto"><svg viewBox="0 0 132 60" aria-hidden="true"><path d="M8 54H124L118 60H14Z" fill="#0a0507"/><path d="M12 44h22v14H12ZM98 44h22v14H98Z" fill="#0a0507"/><path d="M34 2H98L112 24H20Z" fill="#94112a"/><path d="M39 6H93L102 22H30Z" fill="#0a0507"/><path d="M45 6h12l-9 16H36Z" fill="#2b2e3b"/><path d="M14 22H118L126 32V48H6V32Z" fill="#cf1a34"/><path d="M6 42H126V50H6Z" fill="#2b2e3b"/><path d="M50 34H82V46H50Z" fill="#fff"/><text x="66" y="44.5" text-anchor="middle" font-family="Big Shoulders Display" font-weight="900" font-size="12" fill="#0a0507">BQ</text><path d="M10 29H36V38H10ZM96 29H122V38H96Z" fill="#6b1024"/><path class="a-warning" d="M12 31H34V36H12ZM98 31H120V36H98Z" fill="#ffd6db"/></svg></div>`;
const portique = ([titre, texte]) => `<div class="a-portique"><p><strong>${titre}</strong>${texte}</p></div>`, guichet = '<div class="a-cabine"></div><div class="a-barriere"></div>';

/* avant : la carte qu'on vient de quitter, ou rien. peage : on est arrêté devant. paye : la barrière se lève et on passe */
export const scene = ({ avant, carte, panneau, peage, paye, rate }) => `<div class="a-scene a-roule ${paye ? 'a-paye' : ''} ${rate ? 'a-rate' : ''}">${DECOR}${LIGNES}
<div class="a-plan a-vient">${portique(panneau)}${peage ? guichet : ''}</div>${paye ? `<div class="a-plan a-part peage" aria-hidden="true">${portique(['Péage', 'Merci, bonne route'])}${guichet}</div>` : ''}
${VOITURE}<div class="a-plan ${paye ? '' : 'a-vient'}"><div class="a-toit">${carte}</div></div>${avant ? `<div class="a-plan a-envole" aria-hidden="true"><div class="a-toit">${avant}</div></div>` : ''}</div>`;
