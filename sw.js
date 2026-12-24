// Funciona offline: tenta a rede e, se falhar, usa a cópia guardada
const C='echoshow2-v4';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','style.css','script.js','extra.css','extra.js','spotify.js']))));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin||u.search) return;
  e.respondWith(fetch(e.request).then(r=>{ const copia=r.clone(); caches.open(C).then(c=>c.put(e.request,copia)); return r; }).catch(()=>caches.match(e.request)));
});
