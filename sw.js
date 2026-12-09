const CACHE='qbank-v9';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE)
  .then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys()
  .then(ks=>Promise.all(ks.filter(k=>k.startsWith('qbank-')&&k!==CACHE).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim()))});
// Newest version when online; the saved copy when offline or the network is very slow.
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const net=fetch(r.url,{cache:'no-cache'}).then(async res=>{if(res.ok)await c.put(r,res.clone());return res});
    e.waitUntil(net.catch(()=>{}));
    const saved=()=>c.match(r,{ignoreSearch:true});
    const slow=new Promise(ok=>setTimeout(ok,5000)).then(saved);
    return Promise.race([net,slow.then(hit=>hit||net)]).catch(async()=>(await saved())||Response.error());
  }));
});
