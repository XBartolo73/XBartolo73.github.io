/* Dibujo en milímetros. Todo acaba en trazados (también el texto), así el PDF y la pantalla son idénticos y ninguna imprenta pide fuentes. */
(function(g){
const f=n=>{const r=Math.round(n*1000)/1000;return Object.is(r,-0)?'0':String(r)};
const CA={},FALTAN=new Set();
/* Reparte un texto entre la fuente y su ampliación; lo que no exista en ninguna se apunta en FALTAN */
const tiene=(F,c)=>F&&F.charToGlyphIndex(c)>0;
function tramos(F,fu,t){const o=[];let u=null;for(const c of String(t).normalize('NFC')){const k=c===' '||tiene(F[fu],c)?fu:tiene(F[fu+'_x'],c)?fu+'_x':tiene(F.alegreya,c)?'alegreya':tiene(F.alegreya_x,c)?'alegreya_x':null;
  if(!k){if(!/[\uFE00-\uFE0F\u200B-\u200F\s]/.test(c))FALTAN.add(c);continue}if(u&&u.k===k)u.t+=c;else o.push(u={k,t:c})}return o}
class Hoja{
  constructor(W,H,F){this.W=W;this.H=H;this.F=F;this.it=[]}
  ruta(d,o){this.it.push({d,f:o.f||null,s:o.s||null,w:o.w||0,a:o.a==null?1:o.a,e:o.e||0})}
  rect(x,y,w,h,o){this.ruta([['M',x,y],['L',x+w,y],['L',x+w,y+h],['L',x,y+h],['Z']],o)}
  linea(x1,y1,x2,y2,o){this.ruta([['M',x1,y1],['L',x2,y2]],o)}
  elipse(x,y,a,b,o,gi=0){const k=.5522847,c=Math.cos(gi),s=Math.sin(gi),p=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
    this.ruta([['M',...p(a,0)],['C',...p(a,b*k),...p(a*k,b),...p(0,b)],['C',...p(-a*k,b),...p(-a,b*k),...p(-a,0)],['C',...p(-a,-b*k),...p(-a*k,-b),...p(0,-b)],['C',...p(a*k,-b),...p(a,-b*k),...p(a,0)],['Z']],o)}
  mide(t,fu,z,esp=0){const M=CA[fu]||(CA[fu]=new Map());let u=M.get(t);if(u===undefined){u=tramos(this.F,fu,t).reduce((a,r)=>a+this.F[r.k].getAdvanceWidth(r.t,100)/100,0);M.set(t,u)}return u*z+esp*z*Math.max(0,[...t].length-1)}
  texto(t,x,y,fu,z,o={}){const esp=o.esp||0,w=this.mide(t,fu,z,esp);let cx=o.an==='c'?x-w/2:o.an==='d'?x-w:x;const d=[];
    const mete=(k,s,px)=>{for(const c of this.F[k].getPath(s,px,y,z).commands){if(c.type==='Q'){const u=d[d.length-1],n=u.length,ax=u[n-2],ay=u[n-1];d.push(['C',ax+(c.x1-ax)*2/3,ay+(c.y1-ay)*2/3,c.x+(c.x1-c.x)*2/3,c.y+(c.y1-c.y)*2/3,c.x,c.y])}
      else if(c.type==='C')d.push(['C',c.x1,c.y1,c.x2,c.y2,c.x,c.y]);else if(c.type==='Z'){d.push(['Z'])}else d.push([c.type,c.x,c.y])}};
    for(const r of tramos(this.F,fu,t)){const G=this.F[r.k];if(esp)for(const ch of r.t){mete(r.k,ch,cx);cx+=G.getAdvanceWidth(ch,z)+esp*z}else{mete(r.k,r.t,cx);cx+=G.getAdvanceWidth(r.t,z)}}
    if(d.length)this.ruta(d,{f:o.f,a:o.a});return w}
  svg(attrs=''){return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(this.W)} ${f(this.H)}" ${attrs}>`+this.it.map(i=>`<path d="${i.d.map(c=>c[0]+c.slice(1).map(f).join(' ')).join('')}" fill="${i.f||'none'}"${i.s?` stroke="${i.s}" stroke-width="${f(i.w)}" stroke-linecap="round" stroke-linejoin="round"`:''}${i.a<1?` opacity="${i.a}"`:''}/>`).join('')+'</svg>'}
}
const PT=72/25.4,rgb=h=>[1,3,5].map(i=>f(parseInt(h.slice(i,i+2),16)/255)).join(' ');
/* PDF vectorial escrito a mano: páginas de trazados, comprimido con CompressionStream si existe */
async function pdf(hojas,titulo){
  const enc=new TextEncoder(),tro=[],pos=[];let len=0;const echa=b=>{const u=typeof b==='string'?enc.encode(b):b;tro.push(u);len+=u.length};
  const obj=(n,cab,cuerpo)=>{pos[n]=len;echa(`${n} 0 obj\n${cab}`);if(cuerpo){echa('\nstream\n');echa(cuerpo);echa('\nendstream')}echa('\nendobj\n')};
  echa('%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n');const N=hojas.length,ids=hojas.map((_,i)=>5+i*2);
  const alfas=[...new Set(hojas.flatMap(h=>h.it.map(i=>i.a)))];
  const hex='FEFF'+[...titulo].map(c=>{let o='';for(let i=0;i<c.length;i++)o+=c.charCodeAt(i).toString(16).padStart(4,'0');return o}).join('').toUpperCase();
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${N}/Kids[${ids.map(i=>i+' 0 R').join(' ')}]>>`);
  obj(3,`<</Title<${hex}>/Producer(GORIX)>>`);obj(4,`<</ExtGState<<${alfas.map((a,i)=>`/A${i}<</ca ${a}/CA ${a}>>`).join('')}>>>>`);
  for(let k=0;k<N;k++){const h=hojas[k];let s=`${f(PT)} 0 0 ${f(-PT)} 0 ${f(h.H*PT)} cm 1 J 1 j\n`,ul={};
    const L=[];for(const i of h.it){if(ul.a!==i.a){L.push(`/A${alfas.indexOf(i.a)} gs`);ul.a=i.a}
      if(i.f&&ul.f!==i.f){L.push(rgb(i.f)+' rg');ul.f=i.f}if(i.s&&ul.s!==i.s){L.push(rgb(i.s)+' RG');ul.s=i.s}if(i.s&&ul.w!==i.w){L.push(f(i.w)+' w');ul.w=i.w}
      L.push(i.d.map(c=>c[0]==='Z'?'h':c.slice(1).map(f).join(' ')+' '+({M:'m',L:'l',C:'c'})[c[0]]).join(' ')+' '+(i.f&&i.s?'B':i.f?'f':'S'))}
    s+=L.join('\n');let b=enc.encode(s),fl='';
    if(typeof CompressionStream!=='undefined'){b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());fl='/Filter/FlateDecode'}
    obj(ids[k],`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(h.W*PT)} ${f(h.H*PT)}]/Resources 4 0 R/Contents ${ids[k]+1} 0 R>>`);obj(ids[k]+1,`<</Length ${b.length}${fl}>>`,b)}
  const M=5+N*2,x=len;echa(`xref\n0 ${M}\n0000000000 65535 f \n`);for(let i=1;i<M;i++)echa(String(pos[i]).padStart(10,'0')+' 00000 n \n');
  echa(`trailer\n<</Size ${M}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
  const out=new Uint8Array(len);let o=0;for(const t of tro){out.set(t,o);o+=t.length}return out}

/* ---------- Estilos ---------- */
const EST={
 azulejo:{pap:'#fbfaf4',tin:'#14305e',ac:'#1f55a5',cel:'#ffffff',bor:'#1f55a5',num:'#1f55a5',nom:'marcellus',cl:'alegreya',cb:'alegreyab',marco:.118},
 olivo:{pap:'#faf8f0',tin:'#2c3424',ac:'#6b7a45',cel:'#fffefa',bor:'#59663a',num:'#6b7a45',nom:'gilda',cl:'spectral',cb:'spectralb',marco:.075},
 imprenta:{pap:'#ffffff',tin:'#111111',ac:'#111111',cel:'#ffffff',bor:'#111111',num:'#111111',nom:'abril',cl:'oldstd',cb:'oldstdb',marco:.07}};

function azulejo(h,x,y,t,v,q){ // un azulejo; v fija el dibujo y q el giro
  const A='#1f55a5',B='#7fa8dc',C='#e9b83a',P='#ffffff',m=t/2,cx=x+m,cy=y+m;
  h.rect(x,y,t,t,{f:P,s:'#b9cbe4',w:t*.012});
  const cu=(ex,ey,r,o)=>{const sx=ex?-1:1,sy=ey?-1:1,X=x+(ex?t:0),Y=y+(ey?t:0),k=.5522847*r;return h.ruta([['M',X+sx*r,Y],['C',X+sx*r,Y+sy*k,X+sx*k,Y+sy*r,X,Y+sy*r],...(o.f?[['L',X,Y],['Z']]:[])],o)};
  const petalo=(an,l,a,o,d=0)=>{const c=Math.cos(an),s=Math.sin(an),p=(u,w)=>[cx+u*c-w*s,cy+u*s+w*c];h.ruta([['M',...p(d,0)],['C',...p(d+l*.3,a),...p(d+l*.7,a),...p(d+l,0)],['C',...p(d+l*.7,-a),...p(d+l*.3,-a),...p(d,0)],['Z']],o)};
  if(v===0){for(const[e,g2]of[[0,0],[1,0],[0,1],[1,1]]){cu(e,g2,t*.34,{f:A});cu(e,g2,t*.24,{f:P});cu(e,g2,t*.15,{f:C})}
    for(let i=0;i<8;i++)petalo(i*Math.PI/4,t*(i%2?.25:.42),t*.085,{f:i%2?B:A},t*.03);h.elipse(cx,cy,t*.07,t*.07,{f:C})}
  else if(v===1){for(const[e,g2]of[[0,0],[1,0],[0,1],[1,1]]){cu(e,g2,t*.5,{s:A,w:t*.05});cu(e,g2,t*.36,{f:B});cu(e,g2,t*.2,{f:A})}
    for(let i=0;i<4;i++)petalo(i*Math.PI/2+Math.PI/4,t*.3,t*.07,{f:A},0);h.elipse(cx,cy,t*.055,t*.055,{f:C})}
  else{const n=q;for(const[e,g2]of[[0,0],[1,0],[0,1],[1,1]]){cu(e,g2,t*.2,{f:C});cu(e,g2,t*.2,{s:A,w:t*.03})}
    h.elipse(cx,cy,t*.43,t*.43,{s:A,w:t*.035});for(let i=0;i<n;i++)petalo(i*2*Math.PI/n-Math.PI/2,t*.36,t*Math.min(.09,.42/n),{f:i%2&&n%2===0?B:A},t*.04);h.elipse(cx,cy,t*.06,t*.06,{f:C})}
}
function rama(h,x,y,an,l,lado,rnd,g2){ // rama de olivo: curva, hojas alternas y alguna aceituna
  const V=['#7c8a55','#93a06b','#5f6d3d','#a9b487'],n=Math.round(l/(g2*5.2));let a=an,px=x,py=y;const pts=[[x,y,a]];
  for(let i=0;i<n;i++){a=an+lado*.075*Math.sin(i/n*5.2);px+=Math.cos(a)*l/n;py+=Math.sin(a)*l/n;pts.push([px,py,a])}
  h.ruta(pts.map((p,i)=>[i?'L':'M',p[0],p[1]]),{s:'#6d6a45',w:g2*.55});
  pts.forEach(([X,Y,A],i)=>{if(!i)return;const e=1-.45*i/n;for(const s of[1,-1]){if(rnd()<.1)continue;const b=A+s*(.62+rnd()*.35),L=g2*(9+rnd()*4)*e,w=L*.15,c=Math.cos(b),q=Math.sin(b),p=(u,v)=>[X+u*c-v*q,Y+u*q+v*c];
      h.ruta([['M',X,Y],['C',...p(L*.3,w*1.25),...p(L*.72,w*1.1),...p(L,0)],['C',...p(L*.72,-w*1.1),...p(L*.3,-w*1.25),X,Y],['Z']],{f:V[Math.floor(rnd()*4)]});
      h.linea(...p(L*.08,0),...p(L*.85,0),{s:'#eef0df',w:g2*.16,a:.7});
      if(rnd()<.17){const k=b+s*.5,u=g2*3.6;h.linea(X,Y,X+Math.cos(k)*u,Y+Math.sin(k)*u,{s:'#6d6a45',w:g2*.3});h.elipse(X+Math.cos(k)*(u+g2*1.7),Y+Math.sin(k)*(u+g2*1.7),g2*2.1,g2*1.55,{f:rnd()<.5?'#3f3552':'#6a7440'},k)}}});
  const[X,Y,A]=pts[n],L=g2*7;h.ruta([['M',X,Y],['C',X+Math.cos(A+.3)*L*.5,Y+Math.sin(A+.3)*L*.5,X+Math.cos(A+.15)*L*.8,Y+Math.sin(A+.15)*L*.8,X+Math.cos(A)*L,Y+Math.sin(A)*L],['C',X+Math.cos(A-.15)*L*.8,Y+Math.sin(A-.15)*L*.8,X+Math.cos(A-.3)*L*.5,Y+Math.sin(A-.3)*L*.5,X,Y],['Z']],{f:V[0]})}

function decora(h,e,E,sem){const{W,H}=h,Mo=g.Motor,rnd=Mo.azar(sem);h.rect(0,0,W,H,{f:E.pap});
  if(e==='azulejo'){const mb=W*.022,w=W-2*mb,H2=H-2*mb,nx=Math.round(w/(W*.0815)),t=w/nx,ny=Math.max(3,Math.round(H2/t)),oy=(H-ny*t)/2,a=sem%2,q=5+sem%5;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(i&&j&&i<nx-1&&j<ny-1)continue;const esq=(i===0||i===nx-1)&&(j===0||j===ny-1);azulejo(h,mb+i*t,oy+j*t,t,esq?2:(i+j+a)%2,q)}
    const p=t+W*.008;h.rect(mb+p,oy+p,w-2*p,ny*t-2*p,{s:E.ac,w:W*.0016});return mb+p+W*.022}
  if(e==='olivo'){const u=W*.0021;
    rama(h,W*.05,W*.046,0,W*.3,1,rnd,u);rama(h,W*.046,W*.05,Math.PI/2,W*.46,1,rnd,u);
    rama(h,W*.95,H-W*.046,Math.PI,W*.3,1,rnd,u);rama(h,W*.954,H-W*.05,-Math.PI/2,W*.46,1,rnd,u);return W*.102}
  const m=W*.05;h.linea(m,m,W-m,m,{s:E.tin,w:W*.0042});h.linea(m,m+W*.0062,W-m,m+W*.0062,{s:E.tin,w:W*.0011});h.linea(m,H-m,W-m,H-m,{s:E.tin,w:W*.0042});h.linea(m,H-m-W*.0062,W-m,H-m-W*.0062,{s:E.tin,w:W*.0011});return W*.065}

function parte(h,t,fu,z,w){const o=[];let l='';for(let p of t.split(/\s+/)){while(h.mide(p,fu,z)>w&&p.length>1){let k=p.length-1;while(k>1&&h.mide(p.slice(0,k)+'-',fu,z)>w)k--;if(l){o.push(l);l=''}o.push(p.slice(0,k)+'-');p=p.slice(k)}
  if(l&&h.mide(l+' '+p,fu,z)>w){o.push(l);l=p}else l=l?l+' '+p:p}if(l)o.push(l);return o}

function pistas(h,C,T,E,x,y,w,al,cols,z,pinta){ // reparte las pistas en columnas; devuelve si caben
  const gap=z*1.5,cw=(w-gap*(cols-1))/cols,lh=z*1.2,numw=h.mide('00 ',E.cb,z);let c=0,cy=0;const op=[];
  const salta=()=>{c++;cy=0;return c<cols};
  for(const d of[0,1]){const L=C.pal.filter(p=>p.d===d);if(!L.length)continue;const t0=Math.min(z*1.18,z*1.18*cw/h.mide(T.dir[d],E.cb,z*1.18));let prim=true;
    if(cols>1&&cols%2===0&&d===1&&c<cols/2){c=cols/2;cy=0}
    for(const p of L){const extra=p.n>1?` (${p.n} ${T.pal})`:'';const ls=parte(h,p.p+extra,E.cl,z,cw-numw),alto=ls.length*lh+z*.28;
      const aire=prim&&cy?z*.7:0,cab=prim?t0*1.75+aire:0;if(cy+cab+alto-z*.28>al+1e-6){if(!salta())return null;if(cab+alto-z*.28>al)return null}
      if(prim){op.push(['t',T.dir[d],x+c*(cw+gap),y+cy+(cy?z*.7:0)+t0*.86,E.cb,t0,E.ac]);cy+=cab;prim=false}
      op.push(['t',String(p.num),x+c*(cw+gap),y+cy+z*.82,E.cb,z,E.tin]);ls.forEach((l,i)=>op.push(['t',l,x+c*(cw+gap)+numw,y+cy+z*.82+i*lh,E.cl,z,E.tin]));cy+=alto}}
  if(pinta)op.forEach(o=>h.texto(o[1],o[2],o[3],o[4],o[5],{f:o[6]}));return{ult:c}}

/* Lámina completa. op: {W,H,estilo,titulo,nombres,fecha,lema,solucion,decor} */
function lamina(C,op,F,T){
  const h=new Hoja(op.W,op.H,F),E=EST[op.estilo],{W,H}=h,sem=g.Motor.semilla((op.nombres||'')+(op.fecha||''));
  let m;if(op.decor===false){h.rect(0,0,W,H,{f:E.pap});m=W*.06}else m=decora(h,op.estilo,E,sem);
  const x=m,w=W-2*m;let y=(op.decor===false?m*.8:op.estilo==='azulejo'?m+W*.004:m+W*(op.estilo==='olivo'?.0:.014));
  const cabe=(t,fu,z,mx,esp=0)=>{const a=h.mide(t,fu,z,esp);return a>mx?z*mx/a:z};
  const an=w;
  if(op.titulo){const z=cabe(op.titulo,E.cl,W*.021,an,.04);h.texto(op.titulo,W/2,y+z*.8,E.cl,z,{an:'c',f:E.ac,esp:.04});y+=z*1.25}
  const zn=cabe(op.nombres||' ',E.nom,W*(op.estilo==='imprenta'?.105:.092),an);h.texto(op.nombres,W/2,y+zn*.86,E.nom,zn,{an:'c',f:E.tin});y+=zn*1.2;
  const sub=[op.fecha,op.solucion?T.sol:op.lema].filter(Boolean).join('  ·  ');
  if(sub){const z=cabe(sub,E.cl,W*.0225,an);h.texto(sub,W/2,y+z*.8,E.cl,z,{an:'c',f:E.tin});y+=z*1.25}
  if(op.estilo==='imprenta'&&op.decor!==false){y+=W*.004;h.linea(x,y,x+w,y,{s:E.tin,w:W*.0012});y+=W*.004}
  y+=W*.014;const fin=H-(op.decor===false?m*.8:op.estilo==='azulejo'?m+W*.004:m+W*(op.estilo==='olivo'?0:.008));const libre=fin-y;
  let mej=null;const sep=W*.026;
  for(let fr=.3;fr<=.64;fr+=.02){const ce=Math.min(w/C.W,libre*fr/C.H,W*.062),gh=ce*C.H,al=libre-gh-sep;
    for(const cols of[2,3,4]){let lo=W*.004,hi=W*.026;if(!pistas(h,C,T,E,x,0,w,al,cols,lo))continue;
      for(let k=0;k<14;k++){const mi=(lo+hi)/2;if(pistas(h,C,T,E,x,0,w,al,cols,mi))lo=mi;else hi=mi}
      const s=Math.min(ce/(W*.04),1.15)+1.7*Math.min(lo/(W*.0195),1.12)-(cols===3?.04:0);if(!mej||s>mej.s)mej={s,ce,cols,z:lo,gh,al}}}
  if(!mej)return{error:'texto'};
  // si sobra aire, se reparte
  let real=mej.al;{let lo=0,hi=mej.al;for(let k=0;k<14;k++){const mi=(lo+hi)/2;if(pistas(h,C,T,E,x,0,w,mi,mej.cols,mej.z))hi=mi;else lo=mi}real=hi}
  const aire=Math.max(0,mej.al-real),ce=mej.ce,gx=W/2-ce*C.W/2,gy=y+aire*.32,g0=ce*.035;
  for(const c of C.celdas)h.rect(gx+c.x*ce,gy+c.y*ce,ce,ce,{f:E.cel,s:E.bor,w:ce*.045});
  for(const c of C.celdas){const X=gx+c.x*ce,Y=gy+c.y*ce;if(c.num)h.texto(String(c.num),X+ce*.09,Y+ce*.3,E.cb,ce*.28,{f:E.num});
    if(op.solucion||(op.letras&&op.letras(c)))h.texto(c.l,X+ce/2,Y+ce*.84,E.cb,ce*.62,{an:'c',f:E.tin})}
  const py=gy+mej.gh+sep+aire*.28;pistas(h,C,T,E,x,py,w,real+1e-3,mej.cols,mej.z,true);
  h.info={celda:ce,pista:mej.z,pt:mej.z*PT,cols:mej.cols,gx,gy};return h}

function dosPorHoja(a){ // dos A5 en un A4 apaisado con línea de corte
  const h=new Hoja(297,210,a.F),mueve=dx=>a.it.forEach(i=>h.it.push({...i,d:i.d.map(c=>c.map((v,k)=>k&&k%2?v+dx:v))}));mueve(0);mueve(148.5);
  for(let y=2;y<208;y+=5)h.linea(148.5,y,148.5,y+2,{s:'#9a9a9a',w:.12});h.info=a.info;return h}
function muestra(h,t){const z=h.W*.07;for(let i=0;i<7;i++){const y=h.H*(.13+i*.135);h.texto(t,h.W/2+(i%2?1:-1)*h.W*.13,y,'alegreyab',z,{an:'c',f:'#c23b2e',a:.2,esp:.12})}return h}
g.Dibujo={FALTAN,azulejo,rama,Hoja,pdf,lamina,dosPorHoja,muestra,EST,PT};
})(typeof globalThis!=='undefined'?globalThis:this);
