'use strict';
/* Aparência, papel de parede e modo ambiente */
const V={estilo:'vidro',tema:'escuro',vidro:'#1e3c64',a:35,desf:12,brilho:25,raio:22,esp:10,ciano:'#4fd8ff',
  fonte:'Roboto',texto:100,relogio:'normal',centro:false,data:true,grade:false,parado:false,
  troca:5,fixa:0,px:50,py:50,luz:80,borrao:0,ambiente:0,intervalo:30};
d.v={...V,...d.v};

function visual(){
  const v=d.v, r=document.documentElement.style, b=document.body.classList;
  const rgb=[1,3,5].map(n=>parseInt(v.vidro.slice(n,n+2),16)).join(',');
  Object.entries({'--vidro':rgb,'--a':v.a/100,'--brilho':v.brilho/100,'--desf':v.desf+'px','--raio':v.raio+'px','--esp':v.esp+'px','--ciano':v.ciano}).forEach(([k,x])=>r.setProperty(k,x));
  ['vidro','classico','solido'].forEach(c=>b.toggle(c,v.estilo===c));
  b.toggle('claro',v.tema==='claro'||(v.tema==='auto'&&matchMedia('(prefers-color-scheme: light)').matches));
  b.toggle('fino',v.relogio==='fino'); b.toggle('forte',v.relogio==='forte');
  ['centro','grade','parado'].forEach(c=>b.toggle(c,v[c]));
  document.body.style.fontFamily=v.fonte+',sans-serif';
  $('#cartoes').style.zoom=v.texto/100; $('#data').hidden=!v.data;
  enquadrar();
}

// Fotos reduzidas e guardadas no IndexedDB
let db, fotos=[], atualFoto=0, camada=0, urlFundo=[], troca;
const camadas=[0,1].map(()=>{ const e=criar('div',null,'fundo'); document.body.prepend(e); return e; });
const pedido=r=>new Promise((ok,erro)=>{ r.onsuccess=()=>ok(r.result); r.onerror=()=>erro(r.error); });
const loja=modo=>db.transaction('fotos',modo).objectStore('fotos');
function enquadrar(){ camadas.forEach(e=>{ e.style.backgroundPosition=`${d.v.px}% ${d.v.py}%`; e.style.filter=`brightness(${d.v.luz}%) blur(${d.v.borrao}px)`; }); }
function exibir(n){
  if(!fotos.length){ camadas.forEach(e=>{ e.style.opacity=0; e.style.backgroundImage=''; }); return; }
  atualFoto=(n+fotos.length)%fotos.length; camada=1-camada;
  URL.revokeObjectURL(urlFundo[camada]); urlFundo[camada]=URL.createObjectURL(fotos[atualFoto].blob);
  camadas[camada].style.backgroundImage=`url(${urlFundo[camada]})`;
  camadas[camada].style.opacity=1; camadas[1-camada].style.opacity=0;
}
function agendar(){ clearInterval(troca); if(d.v.troca>0) troca=setInterval(()=>{ if(!document.hidden&&fotos.length>1) exibir(atualFoto+1); },d.v.troca*6e4); }
async function carregarFotos(){
  fotos=await pedido(loja('readonly').getAll());
  const m=$('#miniaturas'); m.textContent='';
  fotos.forEach((f,n)=>{
    const li=criar('li'), img=criar('img'), usar=criar('button','Fixar'), tirar=criar('button','Remover');
    img.src=URL.createObjectURL(f.blob); img.onload=()=>URL.revokeObjectURL(img.src); img.alt='Foto '+(n+1);
    usar.onclick=()=>{ d.v.fixa=n; d.v.troca=0; $('[data-v=troca]').value=0; salvar(); agendar(); exibir(n); };
    tirar.onclick=async()=>{ await pedido(loja('readwrite').delete(f.id)); d.v.fixa=0; salvar(); await carregarFotos(); exibir(0); };
    li.append(img,criar('span'),usar,tirar); m.append(li);
  });
}
function reduzir(arquivo){
  return new Promise((ok,erro)=>{
    const img=new Image(), url=URL.createObjectURL(arquivo);
    img.onload=()=>{ const k=Math.min(1,1280/Math.max(img.width,img.height)), c=criar('canvas'); c.width=img.width*k; c.height=img.height*k;
      c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); c.toBlob(ok,'image/jpeg',.8); };
    img.onerror=erro; img.src=url;
  });
}
$('#fotos').onchange=async e=>{
  if(!db) return alert('Este navegador não permite guardar fotos.');
  try{ for(const a of e.target.files){ const blob=await reduzir(a); await pedido(loja('readwrite').add({blob})); } }
  catch(x){ alert('Não foi possível salvar uma das fotos.'); }
  await carregarFotos(); exibir(fotos.length-1); e.target.value='';
};
const abrir=indexedDB.open('echoshow2',1);
abrir.onupgradeneeded=()=>abrir.result.createObjectStore('fotos',{keyPath:'id',autoIncrement:true});
pedido(abrir).then(async r=>{ db=r; await carregarFotos(); exibir(d.v.fixa); agendar(); }).catch(()=>{});

$$('[data-v]').forEach(e=>{
  const k=e.dataset.v, p=e.type==='checkbox'?'checked':'value';
  e[p]=d.v[k];
  e.oninput=()=>{ d.v[k]=p==='checked'?e.checked:typeof V[k]==='number'?Number(e.value):e.value; salvar(); visual(); if(k==='troca')agendar(); if(k==='intervalo')clima(); };
});
$('#abrir-visual').onclick=()=>$('#visual').hidden=false;
$('#padrao').onclick=()=>{ if(confirm('Restaurar a aparência e a ordem dos cartões?')){ d.v={...V}; d.widgets=['c-clima','c-agenda','c-spotify']; d.ocultos=[]; salvar(); location.reload(); } };
$('#apagar').onclick=()=>{ if(confirm('Apagar fotos, eventos, alarmes, ajustes e a conexão com o Spotify?')){ localStorage.removeItem('echoshow2'); localStorage.removeItem('es2-spotify'); if(db)db.close(); indexedDB.deleteDatabase('echoshow2'); location.reload(); } };

// Modo ambiente após um período sem toques
let ocioso;
function repousar(){ clearTimeout(ocioso); if(d.v.ambiente>0) ocioso=setTimeout(()=>{ $$('.tela').forEach(t=>t.hidden=true); document.body.classList.add('ambiente'); },d.v.ambiente*6e4); }
document.addEventListener('click',e=>{ if(document.body.classList.contains('ambiente')&&$('#toque').hidden){ e.stopPropagation(); e.preventDefault(); document.body.classList.remove('ambiente'); } repousar(); },true);
document.addEventListener('input',repousar);

if(!d.widgets.includes('c-spotify')) d.widgets.push('c-spotify');
aplicar(); visual(); repousar();
