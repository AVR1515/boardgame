const PAL=['sol','mar','monte','flor'];const PN={sol:'Sol',mar:'Mar',monte:'Monte',flor:'Flor'};
const GN={rosa:'Gira la rosa',relevo:'Relevo',amiga:'Mano amiga',espejo:'Espejo'};
const ZN=['Norte','Este','Sur','Oeste'];const NM=['Tú','Luis','Sofía','Leo'];const N=32;const META=64;
const ESP={5:'adivina',16:'adivina',27:'adivina',9:'atajo',22:'atajo',13:'duelo',29:'duelo'};
const CAS=(()=>{const r=[];let j=0;for(let i=0;i<N;i++)r.push(i===0?'salida':(ESP[i]||PAL[j++%4]));return r;})();
const shuf=(a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const zona=(t)=>((t+3)%N)>>3;
const casa=(g,z)=>PAL[(z-g.rosa+8)%4];
const cn=(c)=>c.g?GN[c.g]:c.n+' de '+PN[c.k];
const val=(g,i,c)=>c.g?0:c.n+(casa(g,zona(g.pos[i]))===c.k?3:0);
const fuerza=(g,i,c)=>c.g?-1:(c.k===g.rumbo?20:0)+val(g,i,c);
function nuevo(n){
  const g={np:n,pos:[],mano:[],mazo:[],desc:[],rm:[],rosa:0,rumbo:null,ronda:0,huella:{},adiv:[],jug:[],log:[],gana:null,st:{casa:0,comp:0,huella:0,adivina:0,rondas:0}};
  PAL.forEach((k)=>{for(let v=1;v<=9;v++)g.mazo.push({k,n:v});});Object.keys(GN).forEach((q)=>{for(let i=0;i<3;i++)g.mazo.push({g:q});});
  shuf(g.mazo);for(let i=0;i<n;i++){g.pos.push(0);g.mano.push([0,1,2,3].map(()=>roba(g)));}
  return g;
}
function roba(g){if(!g.mazo.length){g.mazo=shuf(g.desc);g.desc=[];}return g.mazo.pop();}
function bot(g,i,q){
  const h=g.mano[i];const otros=g.pos.map((_,j)=>j).filter((j)=>j!==i);const lider=Math.max(...g.pos);
  if(q.tipo==='carta'){
    if(Math.random()<(g.azar&&g.azar[i]||0))return Math.floor(Math.random()*h.length);
    if(q.duelo){let b=0;h.forEach((c,x)=>{if((c.n||0)>(h[b].n||0))b=x;});return b;}
    const del=otros.filter((j)=>g.pos[j]>g.pos[i]).map((j)=>g.pos[j]-g.pos[i]);const salto=del.length?Math.min(...del):0;
    let b=0,bv=-99;h.forEach((c,x)=>{let v;
      if(c.g==='relevo')v=salto>=3?4+salto*.4:-1;else if(c.g==='amiga')v=3;else if(c.g==='espejo')v=3.2;else if(c.g==='rosa')v=2;
      else{const f=fuerza(g,i,c);const p=f>=20?Math.min(1,.45+(f-20)*.06):Math.max(0,(f-5)*.05);v=p*5+(1-p)*1.4-(f>=20?.15:0)*c.n*.2+(f<8?.5:0);}
      v+=Math.random()*.6;if(v>bv){bv=v;b=x;}});return b;}
  if(q.tipo==='rosa'){const cnt={};h.forEach((c)=>{if(c.k)cnt[c.k]=(cnt[c.k]||0)+c.n;});return q.ops.reduce((a,o,x)=>(cnt[o.v]||0)>(cnt[q.ops[a].v]||0)?x:a,0);}
  if(q.tipo==='amiga')return q.ops.reduce((a,o,x)=>g.pos[o.v]<g.pos[q.ops[a].v]?x:a,0);
  if(q.tipo==='espejo')return q.ops.reduce((a,o,x)=>fuerza(g,i,g.jug[o.v])>fuerza(g,i,g.jug[q.ops[a].v])?x:a,0);
  if(q.tipo==='rival')return q.ops.reduce((a,o,x)=>g.pos[o.v]>g.pos[q.ops[a].v]?x:a,0);
  if(q.tipo==='palo'){const z=casa(g,zona(g.pos[q.de]));const x=q.ops.findIndex((o)=>o.v===z);return Math.random()<.5&&x>=0?x:Math.floor(Math.random()*4);}
  if(q.tipo==='cambio'){const c=q.carta;let w=0;h.forEach((d,x)=>{if((d.n||4)<(h[w].n||4))w=x;});return (c.n||4)>(h[w].n||4)?w:h.length;}
  return 0;
}
const V=(i,a,b)=>i===0?a:NM[i]+' '+b;
function* preg(g,i,q){if(i===0&&g.humano)return yield q;return bot(g,i,q);}
const quien=(g,i)=>g.pos.map((_,j)=>j).filter((j)=>j!==i).map((j)=>({t:NM[j],v:j}));
function* juego(g){
  const P=g.pos.map((_,i)=>i);
  while(true){
    g.ronda++;if(!g.rm.length)g.rm=shuf([].concat(...PAL.map((k)=>[k,k,k])));
    g.rumbo=g.rm.pop();g.jug=[];
    const el=[];for(const i of P)el.push(yield* preg(g,i,{tipo:'carta',msg:'Manda '+PN[g.rumbo]+'. En tu zona, '+PN[casa(g,zona(g.pos[i]))]+' vale 3 más. Escoge tu carta.'}));
    const copia=P.map(()=>false);
    g.jug=el.map((x,i)=>{const c=g.mano[i][x];g.mano[i][x]=null;return c;});const orig=g.jug.slice();
    P.forEach((i)=>{g.mano[i]=g.mano[i].map((c)=>c||roba(g));});
    g.log=[P.map((i)=>NM[i]+': '+cn(g.jug[i])).join('. ')+'.'];
    const ord=P.map((i)=>(i+g.ronda-1)%g.np);
    for(const i of ord){const c=orig[i];if(!c.g)continue;
      if(c.g==='rosa'){const z=zona(g.pos[i]);const ops=PAL.map((k)=>({t:PN[k],v:k}));const r=ops[yield* preg(g,i,{tipo:'rosa',ops,msg:'Gira la rosa: ¿qué palo quieres que apunte a tu zona?'})].v;g.rosa=(z-PAL.indexOf(r)+4)%4;g.log.push(V(i,'Giras','gira')+' la rosa: '+PN[r]+' apunta al '+ZN[z]+'.');}
      if(c.g==='relevo'){const d=P.filter((j)=>g.pos[j]>g.pos[i]);if(d.length){const j=d.reduce((a,b)=>g.pos[b]<g.pos[a]?b:a);[g.pos[i],g.pos[j]]=[g.pos[j],g.pos[i]];g.log.push(V(i,'Cambias','cambia')+' de lugar '+(j?'con '+NM[j]:'contigo')+'.');}else g.log.push(V(i,'Vas','va')+' al frente, así que el Relevo no hace nada.');}
      if(c.g==='amiga'){const ops=quien(g,i);const j=ops[yield* preg(g,i,{tipo:'amiga',ops,msg:'Mano amiga: ¿con quién avanzas 2 pasos?'})].v;g.pos[i]+=2;g.pos[j]+=2;g.log.push(V(i,'Avanzas','avanza')+' 2 '+(j?'junto con '+NM[j]:'contigo')+'.');}
    }
    for(const i of ord){if(orig[i].g!=='espejo')continue;const ops=quien(g,i).filter((o)=>!orig[o.v].g);if(!ops.length){g.log.push('No hay carta que copiar con el Espejo.');continue;}
      const j=ops.map((o)=>({t:NM[o.v]+', '+cn(orig[o.v]),v:o.v}));const e=j[yield* preg(g,i,{tipo:'espejo',ops:j,msg:'Espejo: ¿qué carta copias?'})].v;g.jug[i]={...orig[e]};copia[i]=true;g.log.push(V(i,'Copias','copia')+' el '+cn(orig[e])+'.');}
    const nums=P.filter((i)=>!g.jug[i].g);
    nums.forEach((i)=>{if(val(g,i,g.jug[i])>g.jug[i].n){g.st.casa++;g.log.push((i?NM[i]+' juega':'Juegas')+' en casa: el '+g.jug[i].n+' vale '+(g.jug[i].n+3)+'.');}});
    nums.sort((a,b)=>fuerza(g,b,g.jug[b])-fuerza(g,a,g.jug[a])||g.pos[a]-g.pos[b]);
    const pas=P.map(()=>1);if(nums.length)pas[nums[0]]=5;if(nums.length>1)pas[nums[1]]=3;
    const comp=nums.filter((i)=>nums.some((j)=>j!==i&&g.jug[j].n===g.jug[i].n));
    comp.forEach((i)=>{pas[i]+=2;});if(comp.length){g.st.comp++;const s=comp.slice().sort().map((i)=>NM[i]);g.log.push('Compañeros de viaje: '+s.slice(0,-1).join(', ')+' y '+s[s.length-1]+' avanzan 2 más.');}
    if(nums.length){const w=nums[0],t=g.pos[w]%N;g.log.push(V(w,'Ganas','gana')+' la ronda.');
      if(t>0&&g.pos[w]<META&&!copia[w]){if(g.huella[t])g.desc.push(g.huella[t]);g.huella={...g.huella,[t]:orig[w]};orig[w]=null;}}
    orig.forEach((c)=>{if(c)g.desc.push(c);});
    P.forEach((i)=>{g.pos[i]+=pas[i];});
    const ad=g.adiv;g.adiv=[];
    ad.forEach((a)=>{if(g.jug[a.de].k===a.k){g.st.adivina++;g.pos[a.i]+=2;g.pos[a.de]=Math.max(0,g.pos[a.de]-2);g.log.push(V(a.i,'Adivinaste','adivinó')+': '+(a.de?NM[a.de]+' jugó':'jugaste')+' '+PN[a.k]+'. Le '+(a.i?'roba':'robas')+' 2 pasos.');}});
    for(const i of nums.concat(P.filter((x)=>!nums.includes(x)))){
      if(g.pos[i]>=META)continue;const t=CAS[g.pos[i]%N];
      if(t===g.rumbo){g.pos[i]++;g.log.push(V(i,'Caes','cae')+' en '+PN[t]+' y '+(i?'avanza':'avanzas')+' 1 más.');}
      else if(t==='atajo'){g.pos[i]+=3;g.log.push(V(i,'Tomas','toma')+' un atajo de 3.');}
      else if(t==='duelo'){const ops=quien(g,i);const r=ops[yield* preg(g,i,{tipo:'rival',ops,msg:'Casilla de Duelo: ¿a quién retas?'})].v;
        const a=yield* preg(g,i,{tipo:'carta',duelo:true,msg:'Duelo contra '+NM[r]+': escoge tu carta. Gana el número más alto.'});const b=yield* preg(g,r,{tipo:'carta',duelo:true,msg:NM[i]+' te reta a un duelo: escoge tu carta. Gana el número más alto.'});
        const ca=g.mano[i][a],cb=g.mano[r][b];g.mano[i][a]=roba(g);g.mano[r][b]=roba(g);g.desc.push(ca,cb);const x=ca.n||0,y=cb.n||0;
        if(x===y)g.log.push('Duelo empatado entre '+NM[i]+' y '+NM[r]+'.');else{const w=x>y?i:r;g.pos[w]+=3;g.log.push(V(w,'Ganas','gana')+' el duelo, '+Math.max(x,y)+' contra '+Math.min(x,y)+', y '+(w?'avanza':'avanzas')+' 3.');}}
      else if(t==='adivina'){const ops=quien(g,i);const r=ops[yield* preg(g,i,{tipo:'rival',ops,msg:'Casilla Adivina: ¿a quién le vas a leer la mente?'})].v;const po=PAL.map((k)=>({t:PN[k],v:k}));
        const k=po[yield* preg(g,i,{tipo:'palo',de:r,ops:po,msg:'¿Qué palo va a jugar '+NM[r]+' en la próxima ronda?'})].v;g.adiv.push({i,de:r,k});g.log.push(V(i,'Predices','predice')+' que '+(r?NM[r]+' jugará':'jugarás')+' '+PN[k]+'.');}
      if(g.pos[i]<META&&g.huella[g.pos[i]%N]){const p=g.pos[i]%N,c=g.huella[p];const x=yield* preg(g,i,{tipo:'cambio',carta:c,msg:'Encontraste una huella: '+cn(c)+'. Toca la carta que quieres dejar a cambio, o sigue sin cambiarla.'});
        if(x<g.mano[i].length){g.st.huella++;const m=g.mano[i].slice();g.huella={...g.huella,[p]:m[x]};m[x]=c;g.mano[i]=m;g.log.push(V(i,'Recoges','recoge')+' la huella: '+cn(c)+'.');}}
    }
    g.rosa=(g.rosa+1)%4;g.st.rondas++;
    const f=P.filter((i)=>g.pos[i]>=META);
    if(f.length){const m=Math.max(...f.map((i)=>g.pos[i]));const w=f.filter((i)=>g.pos[i]===m).sort((a,b)=>fuerza(g,b,g.jug[b])-fuerza(g,a,g.jug[a]));g.gana=w[0];g.log.push(w[0]?'Gana '+NM[w[0]]+' en '+g.ronda+' rondas.':'¡Ganaste en '+g.ronda+' rondas!');return;}
    g.log.push('La rosa gira un cuarto.');
    if(g.humano)yield {tipo:'sigue',msg:'',ops:[{t:'Próxima ronda',v:0}]};
  }
}
