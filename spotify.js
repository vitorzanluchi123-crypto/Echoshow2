'use strict';
/* Spotify Web API com PKCE: não usa Client Secret */
(()=>{
const CHAVE='es2-spotify', volta=location.origin+location.pathname;
let s={}; try{ s=JSON.parse(localStorage.getItem(CHAVE))||{}; }catch(e){}
const guardar=()=>localStorage.setItem(CHAVE,JSON.stringify(s));
const aviso=t=>$('#sp-aviso').textContent=t;
let tocando=false, espera;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
$('#sp-volta').textContent=volta;
$('#sp-id').value=s.id||'';

async function token(dados){
  const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',body:new URLSearchParams({client_id:s.id,...dados})});
  const j=await r.json();
  if(!r.ok){ if(j.error==='invalid_grant') sair(); throw Error(j.error); }
  s.acesso=j.access_token; s.renovar=j.refresh_token||s.renovar; s.expira=Date.now()+(j.expires_in-60)*1000; guardar();
}
$('#sp-entrar').onclick=async()=>{
  s.id=$('#sp-id').value.trim();
  if(!s.id) return alert('Informe o Client ID.');
  if(!window.crypto||!crypto.subtle) return alert('A conexão exige HTTPS ou http://127.0.0.1.');
  s.verificador=b64(crypto.getRandomValues(new Uint8Array(48))); s.estado=b64(crypto.getRandomValues(new Uint8Array(12))); guardar();
  const desafio=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s.verificador)));
  location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:s.id,response_type:'code',redirect_uri:volta,state:s.estado,
    code_challenge_method:'S256',code_challenge:desafio,scope:'user-read-playback-state user-modify-playback-state'});
};
function sair(){ s={id:s.id}; guardar(); clearTimeout(espera); desenhar(null); aviso('Desconectado.'); }
$('#sp-sair').onclick=sair;

async function api(caminho,method){
  if(Date.now()>s.expira) await token({grant_type:'refresh_token',refresh_token:s.renovar});
  return fetch('https://api.spotify.com/v1/me/player'+caminho,{method:method||'GET',headers:{Authorization:'Bearer '+s.acesso}});
}
function desenhar(j){
  const m=j&&j.item; tocando=!!(j&&j.is_playing);
  $('#sp-faixa').textContent=m?m.name:'Nada tocando';
  $('#sp-artista').textContent=m?(m.artists?m.artists.map(a=>a.name).join(', '):m.show?m.show.name:''):'';
  const fotos=m?(m.album?m.album.images:m.images||[]):[];
  $('#sp-capa').hidden=!fotos.length; if(fotos.length) $('#sp-capa').src=(fotos[1]||fotos[0]).url;
  $('#sp-barra').value=m?j.progress_ms/m.duration_ms:0;
  $('#sp-tocar').textContent=tocando?'Pausar':'Tocar';
}
async function ler(){
  clearTimeout(espera);
  if(!s.renovar) return;
  let pausa=30;
  if(!document.hidden&&!document.body.classList.contains('ambiente')){
    try{
      const r=await api('?additional_types=episode');
      if(r.status===200){ desenhar(await r.json()); aviso(''); if(tocando) pausa=8; }
      else if(r.status===204){ desenhar(null); aviso('Abra o Spotify e toque algo.'); }
      else if(r.status===429){ pausa=Number(r.headers.get('Retry-After'))||60; aviso('Limite do Spotify. Aguardando.'); }
      else aviso('Spotify recusou o acesso ('+r.status+'). Confira o Premium e os usuários do app.');
    }catch(e){ aviso('Sem conexão com o Spotify.'); }
  }
  espera=setTimeout(ler,pausa*1000);
}
$$('[data-sp]').forEach(b=>b.onclick=async()=>{
  if(!s.renovar) return alert('Conecte o Spotify em Visual.');
  const c=b.dataset.sp;
  try{
    const r=c==='alternar'?await api(tocando?'/pause':'/play','PUT'):await api('/'+c,'POST');
    if(!r.ok) return aviso(r.status===403?'Controlar a reprodução exige Spotify Premium.':r.status===404?'Nenhum aparelho ativo no Spotify.':'Falha no comando ('+r.status+').');
    setTimeout(ler,800);
  }catch(e){ aviso('Sem conexão com o Spotify.'); }
});
// Retorno do login
const q=new URLSearchParams(location.search);
if(q.has('state')&&q.get('state')===s.estado){
  history.replaceState(null,'',volta);
  if(q.get('code')) token({grant_type:'authorization_code',code:q.get('code'),redirect_uri:volta,code_verifier:s.verificador}).then(ler).catch(()=>aviso('Não foi possível conectar.'));
  else aviso('Autorização cancelada.');
} else ler();
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) ler(); });
})();
