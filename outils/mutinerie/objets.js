/* Fabrique les images des maps de Mutinerie : le décor en volume, vu de dessus en biais. Ne part pas sur le site : seules les images et la grille y vont.
   Pour changer une map : modifier maps.js, puis `node outils/mutinerie/maps.mjs`. Les fonctions courtes ci-dessous posent des objets ; x va vers la droite, z vers le bas, y vers le haut. */
import * as T from '/public/js/jeux/mutinerie/three.js';
const rd=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;
let sc,P0;
const env=(()=>{const s=new T.Scene();s.background=new T.Color(.10,.10,.115);const p=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
p(-6,6,7,6,5,'#ffffff',4.2);p(7,2,5,2.4,8,'#fff4f2',2.4);p(0,9,-1,9,4,'#ffffff',2.2);p(-7,1,-5,3,8,'#ff2a40',4);p(7,3,-6,3,8,'#ff2a40',4);p(0,-6,3,12,6,'#3a1016',1);
return new T.PMREMGenerator(rd).fromScene(s,.02).texture})();
const M=(c,r=.35,m=0,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,envMap:env,envMapIntensity:.8,...o});
const L=(c,i=1)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)});m.userData.lum=true;return m};
const V=(x,y,z=0)=>new T.Vector3(x,y,z);
const mk=(g,m,p)=>{const o=new T.Mesh(g,m);const lu=m.isMeshBasicMaterial||(m.userData&&m.userData.lum);o.castShadow=!lu;o.receiveShadow=!lu;(p||sc).add(o);return o};
const grp=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);(p||sc).add(g);return g};
function tube(pts,r,m,p,caps=true){const c=new T.CatmullRomCurve3(pts,false,'centripetal'),o=mk(new T.TubeGeometry(c,Math.max(24,pts.length*5),r,16),m,p);if(caps)for(const q of[pts[0],pts[pts.length-1]])mk(new T.SphereGeometry(r,16,12),m,p).position.copy(q);return o}
function tronc(a,b,r1,r2,m,p){const d=b.clone().sub(a),l=d.length(),pr=[];const n=10;for(let i=0;i<=n;i++){const t=i/n*Math.PI/2;pr.push(new T.Vector2(Math.sin(t)*r1,-Math.cos(t)*r1*.6))}for(let i=0;i<=n;i++){const t=i/n*Math.PI/2;pr.push(new T.Vector2(Math.cos(t)*r2,l+Math.sin(t)*r2*.6))}
const o=mk(new T.LatheGeometry(pr,40),m,p);o.position.copy(a);o.quaternion.setFromUnitVectors(V(0,1),d.normalize());return o}
const boule=(p,r,m,g)=>{const o=mk(new T.SphereGeometry(r,40,30),m,g);o.position.copy(p);return o};
const mt=(c,r=.7,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMap:env,envMapIntensity:.25,...o});
const K={inox:mt('#8b919c',.35,.6),inoxS:mt('#565b66',.4,.6),bois:mt('#6d4328',.7),boisC:mt('#a8703f',.65),carton:mt('#a5794a',.9),cartonS:mt('#7d5833',.9),rouge:mt('#c0132a',.5),rougeS:mt('#6d0d1e',.6),noir:mt('#16171c',.5),gris:mt('#3a3d48',.6),blanc:mt('#dedbe0',.55),bleu:mt('#2b4f8f',.6),vert:mt('#2f6b45',.7),jaune:mt('#d9a21c',.6),viande:mt('#8d4422',.75),viande2:mt('#a95a2c',.75),brique:mt('#4a201f',.9),roche:mt('#2a2226',.95),creme:mt('#efe5cf',.8)};
const glow=(c,i=1)=>L(c,i);const G={rouge:glow('#ff2140'),blanc:glow('#fff3ea'),bleu:glow('#7db6ff'),amb:glow('#ffb35c'),vert:glow('#5fe39a')};
function bx(x,z,w,d,h,m,y=0,r=.06){const p=Math.min(w,d),g=p>.25&&h>.05?rbx(w,h,d,Math.min(r<.06?r:.08,h*.32,p*.2),Math.min(.2,p*.22)):new T.BoxGeometry(w,h,d);const o=mk(g,m,P0);o.position.set(x+w/2,y+h/2,z+d/2);return o}
const arrondi=(a,b,c)=>{const s=new T.Shape(),q=Math.PI/2;s.absarc(a-c,b-c,c,0,q);s.absarc(c-a,b-c,c,q,2*q);s.absarc(c-a,c-b,c,2*q,3*q);s.absarc(a-c,c-b,c,3*q,4*q);s.closePath();return s};
/* une boîte aux coins ronds : r, l'arrondi des arêtes ; c, celui des coins vus de dessus */
const rbx=(w,h,d,r,c)=>{const g=new T.ExtrudeGeometry(arrondi(w/2-r,d/2-r,Math.max(.01,c-r)),{depth:h-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:6});g.rotateX(-Math.PI/2);g.translate(0,-h/2+r,0);return g};
function cy(x,z,r,h,m,y=0,r2=r,n=32){const o=mk(new T.CylinderGeometry(r2,r,h,n),m,P0);o.position.set(x,y+h/2,z);return o}
function tex(w,h,f,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
function sol(type,c1,c2){return (g,w,h)=>{g.fillStyle=c1;g.fillRect(0,0,w,h);
 if(type=='damier'){g.fillStyle=c2;g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2)}
 if(type=='carreau'){g.strokeStyle=c2;g.lineWidth=w*.03;g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke()}
 if(type=='bois'){for(let i=0;i<4;i++){g.fillStyle=i%2?c2:c1;g.fillRect(0,i*h/4,w,h/4);g.fillStyle='#0005';g.fillRect(0,i*h/4,w,2);g.fillRect((i*73)%w,i*h/4,2,h/4)}}
 if(type=='tole'){g.strokeStyle=c2;g.lineWidth=3;for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.beginPath();const X=i*w/4+w/8,Y=j*h/4+h/8,s=(i+j)%2?1:-1;g.moveTo(X-8,Y-8*s);g.lineTo(X+8,Y+8*s);g.stroke()}g.strokeStyle='#0006';g.lineWidth=2;g.strokeRect(0,0,w,h)}
 if(type=='beton'){let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<900;i++){g.fillStyle=R()<.5?'#ffffff08':'#00000014';g.fillRect(R()*w,R()*h,R()*9,R()*9)}g.fillStyle='#0004';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h)}
 if(type=='moquette'){let s=5;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<1600;i++){g.fillStyle=R()<.5?c2:'#0003';g.fillRect(R()*w,R()*h,2,2)}}}}
const caisse=(x,z,s=1.2,y=0,m=K.carton)=>{bx(x,z,s,s,s*.85,m,y);bx(x+s*.42,z-.01,s*.16,s+.02,s*.86,K.boisC,y+.005,.01)};
const ecran=(x,y,z,w,h,m,ry=0)=>{const g=grp(P0,x,y,z);g.rotation.y=ry;const a=mk(new T.BoxGeometry(w+.14,h+.14,.1),K.noir,g);const b=mk(new T.PlaneGeometry(w,h),m,g);b.position.z=.06;return g};
const texte=(l,w,h,o={})=>new T.MeshBasicMaterial({map:tex(o.pw||512,(o.pw||512)*h/w,(g,W,H)=>{g.fillStyle=o.bg||'#17060a';g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.fillStyle=o.c||'#fff';l.forEach((t,i)=>{g.font=(o.f||'900 '+Math.round(H/(l.length+.6))+'px Big');g.fillStyle=(o.cs&&o.cs[i])||o.c||'#fff';g.fillText(t,W/2,H*(i+.5+.05)/l.length)})})});
const mur=(x,z,w,h,m,y=.9)=>{const o=mk(new T.PlaneGeometry(w,h),m,P0);o.position.set(x,y+h/2,z+.05);return o};
const table=(x,z,w=2.4,d=1.5)=>{bx(x,z,w,d,.12,K.boisC,.95,.03);bx(x+w/2-.15,z+d/2-.15,.3,.3,.95,K.noir)};
const assise=(x,z,w,d,m=K.rouge,dos='n')=>{bx(x,z,w,d,.55,m);if(dos=='n')bx(x,z,w,.25,1.15,m);if(dos=='s')bx(x,z+d-.25,w,.25,1.0,m);if(dos=='o')bx(x,z,.25,d,1.15,m);if(dos=='e')bx(x+w-.25,z,.25,d,1.15,m)};
const chaise=(x,z,m=K.noir)=>{cy(x,z,.34,.1,m,.55);cy(x,z,.07,.55,K.inoxS)};
const plante=(x,z)=>{cy(x,z,.4,.7,K.noir,0,.48);for(let i=0;i<9;i++){const a=i*2.4,o=mk(new T.ConeGeometry(.16,1.1,6),K.vert,P0);o.position.set(x+Math.cos(a)*.3,1.1+(i%3)*.15,z+Math.sin(a)*.3);o.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6)}};
const tapis=(x,z,w,d,c)=>{const m=mt(c,.95),cl=new T.MeshStandardMaterial({color:'#'+m.color.clone().lerp(new T.Color('#ffd9c0'),.3).getHexString(),roughness:.95});[[0,m,.02],[.16,cl,.0225],[.23,m,.025]].forEach(([e,q,y])=>{const o=mk(new T.ShapeGeometry(arrondi(w/2-e,d/2-e,Math.min(.45,d*.2)-e*.6),10),q,P0);o.rotation.x=-Math.PI/2;o.position.set(x+w/2,y,z+d/2);o.castShadow=false})};
const poste=(x,z,m=G.bleu,ry=0)=>{bx(x,z,2.2,1.2,1,K.boisC);ecran(x+1.1,1.5,z+.35,1.3,.75,m,ry);bx(x+.6,z+.75,1,.3,.05,K.noir,1,.01);chaise(x+1.1,z+1.8)};
const danger=(w,h)=>new T.MeshBasicMaterial({map:tex(256,256*h/w,(g,W,H)=>{g.fillStyle='#e8b016';g.fillRect(0,0,W,H);g.fillStyle='#17171b';for(let i=-H;i<W+H;i+=H*2){g.beginPath();g.moveTo(i,H);g.lineTo(i+H,0);g.lineTo(i+H*2,0);g.lineTo(i+H,H);g.fill()}})});
const bande=(x,z,w,d)=>{const o=mk(new T.PlaneGeometry(Math.max(w,d),Math.min(w,d)),danger(Math.max(w,d),Math.min(w,d)),P0);o.rotation.x=-Math.PI/2;if(d>w)o.rotation.z=Math.PI/2;o.position.set(x+w/2,.03,z+d/2)};
const trefle=(bg,fg)=>new T.MeshBasicMaterial({transparent:true,map:tex(256,256,(g,W)=>{const c=W/2;g.fillStyle=bg;g.beginPath();g.arc(c,c,c-4,0,7);g.fill();g.fillStyle=fg;for(let i=0;i<3;i++){const a=i*2.0944-Math.PI/2;g.beginPath();g.moveTo(c,c);g.arc(c,c,c*.8,a-.5236,a+.5236);g.fill()}g.fillStyle=bg;g.beginPath();g.arc(c,c,c*.24,0,7);g.fill();g.fillStyle=fg;g.beginPath();g.arc(c,c,c*.15,0,7);g.fill()})});
const plat=(x,z,r,m,y=.03)=>{const o=mk(new T.CircleGeometry(r,48),m,P0);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);return o};
const tuyau=(pts,r,m)=>tube(pts.map(q=>V(...q)),r,m,P0);
const droit=(a,b,r,m)=>{const A=V(...a),B=V(...b);const o=mk(new T.CylinderGeometry(r,r,A.distanceTo(B),20),m,P0);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1),B.sub(A).normalize());return o};
const bidon=(x,z,y=0)=>{cy(x,z,.5,1.25,K.jaune,y);cy(x,z,.52,.07,K.noir,y+.4);cy(x,z,.52,.07,K.noir,y+.85);plat(x,z,.36,trefle('#d9a21c','#17171b'),y+1.26)};
const bouton=(x,z)=>{cy(x,z,.75,.75,K.noir,0,.62);cy(x,z,.42,.22,L('#ff2140',1.05),.75)};
const lumiere=(x,y,z,c,i,d)=>{const l=new T.PointLight(c,i,d,1.4);l.position.set(x,y,z);P0.add(l)};
const herbe=['beton','#35492f','#444',4];
const arbre=(x,z)=>{cy(x,z,1.1,.35,K.gris);cy(x,z,.2,1.8,K.bois,.2);for(const[a,b,c,r]of[[0,2.6,0,1.15],[.7,2.2,.3,.8],[-.6,2.3,-.3,.85],[.1,3.2,-.2,.75]]){const o=mk(new T.IcosahedronGeometry(r,2),K.vert,P0);o.position.set(x+a,b,z+c)}};
const ligne=(x,z,w,d,c='#f3eee6')=>{const o=mk(new T.PlaneGeometry(w,d),mt(c,.7),P0);o.rotation.x=-Math.PI/2;o.position.set(x+w/2,.025,z+d/2);o.castShadow=false};
const cercle=(x,z,r,c='#f3eee6')=>{const o=mk(new T.RingGeometry(r-.07,r+.07,64),mt(c,.7),P0);o.rotation.x=-Math.PI/2;o.position.set(x,.027,z);o.castShadow=false};
const casiers=(x,z,n,m=K.rouge)=>{for(let i=0;i<n;i++){bx(x+i*.8,z,.74,.8,2.1,i%5==3?K.rougeS:m,0,.03);bx(x+i*.8+.5,z+.79,.1,.04,.25,K.noir,1,.005);bx(x+i*.8+.18,z+.79,.38,.03,.05,K.noir,1.75,.005)}};
const pupitre=(x,z)=>{bx(x,z,1.5,.85,.1,K.boisC,.85,.02);for(const a of[.1,1.3])bx(x+a,z+.35,.09,.09,.85,K.noir,0,.01);bx(x+.4,z+1.15,.7,.6,.5,K.rouge);bx(x+.4,z+1.68,.7,.08,1.0,K.rouge,0,.02)};
const livres=(x,z,w)=>{bx(x,z,w,.7,2.1,K.bois,0,.02);for(let j=0;j<3;j++)for(let i=0;i<w/.22-1;i++)bx(x+.12+i*.22,z+.62,.18,.14,.38+((i*7+j*3)%4)*.04,[K.rouge,K.bleu,K.blanc,K.vert,K.jaune,K.rougeS][(i*5+j*2)%6],.15+j*.66,.005)};
const lit=(x,z,m=K.bleu)=>{bx(x,z,1.9,3.3,.6,K.inox);bx(x+.1,z+.1,1.7,3.1,.22,K.blanc,.6);bx(x+.1,z+1.6,1.7,1.6,.1,m,.8);bx(x+.3,z+.2,1.3,.7,.2,K.blanc,.82)};
const armoire=(x,z,w=1.2,d=1,v=G.vert)=>{bx(x,z,w,d,2.05,K.gris);bx(x+.15,z+d-.01,w-.3,.04,.5,K.noir,1.2,.01);for(let i=0;i<3;i++)bx(x+.2+i*.25,z+d+.02,.12,.03,.12,[v,G.amb,G.rouge][i],1.4,.005)};
const conteneur=(x,z,w,d,m)=>{bx(x,z,w,d,2.1,m,0,.05);if(w>d)for(let i=.3;i<w-.2;i+=.45)bx(x+i,z+d-.02,.12,.06,1.8,m,.15,.01);bx(x+.2,z+.2,w-.4,d-.4,.06,K.gris,2.1,.01)};
const liquide=(c,e)=>new T.MeshPhysicalMaterial({color:c,emissive:e,roughness:.1});
/* pose tout ce que fait f, décalé de dx et dz */
const en=(dx,dz,f)=>{const s=P0;P0=grp(s,dx,0,dz);f();P0=s};

/* ---- la map : sols, murs, objets. Un sol existe là où il y a une salle ou un couloir, sauf sous une cloison */
const dans=(r,x,z)=>x>r[0]&&x<r[0]+r[2]&&z>r[1]&&z<r[1]+r[3];
function interieur(D){const pleins=[...D.salles.flatMap(s=>[s.r,...(s.plus||[])]),...D.couloirs];return(x,z)=>pleins.some(r=>dans(r,x,z))&&!D.cloisons.some(r=>dans(r,x,z))}
let objets,neons=[],voiles=null;
function monte(D){sc=new T.Scene();P0=sc;neons=[];voiles=null;const g=grp(sc),inn=interieur(D);P0=g;
 const fl=(r,sp,y)=>{const[ty,a,b,ec]=sp;const m=new T.MeshStandardMaterial({map:tex(256,256,sol(ty,a,b),r[2]/ec,r[3]/ec),roughness:ty=='damier'||ty=='carreau'?.72:.9,metalness:ty=='tole'?.4:0,envMap:env,envMapIntensity:.25});const o=mk(new T.PlaneGeometry(r[2],r[3]),m,g);o.rotation.x=-Math.PI/2;o.position.set(r[0]+r[2]/2,y,r[1]+r[3]/2);o.castShadow=false};
 /* dessous, un sol un peu plus large : les murs sont posés au quart d'unité, il resterait sinon un filet noir à leur pied */
 const large=([x,z,w,h])=>[x-.13,z-.13,w+.26,h+.26];D.couloirs.forEach(r=>fl(large(r),D.sol,-.02));D.salles.forEach(s=>[s.r,...(s.plus||[])].forEach(r=>fl(large(r),s.sol,-.01)));
 D.couloirs.forEach(r=>fl(r,D.sol,0));D.salles.forEach(s=>[s.r,...(s.plus||[])].forEach(r=>fl(r,s.sol,.004)));
 const q=.25,hm=2.6,cells=[];
 for(let z=-2;z<D.h+2;z+=q)for(let x=-2;x<D.w+2;x+=q){const cx=x+q/2,cz=z+q/2;if(inn(cx,cz))continue;let pr=false;for(let a=-2;a<=2&&!pr;a++)for(let b=-2;b<=2;b++)if(inn(cx+a*q,cz+b*q)){pr=true;break}
  if(!pr)continue;let sud=false,nord=false;for(let k=1;k<=8;k++)if(inn(cx,cz-k*q))sud=true;for(let k=1;k<=4;k++)if(inn(cx,cz+k*q))nord=true;cells.push([x,z,sud&&!nord?.55:sud?1.3:hm])}
 cells.sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0]);const rangs=[];for(const c of cells){const l=rangs[rangs.length-1];if(l&&l[1]==c[1]&&l[2]==c[2]&&Math.abs(l[0]+l[3]-c[0])<1e-6)l[3]+=q;else rangs.push([c[0],c[1],c[2],q])}
 const plinthe=mt('#'+new T.Color(D.mur[0]).multiplyScalar(.45).getHexString(),.7);const mf=mt(D.mur[0],.8),mh=mt(D.mur[1],.6);for(const[x,z,h,w]of rangs){const o=mk(new T.BoxGeometry(w,h,q),[mf,mf,mh,mf,mf,mf],g);o.position.set(x+w/2,h/2,z+q/2)}
 for(const s of D.salles){const[x,z,w]=s.r,Q=.5;let a=null;for(let i=0;i<=w/Q;i++){const xx=x+i*Q+Q/2,m=i<w/Q&&!inn(xx,z-.3)&&inn(xx,z+.2);if(m&&a===null)a=xx-Q/2;if(!m&&a!==null){const l=xx-Q/2-a;if(l>.4){const o=mk(new T.BoxGeometry(l,.07,.04),s.neon||G.rouge,g);o.position.set(a+l/2,hm-.2,z+.02);neons.push([a,z,l,s.neon||G.rouge]);mk(new T.BoxGeometry(l,.2,.05),plinthe,g).position.set(a+l/2,.1,z+.025)}a=null}}}
 P0=objets=grp(g);D.deco();P0=g;
 for(const s of D.salles){const n=Math.max(1,Math.round(s.r[2]/s.r[3]/1.25)),pw=s.r[2]/n;for(let i=0;i<n;i++){const l=new T.PointLight(s.lum||'#ffd9b8',(s.li||30)*1.25/(n>1?1.5:1),Math.max(pw,s.r[3])*1.3,1.1);l.position.set(s.r[0]+pw*(i+.5),6.4,s.r[1]+s.r[3]*.52);g.add(l)}}
 const cx=D.w/2,cz=D.h/2,r=52;sc.add(new T.HemisphereLight('#cdd3ea','#33181d',1.1));const d=new T.DirectionalLight('#dfe4ff',1);d.position.set(cx-r*.5,r*1.5,cz+r*.35);d.target.position.set(cx,0,cz);d.castShadow=true;const s=d.shadow;s.mapSize.set(8192,8192);Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:r*4});s.bias=-.0006;s.normalBias=.03;sc.add(d,d.target);ambiance(D)}

/* ---- ce qui donne du relief, calculé une fois pour toutes dans l'image : le sol s'assombrit au pied des murs et des meubles, et les néons éclairent le mur et le sol */
function ambiance(D){const e=10,w=Math.round(D.w*e),h=Math.round(D.h*e),caches=[];objets.updateMatrixWorld(true);objets.traverse(o=>{if(o.isMesh&&new T.Box3().setFromObject(o).min.y>1.15){o.visible=false;caches.push(o)}});
 const b=lit8(dessus(0,0,D.w,D.h),w,h,'p.y/4.');caches.forEach(o=>o.visible=true);const toile=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},p=toile(),g=p.getContext('2d'),d=g.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=((h-1-j)*w+i)*4,y=b[k]/255*4;d.data[(j*w+i)*4+3]=y>.12?Math.min(255,110+y*90):0}g.putImageData(d,0,0);
 const f=toile(),q=f.getContext('2d');for(const[flou,force]of[[e*.18,.5],[e*.8,.56]]){q.filter=`blur(${flou}px)`;q.globalAlpha=force;q.drawImage(p,0,0)}
 voiles=grp(sc);const pose=(m,x,y,z,l,h,plat)=>{const o=new T.Mesh(new T.PlaneGeometry(l,h),m);if(plat)o.rotation.x=-Math.PI/2;o.position.set(x,y,z);voiles.add(o);return o},t=new T.CanvasTexture(f);t.colorSpace=T.SRGBColorSpace;
 pose(new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),D.w/2,.035,D.h/2,D.w,D.h,true);
 const halo=(haut)=>{const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d'),v=x.createLinearGradient(0,0,0,64);if(haut){v.addColorStop(0,'#fff0');v.addColorStop(.17,'#fff');v.addColorStop(.45,'#fff5');v.addColorStop(1,'#fff0')}else{v.addColorStop(0,'#fff');v.addColorStop(.4,'#fff5');v.addColorStop(1,'#fff0')}x.fillStyle=v;x.fillRect(0,0,128,64);const u=x.createLinearGradient(0,0,128,0);u.addColorStop(0,'#0000');u.addColorStop(.08,'#000');u.addColorStop(.92,'#000');u.addColorStop(1,'#0000');x.globalCompositeOperation='destination-in';x.fillStyle=u;x.fillRect(0,0,128,64);return new T.CanvasTexture(c)},hm=halo(true),hs=halo(false);
 for(const[x,z,l,m]of neons){const M=(map,opacity)=>new T.MeshBasicMaterial({map,color:m.color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending});pose(M(hm,.34),x+l/2,1.72,z+.045,l,1.76);pose(M(hs,.13),x+l/2,.04,z+1.5,l,3,true)}}

/* ---- les images. INC : inclinaison de la vue. Un point (x, y, z) tombe en (x, z·cos - y·sin), en unités */
const INC=36*Math.PI/180,CO=Math.cos(INC),SI=Math.sin(INC);
function vue(x,y,w,h){const c=new T.OrthographicCamera(x,x+w,-y,-y-h,-200,400);c.position.set(0,100*CO,100*SI);c.lookAt(0,0,0);return c}
function dessus(x,z,w,h){const c=new T.OrthographicCamera(x,x+w,-z,-z-h,-50,150);c.position.set(0,60,0);c.up.set(0,0,-1);c.lookAt(0,0,0);return c}
const mesure=(f)=>new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`varying vec3 p;void main(){float v=clamp((${f}),0.,1.)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);}`});
function prend(cam,w,h,type,q){rd.setPixelRatio(1);rd.setSize(w,h);rd.setClearColor(0,0);rd.render(sc,cam);return type&&rd.domElement.toDataURL(type,q)}
function lit8(cam,w,h,f){if(voiles)voiles.visible=false;const m=sc.overrideMaterial=mesure(f),oc=rd.outputColorSpace;rd.outputColorSpace=T.LinearSRGBColorSpace;const cible=new T.WebGLRenderTarget(w,h);rd.setRenderTarget(cible);rd.setClearColor(0,0);rd.shadowMap.autoUpdate=false;rd.clear();rd.render(sc,cam);const b=new Uint8Array(w*h*4);rd.readRenderTargetPixels(cible,0,0,w,h,b);rd.setRenderTarget(null);cible.dispose();sc.overrideMaterial=null;rd.outputColorSpace=oc;rd.shadowMap.autoUpdate=true;if(voiles)voiles.visible=true;return b}
/* la grille : 4 cases par unité. Une case est pleine si un objet y dépasse 30 cm, opaque s'il dépasse 1,70 m. Ce qui est en hauteur (tuyaux, arbres) ne compte pas */
function grille(D){const n=4,k=3,w=D.w*n*k,h=D.h*n*k,inn=interieur(D),caches=[];
 objets.updateMatrixWorld(true);objets.traverse(o=>{if(!o.isMesh)return;const b=new T.Box3().setFromObject(o);if(b.min.y>1.15){o.visible=false;caches.push(o)}});
 const b=lit8(dessus(0,0,D.w,D.h),w,h,'p.y/4.');caches.forEach(o=>o.visible=true);
 const W=D.w*n,H=D.h*n,plein=new Uint8Array(W*H),opaque=new Uint8Array(W*H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){let a=0,o=0;for(let u=0;u<k;u++)for(let v=0;v<k;v++){const y=b[((h-1-(j*k+u))*w+i*k+v)*4]/255*4;if(y>.3)a++;if(y>1.7)o++}const x=(i+.5)/n,z=(j+.5)/n,mur=!inn(x,z);
  plein[j*W+i]=mur||a>=4||(D.eau||[]).some(r=>dans(r,x,z))?1:0;opaque[j*W+i]=mur||o>=5?1:0}
 return{W,H,plein,opaque}}
function profondeur(x,y,w,h,s){const W=Math.round(w*s),H=Math.round(h*s),b=lit8(vue(x,y,w,h),W,H,'(p.z+2.)/63.75'),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),d=g.createImageData(W,H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=b[((H-1-j)*W+i)*4],k=(j*W+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=v;d.data[k+3]=255}g.putImageData(d,0,0);return c.toDataURL('image/png')}
export{T,V,K,G,L,mt,mk,grp,M,env,P0,bx,cy,tex,tube,tronc,boule,droit,tuyau,caisse,ecran,texte,mur,table,assise,chaise,plante,tapis,poste,danger,bande,trefle,plat,bidon,bouton,lumiere,arbre,ligne,cercle,casiers,pupitre,livres,lit,armoire,conteneur,liquide,en,monte,vue,prend,grille,profondeur,CO,SI};
