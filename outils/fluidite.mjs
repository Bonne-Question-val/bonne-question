/* Rend les jeux repris de NEON GAMES plus fluides, sans changer leurs règles ni leur allure. Appelé par jeux.mjs.
   Trois idées partout : garder tout prêt ce qui coûte cher à dessiner, compter en temps plutôt qu'en images pour profiter des écrans à 120 ou 240 images par seconde, et dessiner moins fin quand l'appareil peine (bqFinesse, dans pont.js).
   ch(avant, après) : remplace un passage, ou s'arrête s'il a changé dans la nouvelle version du jeu. */
export const FLUIDE = {
  ligne(ch) {
    /* le halo des lampadaires : dessiné une fois, puis recollé à chaque lampe */
    ch('let btns=[],dn=null', `const toile=(l,h,f)=>{const c=document.createElement('canvas');c.width=l;c.height=h;f(c.getContext('2d'));return c};
const rond=(c,a)=>toile(128,128,x=>{const q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba('+c+','+a+')');q.addColorStop(1,'rgba('+c+',0)');x.fillStyle=q;x.fillRect(0,0,128,128)});
const LUEUR=rond('255,214,150',1);
let btns=[],dn=null`);
    ch(`R2=U*2.2*s,lg=g.createRadialGradient(lx,ly,0,lx,ly,R2);lg.addColorStop(0,'rgba(255,214,150,'+(.5*night+.1)+')');lg.addColorStop(1,'rgba(255,214,150,0)');
      g.fillStyle=lg;g.fillRect(lx-R2,ly-R2,2*R2,2*R2)`, 'R2=U*2.2*s;if(R2>1.5){g.globalAlpha=a*(.5*night+.1);g.drawImage(LUEUR,lx-R2,ly-R2,2*R2,2*R2)}');
  },
  gelee(ch) {
    ch('var Q=1,MUTE', 'var finesse=1,Q=1,MUTE');
    ch('var q=Math.max(1,Math.min(s*Math.min(window.devicePixelRatio||1,2),1.75)),', 'var q=Math.max(1,Math.min(s*Math.min(window.devicePixelRatio||1,2),1.75))*finesse,');
    ch('fit();\n\nfunction r1', 'fit();bqFinesse(function(k){finesse=k;fit()});\n\nfunction r1');
    /* le reflet du bord se dessine sur un tracé un peu plus petit au lieu d'un découpage, très lent ; la couleur de chaque gelée est gardée d'une image à l'autre */
    ch('function draw(){', `var DEGR={};
function degrade(l,h,r,t){var c=Math.round(t/r*24),k=l+'_'+r+'_'+c,g=DEGR[k];if(!g){t=c*r/24;g=DEGR[k]=ctx.createRadialGradient(-r*.3,t*.4,r*.1,0,0,r*1.1);
g.addColorStop(0,'hsla('+h+',95%,75%,.96)');g.addColorStop(.7,'hsla('+h+',85%,52%,.95)');g.addColorStop(1,'hsla('+h+',80%,40%,.97)')}return g}
function draw(){`);
    ch(`var g=ctx.createRadialGradient(-r*.3,top*.4,r*.1,0,0,r*1.1);
g.addColorStop(0,'hsla('+h+',95%,75%,.96)');g.addColorStop(.7,'hsla('+h+',85%,52%,.95)');g.addColorStop(1,'hsla('+h+',80%,40%,.97)');
ctx.fillStyle=g;`, 'ctx.fillStyle=degrade(b.l,h,r,top);');
    ch(`ctx.save();ctx.clip();ctx.lineWidth=r*.28;ctx.strokeStyle='hsla('+h+',100%,85%,.28)';ctx.stroke();ctx.restore();`, `ctx.beginPath();for(k=0;k<KP;k++){var q0=pts[k],q1=pts[(k+1)%KP],f0=1-r*.07/Math.hypot(q0[0],q0[1]),f1=1-r*.07/Math.hypot(q1[0],q1[1]),mx=(q0[0]*f0+q1[0]*f1)/2,my=(q0[1]*f0+q1[1]*f1)/2;if(!k){var qz=pts[KP-1],fz=1-r*.07/Math.hypot(qz[0],qz[1]);ctx.moveTo((qz[0]*fz+q0[0]*f0)/2,(qz[1]*fz+q0[1]*f0)/2)}ctx.quadraticCurveTo(q0[0]*f0,q0[1]*f0,mx,my)}ctx.closePath();
ctx.lineWidth=r*.14;ctx.strokeStyle='hsla('+h+',100%,85%,.28)';ctx.stroke();`);
    /* le jeu calcule 60 fois par seconde : entre deux calculs, les gelées sont placées au milieu du trajet */
    ch(`while(acc>=16.667){if(!over){`, `while(acc>=16.667){for(var i=0;i<balls.length;i++){balls[i].ax=balls[i].x;balls[i].ay=balls[i].y}if(!over){`);
    ch('draw();requestAnimationFrame(loop)}', `var fr=over?1:acc/16.667,bs=balls;for(i=0;i<bs.length;i++){var b=bs[i];b.vx0=b.x;b.vy0=b.y;if(b.ax!==undefined){b.x=b.ax+(b.x-b.ax)*fr;b.y=b.ay+(b.y-b.ay)*fr}}
draw();for(i=0;i<bs.length;i++){bs[i].x=bs[i].vx0;bs[i].y=bs[i].vy0}requestAnimationFrame(loop)}`);
  },
  ruban(ch) {
    /* rien n'est dessiné hors de l'écran ; étincelles, secousses et zoom suivent le temps et non le nombre d'images */
    ch('let zoom=1;', 'let zoom=1,avantT=0;let finesse=1;bqFinesse(k=>finesse=k);');
    ch('if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}', `const L=Math.round(W*finesse),L2=Math.round(H*finesse);if(cv.width!==L||cv.height!==L2){cv.width=L;cv.height=L2;cv.style.width=W+'px';cv.style.height=H+'px'}
  g.setTransform(L/W,0,0,L2/H,0,0);`);
    ch('const now=performance.now()/1000,W=innerWidth,H=innerHeight;', 'const now=performance.now()/1000,W=innerWidth,H=innerHeight,f=Math.min(3,(now-avantT)*60);avantT=now;');
    ch('-zoom)*.05;', '-zoom)*(1-.95**f);');
    ch('shake*=.9;', 'shake*=.9**f;');
    ch(`for(let i=0;i<last.f.length;i+=4){const[x,y,v,h]=last.f.slice(i,i+4);
    if(!seen(x,y))continue;`, `for(let i=0,F=last.f;i<F.length;i+=4){const x=F[i],y=F[i+1],v=F[i+2],h=F[i+3];
    if(!seen(x,y))continue;`);
    ch('for(let i=0;i<p.length;i+=6)glow(', 'for(let i=0;i<p.length;i+=6)if(seen(p[i],p[i+1]))glow(');
    /* le corps : un trait par bande de couleur au lieu d'un rond par point, et les reflets blancs groupés par transparence */
    ch(`for(let i=p.length-2;i>=0;i-=2){
      const r=11*(1-.35*Math.max(0,i/p.length-.6)/.4);
      dot(p[i],p[i+1],r,c[Math.floor(i/8)%c.length]);
      const wave=Math.max(0,Math.sin(i*.12-now*7));
      dot(p[i]-3,p[i+1]-3,r*.4,\`rgba(255,255,255,\${.12+wave*.45})\`)}`, `g.lineCap=g.lineJoin='round';
    const R=i=>11*(1-.35*Math.max(0,i/p.length-.6)/.4),reflets=[[],[],[],[],[],[]];
    for(let i=p.length-2;i>=0;){
      const k0=Math.floor(i/8),r=R(i);let vu=false;
      g.beginPath();g.moveTo(p[i],p[i+1]);g.lineTo(p[i]+.01,p[i+1]);
      for(;i>=0&&Math.floor(i/8)===k0&&R(i)-r<.5;i-=2){g.lineTo(p[i],p[i+1]);if(!seen(p[i],p[i+1]))continue;vu=true;reflets[Math.round(Math.max(0,Math.sin(i*.12-now*7))*5)].push(p[i]-3,p[i+1]-3,r*.4)}
      if(vu){g.strokeStyle=c[k0%c.length];g.lineWidth=r*2;g.stroke()}}
    reflets.forEach((l,k)=>{g.globalAlpha=.12+k*.09;ronds(l,'#fff')});g.globalAlpha=1;g.lineCap='butt';g.lineJoin='miter';`);
    ch('let zoom=1,avantT=0;', `let zoom=1,avantT=0;
function ronds(l,c){if(!l.length)return;g.fillStyle=c;g.beginPath();for(let i=0;i<l.length;i+=3){g.moveTo(l[i]+l[i+2],l[i+1]);g.arc(l[i],l[i+1],l[i+2],0,6.2832)}g.fill()}`);
    ch(`for(let i=100;i<W0;i+=100){g.moveTo(i,0);g.lineTo(i,W0);g.moveTo(0,i);g.lineTo(W0,i)}`, `const dx=W/zoom/2+60,dy=H/zoom/2+60,x0=Math.max(0,cam[0]-dx),x1=Math.min(W0,cam[0]+dx),y0=Math.max(0,cam[1]-dy),y1=Math.min(W0,cam[1]+dy);
  for(let i=100;i<W0;i+=100){if(i>x0&&i<x1){g.moveTo(i,y0);g.lineTo(i,y1)}if(i>y0&&i<y1){g.moveTo(x0,i);g.lineTo(x1,i)}}`);
    ch("dot(x,y,r*.7,c);dot(x-r*.15,y-r*.15,r*.3,'#fff');", 'dot(x,y,r*.7,c);blancs.push(x-r*.15,y-r*.15,r*.3);');
    ch(`g.globalCompositeOperation='lighter';
  for(let i=0,F=last.f;`, `g.globalCompositeOperation='lighter';const blancs=[];
  for(let i=0,F=last.f;`);
    ch(`g.stroke()}}
  g.globalCompositeOperation='source-over';`, `g.stroke()}}
  ronds(blancs,'#fff');blancs.length=0;g.globalCompositeOperation='source-over';`);
    ch("glow(q.x,q.y,q.r*q.life+2,q.c,q.life);dot(q.x,q.y,q.r*q.life*.15,'#fff')}", "glow(q.x,q.y,q.r*q.life+2,q.c,q.life);blancs.push(q.x,q.y,q.r*q.life*.15)}ronds(blancs,'#fff');");
    ch('if(Math.hypot(p[0]-p[2],p[1]-p[3])>11)burst(', 'if(Math.hypot(p[0]-p[2],p[1]-p[3])>11&&seen(p[L],p[L+1])&&Math.random()<f)burst(');
    ch('parts=parts.filter(q=>(q.life-=q.d)>0);', 'parts=parts.filter(q=>(q.life-=q.d*f)>0);const frein=.95**f;');
    ch('for(const q of parts){q.x+=q.vx;q.y+=q.vy;q.vx*=.95;q.vy*=.95;\n', 'for(const q of parts){q.x+=q.vx*f;q.y+=q.vy*f;q.vx*=frein;q.vy*=frein;if(!seen(q.x,q.y))continue;\n');
    ch('texts=texts.filter(q=>(q.life-=.02)>0);', 'texts=texts.filter(q=>(q.life-=.02*f)>0);');
    ch('for(const q of texts){q.y-=.8;', 'for(const q of texts){q.y-=.8*f;');
  },
  slime(ch) {
    ch('function fit(){const d=devicePixelRatio||1;', 'let finesse=1;function fit(){const d=Math.min(2,devicePixelRatio||1)*finesse;');
    ch('let last=performance.now();\nfunction loop(t)', 'bqFinesse(k=>{finesse=k;fit()});\nlet last=performance.now();\nfunction loop(t)');
  },
  brasier(ch) {
    ch('const dpr=Math.min(2,window.devicePixelRatio||1);', 'let dpr=Math.min(2,window.devicePixelRatio||1);');
    ch(`  new ResizeObserver(()=>{
    const w=wrap.clientWidth`, `  c.mesure=()=>{
    const w=wrap.clientWidth`);
    ch(`if(!c.user)c.fit();
  }).observe(wrap);`, `if(!c.user)c.fit();
  };
  new ResizeObserver(c.mesure).observe(wrap);`);
    ch(`new ResizeObserver(()=>{const w=$('#w-cosmos');`, `const mesureCosmos=()=>{const w=$('#w-cosmos');`);
    ch(`CC.h=w.clientHeight}).observe($('#w-cosmos'));`, `CC.h=w.clientHeight};
new ResizeObserver(mesureCosmos).observe($('#w-cosmos'));
bqFinesse(k=>{dpr=Math.min(2,window.devicePixelRatio||1)*k;CF.mesure();CT.mesure();mesureCosmos()});`);
    /* la grille en deux tracés au lieu d'un par case ; autant de braises par seconde quel que soit l'écran */
    ch(`    ctx.beginPath();hexPath(ctx,x,y,HS*.95);
    ctx.strokeStyle=un?(!occ&&hint?'rgba(255,190,120,.42)':'rgba(255,170,100,.2)'):'rgba(255,170,100,.06)';
    ctx.stroke();
  }`, `    const l=un?(!occ&&hint?TR[0]:TR[1]):TR[2];l.push(x,y);
  }
  TR.forEach((l,i)=>{if(!l.length)return;ctx.beginPath();for(let j=0;j<l.length;j+=2)hexPath(ctx,l[j],l[j+1],HS*.95);ctx.strokeStyle=['rgba(255,190,120,.42)','rgba(255,170,100,.2)','rgba(255,170,100,.06)'][i];ctx.stroke()});`);
    ch(`ctx.lineJoin='round';ctx.lineWidth=1.3;
  for(const c of ALL){`, `ctx.lineJoin='round';ctx.lineWidth=1.3;const TR=[[],[],[]];
  for(const c of ALL){`);
    ch('if(Math.random()<.25+lv*.5&&', 'const parImage=Math.min(3,dt*60);if(Math.random()<(.25+lv*.5)*parImage&&');
    ch('Math.random()<Math.min(.5,.04+P.placed*.012)){', 'Math.random()<Math.min(.5,.04+P.placed*.012)*parImage){');
    ch('Math.random()<.02+lv*.04)crackle', 'Math.random()<(.02+lv*.04)*parImage)crackle');
  },
  particules(ch) {
    /* les cases vides sont passées sans rien calculer, et le tirage au sort reste un petit entier */
ch(`let s = 2463534242;
const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; };`, `const graine = new Int32Array([2463534242]);
const rnd = () => { let s = graine[0]; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; graine[0] = s; return s >>> 2; };`);
    ch(`      const x = rev ? rx1 - 1 - k : rx0 + k, i = row + x, t = type[i];
`, `      const x = rev ? rx1 - 1 - k : rx0 + k, i = row + x, t = type[i];
      if (t === EMPTY && temp[i] === AMBIENT) continue;
`);
    /* une matière inerte (sable, pierre...) saute tout l'examen thermique tant qu'elle ne change pas d'état */
    ch(`  if (T.fire[t] && g.temp[i] < T.temp0[t]) g.temp[i] = T.temp0[t];
  let tp = g.temp[i];`, `  let tp = g.temp[i];
  if (INERTE[t] && tp < T.hiT[t] && tp > T.loT[t]) return false;
  if (T.fire[t] && tp < T.temp0[t]) tp = g.temp[i] = T.temp0[t];`);
    ch('function thermalStep(i, x, y, t) {', `let INERTE = new Uint8Array(256);
function thermalStep(i, x, y, t) {`);
    ch('initReactions(data.reactions);', `initReactions(data.reactions);
  INERTE = Uint8Array.from(M.list, (m, t) => T.fire[t] || T.evap[t] || T.emitMat[t] >= 0 || T.clone[t] || T.lifespan[t] || T.vanish[t] || T.spent[t] || T.hasFuel[t] ? 0 : 1);`);
    ch('|| tint[i] || M.list[t].tcolor) {', '|| tint[i] || TCOL[t]) {');
    ch('const n = M.n; LUT = new Uint32Array(n * 32);', 'const n = M.n; TCOL = Uint8Array.from(M.list, m => m.tcolor ? 1 : 0); LUT = new Uint32Array(n * 32);');
    ch('glowBuf, LUT,', 'glowBuf, TCOL, LUT,');
  },
};
