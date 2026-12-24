/* Les commandes de « Prout qui peut » : clavier entièrement réglable (deux touches par action), manette, doigt. Réglages gardés dans le navigateur. */
export const ACTIONS = { haut: 'Aller vers le haut', bas: 'Aller vers le bas', gauche: 'Aller à gauche', droite: 'Aller à droite', pete: 'Péter', saute: 'Grand saut, tous ensemble' };
export const PREREGLAGES = {
  azerty: { nom: 'AZERTY (ZQSD)', t: { haut: ['KeyW', 'ArrowUp'], bas: ['KeyS', 'ArrowDown'], gauche: ['KeyA', 'ArrowLeft'], droite: ['KeyD', 'ArrowRight'], pete: ['Space', 'Enter'], saute: ['ShiftLeft', 'ShiftRight'] }, l: { KeyW: 'Z', KeyA: 'Q', KeyS: 'S', KeyD: 'D' } },
  qwerty: { nom: 'QWERTY (WASD)', t: { haut: ['KeyW', 'ArrowUp'], bas: ['KeyS', 'ArrowDown'], gauche: ['KeyA', 'ArrowLeft'], droite: ['KeyD', 'ArrowRight'], pete: ['Space', 'Enter'], saute: ['ShiftLeft', 'ShiftRight'] }, l: { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D' } },
};
export const SENS = { place: ['Mon lamantin', 'La touche « bas » l’envoie en bas du radeau, et son pet pousse vers le haut.'], cap: ['Le radeau', 'La touche « haut » le place pour pousser le radeau vers le haut.'], bord: ['Le long du bord', 'Deux touches seulement : gauche et droite font le tour du radeau.'] };
const NOMS = { Space: 'Espace', Enter: 'Entrée', ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl gauche', ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', ArrowUp: 'Haut', ArrowDown: 'Bas', ArrowLeft: 'Gauche', ArrowRight: 'Droite', Tab: 'Tab', Backspace: 'Retour', CapsLock: 'Verr. maj' };
const copie = (x) => JSON.parse(JSON.stringify(x)), DEFAUT = () => ({ t: copie(PREREGLAGES.azerty.t), l: { ...PREREGLAGES.azerty.l }, sens: 'place', camera: 'fixe', secousses: 1, volume: .8, chapeau: 'rien', nuage: 'vert' });
export const reglages = DEFAUT();
try { const l = JSON.parse(localStorage.getItem('bq-radeau') || '{}'); for (const k in reglages) if (typeof l[k] === typeof reglages[k]) reglages[k] = l[k]; for (const k in ACTIONS) if (!Array.isArray(reglages.t[k])) reglages.t[k] = [...PREREGLAGES.azerty.t[k]]; if (!SENS[reglages.sens]) reglages.sens = 'place'; } catch (x) { /* stockage refusé ou abîmé */ }
export function garde() { try { localStorage.setItem('bq-radeau', JSON.stringify(reglages)); } catch (x) { /* stockage refusé */ } }
export const nomTouche = (c) => !c ? 'Aucune' : NOMS[c] || reglages.l[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Pavé ');
export function preregle(k) { reglages.t = copie(PREREGLAGES[k].t); reglages.l = { ...PREREGLAGES[k].l }; garde(); }
/* donne une touche à une action. Si elle servait ailleurs, elle y est retirée ; rend le nom de cette action */
export function change(action, rang, ev) {
  let autre = null; for (const k in reglages.t) reglages.t[k] = reglages.t[k].map((c, i) => { if (c === ev.code && !(k === action && i === rang)) { if (k !== action) autre = k; return ''; } return c; });
  reglages.t[action][rang] = ev.code; if (ev.key?.length === 1 && ev.key.trim()) reglages.l[ev.code] = ev.key.toUpperCase(); garde(); return autre && ACTIONS[autre];
}
export const action = (code) => { for (const k in reglages.t) if (reglages.t[k].includes(code)) return k; return null; };
/* manette : croix ou stick gauche pour se placer, A pour péter, B ou X pour sauter */
export function manette() { for (const g of navigator.getGamepads?.() || []) { if (!g?.connected) continue; const b = (i) => g.buttons[i]?.pressed ? 1 : 0; let x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) < .35) x = y = 0; x += b(15) - b(14); y += b(13) - b(12); return { x, y, pete: b(0) || b(7), saute: b(1) || b(2) }; } return null; }
