/* Robots de la version d'essai : ils récoltent, se fabriquent un pistolet, puis cherchent la bagarre (sans viser trop juste). */
import { ARMES, OEIL, RESSOURCES, carte, deplace } from './ferraille/commun.js';

export function cerveau() {
  let noeuds = null, epuises = new Set(), moi = null, cor = -1, seq = 0, tir = 0, avant = 0, biais = 0;
  return { pense(v, i, t) {
    const m = i.m; if (!m || m.mort) return [];
    noeuds ||= carte(v.graine);
    for (const e of i.e) if (e[0] > seq) { seq = e[0]; if (e[2] === 'noeud') e[4] ? epuises.add(e[3]) : epuises.delete(e[3]); }
    if (m.cor !== cor) { cor = m.cor; moi = { x: m.pos[0], y: m.pos[1], z: m.pos[2], vy: 0, pose: true }; biais = (Math.random() - 0.5) * 2; }
    const dt = Math.min(0.2, (t - avant) / 1000); avant = t;
    const dire = [], loin = (o) => Math.hypot(o.x - moi.x, o.z - moi.z);
    const ennemi = i.j.map(([, x, y, z]) => ({ x, y, z })).sort((a, b) => loin(a) - loin(b))[0];
    const armé = m.armes.pistolet && (m.chargeur.pistolet || m.inv.balles);
    let but, portee = 2;
    if (armé && ennemi && loin(ennemi) < 30) { but = ennemi; portee = 9; }
    else {
      if (!m.armes.pistolet && m.inv.bois >= 50 && m.inv.metal >= 40) dire.push({ a: 'fabrique', k: 'pistolet' });
      if (m.armes.pistolet && m.inv.balles < 8 && m.inv.metal >= 10 && m.inv.pierre >= 5) dire.push({ a: 'fabrique', k: 'balles' });
      const veut = m.inv.bois < 60 ? 'bois' : m.inv.metal < 50 ? 'metal' : 'pierre';
      but = noeuds.filter((o, k) => !epuises.has(k) && RESSOURCES[o.type] === veut).sort((a, b) => loin(a) - loin(b))[0];
    }
    if (!but) return dire;
    const dx = but.x - moi.x, dz = but.z - moi.z, d = Math.hypot(dx, dz) || 1, r = Math.atan2(-dx, -dz), combat = but === ennemi;
    if (d > portee) { const pas = 3.5 * dt; deplace(moi, [], (dx / d + biais * dz / d * 0.3) * pas, (dz / d - biais * dx / d * 0.3) * pas, dt); }
    dire.push({ a: 'pos', x: moi.x, y: moi.y, z: moi.z, r, p: 0, cor });
    const arme = combat ? 'pistolet' : 'outil';
    if (m.arme !== arme) dire.push({ a: 'arme', n: arme });
    else if (t > tir && d <= portee + (combat ? 15 : 0.5)) {
      tir = t + (combat ? 900 + Math.random() * 700 : ARMES.outil.cadence + 100);
      const e = combat ? 0.09 : 0, haut = combat ? (ennemi.y + 1 - moi.y - OEIL) / d : -0.6;
      if (combat && !m.chargeur.pistolet) dire.push({ a: 'recharge' });
      else dire.push({ a: 'frappe', o: [moi.x, moi.y + OEIL, moi.z], d: [dx / d + (Math.random() - 0.5) * e, haut, dz / d + (Math.random() - 0.5) * e] });
    }
    return dire.map((x) => ({ vif: x }));
  } };
}
