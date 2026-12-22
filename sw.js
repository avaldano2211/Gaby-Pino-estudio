const C='gp-v11';
const IMG='gp-obras-1';   // fotos de las obras: caché fija, no se vuelve a bajar en cada versión
const CORE=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','obras/obras.json','version.json'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'no-cache'}))))); });
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==IMG).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
function withTimeout(p,ms){ return new Promise((res,rej)=>{ const t=setTimeout(()=>rej(new Error('timeout')),ms); p.then(v=>{clearTimeout(t);res(v);},er=>{clearTimeout(t);rej(er);}); }); }
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  if(u.pathname.includes('/obras/') && !u.pathname.endsWith('.json')){
    e.respondWith(caches.open(IMG).then(async c=>(await c.match(e.request))||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r;})));
    return;
  }
  // páginas y datos: primero internet (para tener lo último); sin internet, lo guardado
  e.respondWith(withTimeout(fetch(e.request,{cache:'no-cache'}),5000).then(r=>{
      if(r.ok){ const cl=r.clone(); caches.open(C).then(c=>c.put(e.request.mode==='navigate'?'./':new Request(u.pathname),cl)); } return r; })
    .catch(async()=>{ const c=await caches.open(C);
      return (await c.match(e.request,{ignoreSearch:true})) || (e.request.mode==='navigate' ? await c.match('./') || await c.match('index.html') : undefined)
        || new Response('',{status:504}); }));
});
