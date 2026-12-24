/* Refait les icônes du téléphone à partir de public/logo.svg : fond plein et sans transparence, comme le demande l'iPhone. « node outils/icones.mjs » */
import fs from 'node:fs'; import { chromium } from 'playwright';
const P = import.meta.dirname + '/../public/', b = await chromium.launch(), logo = fs.readFileSync(P + 'logo.svg', 'utf8').replace(' rx="96"', '');
for (const t of [180, 192, 512]) { const p = await b.newPage({ viewport: { width: t, height: t } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${logo}`); await p.screenshot({ path: `${P}images/icone-${t}.png` }); }
await b.close();
