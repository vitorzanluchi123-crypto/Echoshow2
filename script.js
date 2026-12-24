'use strict';
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const PADRAO = {h24:true,seg:false,f:false,auto:true,noite:false,tema:'oceano',mt:0,mb:0,me:0,md:0,
  masc:false,x:0,y:0,w:30,h:15,cidade:null,clima:null,eventos:[],alarmes:[],
  widgets:['c-clima','c-agenda'],ocultos:[]};

// Armazenamento local (tudo fica apenas neste aparelho)
let d = {...PADRAO};
try { d = {...PADRAO, ...JSON.parse(localStorage.getItem('echoshow2'))}; } catch (e) {}
d.widgets = d.widgets.filter(id => id !== 'c-musica'); // cartão removido
function salvar(){ try { localStorage.setItem('echoshow2', JSON.stringify(d)); } catch (e) { alert('Não foi possível salvar os dados neste navegador.'); } }

const dois = n => String(n).padStart(2,'0');
const iso = t => `${t.getFullYear()}-${dois(t.getMonth()+1)}-${dois(t.getDate())}`;
const br = s => s.split('-').reverse().join('/');
function criar(tag, texto, classe){ const e=document.createElement(tag); if(texto!=null)e.textContent=texto; if(classe)e.className=classe; return e; }
function item(lista, texto, botoes){
  const li=criar('li'); li.append(criar('span',texto));
  botoes.forEach(([rotulo,acao])=>{ const b=criar('button',rotulo); b.type='button'; b.onclick=acao; li.append(b); });
  $(lista).append(li);
}

/* ---------- Relógio: um único temporizador ---------- */
let espera, bateria='';
function tique(){
  clearTimeout(espera);
  const t=new Date();
  const hora=t.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',second:d.seg?'2-digit':undefined,hour12:!d.h24});
  $('#hora').textContent=hora; $('#hora').className=d.seg?'seg':'';
  const data=`${t.toLocaleDateString('pt-BR',{weekday:'long'})}, ${br(iso(t))}`;
  if($('#data').textContent!==data){ $('#data').textContent=data; proximos(); }
  noite(); alarmes(t);
  espera=setTimeout(tique, d.seg ? 1000-t.getMilliseconds() : 60000-t.getSeconds()*1000-t.getMilliseconds()+50);
}
function noite(){ const h=new Date().getHours(); document.body.classList.toggle('noite', d.noite || (d.auto && (h>=22||h<6))); }
function status(){ $('#status').textContent=(navigator.onLine?'Conectado':'Sem internet')+(bateria?'. '+bateria:'. Bateria indisponível neste navegador'); }
if(navigator.getBattery) navigator.getBattery().then(b=>{
  const ler=()=>{ bateria=`Bateria ${Math.round(b.level*100)}%${b.charging?', carregando':''}`; status(); };
  b.onlevelchange=b.onchargingchange=ler; ler();
}).catch(()=>{});

/* ---------- Clima (Open-Meteo, sem chave) com cache de 30 min ---------- */
function condicaoClima(c){
  const mapa = {
    0: ["Céu limpo", "☀️"],
    1: ["Predominantemente limpo", "🌤️"],
    2: ["Parcialmente nublado", "⛅"],
    3: ["Nublado", "☁️"],
    45: ["Neblina", "🌫️"],
    48: ["Neblina com geada", "🌫️"],
    51: ["Garoa fraca", "🌦️"],
    53: ["Garoa moderada", "🌦️"],
    55: ["Garoa intensa", "🌧️"],
    56: ["Garoa congelante fraca", "🌧️"],
    57: ["Garoa congelante intensa", "🌧️"],
    61: ["Chuva fraca", "🌦️"],
    63: ["Chuva moderada", "🌧️"],
    65: ["Chuva forte", "🌧️"],
    66: ["Chuva congelante fraca", "🌧️"],
    67: ["Chuva congelante forte", "🌧️"],
    71: ["Neve fraca", "🌨️"],
    73: ["Neve moderada", "❄️"],
    75: ["Neve forte", "❄️"],
    77: ["Grãos de neve", "❄️"],
    80: ["Pancadas fracas", "🌦️"],
    81: ["Pancadas moderadas", "🌧️"],
    82: ["Pancadas fortes", "⛈️"],
    85: ["Pancadas de neve", "🌨️"],
    86: ["Pancadas fortes de neve", "❄️"],
    95: ["Trovoada", "⛈️"],
    96: ["Trovoada com granizo", "⛈️"],
    99: ["Trovoada forte com granizo", "⛈️"]
  };
  return mapa[c] || ["Condição indisponível", "🌡️"];
}
const graus = c => Math.round(d.f ? c*9/5+32 : c) + (d.f ? " °F" : " °C");
async function json(url){ const r=await fetch(url); if(!r.ok) throw Error(r.status); return r.json(); }

function mostrarClima(aviso){
  const el = $('#clima');
  el.textContent = '';

  if(!d.cidade){
    const msg = criar('p', 'Informe sua cidade em Ajustes para consultar a previsão.', 'clima-vazio');
    el.append(msg);
    return;
  }

  const c = d.clima;
  if(!c || !c.current || !c.daily){
    el.append(criar('p', aviso || 'Carregando previsão do tempo…', 'clima-mensagem'));
    return;
  }

  const atual = c.current;
  const [descricao, simbolo] = condicaoClima(atual.weather_code);

  const topo = criar('div', null, 'clima-atual');
  const simboloAtual = criar('div', simbolo, 'clima-icone-atual');
  simboloAtual.setAttribute('aria-hidden', 'true');

  const temperatura = criar('div', graus(atual.temperature_2m), 'clima-temperatura');
  const resumo = criar('div', null, 'clima-resumo');
  resumo.append(
    criar('strong', descricao, 'clima-condicao'),
    criar('span', d.cidade.nome, 'clima-cidade')
  );

  topo.append(simboloAtual, temperatura, resumo);
  el.append(topo);

  if(atual.apparent_temperature != null){
    el.append(criar('p', 'Sensação térmica de ' + graus(atual.apparent_temperature), 'clima-sensacao'));
  }

  const titulo = criar('h3', 'Próximos dias', 'clima-titulo-prev');
  const previsao = criar('div', null, 'previsao');

  c.daily.time.slice(0, 4).forEach((dia, i) => {
    const [nome, emoji] = condicaoClima(c.daily.weather_code[i]);
    const data = new Date(dia + 'T12:00:00');
    const diaNome = i === 0 ? 'Hoje' : data.toLocaleDateString('pt-BR', {weekday:'short'}).replace('.', '');
    const cartao = criar('div', null, 'previsao-dia');
    cartao.append(
      criar('span', diaNome, 'previsao-nome'),
      criar('span', emoji, 'previsao-icone'),
      criar('span', nome, 'previsao-condicao'),
      criar('strong', graus(c.daily.temperature_2m_max[i]), 'previsao-max'),
      criar('span', graus(c.daily.temperature_2m_min[i]), 'previsao-min')
    );
    previsao.append(cartao);
  });

  el.append(titulo, previsao);

  const quando = new Date(c.lido).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
  el.append(criar('p', (aviso ? aviso + ' ' : '') + 'Atualizado às ' + quando + ' · Open-Meteo', 'clima-atualizacao'));
}
async function clima(){
  if(!d.cidade || (d.clima && Date.now()-d.clima.lido<((d.v||{}).intervalo||30)*6e4)) return mostrarClima();
  mostrarClima();
  try{
    const c=await json(`https://api.open-meteo.com/v1/forecast?latitude=${d.cidade.lat}&longitude=${d.cidade.lon}&current=temperature_2m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=4&timezone=auto`);
    d.clima={...c,lido:Date.now()}; salvar(); mostrarClima();
  }catch(e){ mostrarClima('Sem conexão com o serviço de clima.'); }
}
$('#f-cidade').onsubmit=async ev=>{
  ev.preventDefault();
  try{
    const r=await json('https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&name='+encodeURIComponent(ev.target.cidade.value.trim()));
    if(!r.results) return alert('Cidade não encontrada. Digite apenas o nome da cidade.');
    const c=r.results[0];
    if(!confirm(`Usar ${c.name}, ${c.admin1||''} (${c.country})?`)) return;
    d.cidade={nome:c.name,lat:c.latitude,lon:c.longitude}; d.clima=null; salvar(); clima();
  }catch(e){ alert('Não foi possível buscar a cidade. Verifique a internet.'); }
};

/* ---------- Calendário (semana começa no domingo) ---------- */
let mes=new Date(); mes.setDate(1);
const ordenados = () => [...d.eventos].sort((a,b)=>(a.dia+a.hora).localeCompare(b.dia+b.hora));
const rotulo = e => `${br(e.dia)} ${e.hora} ${e.titulo}`;
function proximos(){
  const ul=$('#proximos'); ul.textContent='';
  const lista=ordenados().filter(e=>e.dia>=iso(new Date())).slice(0,3);
  lista.forEach(e=>item('#proximos',rotulo(e),[]));
  if(!lista.length) item('#proximos','Nenhum evento. Toque em Calendário para adicionar.',[]);
}
function calendario(){
  $('#mes').textContent=mes.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  const g=$('#grade'); g.textContent='';
  ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].forEach(s=>g.append(criar('small',s)));
  for(let i=0;i<mes.getDay();i++) g.append(criar('span'));
  const fim=new Date(mes.getFullYear(),mes.getMonth()+1,0).getDate();
  for(let n=1;n<=fim;n++){
    const dia=iso(new Date(mes.getFullYear(),mes.getMonth(),n)), b=criar('button',n);
    b.classList.toggle('hoje',dia===iso(new Date()));
    b.classList.toggle('tem',d.eventos.some(e=>e.dia===dia));
    b.onclick=()=>{ $('#f-evento').dia.value=dia; $('#f-evento').titulo.focus(); };
    g.append(b);
  }
  $('#eventos').textContent='';
  ordenados().forEach(e=>item('#eventos',rotulo(e),[['Excluir',()=>{ d.eventos.splice(d.eventos.indexOf(e),1); salvar(); calendario(); proximos(); }]]));
}
$$('[data-mes]').forEach(b=>b.onclick=()=>{ mes.setMonth(mes.getMonth()+Number(b.dataset.mes)); calendario(); });
$('#f-evento').onsubmit=ev=>{
  ev.preventDefault(); const f=ev.target;
  d.eventos.push({titulo:f.titulo.value,dia:f.dia.value,hora:f.hora.value});
  salvar(); f.reset(); calendario(); proximos();
};

/* ---------- Alarmes diários ---------- */
let editando=null, atual=null, bipe, audio, soneca=null;
function listaAlarmes(){
  $('#lista-alarmes').textContent='';
  d.alarmes.forEach(a=>item('#lista-alarmes',`${a.hora} ${a.nome}`,[
    [a.ativo?'Ligado':'Desligado',()=>{ a.ativo=!a.ativo; salvar(); listaAlarmes(); }],
    ['Editar',()=>{ editando=a; const f=$('#f-alarme'); f.hora.value=a.hora; f.nome.value=a.nome; }],
    ['Excluir',()=>{ d.alarmes.splice(d.alarmes.indexOf(a),1); editando=null; salvar(); listaAlarmes(); }]]));
}
$('#f-alarme').onsubmit=ev=>{
  ev.preventDefault(); const f=ev.target;
  const novo={hora:f.hora.value,nome:f.nome.value,ativo:true,ultimo:''};
  if(editando) Object.assign(editando,novo); else d.alarmes.push(novo);
  editando=null; salvar(); f.reset(); listaAlarmes();
};
// O navegador só libera som depois de um toque na página
document.addEventListener('click',()=>{ const C=window.AudioContext||window.webkitAudioContext; if(!audio&&C) audio=new C(); if(audio) audio.resume(); });
function apitar(){
  if(navigator.vibrate) navigator.vibrate(400);
  if(!audio) return;
  const o=audio.createOscillator(); o.frequency.value=880; o.connect(audio.destination); o.start(); o.stop(audio.currentTime+.4);
}
function disparar(nome){
  clearInterval(bipe); atual=nome; $('#toque-nome').textContent=nome; $('#toque').hidden=false;
  apitar(); bipe=setInterval(apitar,1000);
}
function alarmes(t){
  const hm=`${dois(t.getHours())}:${dois(t.getMinutes())}`, chave=iso(t)+hm;
  d.alarmes.forEach(a=>{ if(a.ativo&&a.hora===hm&&a.ultimo!==chave){ a.ultimo=chave; salvar(); disparar(a.nome||'Alarme '+hm); } });
  if(soneca && Date.now()>=soneca.quando){ const n=soneca.nome; soneca=null; disparar(n); }
}
function parar(){ clearInterval(bipe); $('#toque').hidden=true; }
$('#parar').onclick=parar;
$('#soneca').onclick=()=>{ soneca={nome:atual,quando:Date.now()+9*60000-1000}; parar(); };

/* ---------- Ajustes e área segura ---------- */
function aplicar(){
  document.body.classList.toggle('preto',d.tema==='preto');
  ['mt','mb','me','md'].forEach(k=>document.documentElement.style.setProperty('--'+k,d[k]+'px'));
  const m=$('#mascara'); m.hidden=!d.masc;
  Object.assign(m.style,{left:d.x+'%',top:d.y+'%',width:d.w+'%',height:d.h+'%'});
  d.widgets.forEach(id=>{ const s=$('#'+id); s.hidden=d.ocultos.includes(id); $('#cartoes').append(s); });
}
function listaWidgets(){
  $('#widgets').textContent='';
  d.widgets.forEach((id,n)=>item('#widgets',$('#'+id).dataset.nome,[
    [d.ocultos.includes(id)?'Mostrar':'Ocultar',()=>{ d.ocultos=d.ocultos.includes(id)?d.ocultos.filter(x=>x!==id):[...d.ocultos,id]; mudou(); }],
    ['Subir',()=>{ if(n){ [d.widgets[n-1],d.widgets[n]]=[id,d.widgets[n-1]]; mudou(); } }]]));
}
function mudou(){ salvar(); aplicar(); listaWidgets(); }
$$('[data-c]').forEach(e=>{
  const k=e.dataset.c, tipo=e.type==='checkbox'?'checked':'value';
  e[tipo]=d[k];
  e.oninput=e.onchange=()=>{ d[k]=e.type==='range'?Number(e.value):e[tipo]; salvar(); aplicar(); mostrarClima(); tique(); };
});
$$('[data-tela]').forEach(b=>b.onclick=()=>{ $('#'+b.dataset.tela).hidden=false; calendario(); listaAlarmes(); listaWidgets(); });
$$('.fechar').forEach(b=>b.onclick=()=>b.parentElement.hidden=true);
$('#noite').onclick=()=>{ const ligado=document.body.classList.contains('noite'); d.noite=!ligado; if(ligado) d.auto=false; $('[data-c=auto]').checked=d.auto; salvar(); noite(); };
$('#apagar').onclick=()=>{ if(confirm('Apagar eventos, alarmes e ajustes? Isso não pode ser desfeito.')){ localStorage.removeItem('echoshow2'); location.reload(); } };

// Tela cheia e tela sempre ligada (quando o navegador permitir)
async function manterLigada(){ try{ await navigator.wakeLock.request('screen'); return true; }catch(e){ return false; } }
let querLigada=false;
$('#cheia').onclick=async()=>{
  querLigada=true;
  try{ await document.documentElement.requestFullscreen(); }catch(e){}
  if(!await manterLigada()) alert('Este navegador não mantém a tela ligada. Ajuste o tempo de tela nas configurações do Android.');
};

/* ---------- Início ---------- */
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ tique(); clima(); if(querLigada) manterLigada(); } });
addEventListener('online',()=>{ status(); clima(); });
addEventListener('offline',status);
setInterval(()=>{ if(!document.hidden) clima(); },9e5);
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
aplicar(); status(); clima(); tique();
