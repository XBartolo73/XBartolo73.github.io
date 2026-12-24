/* Motor de crucigramas. Sin dependencias. Determinista: mismo pedido + misma variante = mismo crucigrama. */
(function(g){
const MAXL=20;
function normaliza(s){ // mayúsculas sin tildes; conserva la Ñ; la Ç pasa a C, como en los crucigramas catalanes
  return String(s).toUpperCase().replace(/Ñ/g,'\u0001').normalize('NFD').replace(/N\u0303/g,'\u0001').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'Ñ').replace(/ß/g,'SS').replace(/Æ/g,'AE').replace(/Œ/g,'OE').replace(/Ø/g,'O').replace(/Ł/g,'L').replace(/[ĿŀĹ]/g,'L').replace(/[ĐÐ]/g,'D').replace(/Þ/g,'TH').replace(/Ħ/g,'H').replace(/Ŧ/g,'T').replace(/[^A-ZÑ0-9]/g,'');
}
function palabras(s){return String(s).trim().split(/[\s\-–—]+/).filter(w=>normaliza(w)).length}
function semilla(str){let h=2166136261;for(const c of str){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
function azar(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function revisa(entradas){
  const ok=[],avisos=[],vistas=new Map();
  entradas.forEach((e,i)=>{const r=normaliza(e.r||''),p=String(e.p||'').trim();
    if(!r&&!p)return;
    if(!r){if(String(e.r||'').trim())avisos.push({i,t:'letras',r:e.r});return}
    if(!p){avisos.push({i,t:'pista',r:e.r});return}
    if(r.length<2){avisos.push({i,t:'corta',r:e.r});return}
    if(r.length>MAXL){avisos.push({i,t:'larga',r:e.r});return}
    if(vistas.has(r)){avisos.push({i,t:'repetida',r:e.r});return}
    vistas.set(r,1);ok.push({i,r,p,o:String(e.r).trim(),n:palabras(e.r)})});
  return{ok,avisos};
}
const S=2*(MAXL*4)+8;
function intento(ws,rnd,obj){
  const L=new Array(S*S).fill(''),D=new Uint8Array(S*S);const puestas=[];let x0=S,y0=S,x1=0,y1=0,cr=0;
  const pon=(w,x,y,d)=>{for(let k=0;k<w.r.length;k++){const c=(y+(d?k:0))*S+x+(d?0:k);if(L[c])cr++;L[c]=w.r[k];D[c]|=d?2:1}
    puestas.push({w,x,y,d});x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+(d?0:w.r.length-1));y1=Math.max(y1,y+(d?w.r.length-1:0))};
  const cabe=(r,x,y,d)=>{const n=r.length,dx=d?0:1,dy=d?1:0;if(x<2||y<2||x+dx*n>S-3||y+dy*n>S-3)return 0;
    if(L[(y-dy)*S+x-dx]||L[(y+dy*n)*S+x+dx*n])return 0;let q=0;
    for(let k=0;k<n;k++){const c=(y+dy*k)*S+x+dx*k;if(L[c]){if(L[c]!==r[k]||D[c]&(d?2:1))return 0;q++}
      else if(L[c+(d?1:S)]||L[c-(d?1:S)])return 0}return q};
  let cola=ws.map(w=>({w,k:w.r.length+rnd()*5})).sort((a,b)=>b.k-a.k).map(a=>a.w);
  const m=S>>1;pon(cola[0],m-(cola[0].r.length>>1),m,rnd()<.25?1:0);cola=cola.slice(1);
  for(let vuelta=0;vuelta<4&&cola.length;vuelta++){const resto=[];
    for(const w of cola){let mej=null,ms=-1e9;const r=w.r;
      for(const p of puestas)for(let a=0;a<p.w.r.length;a++)for(let b=0;b<r.length;b++)if(p.w.r[a]===r[b]){
        const d=p.d?0:1,x=p.x+(p.d?0:a)-(d?0:b),y=p.y+(p.d?a:0)-(d?b:0);
        const q=cabe(r,x,y,d);if(!q)continue;
        const nx0=Math.min(x0,x),ny0=Math.min(y0,y),nx1=Math.max(x1,x+(d?0:r.length-1)),ny1=Math.max(y1,y+(d?r.length-1:0));
        const W=nx1-nx0+1,H=ny1-ny0+1;
        const s=q*14-Math.max(W/obj,H)*2.2-W*H*.03+rnd()*4;
        if(s>ms){ms=s;mej=[x,y,d]}}
      if(mej)pon(w,...mej);else resto.push(w)}
    if(resto.length===cola.length)break;cola=resto}
  return{L,puestas,fuera:cola,x0,y0,W:x1-x0+1,H:y1-y0+1,cr};
}
function genera(entradas,op={}){
  const{ok,avisos}=revisa(entradas);if(ok.length<2)return{error:'pocas',avisos,ok};
  const obj=op.aspecto||1.25,n=op.intentos||Math.max(60,Math.round(9000/ok.length));
  const rnd=azar(semilla(ok.map(w=>w.r).sort().join('|')+'#'+(op.variante||0)));
  let b=null,bs=-1e9;
  for(let t=0;t<n;t++){const c=intento(ok,rnd,obj);const lado=Math.max(c.W/obj,c.H);
    const s=c.puestas.length*1000+c.cr*6-lado*12-c.W*c.H*.12;if(s>bs){bs=s;b=c}}
  // numeración: por filas, de izquierda a derecha
  const pal=b.puestas.map(p=>({x:p.x-b.x0,y:p.y-b.y0,d:p.d,r:p.w.r,p:p.w.p,n:p.w.n,i:p.w.i}));
  const ini=new Map();pal.forEach(p=>ini.set(p.y*1000+p.x,0));
  [...ini.keys()].sort((a,c)=>a-c).forEach((k,i)=>ini.set(k,i+1));pal.forEach(p=>p.num=ini.get(p.y*1000+p.x));
  const celdas=[];for(let y=0;y<b.H;y++)for(let x=0;x<b.W;x++){const l=b.L[(y+b.y0)*S+x+b.x0];if(l)celdas.push({x,y,l,num:ini.get(y*1000+x)||0})}
  pal.sort((a,c)=>a.num-c.num);
  return{W:b.W,H:b.H,celdas,pal,cruces:b.cr,fuera:b.fuera,avisos};
}
/* Comprobación independiente: reconstruye las palabras leyendo solo la cuadrícula */
function comprueba(c){
  const G=new Map(c.celdas.map(a=>[a.y*1000+a.x,a.l])),at=(x,y)=>x<0||y<0||x>=c.W||y>=c.H?undefined:G.get(y*1000+x);const lee=[],mal=[];
  for(let y=0;y<c.H;y++)for(let x=0;x<c.W;x++){if(!at(x,y))continue;
    if(!at(x-1,y)&&at(x+1,y)){let s='',k=x;while(at(k,y))s+=at(k++,y);lee.push([x,y,0,s].join())}
    if(!at(x,y-1)&&at(x,y+1)){let s='',k=y;while(at(x,k))s+=at(x,k++);lee.push([x,y,1,s].join())}}
  const esp=c.pal.map(p=>[p.x,p.y,p.d,p.r].join());
  lee.filter(s=>!esp.includes(s)).forEach(s=>mal.push('sobra '+s));esp.filter(s=>!lee.includes(s)).forEach(s=>mal.push('falta '+s));
  const v=new Set(),pila=[c.celdas[0]];while(pila.length){const a=pila.pop(),k=a.y*1000+a.x;if(v.has(k))continue;v.add(k);
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(at(a.x+dx,a.y+dy))pila.push({x:a.x+dx,y:a.y+dy})}
  if(v.size!==c.celdas.length)mal.push('no conexo');return mal;
}
g.Motor={normaliza,revisa,genera,comprueba,semilla,azar,palabras,MAXL};
})(typeof globalThis!=='undefined'?globalThis:this);
